/** Connects an agent to a channel's board, as itself: it sees and may do what
 * its own role in the channel allows, never what its owner's does. */
import type { Blocks } from "./blocks.ts";
import { openBoard, type Reopened } from "./board.ts";
import type { Desk } from "./commands.ts";
import { dayOf } from "./dates.ts";
import { nameIn, typeOf } from "./files.ts";
import { refusalOf } from "./host.ts";
import type { LiveSet, Port, SaveOutcome } from "./port.ts";
import { type EventTemplate, isObject, type RelayEvent } from "./record.ts";
import type { Complete } from "./subtasks.ts";
import type { Task } from "./task.ts";

type Filter = Readonly<Record<string, unknown>>;
/** The parts of the client Buzz hands to a tool that are used here. */
export type AgentClient = Readonly<{
  pubkey: string;
  relayAuthor?: string | undefined;
  relayAuthorLookup?: (() => Promise<string | undefined>) | undefined;
  signal?: AbortSignal | undefined;
  query(
    filters: readonly Filter[],
    options?: { signal?: AbortSignal | undefined },
  ): Promise<readonly RelayEvent[]>;
  publish(template: EventTemplate): Promise<RelayEvent>;
  /** A local file's bytes. */
  read?(path: string): Promise<Uint8Array>;
  /** Uploads a file; `type` is a hint. */
  upload?(
    data: Uint8Array,
    type: string,
  ): Promise<
    Readonly<{
      url: string;
      type: string;
      size: number;
      sha256: string;
      dim?: string;
    }>
  >;
  /** What this agent does to open a file by its address, when that isn't
   * Buzz's own tool. */
  opener?: string;
}>;

/** Records asked for at once. An agent's answer may be 8 MB and a record is
 * at most some 35 KB; without a limit the relay stops at 100 unasked. */
const PAGE = 200;
/** As many as the relay keeps live for the app, and its words for more, which
 * make the board leave finished tasks out. */
const MOST = 4096;
const TOO_MANY = "error: sync set exceeds max_events";
const CALL_MS = 60_000;
/** With files to upload. */
export const UPLOAD_MS = 600_000;
const MESSAGE = 9;
const PROFILE = 0;

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

/** Buzz puts words of its own before the relay's reason. */
const REASON =
  /\b(conflict|duplicate|rate-limited|restricted|forbidden|auth-required|blocked|invalid):.*/s;
const UNCONFIRMED = /event ([0-9a-f]{64}) unconfirmed/;

function agentPort(
  client: AgentClient,
  relay: string,
  channel: string,
  signal: AbortSignal,
): Port {
  const read = (filter: Filter, until: AbortSignal = signal) =>
    client.query([filter], { signal: until });
  async function readAll(filter: Filter): Promise<readonly RelayEvent[]> {
    const all = new Map<string, RelayEvent>();
    for (let offset = 0; ; offset += PAGE) {
      const page = await read({ ...filter, limit: PAGE, offset });
      for (const event of page) all.set(event.id, event);
      if (page.length < PAGE) return [...all.values()];
      if (all.size >= MOST) throw new Error(TOO_MANY);
    }
  }
  return {
    channel,
    viewer: client.pubkey,
    relay,
    read,
    /** Read once: a call is over before anything there matters again. */
    live(filter) {
      let set: LiveSet = { status: "loading", events: [] };
      const listeners = new Set<() => void>();
      const show = (next: LiveSet) => {
        set = next;
        for (const listener of listeners) listener();
      };
      readAll(filter).then(
        (events) => show({ status: "live", events }),
        (error) =>
          show({ status: "error", events: [], error: messageOf(error) }),
      );
      return {
        snapshot: () => set,
        subscribe(listener) {
          listeners.add(listener);
          return () => void listeners.delete(listener);
        },
        dispose: () => listeners.clear(),
      };
    },
    async save(template): Promise<SaveOutcome> {
      signal.throwIfAborted();
      try {
        return { event: await client.publish(template) };
      } catch (error) {
        const said = messageOf(error);
        const message = REASON.exec(said)?.[0] ?? said;
        const id = UNCONFIRMED.exec(said)?.[1];
        const event = {
          ...template,
          id: id ?? "",
          pubkey: client.pubkey,
          created_at: Math.floor(Date.now() / 1000),
        };
        // Any other words are Buzz's own refusal, which the agent should read.
        const refusal = id ? "unknown" : refusalOf(message);
        return {
          event,
          message,
          refusal: refusal === "unknown" && !id ? "invalid" : refusal,
        };
      }
    },
    onChannelChange: () => () => {},
  };
}

function calledIn(profile: RelayEvent): string | undefined {
  try {
    const content: unknown = JSON.parse(profile.content);
    if (!isObject(content)) return undefined;
    return [content.display_name, content.name]
      .map((name) => (typeof name === "string" ? name.trim() : ""))
      .find(Boolean);
  } catch {
    return undefined;
  }
}

/** Runs `work` at the channel's board, loaded for it and closed after. */
export async function atBoard<T>(
  client: AgentClient,
  channel: string,
  read: Map<string, Task>,
  work: (desk: Desk) => Promise<T>,
  most = CALL_MS,
): Promise<T> {
  const relay = client.relayAuthor ?? (await client.relayAuthorLookup?.());
  if (!relay) throw new Error("Tasks aren't available in this community.");
  const signal = AbortSignal.any([
    AbortSignal.timeout(most),
    ...(client.signal ? [client.signal] : []),
  ]);
  signal.throwIfAborted();
  const added: Task[] = [];
  const blocks: Blocks[] = [];
  const complete: Complete[] = [];
  const reopened: Reopened[] = [];
  const board = openBoard(agentPort(client, relay, channel, signal), {
    onBlocks: (some) => blocks.push(some),
    onComplete: (one) => complete.push(one),
    onReopened: (one) => reopened.push(one),
    onNext: (task) => added.push(task),
  });
  // Also ends what the board waits for by itself.
  signal.addEventListener("abort", board.close);
  try {
    await new Promise<void>((ready, fail) => {
      const look = () => {
        const { error, status } = board.snapshot();
        if (status === "ready") ready();
        if (status === "error")
          fail(new Error(error ?? "Unable to load this channel's tasks."));
      };
      signal.addEventListener("abort", () => fail(signal.reason));
      board.subscribe(look);
      look();
    });
    const { found, hasTasks } = board.snapshot();
    if (!found)
      throw new Error("There is no such channel, or you can't see it.");
    if (!hasTasks)
      throw new Error("Direct messages have no tasks. Give a channel.");
    return await work({
      board,
      channel,
      viewer: client.pubkey,
      today: dayOf(new Date()),
      read,
      added,
      blocks,
      complete,
      reopened,
      async names(pubkeys) {
        const authors = [...new Set(pubkeys)];
        const names = new Map<string, string>();
        for (let from = 0; from < authors.length; from += PAGE) {
          const some = authors.slice(from, from + PAGE);
          const profiles = await client.query(
            [{ kinds: [PROFILE], authors: some, limit: some.length }],
            { signal },
          );
          for (const profile of profiles) {
            const name = calledIn(profile);
            if (name) names.set(profile.pubkey, name);
          }
        }
        return names;
      },
      async post(content, to) {
        signal.throwIfAborted();
        const { id } = await client.publish({
          kind: MESSAGE,
          content,
          tags: [
            ["h", channel],
            ...(to?.root ? [["e", to.root, "", "reply"]] : []),
            ...(to?.mentions ?? []).map((pubkey) => ["p", pubkey]),
          ],
        });
        return id;
      },
      opener: client.opener ?? "call media_get with its address",
      async attach(path) {
        if (!client.read || !client.upload)
          throw new Error("Files can't be attached here.");
        const data = await client.read(path);
        if (!data.length) throw new Error(`Nothing saved: ${path} is empty.`);
        signal.throwIfAborted();
        const { dim, sha256, size, type, url } = await client.upload(
          data,
          typeOf(data),
        );
        signal.throwIfAborted();
        return { name: nameIn(path), url, type, size, hash: sha256, dim };
      },
    });
  } finally {
    signal.removeEventListener("abort", board.close);
    board.close();
  }
}

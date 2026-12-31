/** A relay in memory with NIP-AR's rules: one winner per revision, reads and
 * writes by channel role, live sets of current records. */
import type { AgentClient } from "../src/agent.ts";
import type { LiveSet, Port } from "../src/port.ts";
import {
  type EventTemplate,
  isDeletion,
  type RelayEvent,
  recordOf,
  tag,
} from "../src/record.ts";
import type { Role } from "../src/roles.ts";

export const CHANNEL = "9b353519-f4fe-4757-aef4-bec6cc0ae54c";

type Filter = Readonly<Record<string, unknown>>;
/** The relay's words, and the app's own while it pauses for it. */
const OVER_LIMIT = "rate-limited: quota exceeded; retry in 0s";
const PAUSED = "Relay requests paused; retry in 0s";

export function fakeRelay(owner = "olive") {
  const log: RelayEvent[] = [];
  const heads = new Map<string, RelayEvent>();
  const roles = new Map<string, Role>([[owner, "owner"]]);
  const changed = new Set<() => void>();
  const members = new Set<() => void>();
  let clock = 1_000;
  let archived = false;
  let type = "stream";
  const uploads = new Map<string, string>();
  /** How many of the next requests are over the relay's rate limit. */
  let over = 0;
  let limit = Number.POSITIVE_INFINITY;

  const record = (pubkey: string, template: EventTemplate): RelayEvent => {
    const event = {
      ...template,
      id: `e${log.length}`,
      pubkey,
      created_at: clock,
    };
    log.push(event);
    return event;
  };
  record(owner, { kind: 9007, content: "", tags: [["h", CHANNEL]] });

  const matches = (event: RelayEvent, filter: Filter) =>
    (!filter.ids || (filter.ids as string[]).includes(event.id)) &&
    Object.entries(filter).every(([name, values]) =>
      name.startsWith("#") && Array.isArray(values)
        ? event.tags.some(
            ([key, value]) => key === name.slice(1) && values.includes(value),
          )
        : true,
    );
  const current = (filter: Filter) =>
    [...heads.values()].filter(
      (event) => !isDeletion(event) && matches(event, filter),
    );

  function read(filter: Filter, viewer: string): RelayEvent[] {
    if (over-- > 0) throw new Error(over % 2 ? OVER_LIMIT : PAUSED);
    const limit = filter.limit as number;
    if (!(limit >= 1 && limit <= 500))
      throw new Error("Relay read limit must be between 1 and 500");
    const from = (filter.offset as number | undefined) ?? 0;
    return all(filter, viewer).slice(from, from + limit);
  }
  function all(filter: Filter, viewer: string): RelayEvent[] {
    const kinds = filter.kinds as number[];
    // Guests are told nobody's role but their own.
    const guest = [undefined, "guest"].includes(roles.get(viewer));
    const told = [...roles].filter(([who]) => !guest || who === viewer);
    if (guest && kinds.some((kind) => kind >= 9000 && kind <= 9022)) return [];
    if (kinds.includes(39002))
      return [
        {
          id: "roster",
          pubkey: "relay",
          kind: 39002,
          created_at: clock,
          content: "",
          tags: told.map(([who, role]) => ["p", who, "", role]),
        },
        {
          id: "channel",
          pubkey: "relay",
          kind: 39000,
          created_at: clock,
          content: "",
          tags: [
            ["archived", String(archived)],
            ...(type === "solo"
              ? [
                  ["t", "stream"],
                  ["t", "buzz.solo"],
                ]
              : [["t", type]]),
          ],
        },
      ];
    if (filter.artifact === "head")
      return [...heads.values()].filter((event) => matches(event, filter));
    if (filter.artifact === "current") return current(filter);
    return log.filter(
      (event) => kinds.includes(event.kind) && matches(event, filter),
    );
  }

  function accept(event: RelayEvent): string | undefined {
    if (over-- > 0) return OVER_LIMIT;
    const head = heads.get(recordOf(event));
    if (
      !["owner", "admin", "member", "bot"].includes(
        roles.get(event.pubkey) ?? "",
      )
    )
      return "restricted: not a writer";
    if (tag(event, "prev") !== head?.id)
      return head
        ? "conflict: artifact head changed"
        : "invalid: no such artifact";
    heads.set(recordOf(event), event);
    return undefined;
  }

  return {
    owner,
    /** Runs before the next save reaches the relay. */
    beforeSave: undefined as (() => Promise<unknown>) | undefined,
    /** Saves, but its answers don't arrive. */
    silent: false,
    set clock(time: number) {
      clock = time;
    },
    get clock() {
      return clock;
    },
    set limit(records: number) {
      limit = records;
    },
    set overLimit(requests: number) {
      over = requests;
    },
    head: (id: string) => heads.get(id),
    setRole(who: string, role: Role | undefined) {
      record(owner, {
        kind: role ? 9000 : 9001,
        content: "",
        tags: [["h", CHANNEL], ["p", who], ...(role ? [["role", role]] : [])],
      });
      if (role) roles.set(who, role);
      else roles.delete(who);
      for (const listener of members) listener();
    },
    archive() {
      archived = true;
      for (const listener of members) listener();
    },
    set channelType(value: string) {
      type = value;
    },
    /** What agents uploaded, by its address. */
    uploads,
    /** Messages in the channel, as posted. */
    messages: () => log.filter(({ kind }) => kind === 9),
    /** What Buzz Desktop hands to a tool that `who` calls. */
    client(who: string): AgentClient & { key: string } {
      const port = this.port(who);
      const { signal } = new AbortController();
      return {
        pubkey: who,
        key: `${who}@relay`,
        relayAuthor: "relay",
        async query([filter = {}]) {
          if (!(filter.kinds as number[]).includes(0))
            return port.read(filter, signal);
          return (filter.authors as string[]).map((pubkey) => ({
            id: `profile-${pubkey}`,
            pubkey,
            kind: 0,
            created_at: clock,
            content: JSON.stringify({
              name: pubkey.replace(/^./, (first) => first.toUpperCase()),
            }),
            tags: [],
          }));
        },
        async publish(template) {
          if (template.kind === 9) return record(who, template);
          const { event, message, refusal } = await port.save(template, signal);
          if (refusal)
            throw new Error(
              `The community refused the agent event: ${message}`,
            );
          return event;
        },
        /** Every path but one is a file with its own path in it. */
        async read(path) {
          if (path.includes("missing")) throw new Error(`No file ${path}`);
          return new TextEncoder().encode(path);
        },
        async upload(data, type) {
          const text = new TextDecoder().decode(data);
          if (text.includes("huge")) throw new Error("File too large");
          const url = `https://example.org/media/${uploads.size}`;
          uploads.set(url, text);
          return { url, type, size: data.length, sha256: text };
        },
      };
    },
    port(viewer: string): Port {
      return {
        channel: CHANNEL,
        viewer,
        relay: "relay",
        read: async (filter) => read(filter, viewer),
        save: async (template) => {
          const before = this.beforeSave;
          this.beforeSave = undefined;
          await before?.();
          const event = record(viewer, template);
          const reason = accept(event);
          for (const listener of [...changed]) queueMicrotask(listener);
          if (!reason)
            return this.silent ? { event, refusal: "unknown" } : { event };
          log.splice(log.indexOf(event), 1);
          if (this.silent) return { event, refusal: "unknown" };
          return {
            event,
            message: reason,
            refusal:
              reason === OVER_LIMIT
                ? "busy"
                : reason.startsWith("conflict")
                  ? "conflict"
                  : reason.startsWith("restricted")
                    ? "denied"
                    : "invalid",
          };
        },
        live(filter) {
          return {
            snapshot(): LiveSet {
              const events = current(filter);
              return events.length > limit
                ? {
                    status: "error",
                    events: [],
                    error: "error: sync set exceeds max_events",
                  }
                : { status: "live", events };
            },
            subscribe(listener) {
              changed.add(listener);
              return () => void changed.delete(listener);
            },
            dispose() {},
          };
        },
        onChannelChange(listener) {
          members.add(listener);
          return () => void members.delete(listener);
        },
      };
    },
    /** Saves around the plugin, as any client with the raw command can. */
    async raw(who: string, template: EventTemplate) {
      return this.port(who).save(template, new AbortController().signal);
    },
  };
}

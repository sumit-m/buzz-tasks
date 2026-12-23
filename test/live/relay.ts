/** Talks to a real relay as any key: a signed-in socket for live sync and
 * saves, signed HTTP for finite reads. For the checks in this folder only. */
import { createHash, randomUUID } from "node:crypto";
import {
  type EventTemplate,
  finalizeEvent,
  generateSecretKey,
  getPublicKey,
  type VerifiedEvent,
} from "nostr-tools/pure";
import { hexToBytes } from "nostr-tools/utils";
import type { AgentClient } from "../../src/agent.ts";

const url = process.env.BUZZ_TEST_RELAY ?? "https://localhost:8443";
const ownerHex = process.env.BUZZ_TEST_OWNER_KEY;
if (!ownerHex)
  throw new Error("Set BUZZ_TEST_OWNER_KEY to the test community's owner key");

export type Person = Readonly<{
  pubkey: string;
  sign(event: Omit<EventTemplate, "created_at">): VerifiedEvent;
  publish(event: VerifiedEvent): Promise<string | undefined>;
  read(filters: readonly object[]): Promise<VerifiedEvent[]>;
  /** Sends `body` to one of the relay's HTTP endpoints. */
  post(
    path: string,
    body: string,
  ): Promise<Readonly<{ status: number; text: string }>>;
  subscribe(
    filter: object,
    on: {
      event(event: VerifiedEvent): void;
      eose(): void;
      closed(reason: string): void;
    },
  ): () => void;
  close(): void;
}>;

/** The key the relay signs member lists with. */
export async function relayKey(): Promise<string> {
  const response = await fetch(url, {
    headers: { accept: "application/nostr+json" },
  });
  return (await response.json()).self;
}

export const pause = (ms: number) =>
  new Promise((done) => setTimeout(done, ms));

async function connect(secret: Uint8Array): Promise<Person> {
  const socketUrl = url.replace(/^http/, "ws");
  const ws = new WebSocket(socketUrl);
  const receipts = new Map<string, (refusal: string | undefined) => void>();
  const open = new Map<string, Parameters<Person["subscribe"]>[1]>();
  const send = (message: unknown) => ws.send(JSON.stringify(message));
  const sign: Person["sign"] = (event) =>
    finalizeEvent(
      { ...event, created_at: Math.floor(Date.now() / 1000) },
      secret,
    );
  await new Promise<void>((ready, fail) => {
    ws.onerror = () => fail(new Error(`Can't connect to ${socketUrl}`));
    ws.onmessage = ({ data }) => {
      const [type, id, ...rest] = JSON.parse(String(data));
      if (type === "AUTH") {
        const answer = sign({
          kind: 22242,
          content: "",
          tags: [
            ["relay", socketUrl],
            ["challenge", id],
          ],
        });
        receipts.set(answer.id, (refusal) =>
          refusal === undefined ? ready() : fail(new Error(refusal)),
        );
        send(["AUTH", answer]);
      } else if (type === "OK") {
        receipts.get(id)?.(rest[0] ? undefined : String(rest[1]));
        receipts.delete(id);
      } else if (type === "EVENT") open.get(id)?.event(rest[0]);
      else if (type === "EOSE") open.get(id)?.eose();
      else if (type === "CLOSED") {
        open.get(id)?.closed(String(rest[0]));
        open.delete(id);
      }
    };
  });
  const post: Person["post"] = async (path, body) => {
    const proof = sign({
      kind: 27235,
      content: "",
      tags: [
        ["u", `${url}${path}`],
        ["method", "POST"],
        ["payload", createHash("sha256").update(body).digest("hex")],
        // Two equal requests in one second would be one proof, used twice.
        ["nonce", randomUUID()],
      ],
    });
    const response = await fetch(`${url}${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Nostr ${Buffer.from(JSON.stringify(proof)).toString("base64")}`,
      },
      body,
    });
    return { status: response.status, text: await response.text() };
  };
  return {
    pubkey: getPublicKey(secret),
    sign,
    post,
    async publish(event) {
      for (;;) {
        const refusal = await new Promise<string | undefined>((done) => {
          receipts.set(event.id, done);
          send(["EVENT", event]);
        });
        const wait = /^rate-limited:.*retry in (\d+)s/.exec(refusal ?? "")?.[1];
        if (!wait) return refusal;
        await pause(Number(wait) * 1000 + 200);
      }
    },
    async read(filters) {
      const { status, text } = await post("/query", JSON.stringify(filters));
      if (status !== 200) throw new Error(`${status} ${text}`);
      const answer = JSON.parse(text);
      return answer.events ?? answer;
    },
    subscribe(filter, on) {
      const id = randomUUID();
      open.set(id, on);
      send(["REQ", id, filter]);
      return () => {
        if (open.delete(id)) send(["CLOSE", id]);
      };
    },
    close: () => ws.close(),
  };
}

/** What Buzz Desktop hands to a tool that `person`, an agent, calls: requests
 * over HTTP, and its own words around the relay's. */
export function agentClient(person: Person): AgentClient & { key: string } {
  const reasonOf = (status: number, text: string) => {
    try {
      const { error, message } = JSON.parse(text);
      return message ?? error ?? `status ${status}`;
    } catch {
      return `status ${status}`;
    }
  };
  return {
    pubkey: person.pubkey,
    key: person.pubkey,
    relayAuthorLookup: relayKey,
    async query(filters) {
      const { status, text } = await person.post(
        "/query",
        JSON.stringify(filters),
      );
      if (status !== 200)
        throw new Error(
          `The community refused the agent read: ${reasonOf(status, text)}`,
        );
      return JSON.parse(text);
    },
    async publish(template) {
      const event = person.sign(template);
      const { status, text } = await person.post(
        "/events",
        JSON.stringify(event),
      );
      if (status !== 200)
        throw new Error(
          `The community refused the agent event: ${reasonOf(status, text)}`,
        );
      const receipt = JSON.parse(text);
      if (!receipt.accepted) throw new Error(receipt.message);
      return event;
    },
  };
}

export type Role = "admin" | "member" | "guest" | "bot";
export type TestChannel = Readonly<{
  id: string;
  owner: Person;
  /** A fresh member of the community, in the channel when given a role. */
  person(role?: Role): Promise<Person>;
  setRole(pubkey: string, role: Role): Promise<void>;
  remove(): Promise<void>;
}>;

/** A channel of its own for one check, with people made for it; `remove`
 * takes all of it away again. */
export async function testChannel(
  visibility: "private" | "open" = "private",
): Promise<TestChannel> {
  const owner = await connect(hexToBytes(ownerHex as string));
  const id = randomUUID();
  const people: Person[] = [];
  const must = async (kind: number, tags: string[][]) => {
    const refusal = await owner.publish(
      owner.sign({ kind, tags, content: "" }),
    );
    if (refusal !== undefined) throw new Error(`kind ${kind}: ${refusal}`);
  };
  await must(9007, [
    ["h", id],
    ["name", `tasks-check-${id.slice(0, 8)}`],
    ["visibility", visibility],
    ["channel_type", "stream"],
  ]);
  const setRole = (pubkey: string, role: Role) =>
    must(9000, [
      ["h", id],
      ["p", pubkey, "", role],
      ["role", role],
    ]);
  return {
    id,
    owner,
    async person(role) {
      const secret = generateSecretKey();
      const pubkey = getPublicKey(secret);
      await must(9030, [
        ["p", pubkey],
        ["role", "member"],
      ]);
      const person = await connect(secret);
      people.push(person);
      if (role) await setRole(pubkey, role);
      return person;
    },
    setRole,
    async remove() {
      await must(9008, [["h", id]]);
      for (const person of people) {
        await must(9031, [["p", person.pubkey]]);
        person.close();
      }
      owner.close();
    },
  };
}

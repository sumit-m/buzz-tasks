/** What the board needs from whoever connects it to a relay: the app's
 * session (host.ts), or a test. */
import type { EventTemplate, RelayEvent } from "./record.ts";

export type Refusal =
  /** Someone else saved first, or the id is taken. */
  | "conflict"
  | "denied"
  | "busy"
  | "invalid"
  /** It never left this device. */
  | "unsent"
  /** No answer: it may have been saved. */
  | "unknown";
export type SaveOutcome = Readonly<{
  event: RelayEvent;
  refusal?: Refusal;
  message?: string;
}>;

export type LiveSet = Readonly<{
  status: "loading" | "live" | "error";
  /** The current revision of each record; deleted ones are left out. */
  events: readonly RelayEvent[];
  error?: string | undefined;
}>;
export type LiveView = Readonly<{
  snapshot(): LiveSet;
  subscribe(listener: () => void): () => void;
  dispose(): void;
}>;

export type Port = Readonly<{
  channel: string;
  viewer: string;
  /** The relay's own key: only it says who the channel's members are. */
  relay: string;
  live(filter: Readonly<Record<string, unknown>>): LiveView;
  read(
    filter: Readonly<Record<string, unknown>>,
    signal: AbortSignal,
  ): Promise<readonly RelayEvent[]>;
  /** Signs as the viewer and saves. Signed once, so trying again after no
   * answer can't save it twice. */
  save(template: EventTemplate, signal: AbortSignal): Promise<SaveOutcome>;
  /** Calls `listener` when the channel's members, their roles or its own
   * settings may have changed. */
  onChannelChange(listener: () => void): () => void;
}>;

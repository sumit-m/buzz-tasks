/** Connects the board to the app: the parts of Buzz's session it uses. The
 * plugin API is a preview, so they are written down here, in one place. */
import type { LiveView, Port, Refusal, SaveOutcome } from "./port.ts";
import type { EventTemplate, RelayEvent } from "./record.ts";

type Filter = Readonly<Record<string, unknown>>;
type SyncStatus =
  | "loading"
  | "live"
  | "stale"
  | "restricted"
  | "unsupported"
  | "error";
export type Session = Readonly<{
  viewer?: string | undefined;
  relayAuthor?: string | undefined;
  artifacts: Readonly<{
    sync(filter: Filter): Readonly<{
      snapshot(): Readonly<{
        status: SyncStatus;
        events: readonly RelayEvent[];
        error?: string;
      }>;
      subscribe(listener: () => void): () => void;
      dispose(): void;
    }>;
    follow(
      channels: readonly string[],
      listener: (events: readonly RelayEvent[]) => void,
      revoked?: () => void,
    ): () => void;
  }>;
  snapshotRead?(
    filters: readonly Filter[],
    options: Readonly<{ signal?: AbortSignal }>,
  ): Promise<readonly RelayEvent[]>;
  configArtifactWriter?: Readonly<{
    sign(
      event: EventTemplate & { created_at: number },
      signal: AbortSignal,
    ): Promise<RelayEvent>;
    publish(event: RelayEvent, signal: AbortSignal): Promise<unknown>;
    isNotSent?(error: unknown): boolean;
  }>;
}>;

const ANSWER_MS = 8_000;

/** The relay's own words for a refusal; without any, it may have been saved. */
export function refusalOf(reason: string): Refusal {
  if (/^conflict:/.test(reason)) return "conflict";
  if (/^rate-limited:|retry in \d+s/.test(reason)) return "busy";
  if (/^(restricted|forbidden|auth-required|blocked):/.test(reason))
    return "denied";
  if (/^invalid:/.test(reason)) return "invalid";
  return "unknown";
}

const reasonOf = (error: unknown) => {
  if (!(error instanceof Error)) return String(error);
  const { reason } = error as Error & { reason?: unknown };
  return typeof reason === "string" ? reason : error.message;
};

/** A set of records the app keeps current. */
export function liveOf({ artifacts }: Session, filter: Filter): LiveView {
  const view = artifacts.sync(filter);
  return {
    subscribe: view.subscribe,
    dispose: view.dispose,
    snapshot() {
      const { status, events, error } = view.snapshot();
      if (status === "loading") return { status, events };
      // Reconnecting: what there was still shows.
      if (status === "live" || status === "stale")
        return { status: "live", events };
      return {
        status: "error",
        events,
        error:
          status === "unsupported"
            ? "This server doesn't support tasks."
            : error,
      };
    },
  };
}

/** Calls `listener` when members or settings of `channels` may have changed. */
export const onChannels = (
  { artifacts }: Session,
  channels: readonly string[],
  listener: () => void,
) =>
  artifacts.follow(
    channels,
    (events) => {
      if (events.some(({ kind }) => kind === 39000 || kind === 39002))
        listener();
    },
    listener,
  );

export function portOf(session: Session, channel: string): Port {
  const { relayAuthor: relay, viewer } = session;
  const { configArtifactWriter: writer, snapshotRead } = session;
  if (!viewer || !relay || !snapshotRead || !writer)
    throw new Error("Tasks aren't available in this community.");
  return {
    channel,
    viewer,
    relay,
    live: (filter) => liveOf(session, filter),
    read: (filter, signal) => snapshotRead([filter], { signal }),
    async save(template, signal): Promise<SaveOutcome> {
      const event = await writer.sign(
        { ...template, created_at: Math.floor(Date.now() / 1000) },
        signal,
      );
      for (let attempt = 0; ; attempt++) {
        try {
          await writer.publish(
            event,
            AbortSignal.any([signal, AbortSignal.timeout(ANSWER_MS)]),
          );
          return { event };
        } catch (error) {
          const message = reasonOf(error);
          if (/^duplicate:/.test(message)) return { event };
          const refused = refusalOf(message);
          const refusal =
            refused === "unknown" && writer.isNotSent?.(error)
              ? "unsent"
              : refused;
          if (refusal !== "unknown" || attempt || signal.aborted)
            return { event, refusal, message };
        }
      }
    },
    onChannelChange: (listener) => onChannels(session, [channel], listener),
  };
}

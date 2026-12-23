/** The plugin: a button in each channel's header opens its tasks in a tab. For
 * now a bare list, to try the records with. */
import * as React from "react";
import { type Board, openBoard } from "./board.ts";
import { portOf, type Session } from "./host.ts";
import { laneFor } from "./settings.ts";

type Relay = Readonly<{
  snapshot(): Readonly<{ status: string; session: Session }>;
  subscribe(listener: () => void): () => void;
}>;
type Launcher = Readonly<{
  context: Readonly<{ channelId: string }>;
  pressed: boolean;
  toggle(target: string): void;
}>;
type PanelProps = Readonly<{
  channelContext?: Readonly<{ channelId: string }>;
}>;
type Context = Readonly<{
  relay: Relay;
  panels: Readonly<{ register(panel: object): void }>;
}>;

const TARGET = "sumit-m.buzz-tasks:";

export function apply({ panels, relay }: Context) {
  panels.register({
    id: "tasks",
    title: "Tasks",
    matches: (target: string) => target.startsWith(TARGET),
    channelPlacement: "tab",
    channelLauncher: ({ context, pressed, toggle }: Launcher) => (
      <button
        aria-pressed={pressed}
        onClick={() => toggle(TARGET + context.channelId)}
        type="button"
      >
        Tasks
      </button>
    ),
    component: ({ channelContext }: PanelProps) => {
      const { session, status } = React.useSyncExternalStore(
        relay.subscribe,
        relay.snapshot,
      );
      const channel = channelContext?.channelId;
      const [board, setBoard] = React.useState<Board>();
      React.useEffect(() => {
        if (!channel || status !== "ready") return;
        const opened = openBoard(portOf(session, channel));
        setBoard(opened);
        return () => {
          setBoard(undefined);
          opened.close();
        };
      }, [channel, session, status]);
      return board ? <Tasks board={board} /> : null;
    },
  });
}

function Tasks({ board }: { board: Board }) {
  const state = React.useSyncExternalStore(board.subscribe, board.snapshot);
  const [title, setTitle] = React.useState("");
  const [error, setError] = React.useState("");
  if (state.status !== "ready") return <p>{state.error ?? "Loading tasks…"}</p>;
  const add = (event: React.FormEvent) => {
    event.preventDefault();
    setTitle("");
    setError("");
    board.addTask({ title }).catch((reason: Error) => {
      setTitle((typed) => typed || title);
      setError(reason.message);
    });
  };
  return (
    <div style={{ overflow: "auto", padding: "var(--space-panel-inset)" }}>
      {board.can("addTasks") ? (
        <form onSubmit={add}>
          <input
            aria-label="New task"
            onChange={(event) => setTitle(event.target.value)}
            placeholder="New task"
            value={title}
          />
        </form>
      ) : null}
      {error ? <p role="alert">{error}</p> : null}
      {state.lanes.lanes.map((lane) => (
        <section aria-label={lane.name} key={lane.id}>
          <h3>{lane.name}</h3>
          <ul>
            {state.tasks
              .filter((task) => laneFor(state.lanes, task).id === lane.id)
              .map((task) => (
                <li key={task.id}>
                  #{task.number} {task.title}
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** A task's chat: one thread of the channel, in Buzz's own view of it. */
import * as React from "react";
import type { Task } from "../task.ts";
import { Icon } from "./icons.tsx";
import { useChanges, useMembers, usePage } from "./page.tsx";

/** Whether the thread's first message is still there; undefined until known.
 * Nothing can be said in a thread that lost it. */
function useStarted(thread: string | undefined): boolean | undefined {
  const { board } = usePage();
  const [found, setFound] = React.useState<{ thread: string; is: boolean }>();
  React.useEffect(() => {
    if (!thread) return;
    let left = false;
    const say = (is: boolean) => {
      if (!left) setFound({ thread, is });
    };
    // Buzz's own view says what went wrong when it can't be read.
    board.hasMessage(thread).then(say, () => say(true));
    return () => {
      left = true;
    };
  }, [board, thread]);
  if (!thread) return false;
  return found?.thread === thread ? found.is : undefined;
}

export function Chat({ task }: { task: Task }) {
  const { board, channel, conversation, session, ui } = usePage();
  const { person } = useMembers();
  const { startChat } = useChanges();
  const [starting, setStarting] = React.useState(false);
  const { thread } = task;
  const started = useStarted(thread);
  const { Workspace } = conversation.ui;
  if (started === undefined || starting)
    return (
      <p className="cht-hint cht-details">
        {starting ? "Starting…" : "Loading…"}
      </p>
    );
  if (thread && started && Workspace)
    return (
      <div className="cht-chat">
        <Workspace
          composerDefault={task.assignees.find((who) => person(who).agent)}
          embedded
          id={`task:${task.id}`}
          key={thread}
          label={`Chat about #${task.number}`}
          scope={session.scope}
          session={session}
          target={{ channelId: channel, threadId: thread }}
        />
      </div>
    );
  const mayStart = board.can("editTasks") && !task.newer && !!session.messages;
  return (
    <div className="cht-no-chat">
      <ui.EmptyState
        action={
          mayStart ? (
            <ui.Button
              onClick={() => {
                setStarting(true);
                void startChat(task).finally(() => setStarting(false));
              }}
              size="sm"
              variant="prominent"
            >
              Start chat
            </ui.Button>
          ) : undefined
        }
        description={
          mayStart
            ? "Starting a chat will post this task to the channel, without notifying anyone."
            : "Anyone who can edit tasks can start a chat."
        }
        frame="none"
        icon={<Icon name="chat" size={24} />}
        title={thread ? "This chat was deleted" : "No messages yet"}
      />
    </div>
  );
}

/** Asks what becomes of a task's unfinished subtasks before it is finished. */
import * as React from "react";
import type { Answer } from "../board.ts";
import { laneFor } from "../settings.ts";
import { openParts } from "../subtasks.ts";
import type { Task, TaskFields } from "../task.ts";
import { Title } from "./dialogs.tsx";
import { Icon, type IconName, LaneMark } from "./icons.tsx";
import { Hint, UNDO_MS, useChanges, usePage } from "./page.tsx";

const ANSWERS: readonly Readonly<{
  answer: Answer;
  hint: string;
  icon: IconName;
  name: string;
}>[] = [
  {
    answer: "keep",
    hint: "Keep as a separate task",
    icon: "stackOut",
    name: "Keep",
  },
  {
    answer: "finish",
    hint: "Mark as finished",
    icon: "completed",
    name: "Finish",
  },
  {
    answer: "cancel",
    hint: "Cancel this subtask",
    icon: "none",
    name: "Cancel",
  },
];

function Answers({
  label,
  onChoose,
  value,
  words = false,
}: {
  label: string;
  onChoose(answer: Answer): void;
  /** Undefined while several have different ones. */
  value: Answer | undefined;
  /** Says what each icon stands for. */
  words?: boolean;
}) {
  const { lanes } = usePage().state.lanes;
  const canCancel = lanes.some(({ type }) => type === "canceled");
  return (
    <fieldset aria-label={label} className="cht-answers">
      {ANSWERS.filter(({ answer }) => canCancel || answer !== "cancel").map(
        ({ answer, hint, icon, name }) => (
          <Hint key={answer} text={words ? "" : hint}>
            <button
              aria-label={words ? undefined : hint}
              aria-pressed={value === answer}
              data-answer={answer}
              onClick={() => onChoose(answer)}
              type="button"
            >
              <Icon name={icon} />
              {words ? name : null}
            </button>
          </Hint>
        ),
      )}
    </fieldset>
  );
}

export function FinishParts({
  changes,
  onClose,
  task,
}: {
  changes: Partial<TaskFields>;
  onClose(): void;
  task: Task;
}) {
  const { board, families, state, ui } = usePage();
  const { attempt } = useChanges();
  const [answers, setAnswers] = React.useState<ReadonlyMap<string, Answer>>(
    new Map(),
  );
  /** Those being saved stay in sight until all are. */
  const [saving, setSaving] = React.useState<readonly Task[]>();
  const parts = saving ?? openParts(task.id, families, state.lanes);
  const answerTo = ({ id }: Task) => answers.get(id) ?? "keep";
  const answer = (some: readonly Task[], to: Answer) =>
    setAnswers(
      new Map([...answers, ...some.map(({ id }) => [id, to] as const)]),
    );
  const [first] = parts;
  const same = parts.every(
    (part) => answerTo(part) === (first && answerTo(first)),
  );
  const one = parts.length === 1;
  const finish = async () => {
    setSaving(parts);
    const saved = await attempt(async () => {
      const steps = await board.finishWith(
        task,
        changes,
        new Map(parts.map((part) => [part.id, answerTo(part)])),
      );
      ui.toast({
        message: `#${task.number} finished.`,
        duration: UNDO_MS,
        action: {
          label: "Undo",
          onClick: () => void attempt(() => board.takeBack(steps)),
        },
      });
    });
    setSaving(undefined);
    if (saved) onClose();
  };
  const forAll = (
    <div className="cht-answer-all">
      <span>{one ? "This subtask" : "All subtasks"}</span>
      <Answers
        label={one ? "This subtask" : "All subtasks"}
        onChoose={(to) => answer(parts, to)}
        value={same && first ? answerTo(first) : undefined}
        words
      />
    </div>
  );
  return (
    <ui.AlertDialog
      actions={
        <>
          <ui.Button disabled={!!saving} onClick={onClose} variant="subtle">
            Go back
          </ui.Button>
          <ui.Button
            loading={!!saving}
            onClick={() => void finish()}
            variant="prominent"
          >
            Finish task
          </ui.Button>
        </>
      }
      description={
        !first
          ? "All subtasks are finished now."
          : one
            ? "1 subtask isn’t finished yet. If you keep it, it becomes a separate task."
            : `${parts.length} subtasks aren’t finished yet. Any you keep become separate tasks.`
      }
      onOpenChange={(open) => open || onClose()}
      open
      pending={!!saving}
      title={<Title icon="stack">Finish this task?</Title>}
    >
      {first ? (
        <div className="cht cht-answer-form">
          {one ? null : forAll}
          <ul className="cht-answer-rows">
            {parts.map((part) => (
              <li
                className="cht-answer-row"
                data-answer={answerTo(part)}
                key={part.id}
              >
                <LaneMark type={laneFor(state.lanes, part).type} />
                <span className="cht-answer-task">
                  <span className="cht-cut">{part.title}</span>
                  <span className="cht-answer-where">
                    #{part.number} · {laneFor(state.lanes, part).name}
                  </span>
                </span>
                {one ? null : (
                  <Answers
                    label={`#${part.number}`}
                    onChoose={(to) => answer([part], to)}
                    value={answerTo(part)}
                  />
                )}
              </li>
            ))}
          </ul>
          {one ? forAll : null}
        </div>
      ) : null}
    </ui.AlertDialog>
  );
}

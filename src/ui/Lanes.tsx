/** A lane's heading and what those who may do with it. */
import * as React from "react";
import { LANE_TYPES, type Lane, type LaneType } from "../settings.ts";
import { Icon, LANE_TYPE_NAME, LaneMark } from "./icons.tsx";
import { useLaneGrip } from "./laneOrder.ts";
import { Hint, useChanges, usePage } from "./page.tsx";
import { Menu, MenuItem, MenuLine, MenuTitle } from "./popover.tsx";

export type LaneDialog =
  | Readonly<{ kind: "add" }>
  | Readonly<{ kind: "edit" | "delete"; lane: Lane }>;

export const LaneName = ({ count, lane }: { count: number; lane: Lane }) => (
  <>
    <LaneMark size={18} type={lane.type} />
    <span className="cht-cut">{lane.name}</span>
    <span className="cht-count">{count}</span>
  </>
);

export function LaneHead({
  count,
  lane,
  onAdd,
  onDialog,
  onFold,
}: {
  count: number;
  lane: Lane;
  onAdd?: () => void;
  onDialog(dialog: LaneDialog): void;
  onFold?: () => void;
}) {
  const { listeners, movable, ref } = useLaneGrip(lane);
  const name = <LaneName count={count} lane={lane} />;
  return (
    <header className="cht-lane-head" ref={ref}>
      <h3 {...listeners} data-movable={(onFold && movable) || undefined}>
        {onFold ? (
          <Hint text="Collapse lane">
            <button
              aria-expanded
              className="cht-lane-name"
              data-fold={lane.id}
              onClick={onFold}
              type="button"
            >
              {name}
            </button>
          </Hint>
        ) : (
          <span className="cht-lane-name">{name}</span>
        )}
      </h3>
      {onAdd ? (
        <button
          aria-label={`New task in ${lane.name}`}
          className="cht-small-tool"
          onClick={onAdd}
          type="button"
        >
          <Icon name="plus" size={14} />
        </button>
      ) : null}
      {movable ? (
        <Menu
          className="cht-small-tool"
          label={`${lane.name} lane`}
          trigger={<Icon name="dots" size={14} />}
        >
          <MenuItem
            icon="pencil"
            onSelect={() => onDialog({ kind: "edit", lane })}
          >
            Edit lane
          </MenuItem>
          <MenuItem icon="plus" onSelect={() => onDialog({ kind: "add" })}>
            Add lane
          </MenuItem>
          <MenuLine />
          <MenuItem
            icon="trash"
            onSelect={() => onDialog({ kind: "delete", lane })}
            tone="danger"
          >
            Delete lane
          </MenuItem>
        </Menu>
      ) : null}
    </header>
  );
}

type StripProps = React.ComponentProps<"button"> & {
  lane: Lane;
  onOpen(): void;
  "data-cell"?: string;
  "data-over"?: true | undefined;
  "data-lifted"?: true | undefined;
};
/** A folded lane, or its part of a swimlane: a press opens it again. */
export function LaneStrip({ children, lane, onOpen, ...rest }: StripProps) {
  return (
    <Hint text={`Expand lane: ${lane.name}`}>
      <button
        {...rest}
        aria-expanded={false}
        aria-label={`Expand lane: ${lane.name}`}
        className="cht-strip"
        data-lane={lane.type}
        onClick={onOpen}
        type="button"
      >
        {children}
      </button>
    </Hint>
  );
}
/** The one that stands for the whole lane, and moves it. */
export function LaneStripHead(props: StripProps) {
  const { lane } = props;
  const { listeners, ref } = useLaneGrip(lane);
  return (
    <LaneStrip
      {...listeners}
      {...props}
      data-fold={lane.id}
      data-lane-id={lane.id}
      ref={ref}
    />
  );
}

function EditLane({ lane, onClose }: { lane?: Lane; onClose(): void }) {
  const { board, ui } = usePage();
  const { attempt } = useChanges();
  const [name, setName] = React.useState(lane?.name ?? "");
  const [type, setType] = React.useState<LaneType>(lane?.type ?? "doing");
  const [saving, setSaving] = React.useState(false);
  const save = async () => {
    setSaving(true);
    const saved = await attempt(async () => {
      if (!lane)
        return board.editLanes({
          add: { id: crypto.randomUUID(), name: name.trim(), type },
        });
      if (name.trim() !== lane.name)
        await board.editLanes({ rename: lane.id, name });
      if (type !== lane.type) await board.editLanes({ retype: lane.id, type });
    });
    setSaving(false);
    if (saved) onClose();
  };
  return (
    <ui.Dialog
      actions={
        <>
          <ui.Button onClick={onClose} variant="subtle">
            Cancel
          </ui.Button>
          <ui.Button
            disabled={!name.trim()}
            loading={saving}
            onClick={() => void save()}
            variant="prominent"
          >
            {lane ? "Save" : "Add lane"}
          </ui.Button>
        </>
      }
      dismissOnOutsideClick={false}
      onOpenChange={(open) => open || onClose()}
      open
      size="compact"
      title={lane ? "Edit lane" : "Add lane"}
    >
      <form
        className="cht cht-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim() && !saving) void save();
        }}
      >
        <ui.Input
          aria-label="Name"
          maxLength={80}
          onValueChange={setName}
          placeholder="Name"
          value={name}
        />
        <MenuTitle>Type</MenuTitle>
        <div className="cht-types" role="radiogroup">
          {LANE_TYPES.map((each) => (
            <label key={each}>
              <input
                checked={each === type}
                name="cht-lane-type"
                onChange={() => setType(each)}
                type="radio"
              />
              <LaneMark type={each} />
              {LANE_TYPE_NAME[each]}
            </label>
          ))}
        </div>
        <p className="cht-hint">
          The type sets the lane's icon and whether its tasks count as finished.
        </p>
      </form>
    </ui.Dialog>
  );
}

function DeleteLane({ lane, onClose }: { lane: Lane; onClose(): void }) {
  const { board, state, ui } = usePage();
  const { attempt } = useChanges();
  const others = state.lanes.lanes.filter(({ id }) => id !== lane.id);
  const [to, setTo] = React.useState(
    (others.find(({ type }) => type === lane.type) ?? others[0])?.id ?? "",
  );
  const [pending, setPending] = React.useState(false);
  const remove = async () => {
    setPending(true);
    const done = await attempt(() =>
      board.editLanes({ remove: lane.id, tasksTo: to }),
    );
    setPending(false);
    if (done) onClose();
  };
  return (
    <ui.AlertDialog
      actions={
        <>
          <ui.Button disabled={pending} onClick={onClose} variant="subtle">
            Cancel
          </ui.Button>
          <ui.Button
            loading={pending}
            onClick={() => void remove()}
            variant="destructive"
          >
            Delete
          </ui.Button>
        </>
      }
      description="Its tasks move to another lane."
      onOpenChange={(open) => open || onClose()}
      open
      pending={pending}
      title={`Delete ${lane.name}?`}
    >
      <ui.Select
        label="Move its tasks to"
        onValueChange={setTo}
        options={others.map(({ id, name }) => ({ value: id, label: name }))}
        value={to}
        variant="field"
      />
    </ui.AlertDialog>
  );
}

export function LaneDialogs({
  dialog,
  onClose,
}: {
  dialog: LaneDialog | undefined;
  onClose(): void;
}) {
  if (!dialog) return null;
  if (dialog.kind === "add") return <EditLane onClose={onClose} />;
  return dialog.kind === "edit" ? (
    <EditLane lane={dialog.lane} onClose={onClose} />
  ) : (
    <DeleteLane lane={dialog.lane} onClose={onClose} />
  );
}

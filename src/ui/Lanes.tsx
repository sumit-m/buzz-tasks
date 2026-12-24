/** A lane's heading and what those who may do with it. */
import * as React from "react";
import { LANE_TYPES, type Lane, type LaneType } from "../settings.ts";
import { Icon, LANE_TYPE_NAME, LaneMark } from "./icons.tsx";
import { Hint, useChanges, usePage } from "./page.tsx";
import { Menu, MenuItem, MenuLine, MenuTitle } from "./popover.tsx";

export type LaneDialog =
  | Readonly<{ kind: "add" }>
  | Readonly<{ kind: "edit" | "delete"; lane: Lane }>;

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
  const { board, state } = usePage();
  const { attempt } = useChanges();
  const { lanes } = state.lanes;
  const at = lanes.findIndex(({ id }) => id === lane.id);
  // A lane goes in front of another, or last when none is named.
  const move = (before: Lane | undefined) =>
    void attempt(() =>
      board.editLanes({
        move: lane.id,
        ...(before ? { before: before.id } : {}),
      }),
    );
  const name = (
    <>
      <LaneMark size={18} type={lane.type} />
      <span className="cht-cut">{lane.name}</span>
      <span className="cht-count">{count}</span>
    </>
  );
  return (
    <header className="cht-lane-head">
      <h3>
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
      <span className="cht-space" />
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
      {board.can("changeLanes") ? (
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
          {at > 0 ? (
            <MenuItem icon="back" onSelect={() => move(lanes[at - 1])}>
              Move left
            </MenuItem>
          ) : null}
          {at < lanes.length - 1 ? (
            <MenuItem icon="forward" onSelect={() => move(lanes[at + 2])}>
              Move right
            </MenuItem>
          ) : null}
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

/** A folded lane, or its part of a swimlane: a press opens it again. */
export function LaneStrip({
  children,
  lane,
  onOpen,
  ...place
}: {
  children: React.ReactNode;
  lane: Lane;
  onOpen(): void;
  "data-cell"?: string;
  "data-over"?: true | undefined;
  "data-fold"?: string;
}) {
  return (
    <Hint text={`Expand lane: ${lane.name}`}>
      <button
        {...place}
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
          Type sets the lane icon and whether tasks count as finished.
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

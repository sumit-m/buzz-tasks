/** Above the tasks: which view, swimlanes, filters, search, display options,
 * permissions, New. */
import * as React from "react";
import { isFiltered, NO_FILTERS, toggled } from "../filters.ts";
import type { LaneType } from "../settings.ts";
import { SWIMLANES, type Swimlanes } from "../swimlanes.ts";
import {
  DUE_NAME,
  DuePeriods,
  KindChoices,
  LabelChoices,
  ModuleChoices,
  PeopleChoices,
  PriorityChoices,
} from "./choices.tsx";
import {
  Icon,
  type IconName,
  KIND_NAME,
  KindMark,
  LANE_TYPE_NAME,
  LaneMark,
  PRIORITY_NAME,
  PriorityBars,
  PriorityMark,
} from "./icons.tsx";
import { Hint, onEscape, useMembers, usePage, useWidth } from "./page.tsx";
import { Face, LabelDot } from "./parts.tsx";
import { Menu, MenuItem, MenuLine, MenuTitle } from "./popover.tsx";
import {
  CARD_FIELDS,
  type CardField,
  type Display,
  DONE_NAME,
  type Layout,
  useDisplay,
  useView,
} from "./view.ts";

const HIDEABLE: readonly LaneType[] = ["backlog", "canceled"];

const FIELD_NAME: Record<CardField, string> = {
  number: "ID",
  priority: "Priority",
  assignees: "Assigned to",
  start: "Start date",
  reviews: "Reviews",
  due: "Due date",
  checklist: "Checklist progress",
  labels: "Labels",
  module: "Module",
  files: "File count",
};
const SWIMLANES_NAME: Record<Swimlanes, string> = {
  none: "None",
  module: "Module",
  priority: "Priority",
  label: "Label",
};
const SWIMLANES_ICON: Record<Swimlanes, React.ReactNode> = {
  none: <Icon name="none" />,
  module: <Icon name="module" />,
  priority: <PriorityBars priority="high" />,
  label: <Icon name="tag" />,
};
const DENSITY_NAME: Record<Display["density"], string> = {
  comfortable: "Comfortable",
  compact: "Compact",
};

/** One display option's choices, in place of the menu that led to them. */
function OptionChoices({ option }: { option: Option }) {
  const [display, setDisplay] = useDisplay();
  const choices = <K extends "density" | "doneWindow">(
    key: K,
    names: Record<Display[K], string>,
  ) =>
    (Object.keys(names) as Display[K][]).map((value) => (
      <MenuItem
        checked={display[key] === value}
        key={value}
        onSelect={() => setDisplay({ [key]: value })}
      >
        {names[value]}
      </MenuItem>
    ));
  switch (option) {
    case "Show on cards":
      return CARD_FIELDS.map((field) => (
        <MenuItem
          checked={!display.hiddenFields.includes(field)}
          keepOpen
          key={field}
          onSelect={() =>
            setDisplay({ hiddenFields: toggled(display.hiddenFields, field) })
          }
        >
          {FIELD_NAME[field]}
        </MenuItem>
      ));
    case "Density":
      return choices("density", DENSITY_NAME);
    case "Done lanes show":
      return choices("doneWindow", DONE_NAME);
  }
}
const OPTIONS = ["Show on cards", "Density", "Done lanes show"] as const;
type Option = (typeof OPTIONS)[number];

function DisplayOptions({ onArchived }: { onArchived(): void }) {
  const { board } = usePage();
  const [display, setDisplay] = useDisplay();
  const [option, setOption] = React.useState<Option>();
  if (option)
    return (
      <>
        <MenuItem icon="back" keepOpen onSelect={() => setOption(undefined)}>
          {option}
        </MenuItem>
        <MenuLine />
        <OptionChoices option={option} />
      </>
    );
  return (
    <>
      <MenuTitle>Show lanes</MenuTitle>
      {HIDEABLE.map((type) => (
        <MenuItem
          checked={!display.hiddenLanes.includes(type)}
          keepOpen
          key={type}
          onSelect={() =>
            setDisplay({ hiddenLanes: toggled(display.hiddenLanes, type) })
          }
        >
          <LaneMark type={type} />
          {LANE_TYPE_NAME[type]}
        </MenuItem>
      ))}
      <MenuLine />
      {OPTIONS.map((name) => (
        <MenuItem key={name} more onSelect={() => setOption(name)}>
          {name}
        </MenuItem>
      ))}
      <MenuLine />
      <MenuItem icon="archive" onSelect={onArchived}>
        {board.can("deleteTasks") ? "Archived / Deleted" : "Archived"}
      </MenuItem>
    </>
  );
}

export function Toolbar({
  onArchived,
  onNew,
  onPermissions,
  wide,
}: {
  onArchived(): void;
  onNew(): void;
  onPermissions(): void;
  wide: boolean;
}) {
  const { board, channel } = usePage();
  const [{ filters, search }, setView] = useView(channel);
  const [display, setDisplay] = useDisplay();
  const { overview } = display;
  const shown = overview ? "overview" : wide ? display.layout : "list";
  /** They slide on a press of their button, not when the page shows again. */
  const [pressed, setPressed] = React.useState(false);
  const tool = (
    name: IconName,
    label: string,
    pressed: boolean | undefined,
    onClick: () => void,
  ) => (
    <Hint below text={label}>
      <button
        aria-label={label}
        aria-pressed={pressed}
        className="cht-tool"
        onClick={onClick}
        type="button"
      >
        <Icon name={name} />
      </button>
    </Hint>
  );
  /** One of several, of which one is always on. */
  const choice = (
    icon: React.ReactNode,
    label: string,
    on: boolean,
    change: Partial<Display>,
  ) => (
    <Hint below key={label} text={label}>
      <button
        aria-label={label}
        aria-pressed={on}
        onClick={() => setDisplay(change)}
        type="button"
      >
        {icon}
      </button>
    </Hint>
  );
  const view = (
    name: Layout | "overview",
    label: string,
    change: Partial<Display>,
  ) => choice(<Icon name={name} />, label, shown === name, change);
  return (
    <div className="cht-head">
      <span className="cht-layouts">
        {view("overview", "Overview", { overview: true })}
        {wide
          ? view("kanban", "Kanban", { layout: "kanban", overview: false })
          : null}
        {view("list", "List", {
          // Kanban is still what it is with room for it.
          ...(wide ? { layout: "list" } : {}),
          overview: false,
        })}
      </span>
      {shown === "kanban" ? (
        <span className="cht-layouts">
          {SWIMLANES.map((by) =>
            choice(
              SWIMLANES_ICON[by],
              `Swimlanes - ${SWIMLANES_NAME[by]}`,
              display.swimlanes === by,
              { swimlanes: by },
            ),
          )}
        </span>
      ) : null}
      {overview ? null : (
        <>
          <Hint below text={display.filters ? "Hide filters" : "Show filters"}>
            <button
              aria-expanded={display.filters}
              aria-label="Filters"
              aria-pressed={display.filters}
              className="cht-tool cht-filters-button"
              // Tasks left out by filters one can't see.
              data-on={(!display.filters && isFiltered(filters)) || undefined}
              onClick={() => {
                setPressed(true);
                setDisplay({ filters: !display.filters });
              }}
              type="button"
            >
              <Icon name="filter" />
            </button>
          </Hint>
          <Filters open={display.filters} slides={pressed} />
        </>
      )}
      <span className="cht-tools">
        {overview ? null : (
          <>
            {tool("search", "Search tasks", search !== undefined, () =>
              setView({ search: search === undefined ? "" : undefined }),
            )}
            <Menu
              className="cht-tool"
              hint
              label="Display options"
              trigger={<Icon name="display" />}
            >
              <DisplayOptions onArchived={onArchived} />
            </Menu>
          </>
        )}
        {board.can("changePermissions")
          ? tool("lock", "Permissions", undefined, onPermissions)
          : null}
        {board.can("addTasks") ? (
          <button
            aria-label="New task"
            className="cht-new"
            onClick={onNew}
            type="button"
          >
            <Icon name="plus" size={14} />
            <span>{wide ? "New task" : "New"}</span>
          </button>
        ) : null}
      </span>
    </div>
  );
}

/** Narrower, the filters show icons in place of their names. */
const NAMES_WIDTH = 368;

function Filter({
  bare,
  children,
  chosen,
  icon,
  name,
  onClear,
}: {
  /** Shows no text. */
  bare: boolean;
  children: React.ReactNode;
  chosen: readonly { key: string; icon: React.ReactNode; text: string }[];
  /** In place of the name where there is little room. */
  icon: React.ReactNode;
  name: string;
  onClear(): void;
}) {
  const on = chosen.length > 0;
  return (
    <span className="cht-filter" data-on={on || undefined}>
      <Menu
        className="cht-pill"
        hint={bare}
        label={
          on ? `${name}: ${chosen.map(({ text }) => text).join(", ")}` : name
        }
        trigger={
          <>
            {on
              ? chosen.map(({ icon, key, text }) => (
                  <React.Fragment key={key}>
                    {icon}
                    <span className="cht-cut">{text}</span>
                  </React.Fragment>
                ))
              : null}
            {on ? null : (
              <>
                <span className="cht-filter-icon">{icon}</span>
                <span className="cht-cut">{name}</span>
                <Icon name="caret" size={14} />
              </>
            )}
          </>
        }
      >
        {children}
      </Menu>
      {on ? (
        <button
          aria-label={`Clear ${name}`}
          className="cht-clear"
          onClick={onClear}
          type="button"
        >
          <Icon name="x" size={14} />
        </button>
      ) : null}
    </span>
  );
}

export function Search() {
  const { channel } = usePage();
  const [view, setView] = useView(channel);
  if (view.search === undefined) return null;
  return (
    <div className="cht-row">
      <input
        aria-label="Search tasks"
        // biome-ignore lint/a11y/noAutofocus: it opens on the person's click
        autoFocus
        className="cht-input cht-search"
        onChange={(event) => setView({ search: event.target.value })}
        onKeyDown={onEscape(() => setView({ search: undefined }))}
        placeholder="Search tasks"
        value={view.search}
      />
    </div>
  );
}

/** Each shows what is chosen in it. */
function Filters({ open, slides }: { open: boolean; slides: boolean }) {
  const { channel, state, viewer } = usePage();
  const { person } = useMembers();
  const [{ filters }, setView] = useView(channel);
  const root = React.useRef<HTMLFieldSetElement>(null);
  const bare = useWidth(root) <= NAMES_WIDTH;
  const set = (change: Partial<typeof filters>) =>
    setView({ filters: { ...filters, ...change } });
  const named = <T extends { id: string; name: string }>(
    items: readonly T[],
    ids: readonly string[],
    icon: (item: T | undefined) => React.ReactNode,
    gone: string,
  ) =>
    ids.map((id) => {
      const item = items.find((other) => other.id === id);
      return { key: id, icon: icon(item), text: item?.name ?? gone };
    });
  return (
    <fieldset
      aria-label="Filters"
      className="cht-filters"
      data-bare={bare || undefined}
      data-closed={!open || undefined}
      data-slides={slides || undefined}
      ref={root}
    >
      <Filter
        bare={bare}
        chosen={filters.assignees.map((pubkey) => ({
          key: pubkey,
          icon: pubkey ? (
            <Face person={person(pubkey)} />
          ) : (
            <Icon name="user" size={14} />
          ),
          text: !pubkey
            ? "Unassigned"
            : pubkey === viewer
              ? "Me"
              : person(pubkey).name,
        }))}
        icon={<Icon name="user" />}
        name="Assigned to"
        onClear={() => set({ assignees: [] })}
      >
        <PeopleChoices
          filter
          onChange={(assignees) => set({ assignees })}
          value={filters.assignees}
        />
      </Filter>
      <Filter
        bare={bare}
        chosen={filters.kinds.map((kind) => ({
          key: kind,
          icon: <KindMark kind={kind} />,
          text: KIND_NAME[kind],
        }))}
        icon={<Icon name="type" />}
        name="Type"
        onClear={() => set({ kinds: [] })}
      >
        <KindChoices
          keepOpen
          onChoose={(kind) => set({ kinds: toggled(filters.kinds, kind) })}
          value={filters.kinds}
        />
      </Filter>
      <Filter
        bare={bare}
        chosen={filters.priorities.map((priority) => ({
          key: priority,
          icon: <PriorityMark priority={priority} />,
          text: PRIORITY_NAME[priority],
        }))}
        icon={<PriorityBars priority="high" />}
        name="Priority"
        onClear={() => set({ priorities: [] })}
      >
        <PriorityChoices
          keepOpen
          onChoose={(priority) =>
            set({ priorities: toggled(filters.priorities, priority) })
          }
          value={filters.priorities}
        />
      </Filter>
      <Filter
        bare={bare}
        chosen={named(
          state.labels,
          filters.labels,
          (label) =>
            label ? (
              <LabelDot color={label.color} />
            ) : (
              <Icon name="tag" size={14} />
            ),
          "Deleted label",
        )}
        icon={<Icon name="tag" />}
        name="Labels"
        onClear={() => set({ labels: [] })}
      >
        <LabelChoices
          onChange={(labels) => set({ labels })}
          picking
          value={filters.labels}
        />
      </Filter>
      <Filter
        bare={bare}
        chosen={named(
          state.modules,
          filters.modules,
          () => <Icon name="module" size={14} />,
          "Deleted module",
        )}
        icon={<Icon name="module" />}
        name="Module"
        onClear={() => set({ modules: [] })}
      >
        <ModuleChoices
          onChange={(modules) => set({ modules })}
          picking
          value={filters.modules}
        />
      </Filter>
      <Filter
        bare={bare}
        chosen={filters.dues.map((due) => ({
          key: due,
          icon: <Icon name="calendar" size={14} />,
          text: DUE_NAME[due],
        }))}
        icon={<Icon name="calendar" />}
        name="Due"
        onClear={() => set({ dues: [] })}
      >
        <DuePeriods onChange={(dues) => set({ dues })} value={filters.dues} />
      </Filter>
      {isFiltered(filters) ? (
        <button
          className="cht-plain cht-clear-all"
          onClick={() => setView({ filters: NO_FILTERS })}
          type="button"
        >
          Clear all
        </button>
      ) : null}
    </fieldset>
  );
}

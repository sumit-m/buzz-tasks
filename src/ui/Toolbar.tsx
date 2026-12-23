/** Above the tasks: filters, search, display options, permissions, New. */
import * as React from "react";
import { isFiltered, NO_FILTERS, toggled } from "../filters.ts";
import type { LaneType } from "../settings.ts";
import type { Swimlanes } from "../swimlanes.ts";
import {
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
import { onEscape, useMembers, usePage } from "./page.tsx";
import { Face, LabelDot } from "./parts.tsx";
import { Menu, MenuItem, MenuLine, MenuTitle } from "./popover.tsx";
import {
  CARD_FIELDS,
  type CardField,
  type Display,
  DONE_NAME,
  useDisplay,
  useView,
} from "./view.ts";

const HIDEABLE: readonly LaneType[] = ["backlog", "canceled"];

const FIELD_NAME: Record<CardField, string> = {
  number: "ID",
  priority: "Priority",
  assignees: "Assigned to",
  due: "Due date",
  labels: "Labels",
  module: "Module",
};
const SWIMLANES_NAME: Record<Swimlanes, string> = {
  none: "None",
  module: "Module",
  priority: "Priority",
  label: "Label",
};
const DENSITY_NAME: Record<Display["density"], string> = {
  comfortable: "Comfortable",
  compact: "Compact",
};

/** One display option's choices, in place of the menu that led to them. */
function OptionChoices({ option }: { option: Option }) {
  const [display, setDisplay] = useDisplay();
  const choices = <K extends "swimlanes" | "density" | "doneWindow">(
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
    case "Swimlanes":
      return choices("swimlanes", SWIMLANES_NAME);
    case "Density":
      return choices("density", DENSITY_NAME);
    case "Done lanes show":
      return choices("doneWindow", DONE_NAME);
  }
}
const OPTIONS = [
  "Show on cards",
  "Swimlanes",
  "Density",
  "Done lanes show",
] as const;
type Option = (typeof OPTIONS)[number];

function DisplayOptions({
  onArchived,
  wide,
}: {
  onArchived(): void;
  wide: boolean;
}) {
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
      <MenuTitle>Show tasks as</MenuTitle>
      <MenuItem
        checked={display.layout === "kanban"}
        icon="kanban"
        keepOpen
        onSelect={() => setDisplay({ layout: "kanban" })}
      >
        {wide ? "Kanban" : "Kanban, when wide enough"}
      </MenuItem>
      <MenuItem
        checked={display.layout === "list"}
        icon="list"
        keepOpen
        onSelect={() => setDisplay({ layout: "list" })}
      >
        List
      </MenuItem>
      <MenuLine />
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
        Archived tasks…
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
  const [view, setView] = useView(channel);
  const [display, setDisplay] = useDisplay();
  /** They slide on a press of their button, not when the page shows again. */
  const [pressed, setPressed] = React.useState(false);
  const tool = (
    name: IconName,
    label: string,
    pressed: boolean | undefined,
    onClick: () => void,
  ) => (
    <button
      aria-label={label}
      aria-pressed={pressed}
      className="cht-tool"
      onClick={onClick}
      title={label}
      type="button"
    >
      <Icon name={name} />
    </button>
  );
  return (
    <div className="cht-head">
      <button
        aria-expanded={display.filters}
        aria-label="Filters"
        aria-pressed={display.filters}
        className="cht-tool cht-filters-button"
        // Tasks left out by filters one can't see.
        data-on={(!display.filters && isFiltered(view.filters)) || undefined}
        onClick={() => {
          setPressed(true);
          setDisplay({ filters: !display.filters });
        }}
        title={display.filters ? "Hide filters" : "Show filters"}
        type="button"
      >
        <Icon name="filter" />
      </button>
      <Filters open={display.filters} slides={pressed} />
      <span className="cht-tools">
        {wide ? (
          <span className="cht-layouts">
            {(["kanban", "list"] as const).map((layout) => (
              <button
                aria-label={layout === "kanban" ? "Kanban" : "List"}
                aria-pressed={display.layout === layout}
                key={layout}
                onClick={() => setDisplay({ layout })}
                title={layout === "kanban" ? "Kanban" : "List"}
                type="button"
              >
                <Icon name={layout} />
              </button>
            ))}
          </span>
        ) : null}
        {tool("search", "Search tasks", view.search !== undefined, () =>
          setView({ search: view.search === undefined ? "" : undefined }),
        )}
        <Menu
          className="cht-tool"
          label="Display options"
          trigger={<Icon name="display" />}
        >
          <DisplayOptions onArchived={onArchived} wide={wide} />
        </Menu>
        {board.can("changePermissions")
          ? tool("lock", "Permissions", undefined, onPermissions)
          : null}
        {board.can("addTasks") ? (
          <button className="cht-new" onClick={onNew} type="button">
            <Icon name="plus" size={14} />
            {wide ? "New task" : "New"}
          </button>
        ) : null}
      </span>
    </div>
  );
}

function Filter({
  children,
  chosen,
  icon,
  name,
  onClear,
}: {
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
      data-closed={!open || undefined}
      data-slides={slides || undefined}
    >
      <Filter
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

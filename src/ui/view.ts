/** How a channel's tasks are shown: filters for as long as the app runs, the
 * display options on this device. */
import * as React from "react";
import { type Filters, NO_FILTERS } from "../filters.ts";
import { LANE_TYPES, type Lane, type LaneType } from "../settings.ts";
import { SWIMLANES, type Swimlanes } from "../swimlanes.ts";
import { PLUGIN_ID } from "../task.ts";

/** Kanban shows as the list where there is no room for it. */
export type Layout = "kanban" | "list";
/** Where the app shows the tab: in the centre or beside the conversation. */
export const PANES = ["main", "side"] as const;
export type Pane = (typeof PANES)[number];
export const CARD_FIELDS = [
  "number",
  "priority",
  "assignees",
  "start",
  "reviews",
  "due",
  "checklist",
  "labels",
  "module",
  "files",
] as const;
export type CardField = (typeof CARD_FIELDS)[number];
/** Days since they were finished that tasks stay in finished lanes. */
export const DONE_DAYS = { week: 7, month: 30, all: undefined } as const;
export type DoneWindow = keyof typeof DONE_DAYS;
export const DONE_NAME: Record<DoneWindow, string> = {
  week: "Last 7 days",
  month: "Last 30 days",
  all: "All tasks",
};
export const DENSITIES = ["comfortable", "compact"] as const;
export type Display = Readonly<{
  layout: Layout;
  /** The tasks in numbers, in place of that layout. */
  overview: boolean;
  hiddenLanes: readonly LaneType[];
  /** Those folded to a strip in Kanban, see `foldOf`. */
  foldedLanes: readonly string[];
  hiddenFields: readonly CardField[];
  swimlanes: Swimlanes;
  density: (typeof DENSITIES)[number];
  doneWindow: DoneWindow;
  /** Whether the filters are out, beside their button. */
  filters: boolean;
  pane: Pane;
}>;
/** A lane of one channel: channels start with the same lanes. */
export const foldOf = (channel: string, { id }: Lane) => `${channel}/${id}`;
export type View = Readonly<{
  filters: Filters;
  search: string | undefined;
}>;

const KEY = `${PLUGIN_ID}.display`;
const listeners = new Set<() => void>();
const views = new Map<string, View>();
const FRESH: View = {
  filters: NO_FILTERS,
  search: undefined,
};

const DEFAULTS: Display = {
  layout: "kanban",
  overview: false,
  hiddenLanes: [],
  foldedLanes: [],
  hiddenFields: [],
  swimlanes: "none",
  density: "comfortable",
  doneWindow: "month",
  filters: false,
  pane: "main",
};
function stored(): Display {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    const one = <K extends keyof Display>(
      key: K,
      values: readonly Display[K][],
    ) =>
      values.includes(kept[key]) ? (kept[key] as Display[K]) : DEFAULTS[key];
    const some = <T extends string>(key: keyof Display, values: readonly T[]) =>
      values.filter((value) => kept[key]?.includes?.(value));
    return {
      layout: one("layout", ["kanban", "list"]),
      overview: one("overview", [true, false]),
      hiddenLanes: some("hiddenLanes", LANE_TYPES),
      foldedLanes: Array.isArray(kept.foldedLanes)
        ? kept.foldedLanes.filter((lane: unknown) => typeof lane === "string")
        : DEFAULTS.foldedLanes,
      hiddenFields: some("hiddenFields", CARD_FIELDS),
      swimlanes: one("swimlanes", SWIMLANES),
      density: one("density", DENSITIES),
      doneWindow: one("doneWindow", Object.keys(DONE_DAYS) as DoneWindow[]),
      filters: one("filters", [true, false]),
      pane: one("pane", PANES),
    };
  } catch {
    return DEFAULTS;
  }
}
let display: Display | undefined;

const changed = () => {
  for (const listener of [...listeners]) listener();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const displayNow = () => {
  display ??= stored();
  return display;
};

export function setDisplay(change: Partial<Display>) {
  display = { ...displayNow(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(display));
  } catch {
    // Without storage it lasts until the app closes.
  }
  changed();
}

export const useDisplay = () =>
  [React.useSyncExternalStore(subscribe, displayNow), setDisplay] as const;

export function useView(channel: string) {
  const now = React.useSyncExternalStore(
    subscribe,
    () => views.get(channel) ?? FRESH,
  );
  const set = (change: Partial<View>) => {
    views.set(channel, { ...(views.get(channel) ?? FRESH), ...change });
    changed();
  };
  return [now, set] as const;
}

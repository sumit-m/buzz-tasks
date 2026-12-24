/** Tasks open in the centre, where lanes have room, or in the pane the person
 * last moved them to. The app has no setting for a tab's pane, so this
 * presses its own shortcut for moving one; without it the tab stays at the
 * side. */
import * as React from "react";
import { displayNow, type Pane, setDisplay } from "./view.ts";

const tabOn = (target: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="tab"]')].find((tab) =>
    tab.dataset.tabValue?.endsWith(`:${target}`),
  );
const paneOf = (tab: HTMLElement): Pane =>
  tab.closest("[data-main-workspace]") ? "main" : "side";

const moveTo = (pane: Pane, target: string) =>
  tabOn(target)?.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: pane === "main" ? "ArrowLeft" : "ArrowRight",
      altKey: true,
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    }),
  );

/** The panel that ends in the update being made, if one does. */
let ending: Readonly<{ target: string; pane: Pane }> | undefined;

export function useKeptPane(target: string) {
  React.useLayoutEffect(() => {
    const tab = tabOn(target);
    if (!tab) return;
    const pane = paneOf(tab);
    const kept = displayNow().pane;
    // A tab that changes panes starts its panel again in the same update.
    if (ending?.target === target && ending.pane !== pane) {
      if (pane !== kept) setDisplay({ pane });
    } else if (pane !== kept && tab.ariaSelected === "true") {
      // Before the next paint, so it is never seen in the other pane.
      queueMicrotask(() => moveTo(kept, target));
    }
    return () => {
      ending = { target, pane };
      queueMicrotask(() => {
        ending = undefined;
      });
    };
  }, [target]);
}

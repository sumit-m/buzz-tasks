/** Menus of our own triggers. They sit in the browser's top layer (the
 * `popover` attribute), so nothing clips them, in a dialog neither. */
import * as React from "react";
import { Icon, type IconName } from "./icons.tsx";
import { Hint, isComposing } from "./page.tsx";

type Point = Readonly<{ x: number; y: number }>;
type Align = "start" | "end";
const GAP = 4;
const EDGE = 8;

function Popup({
  align = "start",
  anchor,
  children,
  label,
  onClose,
}: {
  /** Which edge of the trigger it lines up with. */
  align?: Align | undefined;
  /** The trigger, or where a context menu was asked for. */
  anchor: HTMLElement | Point;
  children: React.ReactNode;
  label: string;
  onClose(refocus: boolean): void;
}) {
  const popup = React.useRef<HTMLDivElement>(null);
  const close = React.useRef(onClose);
  close.current = onClose;
  React.useLayoutEffect(() => {
    const element = popup.current;
    if (!element) return;
    element.showPopover();
    const place = () => {
      const box =
        anchor instanceof HTMLElement
          ? anchor.getBoundingClientRect()
          : {
              left: anchor.x,
              right: anchor.x,
              top: anchor.y,
              bottom: anchor.y,
            };
      const { offsetHeight: height, offsetWidth: width } = element;
      const below = box.bottom + GAP;
      const above = box.top - GAP - height;
      const fits = below + height <= innerHeight - EDGE || above < EDGE;
      const top = Math.min(fits ? below : above, innerHeight - EDGE - height);
      const start = align === "end" ? box.right - width : box.left;
      const left = Math.min(start, innerWidth - EDGE - width);
      element.style.top = `${Math.max(EDGE, top)}px`;
      element.style.left = `${Math.max(EDGE, left)}px`;
    };
    place();
    const resized = new ResizeObserver(place);
    resized.observe(element);
    const focus = () =>
      (
        element.querySelector<HTMLElement>(
          "input, [role^=menuitem], [data-day][tabindex='0']",
        ) ?? element
      ).focus({ preventScroll: true });
    focus();
    // A choice can take away the row it was made on, and focus with it.
    const kept = new MutationObserver(() => {
      if (document.activeElement === document.body) focus();
    });
    kept.observe(element, { childList: true, subtree: true });
    const escaped = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // The dialog around it, if any, stays open.
      event.stopPropagation();
      if (isComposing(event)) return;
      event.preventDefault();
      close.current(true);
    };
    const outside = ({ target }: Event) => {
      if (!(target instanceof Node) || element.contains(target)) return;
      if (anchor instanceof HTMLElement && anchor.contains(target)) return;
      close.current(false);
    };
    const scrolled = (event: Event) => {
      if (!(anchor instanceof HTMLElement)) return outside(event);
      place();
    };
    document.addEventListener("keydown", escaped, true);
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("scroll", scrolled, true);
    window.addEventListener("resize", place);
    return () => {
      kept.disconnect();
      resized.disconnect();
      document.removeEventListener("keydown", escaped, true);
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("scroll", scrolled, true);
      window.removeEventListener("resize", place);
    };
  }, [align, anchor]);

  const keys = (event: React.KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step || isComposing(event.nativeEvent)) return;
    // They change the time.
    if ((event.target as HTMLInputElement).type === "time") return;
    const items = [
      ...event.currentTarget.querySelectorAll<HTMLElement>(
        "input:not([type=date], [type=time]), [role^=menuitem]",
      ),
    ];
    const at = items.indexOf(document.activeElement as HTMLElement);
    items[(at + step + items.length) % items.length]?.focus();
    event.preventDefault();
  };
  return (
    <div
      aria-label={label}
      className="cht-menu"
      data-context={anchor instanceof HTMLElement ? undefined : ""}
      onKeyDown={keys}
      popover="manual"
      ref={popup}
      role="menu"
      tabIndex={-1}
    >
      {children}
    </div>
  );
}

const CloseMenu = React.createContext(() => {});
export const useCloseMenu = () => React.useContext(CloseMenu);

export function Menu({
  align,
  children,
  className,
  disabled,
  hint = false,
  label,
  trigger,
}: {
  align?: Align;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  /** Shows its name below it on hover. */
  hint?: boolean;
  /** Names the menu and its button. */
  label: string;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const button = React.useRef<HTMLButtonElement>(null);
  const close = React.useCallback((refocus = true) => {
    setOpen(false);
    if (refocus) button.current?.focus({ preventScroll: true });
  }, []);
  const opener = (
    <button
      aria-expanded={open}
      aria-haspopup="menu"
      aria-label={label}
      className={className}
      disabled={disabled}
      onClick={() => setOpen(!open)}
      ref={button}
      type="button"
    >
      {trigger}
    </button>
  );
  return (
    <>
      {hint ? (
        <Hint below text={label}>
          {opener}
        </Hint>
      ) : (
        opener
      )}
      {open && button.current ? (
        <CloseMenu.Provider value={close}>
          <Popup
            align={align}
            anchor={button.current}
            label={label}
            onClose={close}
          >
            {children}
          </Popup>
        </CloseMenu.Provider>
      ) : null}
    </>
  );
}

/** A right click's menu; `at` is where, until `onClose`. */
export function ContextMenu({
  at,
  children,
  label,
  onClose,
}: {
  at: Point;
  children: React.ReactNode;
  label: string;
  onClose(): void;
}) {
  return (
    <CloseMenu.Provider value={onClose}>
      <Popup anchor={at} label={label} onClose={onClose}>
        {children}
      </Popup>
    </CloseMenu.Provider>
  );
}

export function MenuItem({
  checked,
  children,
  icon,
  keepOpen,
  more,
  onSelect,
  tone,
  trailing,
}: {
  /** Set for a choice, whether it is the current one. */
  checked?: boolean;
  children: React.ReactNode;
  icon?: IconName;
  keepOpen?: boolean;
  /** Leads to more choices in the same menu. */
  more?: boolean;
  onSelect(): void;
  tone?: "danger" | undefined;
  /** A button of its own at the end of the row. */
  trailing?: React.ReactNode;
}) {
  const close = useCloseMenu();
  return (
    <div className="cht-item" data-tone={tone}>
      <button
        {...(checked === undefined ? {} : { "aria-checked": checked })}
        onClick={() => {
          if (!keepOpen && !more) close();
          onSelect();
        }}
        role={checked === undefined ? "menuitem" : "menuitemcheckbox"}
        type="button"
      >
        {icon ? <Icon name={icon} /> : null}
        {children}
        {more ? <span className="cht-more">›</span> : null}
        {checked ? (
          <span className="cht-more">
            <Icon name="check" />
          </span>
        ) : null}
      </button>
      {trailing}
    </div>
  );
}

export const MenuLine = () => <hr className="cht-rule" />;
export const MenuTitle = ({ children }: { children: React.ReactNode }) => (
  <div className="cht-caption">{children}</div>
);

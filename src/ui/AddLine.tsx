/** Something to do, typed on the page: the viewer's own, in the channel they
 * pick. */
import * as React from "react";
import {
  ChannelName,
  useChannels,
  useHomeChanges,
  useHomePage,
} from "./homeParts.tsx";
import { setHomeView, useHomeView } from "./homes.ts";
import { Icon } from "./icons.tsx";
import { isEnter, onEscape } from "./page.tsx";
import { Menu, MenuItem } from "./popover.tsx";

/** The channels one may add to, by name with Solo chats last, and the one last
 * added to. */
export function useTargets(): Readonly<{
  all: readonly string[];
  chosen: string | undefined;
}> {
  const { state } = useHomePage();
  const about = useChannels();
  const { into } = useHomeView();
  const all = [...state.channels.values()]
    .filter(({ can, joined }) => joined && can("addTasks"))
    .map(({ id }) => id)
    .sort(
      (a, b) =>
        Number(about(a).solo) - Number(about(b).solo) ||
        about(a).name.localeCompare(about(b).name),
    );
  const count = (channel: string) =>
    state.tasks.filter((one) => one.channel === channel).length;
  const busiest = [...all].sort((a, b) => count(b) - count(a))[0];
  return { all, chosen: into && all.includes(into) ? into : busiest };
}

export function ChannelMenu({
  align = "end",
  className = "cht-hpill",
  value,
}: {
  align?: "start" | "end";
  className?: string;
  value: string;
}) {
  const { all } = useTargets();
  return (
    <Menu
      align={align}
      className={className}
      label="Channel"
      trigger={
        <>
          <ChannelName id={value} size={14} />
          <Icon name="caret" size={12} />
        </>
      }
    >
      {all.map((id) => (
        <MenuItem
          checked={id === value}
          key={id}
          onSelect={() => setHomeView({ into: id })}
        >
          <ChannelName id={id} size={14} />
        </MenuItem>
      ))}
    </Menu>
  );
}

export function AddLine() {
  const { home, ui, viewer } = useHomePage();
  const { attempt } = useHomeChanges();
  const name = useChannels();
  const { chosen } = useTargets();
  const [title, setTitle] = React.useState("");
  const field = React.useRef<HTMLInputElement>(null);
  if (!chosen)
    return <p className="cht-hnone">Join a channel to add tasks to it.</p>;
  const add = async () => {
    const text = title.trim();
    if (!text) return;
    setTitle("");
    const added = await attempt(async () => {
      const { number } = await home.add(chosen, {
        title: text,
        assignees: [viewer],
      });
      ui.toast({ message: `#${number} added to ${name(chosen).name}.` });
    });
    if (!added) setTitle((typed) => typed || text);
  };
  return (
    <div className="cht-hrow cht-hadd">
      <button
        aria-label="Add"
        className="cht-hplus"
        onClick={() => (title.trim() ? void add() : field.current?.focus())}
        type="button"
      >
        <Icon name="plus" size={18} />
      </button>
      <input
        aria-label="Add something to do"
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (isEnter(event)) void add();
          onEscape(() => {
            setTitle("");
            field.current?.blur();
          })(event);
        }}
        placeholder="Add something to do"
        ref={field}
        value={title}
      />
      <ChannelMenu value={chosen} />
    </div>
  );
}

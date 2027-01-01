/** The same tasks as rows, by when they are due or by channel. */
import * as React from "react";
import { GROUP_NAME, GROUPS, type GroupName, groupOf } from "../agenda.ts";
import { dayLabel } from "../dates.ts";
import type { HomeTask } from "../home.ts";
import {
  ChannelButton,
  ChannelName,
  FamilyOf,
  OpenTitle,
  RED,
  useChannels,
  useHomePage,
  useOpener,
  useWait,
} from "./homeParts.tsx";
import { useHomeView } from "./homes.ts";
import {
  Icon,
  type IconName,
  KindTile,
  LaneMark,
  PriorityMark,
} from "./icons.tsx";
import { Face, RepeatMark } from "./parts.tsx";

const ICON: Partial<Record<GroupName, IconName>> = {
  waiting: "hourglass",
  late: "alert",
  today: "calendar",
  week: "calendar",
};
const LANE = {
  doing: "doing",
  todo: "todo",
  backlog: "backlog",
  done: "done",
} as const;

export function HomeList() {
  const { agenda, openPage } = useHomePage();
  const { by } = useHomeView();
  const about = useChannels();
  if (by === "date")
    return (
      <div className="cht-list">
        {GROUPS.filter((name) => agenda[name].length).map((name) => (
          <section aria-label={GROUP_NAME[name]} key={name}>
            <Head count={agenda[name].length} red={RED.has(name)}>
              {ICON[name] ? (
                <Icon name={ICON[name]} />
              ) : (
                <LaneMark type={LANE[name as keyof typeof LANE]} />
              )}
              <span className="cht-cut">{GROUP_NAME[name]}</span>
            </Head>
            {agenda[name].map((one) => (
              <Row key={one.task.id} one={one} />
            ))}
          </section>
        ))}
      </div>
    );
  const all = GROUPS.filter((name) => name !== "done").flatMap(
    (name) => agenda[name],
  );
  const channels = [...new Set(all.map(({ channel }) => channel))].sort(
    (a, b) => about(a).name.localeCompare(about(b).name),
  );
  return (
    <div className="cht-list">
      {channels.map((id) => {
        const its = all.filter(({ channel }) => channel === id);
        return (
          <section aria-label={about(id).name} key={id}>
            <Head count={its.length}>
              <ChannelButton
                className="cht-hpill"
                hint={(name) => `All tasks in ${name}`}
                id={id}
                onClick={() => openPage({ channel: id })}
              />
            </Head>
            {its.map((one) => (
              <Row key={one.task.id} one={one} />
            ))}
          </section>
        );
      })}
    </div>
  );
}

const Head = ({
  children,
  count,
  red = false,
}: {
  children: React.ReactNode;
  count: number;
  red?: boolean;
}) => (
  <header className="cht-lane-head">
    <h3>
      <span className="cht-lane-name" data-tone={red ? "red" : undefined}>
        {children}
        <span className="cht-count">{count}</span>
      </span>
    </h3>
  </header>
);

function Row({ one }: { one: HomeTask }) {
  const { person, today, viewer } = useHomePage();
  const { by } = useHomeView();
  const wait = useWait(one);
  const { assignees, due, kind, number, priority } = one.task;
  const group = groupOf(one, viewer, today);
  return (
    <div
      {...useOpener(one)}
      className="cht-task-row"
      data-done={group === "done" || undefined}
      data-waiting={group === "waiting" || undefined}
    >
      <span className="cht-id">
        <KindTile kind={kind} />
        {number ? `#${number}` : null}
        <PriorityMark priority={priority} size={12} />
        <RepeatMark task={one.task} />
      </span>
      <span className="cht-title cht-htitle">
        <OpenTitle one={one} />
        <FamilyOf one={one} />
      </span>
      {wait ? (
        <span className="cht-waits-line">
          <Icon name="hourglass" size={14} />
          <span className="cht-cut">{wait.text}</span>
        </span>
      ) : null}
      {due && group !== "done" ? (
        <span className="cht-chips">
          <span className="cht-chip" data-late={due <= today || undefined}>
            <Icon name="calendar" size={12} />
            {dayLabel(due, today)}
          </span>
        </span>
      ) : null}
      {by === "date" ? (
        <span className="cht-hchannel">
          <ChannelName id={one.channel} size={14} />
        </span>
      ) : null}
      <span className="cht-faces">
        {assignees.slice(0, 3).map((pubkey) => (
          <Face hint key={pubkey} person={person(pubkey)} />
        ))}
      </span>
    </div>
  );
}

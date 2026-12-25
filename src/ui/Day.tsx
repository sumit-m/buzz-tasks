/** The day: what waits, what is late, what is due and what comes after. */
import * as React from "react";
import {
  GROUP_NAME,
  GROUPS,
  monthName,
  summaryOf,
  weekday,
} from "../agenda.ts";
import type { HomeTask } from "../home.ts";
import { AddLine } from "./AddLine.tsx";
import {
  ChannelPill,
  Holders,
  RED,
  Ring,
  TitleLine,
  useHomePage,
  useOpener,
  useWait,
  When,
} from "./homeParts.tsx";
import { KindTile } from "./icons.tsx";

export function Day() {
  const { agenda, person, today } = useHomePage();
  return (
    <div className="cht-day">
      <header>
        <span aria-hidden="true">{Number(today.slice(8))}</span>
        <div>
          <h2>
            {weekday(today)}, {monthName(today)}
          </h2>
          <p>{summaryOf(agenda, today, (pubkey) => person(pubkey).agent)}</p>
        </div>
      </header>
      <section className="cht-hgroup">
        <h3>New</h3>
        <AddLine />
      </section>
      {GROUPS.filter((name) => name !== "backlog" && agenda[name].length).map(
        (name) => (
          <section className="cht-hgroup" key={name}>
            <h3 data-tone={RED.has(name) ? "red" : name}>{GROUP_NAME[name]}</h3>
            <div>
              {agenda[name].map((one) => (
                <Row key={one.task.id} one={one} />
              ))}
            </div>
          </section>
        ),
      )}
    </div>
  );
}

function Row({ one }: { one: HomeTask }) {
  const wait = useWait(one);
  return (
    <div
      {...useOpener(one)}
      className="cht-hrow"
      data-done={one.lane === "done" || undefined}
    >
      <Ring one={one} />
      <KindTile kind={one.task.kind} />
      <span className="cht-hwhat">
        <TitleLine one={one} />
        {wait ? (
          <small className="cht-cut" data-mine={wait.mine || undefined}>
            {wait.text}
          </small>
        ) : null}
      </span>
      <Holders one={one} />
      <When one={one} />
      <ChannelPill id={one.channel} />
    </div>
  );
}

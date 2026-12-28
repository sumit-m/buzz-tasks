/** A Buzz link of a task as the short card chats have below a message, drawn
 * by whichever plugin draws it there. */
import * as React from "react";
import { cardFor, type LinkCards, type Renderer } from "../linkCards.ts";
import { usePage } from "./page.tsx";

/** For an app that has none to give. */
const NO_CARDS: LinkCards = {
  snapshot: () => NONE,
  subscribe: () => () => {},
};
const NONE: readonly Renderer[] = [];

/** Another plugin's card may fail; the link has to stay. */
class Guard extends React.Component<
  Readonly<{ children: React.ReactNode; instead: React.ReactNode }>,
  Readonly<{ failed: boolean }>
> {
  override state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  override render() {
    return this.state.failed ? this.props.instead : this.props.children;
  }
}

type LinkProps = Readonly<{
  /** Shown where the link has no card, or its card has nothing to show. */
  instead: React.ReactNode;
  url: string;
}>;

function Card({ card, instead, url }: LinkProps & { card: Renderer }) {
  const { conversation, openBeside, session } = usePage();
  const { Markdown } = conversation.ui;
  const link = React.useRef<HTMLSpanElement>(null);
  const [empty, setEmpty] = React.useState(false);
  const report = React.useCallback(
    (content: string) => setEmpty(content === "empty"),
    [],
  );
  if (empty) return instead;
  const open = () => {
    const shown = link.current?.querySelector("a");
    shown?.click();
    return !!shown;
  };
  const { component: Drawn } = card;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: only widens what the card's own buttons do
    // biome-ignore lint/a11y/useKeyWithClickEvents: as above
    <div
      className="cht-link-card"
      onClick={({ target }) => {
        if (target instanceof Element && !target.closest("a, button")) open();
      }}
    >
      <Drawn
        messageId=""
        open={open}
        opener={{
          canOpen: () => true,
          open: (target) => openBeside(target) || open(),
        }}
        report={report}
        size="small"
        url={url}
      />
      {/* Only the app's own link knows where every address leads. */}
      <span hidden ref={link}>
        <Markdown content={`<${url}>`} session={session} />
      </span>
    </div>
  );
}

export function LinkCard({ instead, url }: LinkProps) {
  const { linkPreviews = NO_CARDS } = usePage().conversation;
  const card = cardFor(
    url,
    React.useSyncExternalStore(linkPreviews.subscribe, linkPreviews.snapshot),
  );
  return card ? (
    <Guard instead={instead} key={`${card.key} ${card.revision} ${url}`}>
      <Card card={card} instead={instead} url={url} />
    </Guard>
  ) : (
    instead
  );
}

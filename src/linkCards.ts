/** The cards the app's plugins draw for links in chats, and which of them a
 * Buzz link gets. */
import type { ComponentType } from "react";

export type Renderer = Readonly<{
  key: string;
  pluginId: string;
  revision: string;
  matches(url: string): boolean;
  order?: number | ((url: string) => number) | undefined;
  status?: (() => string) | undefined;
  sizes?:
    | ((url: string) => { small?: true; large?: object } | undefined)
    | undefined;
  component: ComponentType<{
    url: string;
    messageId: string;
    size: "small";
    open(): boolean;
    opener: Readonly<{
      canOpen(target: string): boolean;
      open(target: string): boolean;
    }>;
    report(content: string): void;
  }>;
}>;
export type LinkCards = Readonly<{
  snapshot(): readonly Renderer[];
  subscribe(listener: () => void): () => void;
}>;

/** Undefined where the plugin's own code fails, as in the app. */
const attempt = <T>(ask: () => T): T | undefined => {
  try {
    return ask();
  } catch {
    return undefined;
  }
};

/** Who draws `url`, by the app's rules: the lowest order, and a link to a
 * plugin's page only by that plugin. None if it isn't a Buzz link, or its card
 * comes only large. */
export function cardFor(
  url: string,
  renderers: readonly Renderer[],
): Renderer | undefined {
  if (!url.startsWith("buzz://") || !URL.canParse(url)) return undefined;
  const { hostname, searchParams } = new URL(url);
  const plugin = hostname === "plugin" ? searchParams.get("id") : undefined;
  const orderOf = ({ order = 0 }: Renderer) =>
    (typeof order === "number" ? order : attempt(() => order(url))) ?? 0;
  const [first] = renderers
    .filter(
      (renderer) =>
        (plugin === undefined || renderer.pluginId === plugin) &&
        attempt(() => renderer.matches(url)),
    )
    .sort((a, b) => orderOf(a) - orderOf(b) || (a.key < b.key ? -1 : 1));
  if (!first || (first.status && attempt(first.status) !== "ready"))
    return undefined;
  const sizes = attempt(() => first.sizes?.(url));
  return sizes?.large && !sizes.small ? undefined : first;
}

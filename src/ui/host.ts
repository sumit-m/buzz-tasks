/** The app's own controls and services the pages use, as the plugin API gives
 * them (a preview, so written down here). */
import type { ComponentType, ReactElement, ReactNode, RefObject } from "react";
import type { Session } from "../host.ts";
import type { LinkCards } from "../linkCards.ts";

type Tone = "info" | "success" | "error";
export type HostUi = Readonly<{
  Button: ComponentType<{
    children?: ReactNode;
    variant?: "prominent" | "subtle" | "ghost" | "destructive";
    size?: "xs" | "sm" | "md";
    loading?: boolean;
    disabled?: boolean;
    type?: "button" | "submit";
    form?: string;
    onClick?: () => void;
  }>;
  IconButton: ComponentType<{
    icon: ReactElement;
    "aria-label": string;
    size?: "xs" | "sm" | "md";
    onClick?: () => void;
    disabled?: boolean;
    "aria-pressed"?: boolean;
    /** Shown on hover. */
    title?: string;
  }>;
  Tooltip: ComponentType<{
    children: ReactNode;
    content: ReactNode;
    side?: "top" | "right" | "bottom";
  }>;
  Switch: ComponentType<{
    label: string;
    checked: boolean;
    onCheckedChange(checked: boolean): void;
  }>;
  Checkbox: ComponentType<{
    label: ReactNode;
    checked: boolean;
    onCheckedChange(checked: boolean): void;
  }>;
  Input: ComponentType<{
    "aria-label": string;
    value: string;
    onValueChange(value: string): void;
    placeholder?: string;
    maxLength?: number;
  }>;
  Select: ComponentType<{
    label: string;
    value: string;
    onValueChange(value: string): void;
    options: readonly { value: string; label: string }[];
    variant?: "field" | "preference" | "compact";
  }>;
  Tabs: ComponentType<{
    items: readonly { value: string; label: string }[];
    value: string;
    onValueChange(value: string): void;
    label: string;
    variant?: "capsule";
  }>;
  Dialog: ComponentType<{
    open: boolean;
    onOpenChange(open: boolean): void;
    title: ReactNode;
    description?: ReactNode;
    children?: ReactNode;
    actions?: ReactNode;
    size?: "compact" | "default";
    /** False for one that holds something typed or chosen. */
    dismissOnOutsideClick?: boolean;
  }>;
  AlertDialog: ComponentType<{
    open: boolean;
    onOpenChange(open: boolean): void;
    title: ReactNode;
    description: ReactNode;
    children?: ReactNode;
    actions: ReactNode;
    pending?: boolean;
  }>;
  /** On newer hosts, as the app's own pages have in the sidebar. */
  CountBadge?: ComponentType<{ count: number; label: string }>;
  EmptyState: ComponentType<{
    title: string;
    description?: ReactNode;
    icon?: ReactNode;
    action?: ReactNode;
    frame?: "card" | "none";
  }>;
  toast(options: {
    message: string;
    tone?: Tone;
    action?: { label: string; onClick(): void };
    /** In milliseconds; the app's own is 4 s, 8 s with an action. */
    duration?: number;
  }): unknown;
}>;

export type Profile = Readonly<{
  name: string;
  picture?: string;
  isAgent?: true;
  /** An agent's owner. */
  ownerPubkey?: string;
}>;
export type Channel = Readonly<{
  id: string;
  name: string;
  channelType?: string;
  visibility?: "public" | "private";
  archived?: true;
}>;
/** What the pages use of the session beyond the records. */
export type PageSession = Session &
  Readonly<{
    /** The person in this community, which the app saves widths under. */
    scope: string;
    profiles: Readonly<{
      snapshot(): ReadonlyMap<string, Profile>;
      subscribe(listener: () => void, ids?: readonly string[]): () => void;
      ensure(ids: readonly string[]): Promise<void>;
    }>;
    names?: Readonly<{
      snapshot(): number;
      subscribe(listener: () => void): () => void;
      resolve(pubkey: string, fallback?: string): string | undefined;
    }>;
    media(url: string, size?: string, channel?: string): string | undefined;
    channels: Readonly<{
      subscribeList(listener: () => void): () => void;
      list(): Readonly<{ channels?: readonly Channel[] }>;
      get?(channel: string): Channel | undefined;
    }>;
    /** Absent where the viewer can't upload. Not in the plugin guide. */
    attachments?: Readonly<{
      upload(
        file: File,
        channel: string,
        signal: AbortSignal,
        progress: (sent: number, total: number) => void,
      ): Promise<
        Readonly<{
          url: string;
          type: string;
          size: number;
          sha256: string;
          dim?: string;
        }>
      >;
    }>;
    messages?: Readonly<{
      send(
        channel: string,
        content: string,
        mentions?: readonly string[],
      ): string;
      reply(
        channel: string,
        root: string,
        content: string,
        mentions?: readonly string[],
      ): string;
    }>;
  }>;

/** A width the person can drag, kept by the app under `name`. */
export type UseSplit = (
  scope: string | undefined,
  name: string,
  defaultWidth: number,
  min: number,
) => Readonly<{ ref: RefObject<HTMLDivElement | null>; handle: ReactNode }>;
export type Relay = Readonly<{
  snapshot(): Readonly<{ status: string; session: PageSession }>;
  subscribe(listener: () => void): () => void;
}>;
/** The app's conversations. */
export type Conversation = Readonly<{
  linkPreviews?: LinkCards;
  ui: Readonly<{
    Markdown: Markdown;
    /** Over the whole window. */
    ImageViewer?: ComponentType<{
      src: string;
      name?: string;
      onClose(): void;
    }>;
    /** Absent while nothing provides it, as Channels does. */
    Workspace?: ComponentType<{
      /** Only the messages and the reply box. */
      embedded: true;
      id: string;
      session: PageSession;
      scope: string;
      target: Readonly<{ channelId: string; threadId: string }>;
      label: string;
      /** Whom the reply box starts addressed to. */
      composerDefault?: string | undefined;
    }>;
  }>;
}>;
export type Markdown = ComponentType<{
  content: string;
  session?: unknown;
  scale?: "message" | "document";
}>;

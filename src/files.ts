/** Files on a task, kept as messages keep theirs: an `imeta` tag for each, to
 * a file the relay has. */
import type { RelayEvent } from "./record.ts";

export type TaskFile = Readonly<{
  name: string;
  url: string;
  /** Its media type. */
  type: string;
  /** In bytes. */
  size: number;
  hash: string;
  /** Of a picture, as `564x1002`. */
  dim?: string | undefined;
}>;

export const MOST_FILES = 20;
const NAME_BYTES = 255;

export const isPicture = ({ type }: Pick<TaskFile, "type">) =>
  /^image\/(png|jpeg|gif|webp)$/.test(type);
export const isSameFile = (a: TaskFile, b: TaskFile) =>
  a.name === b.name && a.hash === b.hash;

const fileIn = (tag: readonly string[]): TaskFile | undefined => {
  if (tag[0] !== "imeta") return undefined;
  const field = (name: string) =>
    tag.find((one) => one.startsWith(`${name} `))?.slice(name.length + 1);
  const [url, type, hash] = [field("url"), field("m"), field("x")];
  if (!url || !type || !hash) return undefined;
  const dim = field("dim");
  return {
    name: field("filename") || "File",
    url,
    type,
    size: Number(field("size")) || 0,
    hash,
    ...(dim ? { dim } : {}),
  };
};

export const filesOf = ({ tags }: Pick<RelayEvent, "tags">): TaskFile[] =>
  tags.flatMap((tag) => fileIn(tag) ?? []);

/** The tag for `file`: the one it has on `before`, with whatever else that
 * says, or a new one. */
export function fileTag(file: TaskFile, before?: RelayEvent): string[] {
  const had = before?.tags.find((tag) => {
    const its = fileIn(tag);
    return its && isSameFile(its, file);
  });
  if (had) return [...had];
  const { dim, hash, name, size, type, url } = file;
  return [
    "imeta",
    `url ${url}`,
    `m ${type}`,
    `size ${size}`,
    `x ${hash}`,
    `filename ${name}`,
    ...(dim ? [`dim ${dim}`] : []),
  ];
}

/** `files` with `file` among them, in place of one of the same name. */
export const withFile = (files: readonly TaskFile[], file: TaskFile) => [
  ...files.filter(({ name }) => name !== file.name),
  file,
];

/** `name` as the relay takes it, with its extension however long it is. */
export function fileName(name: string): string {
  const clean = name.replace(/[\p{C}/\\]/gu, " ").trim();
  const extension = /\.[A-Za-z0-9]{1,10}$/.exec(clean)?.[0] ?? "";
  const stem = [...clean.slice(0, clean.length - extension.length)];
  const whole = () => stem.join("") + extension;
  while (new TextEncoder().encode(whole()).length > NAME_BYTES) stem.pop();
  return whole().trim() || "File";
}

export function sizeText(bytes: number): string {
  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  while (size >= 1024 && units.length > 1) {
    size /= 1024;
    units.shift();
  }
  return `${Math.round(size)} ${units[0]}`;
}

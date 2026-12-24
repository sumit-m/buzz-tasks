/** Files on their way to a task. They go on when its panel closes. */
import * as React from "react";
import { fileName, MOST_FILES, withFile } from "../files.ts";
import type { Task } from "../task.ts";
import { messageOf, useMayEdit, usePage } from "./page.tsx";
import { cleanPicture } from "./pictures.ts";

export type Upload = Readonly<{
  id: number;
  file: File;
  state: "waiting" | "sending" | "failed";
  /** How much of it is sent, from 0 to 1, where the app says. */
  sent?: number;
  /** Why it failed. */
  error?: string;
  stop: AbortController;
}>;

const NONE: readonly Upload[] = [];
const uploads = new Map<string, readonly Upload[]>();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const set = (task: string, all: readonly Upload[]) => {
  if (all.length) uploads.set(task, all);
  else uploads.delete(task);
  for (const listener of [...listeners]) listener();
};
const change = (task: string, id: number, to: Partial<Upload>) =>
  set(
    task,
    (uploads.get(task) ?? NONE).map((one) =>
      one.id === id ? { ...one, ...to } : one,
    ),
  );
const drop = (task: string, id: number) =>
  set(
    task,
    (uploads.get(task) ?? NONE).filter((one) => one.id !== id),
  );

let count = 0;
/** One at a time, as the app sends its own: the relay refuses more. */
let line = Promise.resolve();

export type Uploads = Readonly<{
  all: readonly Upload[];
  add(files: readonly File[]): void;
  /** Stops it, or takes a failed one away. */
  cancel(upload: Upload): void;
  retry(upload: Upload): void;
}>;

/** Undefined where the viewer can't add files to the task. */
export function useUploads(task: Task): Uploads | undefined {
  const { board, channel, hold, session, ui } = usePage();
  const may = useMayEdit(task);
  const all = React.useSyncExternalStore(
    subscribe,
    () => uploads.get(task.id) ?? NONE,
  );
  const { attachments } = session;
  if (!attachments || !may) return undefined;

  async function send({ file, id, stop }: Upload) {
    if (!attachments || stop.signal.aborted) return;
    try {
      if (!file.size) throw new Error("This file is empty.");
      change(task.id, id, { state: "sending" });
      const clean = await cleanPicture(file);
      const { dim, sha256, size, type, url } = await attachments.upload(
        clean,
        channel,
        stop.signal,
        (sent, total) => change(task.id, id, { sent: sent / total }),
      );
      const newest = board.snapshot().tasks.find((one) => one.id === task.id);
      if (!newest) throw new Error("This task was deleted.");
      const name = fileName(clean.name);
      const added = { name, url, type, size, hash: sha256, dim };
      await board.editTask(newest, { files: withFile(newest.files, added) });
      drop(task.id, id);
    } catch (reason) {
      if (!stop.signal.aborted)
        change(task.id, id, { state: "failed", error: messageOf(reason) });
    }
  }
  const start = (upload: Upload) => {
    const done = hold();
    line = line.then(() => send(upload)).finally(done);
  };
  const enqueue = (files: readonly File[]) => {
    const added = files.map(
      (file): Upload => ({
        id: count++,
        file,
        state: "waiting",
        stop: new AbortController(),
      }),
    );
    set(task.id, [...(uploads.get(task.id) ?? NONE), ...added]);
    added.forEach(start);
  };
  return {
    all,
    add(files) {
      const room = MOST_FILES - task.files.length - all.length;
      if (files.length > room)
        ui.toast({
          message: `File limit reached (${MOST_FILES} per task). Remove a file to add another.`,
          tone: "error",
        });
      enqueue(files.slice(0, Math.max(0, room)));
    },
    cancel({ id, stop }) {
      stop.abort();
      drop(task.id, id);
    },
    retry({ file, id }) {
      drop(task.id, id);
      enqueue([file]);
    },
  };
}

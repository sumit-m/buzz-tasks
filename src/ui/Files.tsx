/** A task's files: pictures as pictures, others by name. */
import * as React from "react";
import { isPicture, isSameFile, sizeText, type TaskFile } from "../files.ts";
import type { Task } from "../task.ts";
import { Icon } from "./icons.tsx";
import { Hint, useChanges, useMayEdit, usePage } from "./page.tsx";
import { Section } from "./parts.tsx";
import type { Upload, Uploads } from "./uploads.ts";

/** How long a downloaded file is kept in memory for the browser to save. */
const SAVING_MS = 60_000;

/** Saves `file` on this device. It is read first, as the app alone can: a
 * link would leave without the viewer's sign-in. */
function Download({
  children,
  className,
  file,
  hint = "",
}: {
  children: React.ReactNode;
  className: string;
  file: TaskFile;
  hint?: string;
}) {
  const { session } = usePage();
  const { attempt } = useChanges();
  const [busy, setBusy] = React.useState(false);
  const source = session.media(file.url);
  const save = async () => {
    const answer = source
      ? await fetch(source).catch(() => undefined)
      : undefined;
    if (!answer?.ok) throw new Error(`Unable to download ${file.name}.`);
    const address = URL.createObjectURL(await answer.blob());
    const link = document.createElement("a");
    link.href = address;
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(address), SAVING_MS);
  };
  return (
    <Hint text={hint}>
      <button
        aria-busy={busy}
        aria-label={`Download ${file.name}, ${sizeText(file.size)}`}
        className={className}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await attempt(save);
          setBusy(false);
        }}
        type="button"
      >
        {children}
      </button>
    </Hint>
  );
}

function Remove({ file, onRemove }: { file: TaskFile; onRemove(): void }) {
  return (
    <Hint text="Remove">
      <button
        aria-label={`Remove file: ${file.name}`}
        className="cht-small-tool"
        onClick={onRemove}
        type="button"
      >
        <Icon name="x" size={14} />
      </button>
    </Hint>
  );
}

type FileProps = Readonly<{
  file: TaskFile;
  /** Absent for those who may not. */
  onRemove: (() => void) | undefined;
}>;

function Picture({ file, onRemove }: FileProps) {
  const { conversation, session } = usePage();
  const { ImageViewer } = conversation.ui;
  const [open, setOpen] = React.useState(false);
  return (
    <div className="cht-picture">
      <Hint text={`${file.name} · ${sizeText(file.size)}`}>
        <button
          aria-label={`Open ${file.name}`}
          className="cht-picture-open"
          onClick={() => setOpen(true)}
          type="button"
        >
          <img alt="" loading="lazy" src={session.media(file.url, "small")} />
        </button>
      </Hint>
      <span className="cht-picture-tools">
        <Download className="cht-small-tool" file={file} hint="Download">
          <Icon name="download" size={14} />
        </Download>
        {onRemove ? <Remove file={file} onRemove={onRemove} /> : null}
      </span>
      {open && ImageViewer ? (
        <ImageViewer
          name={file.name}
          onClose={() => setOpen(false)}
          src={file.url}
        />
      ) : null}
    </div>
  );
}

const OtherFile = ({ file, onRemove }: FileProps) => (
  <div className="cht-file">
    <Download className="cht-file-link" file={file}>
      <Icon name="file" />
      <span className="cht-cut">{file.name}</span>
      <span className="cht-file-size">{sizeText(file.size)}</span>
      <span className="cht-space" />
      <Icon name="download" size={14} />
    </Download>
    {onRemove ? <Remove file={file} onRemove={onRemove} /> : null}
  </div>
);

function Sending({ upload, uploads }: { upload: Upload; uploads: Uploads }) {
  const { error, file, sent, state } = upload;
  const failed = state === "failed";
  return (
    <div className="cht-file" data-failed={failed || undefined}>
      <span className="cht-file-link">
        <Icon name="file" />
        <span className="cht-cut">{file.name}</span>
        <span className="cht-file-size" role="status">
          {failed
            ? "Not added"
            : state === "waiting"
              ? "Waiting"
              : sent
                ? `Uploading ${Math.floor(sent * 100)}%`
                : "Uploading"}
        </span>
      </span>
      {failed ? (
        <Hint text="Try again">
          <button
            aria-label={`Try again: ${file.name}`}
            className="cht-small-tool"
            onClick={() => uploads.retry(upload)}
            type="button"
          >
            <Icon name="retry" size={14} />
          </button>
        </Hint>
      ) : null}
      <Hint text={failed ? "Dismiss" : "Cancel upload"}>
        <button
          aria-label={`${failed ? "Dismiss" : "Cancel upload"}: ${file.name}`}
          className="cht-small-tool"
          onClick={() => uploads.cancel(upload)}
          type="button"
        >
          <Icon name="x" size={14} />
        </button>
      </Hint>
      {error ? <p>{error}</p> : null}
    </div>
  );
}

export function Files({
  task,
  uploads,
}: {
  task: Task;
  uploads: Uploads | undefined;
}) {
  const { edit } = useChanges();
  const may = useMayEdit(task);
  const picker = React.useRef<HTMLInputElement>(null);
  if (!uploads && !task.files.length) return null;
  const props = (file: TaskFile): FileProps => ({
    file,
    onRemove: may
      ? () =>
          void edit(task, {
            files: task.files.filter((one) => !isSameFile(one, file)),
          })
      : undefined,
  });
  const pictures = task.files.filter(isPicture);
  const others = task.files.filter((file) => !isPicture(file));
  return (
    <Section
      action={
        uploads ? (
          <Hint text="Add files, or drop or paste them here">
            <button
              aria-label="Add files"
              className="cht-small-tool"
              onClick={() => picker.current?.click()}
              type="button"
            >
              <Icon name="plus" size={14} />
            </button>
          </Hint>
        ) : null
      }
      name="Attachments"
    >
      <input
        aria-label="Files to add"
        hidden
        multiple
        onChange={({ currentTarget: input }) => {
          uploads?.add([...(input.files ?? [])]);
          // The same file can be chosen again.
          input.value = "";
        }}
        ref={picker}
        type="file"
      />
      {pictures.length ? (
        <div className="cht-pictures">
          {pictures.map((file) => (
            <Picture key={`${file.hash} ${file.name}`} {...props(file)} />
          ))}
        </div>
      ) : null}
      {others.map((file) => (
        <OtherFile key={`${file.hash} ${file.name}`} {...props(file)} />
      ))}
      {uploads?.all.map((upload) => (
        <Sending key={upload.id} upload={upload} uploads={uploads} />
      ))}
    </Section>
  );
}

/** A picture copied from a screen has no name of its own. */
function named(file: File): File {
  const [, extension] = /^image\.(\w+)$/.exec(file.name) ?? [];
  if (!extension) return file;
  const now = new Date();
  const two = (part: number) => String(part).padStart(2, "0");
  const day = [now.getFullYear(), two(now.getMonth() + 1), two(now.getDate())];
  const time = [now.getHours(), now.getMinutes(), now.getSeconds()].map(two);
  const name = `Pasted image ${day.join("-")} ${time.join(".")}.${extension}`;
  return new File([file], name, { type: file.type });
}

const hasFiles = ({ dataTransfer }: React.DragEvent) =>
  dataTransfer.types.includes("Files");

/** Takes files dropped on it, and those pasted anywhere on the tasks' page. */
export function FileDrop({
  children,
  className,
  uploads,
}: {
  children: React.ReactNode;
  className: string;
  uploads: Uploads | undefined;
}) {
  const { ui } = usePage();
  const [over, setOver] = React.useState(false);
  const area = React.useRef<HTMLDivElement>(null);
  const latest = React.useRef(uploads);
  latest.current = uploads;
  React.useEffect(() => {
    const page = area.current?.closest(".cht-root");
    const paste = (event: ClipboardEvent) => {
      const { clipboardData } = event;
      const files = [...(clipboardData?.files ?? [])];
      if (!latest.current || !files.length || event.defaultPrevented) return;
      // Firefox takes a paste to where text was last typed, such as the
      // channel's message box, when the focus isn't in a field.
      const focused = document.activeElement;
      if (!focused || !page?.contains(focused)) return;
      // Text copied from a document comes with a picture of it.
      if (
        focused.matches("input, textarea") &&
        clipboardData?.types.includes("text/plain")
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      latest.current.add(files.map(named));
    };
    document.addEventListener("paste", paste, true);
    return () => document.removeEventListener("paste", paste, true);
  }, []);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the + does the same
    <div
      className={className}
      // The app's message box beside it leaves these drops alone.
      data-own-drops=""
      onDragLeave={({ currentTarget, relatedTarget }) => {
        if (!currentTarget.contains(relatedTarget as Node | null))
          setOver(false);
      }}
      onDragOver={(event) => {
        if (!uploads || !hasFiles(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
        setOver(true);
      }}
      onDrop={(event) => {
        setOver(false);
        if (!uploads || !hasFiles(event)) return;
        event.preventDefault();
        const { files, items } = event.dataTransfer;
        const folders = [...items].map(
          (item) => item.webkitGetAsEntry?.()?.isDirectory,
        );
        const chosen = [...files].filter((_, at) => !folders[at]);
        if (chosen.length < files.length)
          ui.toast({
            message: "Folders can't be added. Add their files, or a zip.",
            tone: "error",
          });
        if (chosen.length) uploads.add(chosen);
      }}
      ref={area}
    >
      {children}
      {over ? (
        <div className="cht-drop">
          <p>Drop to add to this task</p>
        </div>
      ) : null}
    </div>
  );
}

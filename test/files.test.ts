import { expect, test } from "vitest";
import {
  fileName,
  filesOf,
  fileTag,
  sizeText,
  withFile,
} from "../src/files.ts";
import { bareJpeg, barePng } from "../src/ui/pictures.ts";

const HASH = "a".repeat(64);
const report = {
  name: "report.pdf",
  url: `https://example.org/media/${HASH}.pdf`,
  type: "application/pdf",
  size: 2048,
  hash: HASH,
};

test("a file is a tag as messages have, and keeps what others wrote in it", () => {
  const tag = fileTag(report);
  expect(tag).toEqual([
    "imeta",
    `url https://example.org/media/${HASH}.pdf`,
    "m application/pdf",
    "size 2048",
    `x ${HASH}`,
    "filename report.pdf",
  ]);
  const theirs = [...tag, "alt The report"];
  expect(filesOf({ tags: [["p", "me"], theirs, ["imeta", "url x"]] })).toEqual([
    report,
  ]);
  const before = { tags: [theirs] } as unknown as Parameters<typeof fileTag>[1];
  expect(fileTag(report, before)).toEqual(theirs);
  expect(fileTag({ ...report, name: "other.pdf" }, before)).toContain(
    "filename other.pdf",
  );
});

test("a second file of the same name takes the first one's place", () => {
  const next = { ...report, hash: "b".repeat(64) };
  const notes = { ...report, name: "notes.md" };
  expect(withFile([report, notes], next)).toEqual([notes, next]);
});

test("names are as the relay takes them, sizes as people read them", () => {
  expect(fileName("a/b\\c\u202e\n.txt")).toBe("a b c  .txt");
  const long = fileName(`${"é".repeat(200)}.tar`);
  expect(new TextEncoder().encode(long).length).toBeLessThanOrEqual(255);
  expect(long).toMatch(/é\.tar$/);
  expect([0, 1023, 1536, 5 * 1024 ** 2].map(sizeText)).toEqual([
    "0 B",
    "1023 B",
    "2 KB",
    "5 MB",
  ]);
});

const text = (value: string) => [...value].map((one) => one.charCodeAt(0));
const joined = (parts: readonly Uint8Array[]) =>
  parts.flatMap((part) => [...part]);

test("pictures lose what was written in them, not the picture", () => {
  const section = (marker: number, body: number[]) => [
    0xff,
    marker,
    0,
    body.length + 2,
    ...body,
  ];
  const start = [0xff, 0xd8];
  const table = section(0xdb, [1, 2, 3]);
  const scan = [...section(0xda, [9]), 0xff, 0xe1, 7, 0xff, 0xd9];
  const jpeg = new Uint8Array([
    ...start,
    ...section(0xe1, text("Exif: at home")),
    ...table,
    ...section(0xfe, text("comment")),
    ...scan,
  ]);
  expect(joined(bareJpeg(jpeg))).toEqual([...start, ...table, ...scan]);

  const chunk = (name: string, body: number[]) => [
    0,
    0,
    0,
    body.length,
    ...text(name),
    ...body,
    ...[0, 0, 0, 0],
  ];
  const head = [...text("\x89PNG\r\n\x1a\n"), ...chunk("IHDR", [1])];
  const rest = [...chunk("tRNS", [2]), ...chunk("IDAT", [3])];
  const png = [...head, ...chunk("eXIf", [4]), ...rest, ...chunk("IEND", [])];
  expect(joined(barePng(new Uint8Array(png)))).toEqual([
    ...head,
    ...rest,
    ...chunk("IEND", []),
  ]);
});

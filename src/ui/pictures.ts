/** Pictures before they are uploaded: upright, and without what a camera or a
 * program wrote in them, such as where they were taken. The relay refuses
 * those that have it. */

/** What the relay takes. */
const MOST_PIXELS = 25_000_000;
const MOVES = /acTL|ANIM/;

/** Any other file, and a picture that moves, stays as it is. */
export async function cleanPicture(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  const start = await file.slice(0, 65_536).arrayBuffer();
  if (MOVES.test(new TextDecoder("latin1").decode(start))) return file;
  const image = await createImageBitmap(file, {
    imageOrientation: "from-image",
  }).catch(() => {
    throw new Error("This picture can't be read. It may be damaged.");
  });
  const { height, width } = image;
  const scale = Math.min(1, Math.sqrt(MOST_PIXELS / (width * height)));
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(width * scale);
  canvas.height = Math.floor(height * scale);
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  // Not every browser can write WebP.
  const type = file.type === "image/jpeg" ? file.type : "image/png";
  const drawn = await new Promise<Blob | null>((done) =>
    canvas.toBlob(done, type, 0.95),
  );
  if (!drawn) throw new Error("This picture couldn't be prepared.");
  const bytes = new Uint8Array(await drawn.arrayBuffer());
  return new File(
    type === "image/jpeg" ? bareJpeg(bytes) : barePng(bytes),
    file.name.replace(/\.webp$/i, ".png"),
    { type },
  );
}

type Bytes = Uint8Array<ArrayBuffer>;
const viewOf = ({ buffer, byteLength, byteOffset }: Bytes) =>
  new DataView(buffer, byteOffset, byteLength);

/** Without its application and comment sections, which browsers add too. */
export function bareJpeg(bytes: Bytes): Bytes[] {
  const view = viewOf(bytes);
  const kept = [bytes.subarray(0, 2)];
  let at = 2;
  while (at + 4 <= bytes.length) {
    const marker = view.getUint16(at);
    // From here on it is the picture itself.
    if (marker === 0xffda) break;
    const end = at + 2 + view.getUint16(at + 2);
    if (marker !== 0xfffe && (marker < 0xffe0 || marker > 0xffef))
      kept.push(bytes.subarray(at, end));
    at = end;
  }
  return [...kept, bytes.subarray(at)];
}

/** With only the parts that draw it. */
export function barePng(bytes: Bytes): Bytes[] {
  const view = viewOf(bytes);
  const kept = [bytes.subarray(0, 8)];
  for (let at = 8; at + 12 <= bytes.length; ) {
    const end = at + 12 + view.getUint32(at);
    const name = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    if (/^[A-Z]/.test(name) || name === "tRNS")
      kept.push(bytes.subarray(at, end));
    at = end;
  }
  return kept;
}

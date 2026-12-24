/** Pictures before they are uploaded: upright, and without what a camera or a
 * program wrote in them, such as where they were taken. The relay refuses
 * those that have it. */

import { bare } from "../pictures.ts";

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
  return new File([await bare(bytes)], file.name.replace(/\.webp$/i, ".png"), {
    type,
  });
}

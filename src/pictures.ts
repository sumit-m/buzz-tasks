/** What is written in a picture beside the picture itself: the relay refuses
 * those that have any. */
import { typeOf } from "./files.ts";

type Bytes = Uint8Array<ArrayBuffer>;
const viewOf = ({ buffer, byteLength, byteOffset }: Bytes) =>
  new DataView(buffer, byteOffset, byteLength);

/** Without its application and comment sections, which browsers add too. */
function bareJpeg(bytes: Bytes): Bytes[] {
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

const DRAWS = /^([A-Z]...|tRNS|acTL|fcTL|fdAT)$/;
/** With only the parts that draw it, also when it moves. */
function barePng(bytes: Bytes): Bytes[] {
  const view = viewOf(bytes);
  const kept = [bytes.subarray(0, 8)];
  for (let at = 8; at + 12 <= bytes.length; ) {
    const end = at + 12 + view.getUint32(at);
    const name = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    if (DRAWS.test(name)) kept.push(bytes.subarray(at, end));
    at = end;
  }
  return kept;
}

/** `data` without that, when it is a JPEG or PNG; else as it is. */
export async function bare(data: Bytes): Promise<Bytes> {
  const type = typeOf(data);
  if (type === "image/jpeg") return joined(bareJpeg(data));
  return type === "image/png" ? joined(barePng(data)) : data;
}
const joined = async (parts: Bytes[]): Promise<Bytes> =>
  new Uint8Array(await new Blob(parts).arrayBuffer());

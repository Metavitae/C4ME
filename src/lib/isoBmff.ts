// Minimal ISO-BMFF (MP4/M4A/MOV) box-tree filter used to strip 'udta'
// (user data) boxes — the container-level home for GPS/location and author
// metadata in this format family (e.g. Apple's ©xyz / loci atoms live under
// moov/udta or moov/trak/udta).
//
// Deliberately narrow scope: recurses only into a fixed set of well-known
// *simple* container boxes (no version/flags prefix) and drops any 'udta'
// child it finds at any depth, rebuilding each ancestor box's size field
// afterward. Leaf/data boxes (mdat, ftyp, free, stco, etc.) are copied
// through untouched as opaque bytes — this never inspects or rewrites actual
// media sample data, only the box tree around it.
//
// Explicitly NOT handled, by design rather than oversight:
// - 64-bit "largesize" boxes (size field == 1) — rare for the short
//   ambient-audio clips this app records; falls back to passing the
//   remainder through unmodified rather than risk miscomputing a rewritten
//   size.
// - 'meta' boxes — these are "full boxes" with a version/flags prefix before
//   their children, a different shape than the simple containers handled
//   here; left untouched rather than guessed at.
// - Any malformed/truncated box table — falls back to passing the remainder
//   through unmodified. Never corrupts by guessing.

const SIMPLE_CONTAINER_TYPES = new Set([
  "moov",
  "trak",
  "mdia",
  "minf",
  "stbl",
  "edts",
  "dinf",
]);

function readType(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);
}

function writeType(bytes: Uint8Array, offset: number, type: string): void {
  for (let i = 0; i < 4; i++) bytes[offset + i] = type.charCodeAt(i);
}

function concat(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, p) => sum + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

function filterRange(bytes: Uint8Array, start: number, end: number): Uint8Array {
  const out: Uint8Array[] = [];
  let offset = start;

  while (offset + 8 <= end) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const size = view.getUint32(offset);
    const type = readType(bytes, offset + 4);

    if (size === 1 || size < 8 || offset + size > end) {
      // 64-bit largesize, or a malformed/truncated box — stop parsing this
      // range and keep everything from here to `end` exactly as-is.
      out.push(bytes.subarray(offset, end));
      offset = end;
      break;
    }

    const boxSize = size === 0 ? end - offset : size;

    if (type === "udta") {
      // Drop it entirely — this is the metadata we're stripping.
    } else if (SIMPLE_CONTAINER_TYPES.has(type)) {
      const innerStart = offset + 8;
      const innerEnd = offset + boxSize;
      const filteredInner = filterRange(bytes, innerStart, innerEnd);
      const rebuilt = new Uint8Array(8 + filteredInner.length);
      new DataView(rebuilt.buffer).setUint32(0, rebuilt.length);
      writeType(rebuilt, 4, type);
      rebuilt.set(filteredInner, 8);
      out.push(rebuilt);
    } else {
      out.push(bytes.subarray(offset, offset + boxSize));
    }

    offset += boxSize;
  }

  return concat(out);
}

export function isIsoBmffContainer(bytes: Uint8Array): boolean {
  return bytes.length >= 12 && readType(bytes, 4) === "ftyp";
}

export function stripUdtaBoxes(bytes: Uint8Array): Uint8Array {
  return filterRange(bytes, 0, bytes.length);
}

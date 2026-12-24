export interface ByteRange {
  offset: number;
  length: number;
}

export type ParseRangeResult =
  | { ok: true; range: ByteRange }
  | { ok: false; reason: "invalid" | "unsatisfiable" };

export function parseRange(header: string | undefined, totalSize: number): ParseRangeResult {
  if (header === undefined) {
    return { ok: true, range: { offset: 0, length: totalSize } };
  }

  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) {
    return { ok: false, reason: "invalid" };
  }

  const [, startText = "", endText = ""] = match;
  if (startText === "" && endText === "") {
    return { ok: false, reason: "invalid" };
  }
  if (totalSize === 0) {
    return { ok: false, reason: "unsatisfiable" };
  }

  let offset: number;
  let end: number;
  if (startText === "") {
    offset = Math.max(0, totalSize - Number(endText));
    end = totalSize - 1;
  } else {
    offset = Number(startText);
    end = endText === "" ? totalSize - 1 : Math.min(Number(endText), totalSize - 1);
  }

  if (
    !Number.isSafeInteger(offset) ||
    !Number.isSafeInteger(end) ||
    offset > end ||
    offset >= totalSize
  ) {
    return { ok: false, reason: "unsatisfiable" };
  }

  return { ok: true, range: { offset, length: end - offset + 1 } };
}

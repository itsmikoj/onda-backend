import { describe, expect, it } from "vitest";
import { parseRange } from "../src/modules/tracks/utils/parse_range";

describe("parseRange", () => {
  it("returns the full range when no header is present", () => {
    expect(parseRange(undefined, 100)).toEqual({ ok: true, range: { offset: 0, length: 100 } });
  });

  it("parses an open-ended range", () => {
    expect(parseRange("bytes=50-", 100)).toEqual({ ok: true, range: { offset: 50, length: 50 } });
  });

  it("clamps the end to the object size", () => {
    expect(parseRange("bytes=10-999", 100)).toEqual({ ok: true, range: { offset: 10, length: 90 } });
  });

  it("parses a suffix range", () => {
    expect(parseRange("bytes=-20", 100)).toEqual({ ok: true, range: { offset: 80, length: 20 } });
    expect(parseRange("bytes=-500", 100)).toEqual({ ok: true, range: { offset: 0, length: 100 } });
  });

  it("rejects malformed headers", () => {
    expect(parseRange("bytes=-", 100)).toEqual({ ok: false, reason: "invalid" });
    expect(parseRange("items=0-10", 100)).toEqual({ ok: false, reason: "invalid" });
    expect(parseRange("bytes=10-5", 100)).toEqual({ ok: false, reason: "unsatisfiable" });
  });

  it("rejects out-of-bounds ranges", () => {
    expect(parseRange("bytes=100-", 100)).toEqual({ ok: false, reason: "unsatisfiable" });
    expect(parseRange("bytes=0-99", 0)).toEqual({ ok: false, reason: "unsatisfiable" });
    expect(parseRange("bytes=-0", 100)).toEqual({ ok: false, reason: "unsatisfiable" });
  });
});

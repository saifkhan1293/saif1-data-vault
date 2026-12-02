import { describe, expect, it } from "vitest";
import capture from "@/fixtures/few-laps-2023-belgium-sprint.json";
import { fewLaps, mergeCaveats } from "@/lib/sample-caveat-spec";
import type { ComparePolicy, FewUsableLapsCaveat, SessionConditions } from "@/lib/types";

// A real capture of the 2023 Belgian sprint: the whole field sits on about six usable laps.
const conditions = capture.conditions as unknown as SessionConditions;
const field = conditions.sample_caveats?.["representative_race_pace"] as FewUsableLapsCaveat;
const published = capture.published_medians;
const pair = capture.compare_pair_policy as unknown as ComparePolicy;
const caveat = (threshold: number, ...d: [string, number][]): FewUsableLapsCaveat => ({
  kind: "few_usable_laps",
  threshold,
  drivers: d.map(([driver, usable_laps]) => ({ driver, usable_laps })),
});

describe("fewLaps: the whole field", () => {
  it("is said about the whole order, not as one driver's footnote", () => {
    const out = fewLaps(field, published);
    expect(out?.wholeField).toBe(true);
    expect(out?.line).toMatch(/^Every median here/);
    expect(out?.line).toMatch(/whole order is weakly supported/);
    expect(out?.line).not.toMatch(/'s median/);
  });
  it("still flags every published driver, with the server's own lap counts", () => {
    const out = fewLaps(field, published);
    for (const d of field.drivers) expect(out?.lapsByDriver[d.driver]).toBe(d.usable_laps);
    for (const code of published) expect(out?.lapsByDriver[code], code).toBeDefined();
  });
  it("is not claimed when one published median is not flagged", () => {
    const out = fewLaps(field, [...published, "XXX"]);
    expect(out?.wholeField).toBe(false);
    expect(out?.line).not.toMatch(/^Every median/);
  });
});

describe("fewLaps: the threshold is the payload's", () => {
  it("prints whatever threshold arrives", () => {
    for (const t of [10, 7, 25]) {
      expect(fewLaps(caveat(t, ["BOT", 2]), ["BOT", "VER"])?.line).toContain(`fewer than ${t},`);
    }
    expect(fewLaps(caveat(25, ["BOT", 2]), ["BOT", "VER"])?.line).not.toContain("10");
  });
  it("never judges a lap count itself: a flagged driver with many laps stays flagged", () => {
    expect(fewLaps(caveat(10, ["BOT", 40]), ["BOT", "VER"])?.lapsByDriver["BOT"]).toBe(40);
  });
  it("no caveat, or an empty one, says nothing", () => {
    expect(fewLaps(null, published)).toBeNull();
    expect(fewLaps(undefined, published)).toBeNull();
    expect(fewLaps(caveat(10), published)).toBeNull();
  });
});

describe("fewLaps: wording", () => {
  it("one driver is named, with the singular for one lap", () => {
    expect(fewLaps(caveat(10, ["BOT", 1]), ["BOT", "VER"])?.line).toBe(
      "BOT's median rests on 1 usable lap, fewer than 10, so it is weakly supported.",
    );
  });
  it("a pair with both flagged qualifies the difference", () => {
    expect(fewLaps(pair.sample_caveat, ["VER", "PIA"])?.line).toBe(
      "Both medians rest on fewer than 10 usable laps (VER 6, PIA 7), so this difference is weakly supported.",
    );
  });
  it("some of several are listed", () => {
    expect(fewLaps(caveat(10, ["AAA", 3], ["BBB", 4]), ["AAA", "BBB", "CCC"])?.line).toBe(
      "Medians resting on fewer than 10 usable laps are weakly supported: AAA 3, BBB 4.",
    );
  });
});

describe("mergeCaveats", () => {
  it("lists each flagged driver once across the pairs of a three-driver order", () => {
    const merged = mergeCaveats([
      caveat(10, ["VER", 6], ["PIA", 7]),
      null,
      caveat(10, ["VER", 6], ["GAS", 6]),
    ]);
    expect(merged?.drivers.map((d) => d.driver)).toEqual(["VER", "PIA", "GAS"]);
    expect(fewLaps(merged, ["VER", "PIA", "GAS"])?.line).toMatch(/^Every median here/);
  });
  it("is null when no pair carries a caveat", () => {
    expect(mergeCaveats([null, undefined])).toBeNull();
  });
});

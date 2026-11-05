import { describe, expect, it } from "vitest";
import { claimedSegments, inkOpacity, segmentDrawSpec, unavailableText } from "@/lib/track-map-spec";
import type { TrackMapPayload } from "@/lib/types";

const modules = import.meta.glob("../fixtures/track-map-*.json", { eager: true, import: "default" });
const fixtures = Object.entries(modules).map(([file, p]) => [
  file.split("/").pop() ?? file,
  p as TrackMapPayload,
]) as [string, TrackMapPayload][];
const get = (part: string) => {
  const f = fixtures.find(([n]) => n.includes(part))?.[1];
  if (!f) throw new Error(`no track-map fixture matching ${part}`);
  return f;
};
const available = fixtures.filter(([, p]) => p.available);
// Variations are SYNTHETIC copies of a real payload, changed in one field, to reach branches
// the real payloads do not (a server whose two measures disagree, a not-computable pair).
const clone = (p: TrackMapPayload) => structuredClone(p);

const pair = get("pair-nor-ver");
const triple = get("triple");

describe("segmentDrawSpec", () => {
  it("1. a segment the server did not mark distinguishable never gets a driver NAME", () => {
    for (const [name, p] of available) {
      const spec = segmentDrawSpec(p);
      if (spec.kind !== "map") continue;
      p.segments.forEach((s, i) => {
        if (s.distinguishable) return;
        expect(spec.segments[i]?.label, `${name} segment ${s.index}`).toBeNull();
      });
    }
    // ... even when the server (wrongly) leaves a driver code on an indistinguishable segment.
    const leaky = clone(pair);
    const seg = leaky.segments.find((s) => !s.distinguishable);
    if (!seg) throw new Error("fixture has no indistinguishable segment");
    seg.less_time_driver = "VER";
    const out = segmentDrawSpec(leaky);
    if (out.kind !== "map") throw new Error("expected a map");
    expect(out.segments.find((s) => s.index === seg.index)?.label).toBeNull();
  });

  it("1a. a pair segment inside the noise is tinted by the SIGN of the server difference (owner decision); exactly zero is neutral", () => {
    for (const [name, p] of available.filter(([, p]) => p.kind === "pair")) {
      const spec = segmentDrawSpec(p);
      if (spec.kind !== "map") continue;
      const [first, second] = [p.pairs?.[0]?.first, p.pairs?.[0]?.second];
      const slot = (code: string | undefined) => ((p.requested ?? []).indexOf(code ?? "") === 0 ? "first" : "second");
      p.segments.forEach((s, i) => {
        if (s.distinguishable || s.difference_s === undefined) return;
        const drawn = spec.segments[i];
        expect(drawn?.tint, `${name} segment ${s.index}`).toBe(
          s.difference_s === 0 ? "neutral" : slot(s.difference_s < 0 ? first : second),
        );
        expect(drawn?.leaning, `${name} segment ${s.index}`).toBe(s.difference_s !== 0);
        expect(drawn?.label).toBeNull();
      });
    }
    const equal = clone(pair);
    const seg = equal.segments.find((s) => !s.distinguishable);
    if (!seg) throw new Error("fixture has no indistinguishable segment");
    seg.difference_s = 0;
    const out = segmentDrawSpec(equal);
    if (out.kind !== "map") throw new Error("expected a map");
    const drawn = out.segments.find((s) => s.index === seg.index);
    expect(drawn?.tint).toBe("neutral");
    expect(drawn?.leaning).toBe(false);
    // The tint follows the sign: flip it and the colour flips.
    const flipSign = clone(pair);
    const s2 = flipSign.segments.find((s) => !s.distinguishable);
    if (!s2) throw new Error("no segment");
    s2.difference_s = -0.001;
    const a1 = segmentDrawSpec(flipSign);
    s2.difference_s = 0.001;
    const a2 = segmentDrawSpec(flipSign);
    if (a1.kind !== "map" || a2.kind !== "map") throw new Error("expected maps");
    expect(a1.segments.find((s) => s.index === s2.index)?.tint).toBe("first");
    expect(a2.segments.find((s) => s.index === s2.index)?.tint).toBe("second");
  });

  it("1d. ANCHOR: the leaning tint follows `requested` order, not pairs[0] (pins the anchor, not the value)", () => {
    // pairs[0].first agrees with requested[0] today, so swap pairs[0]: the tints must not move.
    const swapped = clone(pair);
    const line = swapped.pairs?.[0];
    if (!line) throw new Error("no pair line");
    [line.first, line.second] = [line.second, line.first];
    const a = segmentDrawSpec(pair);
    const b = segmentDrawSpec(swapped);
    if (a.kind !== "map" || b.kind !== "map") throw new Error("expected maps");
    expect(b.segments.map((s) => s.tint)).toEqual(a.segments.map((s) => s.tint));
    // and with the pairs removed altogether the leaning tints are identical: nothing reads them
    const noPairs = clone(pair);
    delete noPairs.pairs;
    const d = segmentDrawSpec(noPairs);
    if (d.kind !== "map") throw new Error("expected a map");
    expect(d.segments.map((s) => s.tint)).toEqual(a.segments.map((s) => s.tint));
    // and each leaning tint is the first/second SLOT of `requested`: negative difference_s is "first"
    pair.segments.forEach((s, i) => {
      if (!s.distinguishable && s.difference_s !== undefined && s.difference_s !== 0) {
        expect(a.segments[i]?.tint).toBe(s.difference_s < 0 ? "first" : "second");
      }
    });
  });

  it("1c. a triple has no server field naming a leader inside the noise, so those stay neutral", () => {
    const spec = segmentDrawSpec(triple);
    if (spec.kind !== "map") throw new Error("expected a map");
    triple.segments.forEach((s, i) => {
      if (!s.distinguishable) {
        expect(spec.segments[i]?.tint).toBe("neutral");
        expect(spec.segments[i]?.leaning).toBe(false);
      }
    });
  });

  it("1b. a distinguishable segment gets the tint of the requested slot and a text label", () => {
    const spec = segmentDrawSpec(pair);
    if (spec.kind !== "map") throw new Error("expected a map");
    const claimed = pair.segments.filter((s) => s.distinguishable);
    expect(claimed.length).toBeGreaterThan(0);
    for (const s of claimed) {
      const drawn = spec.segments.find((d) => d.index === s.index);
      const slot = (pair.requested ?? []).indexOf(s.less_time_driver ?? "");
      expect(drawn?.tint).toBe(slot === 0 ? "first" : "second");
      expect(drawn?.label).toContain(s.less_time_driver ?? "?");
    }
  });

  it("2. opacity is the payload intensity, never computed, rescaled, clamped or floored", () => {
    for (const [, p] of available) {
      const spec = segmentDrawSpec(p);
      if (spec.kind !== "map") continue;
      p.segments.forEach((s, i) => expect(spec.segments[i]?.opacity).toBe(s.intensity));
    }
    const flipped = clone(pair);
    const targets = [0.37, 0.999, 0, 1.4];
    flipped.segments.forEach((s, i) => (s.intensity = targets[i % targets.length] ?? 0));
    const out = segmentDrawSpec(flipped);
    if (out.kind !== "map") throw new Error("expected a map");
    flipped.segments.forEach((s, i) => expect(out.segments[i]?.opacity).toBe(s.intensity));
  });

  it("3. no headline direction is asserted when the server supplies none", () => {
    expect(pair.headline?.direction).toBeTruthy(); // the real pair does assert one
    const real = segmentDrawSpec(pair);
    if (real.kind !== "map") throw new Error("expected a map");
    expect(real.headline.direction).not.toBe("none");

    const disagree = clone(pair);
    if (!disagree.headline) throw new Error("no headline");
    disagree.headline.direction = null;
    disagree.headline.signs_agree = false;
    const out = segmentDrawSpec(disagree);
    if (out.kind !== "map") throw new Error("expected a map");
    expect(out.headline.direction).toBe("none");

    // A REAL pair whose two measures disagree on sign (2024 China, NOR/PER).
    const real2 = get("signs-disagree");
    expect(real2.headline?.signs_agree).toBe(false);
    expect(real2.headline?.direction).toBeNull();
    const out2 = segmentDrawSpec(real2);
    if (out2.kind !== "map") throw new Error("expected a map");
    expect(out2.headline.direction).toBe("none");
    // The headline never borrows a direction from a segment, even a distinguishable first one.
    const borrow = clone(real2);
    const first = borrow.segments[0];
    if (!first) throw new Error("no segments");
    first.distinguishable = true;
    first.less_time_driver = "NOR";
    const out3 = segmentDrawSpec(borrow);
    if (out3.kind !== "map") throw new Error("expected a map");
    expect(out3.headline.direction).toBe("none");
    // Segments are still compared per segment (contract), so their labels follow the server's
    // per-segment fields. Open question for the advisor: should these be suppressed too?
    real2.segments.forEach((s, i) =>
      expect(out2.segments[i]?.label === null).toBe(!s.distinguishable),
    );

    // A triple has no direction at all.
    const t = segmentDrawSpec(triple);
    if (t.kind !== "map") throw new Error("expected a map");
    expect(t.headline.direction).toBe("none");
  });

  it("4. every spec that carries a figure carries the lap count beside it", () => {
    for (const [name, p] of available) {
      const spec = segmentDrawSpec(p);
      if (spec.kind === "map") {
        expect(spec.headline.commonLaps, name).toEqual(expect.any(Number));
        expect(spec.headline.commonLaps, name).toBe(p.headline?.common_laps);
      }
    }
    const nc = clone(pair);
    if (!nc.headline) throw new Error("no headline");
    nc.headline.computable = false;
    nc.headline.not_computable_reason = "fewer_than_10_common_laps";
    nc.headline.common_laps = 7;
    const out = segmentDrawSpec(nc);
    expect(out.kind).toBe("not_computable");
    if (out.kind === "not_computable") expect(out.commonLaps).toBe(7);
  });

  it("5. all 25 segments appear, neutral ones included (the whole track is drawn)", () => {
    for (const [name, p] of available) {
      const spec = segmentDrawSpec(p);
      expect(spec.kind, name).toBe("map");
      expect(spec.segments, name).toHaveLength(25);
      expect(spec.segments.map((s) => s.index), name).toEqual(p.segments.map((s) => s.index));
    }
    const spec = segmentDrawSpec(pair);
    if (spec.kind !== "map") throw new Error("expected a map");
    expect(spec.segments).toHaveLength(25);
  });

  it("6. not computable: zero segments, the reason surfaced, never an empty grey lap", () => {
    const nc = clone(pair);
    if (!nc.headline) throw new Error("no headline");
    nc.headline.computable = false;
    nc.headline.not_computable_reason = "fewer_than_10_common_laps";
    nc.headline.sentence = "Only 7 laps were run by both drivers.";
    // Even if the payload still carried segments, none may be drawn.
    expect(nc.segments.length).toBeGreaterThan(0);
    const out = segmentDrawSpec(nc);
    expect(out.kind).toBe("not_computable");
    expect(out.segments).toHaveLength(0);
    if (out.kind === "not_computable") {
      expect(out.reason).toBe("fewer_than_10_common_laps");
      expect(out.text).toBe("Only 7 laps were run by both drivers.");
    }
  });

  it("6b. an unavailable session surfaces the server reason and draws nothing", () => {
    const out = segmentDrawSpec(get("unavailable"));
    expect(out.kind).toBe("unavailable");
    expect(out.segments).toHaveLength(0);
    if (out.kind === "unavailable") expect(out.reason).toBe("minisectors_not_persisted");
  });

  it("7. the spec never produces a per-driver count, tally, share or ordering of segments", () => {
    // Walk every field of every spec. Only these keys may exist: a tally, share or ranking
    // would need a new one, so adding any field is a decision this test forces into review.
    const ALLOWED = new Set([
      "kind", "segments", "headline", "reason", "text", "commonLaps",
      "index", "path", "tint", "opacity", "label", "leaning", "direction",
    ]);
    const walk = (v: unknown, where: string) => {
      if (Array.isArray(v)) return v.forEach((x, i) => walk(x, `${where}[${i}]`));
      if (v && typeof v === "object") {
        for (const [k, x] of Object.entries(v)) {
          if (where.endsWith(".path") || /\.path\[\d+\]$/.test(where)) continue;
          expect(ALLOWED.has(k), `${where}.${k} is not an allowed spec field`).toBe(true);
          walk(x, `${where}.${k}`);
        }
      }
    };
    for (const [name, p] of fixtures) walk(segmentDrawSpec(p), name);
    // The headline text is the server sentence verbatim: nothing appended, nothing counted.
    for (const [name, p] of available) {
      const spec = segmentDrawSpec(p);
      if (spec.kind === "map") expect(spec.headline.text, name).toBe(p.headline?.sentence);
    }
  });

  it("paths pass through untouched", () => {
    const spec = segmentDrawSpec(pair);
    if (spec.kind !== "map") throw new Error("expected a map");
    pair.segments.forEach((s, i) => expect(spec.segments[i]?.path).toBe(s.path));
  });

  it("sweep: no spec string is NaN/undefined and every opacity and coordinate is finite", () => {
    for (const [name, p] of fixtures) {
      const spec = segmentDrawSpec(p);
      const strings: string[] = [];
      if (spec.kind === "map") {
        strings.push(spec.headline.text);
        for (const s of spec.segments) {
          if (s.label) strings.push(s.label);
          expect(Number.isFinite(s.opacity), `${name} opacity`).toBe(true);
          for (const pt of s.path) expect(pt.every(Number.isFinite), `${name} path`).toBe(true);
        }
      }
      for (const t of strings) expect(t, name).not.toMatch(/NaN|undefined/);
    }
  });
});

describe("the printed segment list", () => {
  it("is in lap order, interleaved: never grouped, sorted or ordered by driver", () => {
    for (const [name, p] of available) {
      const spec = segmentDrawSpec(p);
      if (spec.kind !== "map") continue;
      const list = claimedSegments(spec);
      const indices = list.map((x) => x.index);
      expect(indices, name).toEqual([...indices].sort((a, b) => a - b));
      // exactly the distinguishable segments, in the payload order
      expect(indices, name).toEqual(p.segments.filter((s) => s.distinguishable).map((s) => s.index));
    }
    // The real signs-disagree pair interleaves its drivers (PER, NOR, NOR, NOR, PER, NOR), so
    // a list grouped by driver would differ from lap order here.
    const spec = segmentDrawSpec(get("signs-disagree"));
    if (spec.kind !== "map") throw new Error("expected a map");
    const drivers = claimedSegments(spec).map((x) => x.label.split(" ")[0]);
    expect(drivers).toEqual(["PER", "NOR", "NOR", "NOR", "PER", "NOR"]);
  });
});

describe("inkOpacity", () => {
  it("is strictly increasing across the whole 0.25-1 range of distinguishable intensities", () => {
    let prev = -Infinity;
    for (let i = 25; i <= 100; i++) {
      const out = inkOpacity(i / 100);
      expect(out, `intensity ${i / 100}`).toBeGreaterThan(prev);
      prev = out;
    }
  });
  it("keeps the weakest claim visible, the strongest solid, and never exceeds 1", () => {
    expect(inkOpacity(0.25)).toBeGreaterThanOrEqual(0.6);
    expect(inkOpacity(1)).toBe(1);
  });
  it("a proven segment and a leaning one render measurably differently, the weakest proven still well above leaning", () => {
    expect(inkOpacity(0.25) - inkOpacity(0, true)).toBeGreaterThanOrEqual(0.25);
    // monotonic within the proven set is unchanged by the leaning ramp
    expect(inkOpacity(0.25)).toBeLessThan(inkOpacity(0.26));
  });
  it("renders segments of different intensity visibly differently and in the same order (real data)", () => {
    for (const [name, p] of available) {
      const tinted = p.segments.filter((s) => s.distinguishable);
      for (const a of tinted) {
        for (const b of tinted) {
          if (a.intensity < b.intensity) {
            expect(inkOpacity(a.intensity), name).toBeLessThan(inkOpacity(b.intensity));
          }
        }
      }
    }
  });
});

describe("unavailableText", () => {
  it("is a sentence, not the machine enum", () => {
    const text = unavailableText("minisectors_not_persisted");
    expect(text).not.toContain("minisectors_not_persisted");
    expect(text).toMatch(/^This session has no track map/);
    expect(unavailableText("something_new")).toMatch(/^This session has no track map/);
  });
});

import { describe, expect, it } from "vitest";
import { cornerDrawSpec, cornersNoticeText } from "@/lib/corner-spec";
import { pointAlongPath, type Pt } from "@/lib/track-geometry";
import { segmentDrawSpec } from "@/lib/track-map-spec";
import type { TrackMapCornersReason, TrackMapPayload } from "@/lib/types";

const modules = import.meta.glob("../fixtures/track-map-*.json", { eager: true, import: "default" });
const fixtures = Object.entries(modules).map(([file, p]) => [
  file.split("/").pop() ?? file,
  p as TrackMapPayload,
]) as [string, TrackMapPayload][];
const real = fixtures.find(([n]) => n.includes("corners-nor-ver"))?.[1];
if (!real?.corners?.items) throw new Error("the real China 2024 corners fixture is missing");
const clone = (p: TrackMapPayload) => structuredClone(p);

/** The one shape a marker's text may have: "Turn 7A", a lap position, a residual. No name. */
const MARKER_TEXT = /^Turn \d+[A-Z]? · \d+% round the lap · \d+(\.\d+)? m from our outline$/;

const markersOf = (p: TrackMapPayload) => {
  const c = cornerDrawSpec(p);
  if (c.kind !== "markers") throw new Error(`expected markers, got ${c.kind}`);
  return c;
};

describe("cornerDrawSpec: absence never blocks the map", () => {
  it("1. corners null or missing -> no markers, and the map still has all 25 segments", () => {
    for (const [name, p] of fixtures) {
      if (!p.available) continue;
      const without = { ...clone(p), corners: null };
      expect(cornerDrawSpec(without).kind, name).toBe("none");
      const spec = segmentDrawSpec(without);
      if (spec.kind !== "map") throw new Error(`${name}: expected a map`);
      expect(spec.segments, name).toHaveLength(25);
    }
  });

  const reasons: [TrackMapCornersReason, "none" | "notice"][] = [
    ["corners_not_derived", "none"],
    ["corners_unreadable", "notice"],
    ["outline_changed_since_corners_were_derived", "notice"],
    ["no_profile", "none"],
  ];
  for (const [reason, kind] of reasons) {
    it(`2. ${reason} -> ${kind}, and all 25 segments still draw`, () => {
      const p = clone(real);
      p.corners = { available: false, reason };
      expect(cornerDrawSpec(p).kind).toBe(kind);
      const spec = segmentDrawSpec(p);
      if (spec.kind !== "map") throw new Error("expected a map");
      expect(spec.segments).toHaveLength(25);
    });
  }

  it("2b. the two reasons worth saying are worded differently and the stale one says so", () => {
    const stale = cornersNoticeText("outline_changed_since_corners_were_derived");
    const fault = cornersNoticeText("corners_unreadable");
    expect(stale).not.toBe(fault);
    expect(stale).toMatch(/re-derived/);
    expect(fault).toMatch(/fault/);
    // A stale payload that still carries items must NOT draw them.
    const p = clone(real);
    p.corners = { ...(p.corners as object), available: false, reason: "outline_changed_since_corners_were_derived" } as never;
    expect(cornerDrawSpec(p).kind).toBe("notice");
  });

  it("2c. the corner layer changes nothing about the segments or the headline", () => {
    const withC = segmentDrawSpec(real);
    const withoutC = segmentDrawSpec({ ...clone(real), corners: null });
    expect(withC).toEqual(withoutC);
  });
});

describe("cornerDrawSpec: a corner is a position, never a name", () => {
  it("3. markers carry exactly these keys: no name and no segment name, ever", () => {
    for (const m of markersOf(real).markers) {
      expect(Object.keys(m).sort()).toEqual(["at", "key", "label", "lapText", "residualText", "text"]);
    }
    // segment_index is read for position only and never comes out the other side. (Checked on
    // the markers; the server's own position_note passes through verbatim and mentions it.)
    expect(JSON.stringify(markersOf(real).markers)).not.toMatch(/segment/i);
  });

  it("3b. every marker's text is the fixed shape: a number, a lap position, a residual", () => {
    for (const m of markersOf(real).markers) expect(m.text, m.label).toMatch(MARKER_TEXT);
  });

  it("3c. a server item that smuggles a name through never reaches the output", () => {
    const p = clone(real);
    const item = p.corners?.items?.[0] as Record<string, unknown>;
    item["name"] = "Hairpin";
    item["corner_name"] = "Hairpin";
    expect(JSON.stringify(cornerDrawSpec(p))).not.toMatch(/Hairpin/);
  });

  it("3d. SegmentSpec gained no field: corners never become a segment attribute", () => {
    const spec = segmentDrawSpec(real);
    if (spec.kind !== "map") throw new Error("expected a map");
    for (const s of spec.segments) {
      expect(Object.keys(s).sort()).toEqual(["index", "label", "leaning", "opacity", "path", "tint"]);
      expect(s.label ?? "").not.toMatch(/turn/i);
    }
  });

  it("3e. the server's disclosure and position note pass through verbatim", () => {
    const c = markersOf(real);
    expect(c.disclosure).toBe(real.corners?.disclosure);
    expect(c.positionNote).toBe(real.corners?.position_note);
    expect(c.disclosure).toMatch(/not official FIA data/);
  });
});

describe("cornerDrawSpec: what the markers are", () => {
  it("4. a non-null letter is part of the label (7A): real data cannot reach this path", () => {
    const p = clone(real);
    const items = p.corners?.items;
    if (!items?.[6]) throw new Error("need a 7th corner");
    items[6].number = 7;
    items[6].letter = "A";
    const m = markersOf(p).markers[6];
    expect(m?.label).toBe("7A");
    expect(m?.text).toMatch(/^Turn 7A · /);
    expect(m?.text).toMatch(MARKER_TEXT);
  });

  it("5. two corners in one segment are both kept: nothing is deduplicated or dropped", () => {
    const items = real.corners?.items ?? [];
    const bySeg = new Map<number, number>();
    for (const it of items) bySeg.set(it.segment_index, (bySeg.get(it.segment_index) ?? 0) + 1);
    expect(Math.max(...bySeg.values()), "the China fixture shares a segment between corners").toBeGreaterThan(1);
    expect(markersOf(real).markers).toHaveLength(items.length);
    expect(markersOf(real).markers.map((m) => m.label)).toEqual(items.map((it) => String(it.number)));
  });

  it("6. a corner with no usable residual is neither drawn nor listed", () => {
    const p = clone(real);
    const items = p.corners?.items;
    if (!items) throw new Error("no items");
    (items[0] as { projection_residual_m: unknown }).projection_residual_m = null;
    (items[1] as { projection_residual_m: unknown }).projection_residual_m = Number.NaN;
    const labels = markersOf(p).markers.map((m) => m.label);
    expect(labels).toHaveLength(items.length - 2);
    expect(labels).not.toContain("1");
    expect(labels).not.toContain("2");
  });

  it("7. the server's x/y is used as given when present", () => {
    const p = clone(real);
    const first = p.corners?.items?.[0];
    if (!first) throw new Error("no items");
    first.x = 123.5;
    first.y = -45.25;
    expect(markersOf(p).markers[0]?.at).toEqual([123.5, -45.25]);
  });

  it("8. without x/y, the interim position lies on that corner's OWN segment path", () => {
    for (const [i, m] of markersOf(real).markers.entries()) {
      const item = real.corners?.items?.[i];
      const seg = real.segments.find((s) => s.index === item?.segment_index);
      if (!seg || !m.at) throw new Error(`corner ${m.label} unplaced`);
      const onPath = seg.path.some((a, k) => {
        const b = seg.path[k + 1];
        if (!b) return false;
        return distToEdge(m.at as Pt, a as Pt, b as Pt) < 1e-6;
      });
      expect(onPath, `turn ${m.label}`).toBe(true);
    }
  });

  it("9. sweep: no corner string is NaN, undefined, 0:00.000 or has a leading minus", () => {
    for (const [name, p] of fixtures) {
      const c = cornerDrawSpec(p);
      const strings: string[] = [];
      if (c.kind === "markers") {
        strings.push(c.disclosure, c.positionNote, ...(c.residualSummary ? [c.residualSummary] : []));
        for (const m of c.markers) {
          strings.push(m.label, m.lapText, m.residualText, m.text);
          if (m.at) expect(m.at.every(Number.isFinite), `${name} turn ${m.label}`).toBe(true);
        }
      }
      if (c.kind === "notice") strings.push(c.text);
      for (const t of strings) {
        expect(t, name).not.toMatch(/NaN|undefined|0:00\.000/);
        expect(t, name).not.toMatch(/^-/);
      }
    }
  });
});

describe("pointAlongPath (temporary interim)", () => {
  const line: Pt[] = [
    [0, 0],
    [10, 0],
    [10, 10],
  ];
  it("walks one path by length: ends and the corner joint", () => {
    expect(pointAlongPath(line, 0)).toEqual([0, 0]);
    expect(pointAlongPath(line, 1)).toEqual([10, 10]);
    expect(pointAlongPath(line, 0.5)).toEqual([10, 0]);
    expect(pointAlongPath(line, 0.75)).toEqual([10, 5]);
  });
  it("a repeated point adds a zero-length edge and moves nothing", () => {
    const dup: Pt[] = [[0, 0], [10, 0], [10, 0], [10, 10]];
    for (const f of [0, 0.25, 0.5, 0.75, 1]) expect(pointAlongPath(dup, f)).toEqual(pointAlongPath(line, f));
  });
  it("degenerate input never yields NaN", () => {
    expect(pointAlongPath([], 0.5)).toBeNull();
    expect(pointAlongPath([[1, 2]], 0.5)).toEqual([1, 2]);
    expect(pointAlongPath([[1, 2], [1, 2]], 0.5)).toEqual([1, 2]);
    expect(pointAlongPath(line, Number.NaN)).toBeNull();
  });
});

function distToEdge(p: Pt, a: Pt, b: Pt): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

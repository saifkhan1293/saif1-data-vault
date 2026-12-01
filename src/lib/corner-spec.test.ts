import { describe, expect, it } from "vitest";
import { GENERIC_ATTRIBUTION, NOT_FOR_READERS, attributionFor, cornerDrawSpec, cornersNoticeText } from "@/lib/corner-spec";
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

/** The one shape a marker's hover text may have: "Turn 7" or "Turn 7A". No lap position, no
 *  residual, no name. */
const MARKER_TEXT = /^Turn \d+[A-Z]?$/;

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
      expect(Object.keys(m).sort()).toEqual(["at", "key", "label", "text"]);
    }
    // segment_index is read for position only and never comes out the other side. (Checked on
    // the markers; the server's own position_note passes through verbatim and mentions it.)
    expect(JSON.stringify(markersOf(real).markers)).not.toMatch(/segment/i);
  });

  it("3b. every marker's hover is only the corner number: no lap position, no residual", () => {
    for (const m of markersOf(real).markers) expect(m.text, m.label).toMatch(MARKER_TEXT);
    // The server's residuals and lap fractions never reach a string the spec outputs.
    const out = JSON.stringify(markersOf(real).markers);
    expect(out).not.toMatch(/round the lap|from our outline/);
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

  it("3e. one short attribution line, and none of the long form reaches the output", () => {
    const c = markersOf(real);
    // Composed from the server's own `source` phrase: the identity is not typed in TypeScript.
    expect(c.attribution).toBe(attributionFor(real.corners?.source));
    expect(c.attribution).toContain(real.corners?.source ?? "never");
    expect(c.attribution).toMatch(/MultiViewer/);
    // The source phrase already names FastF1 and MultiViewer: neither is said twice.
    expect(c.attribution.match(/MultiViewer/g)).toHaveLength(1);
    expect(c.attribution.match(/FastF1/g)).toHaveLength(1);
    expect(c.attribution).toMatch(/third-party/);
    expect(c.attribution).toMatch(/not official FIA data/);
    expect(c.attribution).toMatch(/not derived by SAIF1/);
    expect(c.attribution.length).toBeLessThan(200);
    // No residual figures (the "1" in SAIF1 is the brand), no snake_case token, no developer words.
    expect(c.attribution).not.toMatch(/\d+(\.\d+)? ?m\b|_|residual|lap_fraction|segment/i);
    // The server's long disclosure, position note and residual summary are not passed on.
    expect(Object.keys(c).sort()).toEqual(["attribution", "kind", "markers"]);
    expect(JSON.stringify(c)).not.toContain(real.corners?.disclosure ?? "never");
    expect(JSON.stringify(c)).not.toContain(real.corners?.position_note ?? "never");
  });

  it("3e2. a bad or missing `source` falls back to the generic line, and the markers still draw", () => {
    const bad = [
      "MultiViewer (api.multiviewer.app), residual_median_m 5.2",
      "MultiViewer, median 5.2 m",
      "corner_source",
      "segment 14",
      "",
      "   ",
    ];
    for (const source of bad) {
      expect(attributionFor(source), JSON.stringify(source)).toBe(GENERIC_ATTRIBUTION);
      const p = clone(real);
      if (p.corners) p.corners.source = source;
      const c = markersOf(p);
      expect(c.attribution, JSON.stringify(source)).toBe(GENERIC_ATTRIBUTION);
      // Good geometry is not withheld because a metadata string was unfit.
      expect(c.markers, JSON.stringify(source)).toHaveLength(real.corners?.items?.length ?? -1);
      expect(c.markers.every((m) => m.at !== null)).toBe(true);
    }
    const noSource = clone(real);
    if (noSource.corners) delete noSource.corners.source;
    expect(markersOf(noSource).attribution).toBe(GENERIC_ATTRIBUTION);
    // The generic line names no one and still carries the obligation.
    expect(GENERIC_ATTRIBUTION).not.toMatch(/MultiViewer|FastF1/);
    expect(GENERIC_ATTRIBUTION).toMatch(/third-party/);
    expect(GENERIC_ATTRIBUTION).toMatch(/not official FIA data/);
    expect(GENERIC_ATTRIBUTION).toMatch(/not derived by SAIF1/);
    expect(GENERIC_ATTRIBUTION).not.toMatch(NOT_FOR_READERS);
    // And the real source is used as given, not the generic line.
    expect(attributionFor(real.corners?.source)).not.toBe(GENERIC_ATTRIBUTION);
  });

  it("3e3. markers are never drawn without some attribution", () => {
    for (const source of [undefined, "", "x_y", real.corners?.source]) {
      const p = clone(real);
      if (p.corners) {
        if (source === undefined) delete p.corners.source;
        else p.corners.source = source;
      }
      const c = markersOf(p);
      expect(c.markers.length).toBeGreaterThan(0);
      expect(c.attribution.length).toBeGreaterThan(0);
      expect(c.attribution).toMatch(/not official FIA data/);
    }
  });

  it("3f. the attribution appears only where markers do", () => {
    for (const reason of ["corners_unreadable", "outline_changed_since_corners_were_derived"] as const) {
      const p = clone(real);
      p.corners = { available: false, reason };
      expect(JSON.stringify(cornerDrawSpec(p))).not.toMatch(/MultiViewer/);
    }
    expect(JSON.stringify(cornerDrawSpec({ ...clone(real), corners: null }))).not.toMatch(/MultiViewer/);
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
    expect(m?.text).toBe("Turn 7A");
    expect(m?.text).toMatch(MARKER_TEXT);
    // And with no letter it is just the number.
    expect(markersOf(real).markers[6]?.text).toBe("Turn 7");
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

  it("7. every marker sits exactly on the server's x/y, untransformed", () => {
    const items = real.corners?.items ?? [];
    markersOf(real).markers.forEach((m, i) => {
      expect(m.at, `turn ${m.label}`).toEqual([items[i]?.x, items[i]?.y]);
    });
    const p = clone(real);
    const first = p.corners?.items?.[0];
    if (!first) throw new Error("no items");
    first.x = 123.5;
    first.y = -45.25;
    expect(markersOf(p).markers[0]?.at).toEqual([123.5, -45.25]);
  });

  it("8. a corner the server gave no point for is listed but never drawn or guessed", () => {
    const p = clone(real);
    const items = p.corners?.items;
    if (!items) throw new Error("no items");
    delete (items[0] as { x?: number }).x;
    (items[1] as { y: unknown }).y = null;
    const ms = markersOf(p).markers;
    expect(ms).toHaveLength(items.length);
    expect(ms[0]?.at).toBeNull();
    expect(ms[1]?.at).toBeNull();
    expect(ms.slice(2).every((m) => m.at !== null)).toBe(true);
  });

  it("9. sweep: no corner string is NaN, undefined, 0:00.000 or has a leading minus", () => {
    for (const [name, p] of fixtures) {
      const c = cornerDrawSpec(p);
      const strings: string[] = [];
      if (c.kind === "markers") {
        strings.push(c.attribution);
        for (const m of c.markers) {
          strings.push(m.label, m.text);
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

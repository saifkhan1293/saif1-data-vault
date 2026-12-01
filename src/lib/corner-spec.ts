import type { Pt } from "@/lib/track-geometry";
import type { TrackMapPayload } from "@/lib/types";

/**
 * The rendering decision for the corner markers, as a pure function of the server's payload.
 *
 * A corner is a POSITION, not a label. Nothing here names a segment after a corner, and nothing
 * names a corner: the source (MultiViewer, as read by FastF1) has columns X, Y, Number, Letter,
 * Angle, Distance and no name, so a name would be typed by us, an invented fact presented as
 * data. `segment_index` is never output: position comes only from the server's projected
 * x/y, and a corner with none is listed in text but not drawn. Markers are an annotation layer over the segments; they never change a segment's
 * tint, opacity, label or the headline, and their absence never blocks the map.
 *
 * Provenance is one short attribution line (attributionFor): our template, with the source's
 * identity taken from the server's `source` field rather than typed here. It says where the
 * numbers come from, not what they found. The server's longer disclosure, its position note and
 * its residual figures are deliberately not shown to readers (they stay in the artifact and API
 * as verification evidence). Markers are never drawn without some attribution: a missing or
 * unfit `source` falls back to a generic line, and the markers still draw.
 */

/** Anything that must never appear in the reader-facing attribution: a figure in metres or a
 *  snake_case / developer token. The source string is server-supplied, so it is checked. */
export const NOT_FOR_READERS = /\d+(\.\d+)? ?m\b|_|residual|lap_fraction|segment/i;

/** Said when the server's `source` is missing or unfit for readers: it names no one, so it
 *  cannot duplicate or misstate the provenance, and still says what the reader must know. */
export const GENERIC_ATTRIBUTION =
  "Corner numbers are third-party hand-made circuit data, not official FIA data, and not derived by SAIF1.";

/**
 * The attribution sentence, never empty. `source` is the server's own phrase (e.g. "MultiViewer
 * (api.multiviewer.app), read through FastF1's mvapi"), so the provenance identity is not typed
 * here. When there is no usable source, the generic line is used instead: the marker positions
 * are separate fields and stay good, so they are still drawn, always with some attribution.
 */
export function attributionFor(source: string | undefined | null): string {
  const name = source?.trim();
  if (!name || NOT_FOR_READERS.test(name)) return GENERIC_ATTRIBUTION;
  return `Corner numbers are hand-made circuit data from ${name}: third-party, not official FIA data, and not derived by SAIF1.`;
}

export type CornerMarker = {
  /** Stable key. The server order is track order; markers are neither sorted nor deduplicated. */
  key: string;
  /** "7" or "7A": the third-party number, with its letter when there is one. */
  label: string;
  /** Where to draw it, in the same raw frame as segment paths (the component applies the view
   *  transform). Null when no position could be given: it is still listed in text. */
  at: Pt | null;
  /** What the marker says on hover: the corner number and nothing else ("Turn 7", "Turn 7A").
   *  Lap position and the projection residual are coordinates and an engineering metric, not
   *  reader information, so they are not printed anywhere. */
  text: string;
};

export type CornerSpec =
  /** Nothing to draw and nothing to say (no payload, not derived, no profile). */
  | { kind: "none" }
  /** No markers, but the reader is told why: a fault, or markers that would be stale. */
  | { kind: "notice"; reason: string; text: string }
  | {
      kind: "markers";
      markers: CornerMarker[];
      attribution: string;
    };

/** Our wording for the two reasons worth saying; the server sends only the machine enum. */
export function cornersNoticeText(reason: string): string {
  if (reason === "outline_changed_since_corners_were_derived") {
    return "Corner numbers are hidden for this session: its track outline was re-derived after its corners were, so the markers would sit in the wrong places.";
  }
  return "Corner numbers could not be read for this session. That is a fault, not an absence of corners.";
}

export function cornerDrawSpec(payload: TrackMapPayload): CornerSpec {
  const c = payload.corners;
  if (!payload.available || !c) return { kind: "none" };
  if (!c.available) {
    if (c.reason === "corners_unreadable" || c.reason === "outline_changed_since_corners_were_derived") {
      return { kind: "notice", reason: c.reason, text: cornersNoticeText(c.reason) };
    }
    return { kind: "none" };
  }

  const attribution = attributionFor(c.source);

  // A corner with no usable residual is a corner we cannot vouch for the placement of: it is
  // not drawn (the server omits over-ceiling corners; this guards a null). The residual itself
  // is checked here and never printed.
  const usable = (c.items ?? []).filter(
    (it) => Number.isFinite(it.projection_residual_m) && Number.isFinite(it.lap_fraction),
  );
  const markers: CornerMarker[] = usable.map((it, i) => {
    const label = `${it.number}${it.letter ?? ""}`;
    // The server's own projected foot point, in the same frame as the segment paths. Nothing is
    // computed here: a corner the server gave no point for is listed but not drawn.
    const at: Pt | null =
      Number.isFinite(it.x) && Number.isFinite(it.y) ? [it.x, it.y] : null;
    return {
      key: `${i}-${label}`,
      label,
      at,
      text: `Turn ${label}`,
    };
  });

  return {
    kind: "markers",
    markers,
    attribution,
  };
}

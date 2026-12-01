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
 * Provenance is one short attribution line (CORNER_ATTRIBUTION, our wording: it says where the
 * numbers come from, not what they found). The server's longer disclosure, its position note and
 * its residual figures are deliberately not shown to readers.
 */

/** Where the corner numbers come from. Attribution, not a finding; the backend owns the long form. */
export const CORNER_ATTRIBUTION =
  "Corner numbers are from MultiViewer's hand-made circuit data, read through FastF1: third-party, not official FIA data, and not derived by SAIF1.";

export type CornerMarker = {
  /** Stable key. The server order is track order; markers are neither sorted nor deduplicated. */
  key: string;
  /** "7" or "7A": the third-party number, with its letter when there is one. */
  label: string;
  /** Where to draw it, in the same raw frame as segment paths (the component applies the view
   *  transform). Null when no position could be given: it is still listed in text. */
  at: Pt | null;
  /** Position round the lap as printed text, e.g. "10% round the lap". */
  lapText: string;
  /** Metres from our outline, printed, because it is the honesty measure. */
  residualText: string;
  /** The one line carrying every fact about the marker (list entry and hover). */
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

const metres = (m: number) => `${m.toFixed(m < 1 ? 2 : 1)} m`;

export function cornerDrawSpec(payload: TrackMapPayload): CornerSpec {
  const c = payload.corners;
  if (!payload.available || !c) return { kind: "none" };
  if (!c.available) {
    if (c.reason === "corners_unreadable" || c.reason === "outline_changed_since_corners_were_derived") {
      return { kind: "notice", reason: c.reason, text: cornersNoticeText(c.reason) };
    }
    return { kind: "none" };
  }

  // A corner with no usable residual is a corner we cannot vouch for the placement of: it is
  // not drawn and not listed (the server omits over-ceiling corners; this guards a null).
  const usable = (c.items ?? []).filter(
    (it) => Number.isFinite(it.projection_residual_m) && Number.isFinite(it.lap_fraction),
  );
  const markers: CornerMarker[] = usable.map((it, i) => {
    const label = `${it.number}${it.letter ?? ""}`;
    // The server's own projected foot point, in the same frame as the segment paths. Nothing is
    // computed here: a corner the server gave no point for is listed but not drawn.
    const at: Pt | null =
      Number.isFinite(it.x) && Number.isFinite(it.y) ? [it.x, it.y] : null;
    const lapText = `${Math.round(it.lap_fraction * 100)}% round the lap`;
    const residualText = `${metres(it.projection_residual_m)} from our outline`;
    return {
      key: `${i}-${label}`,
      label,
      at,
      lapText,
      residualText,
      text: `Turn ${label} · ${lapText} · ${residualText}`,
    };
  });

  return {
    kind: "markers",
    markers,
    attribution: CORNER_ATTRIBUTION,
  };
}

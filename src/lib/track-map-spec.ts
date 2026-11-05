import { formatMargin } from "@/lib/format";
import type { TrackMapPayload } from "@/lib/types";

/**
 * The rendering decision for the track map, as a pure function of the server's payload.
 * The component draws this spec and decides nothing.
 *
 * Methodology lives in Python. Which segments are distinguishable, which driver spent less
 * time, whether a direction may be asserted at all, and how strongly to colour a segment
 * (`intensity`) are all in the payload. This function only maps those values onto drawing
 * terms. It never computes, rescales, clamps or floors a number, never infers a direction
 * from anything but the fields the server named for that purpose, and never gives a segment
 * a direction colour or a driver name unless the server marked it `distinguishable`.
 */

/** Which requested driver a colour stands for, by position in `requested` (a, b, c). */
export type Tint = "neutral" | "first" | "second" | "third";

export type SegmentSpec = {
  index: number;
  /** Straight from the payload, never resampled. */
  path: [number, number][];
  tint: Tint;
  /** The payload's `intensity`, unchanged. */
  opacity: number;
  /** Text carrying the same fact as the colour. Null unless the segment is distinguishable. */
  label: string | null;
};

export type HeadlineSpec = {
  text: string;
  /** The laps every figure rests on. Always printed beside the figure. */
  commonLaps: number;
  /** "none" whenever the server asserts no direction (signs disagree, or a triple). */
  direction: "first" | "second" | "none";
};

export type TrackMapSpec =
  | { kind: "unavailable"; reason: string; segments: [] }
  | { kind: "not_computable"; reason: string; text: string; commonLaps: number | null; segments: [] }
  | { kind: "map"; segments: SegmentSpec[]; headline: HeadlineSpec };

const SLOTS: Tint[] = ["first", "second", "third"];

export function segmentDrawSpec(payload: TrackMapPayload): TrackMapSpec {
  if (!payload.available) {
    return {
      kind: "unavailable",
      reason: payload.unavailable_reason ?? "unavailable",
      segments: [],
    };
  }
  const headline = payload.headline;
  if (!headline || !headline.computable || payload.segments.length === 0) {
    // Never a grey lap: no segments at all, and the server's reason and sentence instead.
    return {
      kind: "not_computable",
      reason: headline?.not_computable_reason ?? (headline ? "segments_missing" : "no_headline"),
      text: headline?.sentence ?? "",
      commonLaps: headline?.common_laps ?? null,
      segments: [],
    };
  }

  const requested = payload.requested ?? [];
  const slotOf = (code: string | null): Tint => {
    const i = code === null ? -1 : requested.indexOf(code);
    return SLOTS[i] ?? "neutral";
  };

  const segments: SegmentSpec[] = payload.segments.map((s) => {
    const claim = s.distinguishable && s.less_time_driver !== null;
    return {
      index: s.index,
      path: s.path,
      tint: claim ? slotOf(s.less_time_driver) : "neutral",
      opacity: s.intensity,
      label: claim ? `${s.less_time_driver} spent ${formatMargin(s.magnitude_s)} less` : null,
    };
  });

  // A direction exists only where the server supplied one (it is null when the two
  // measures disagree on sign, and a triple has none). Nothing else is consulted.
  const less = headline.direction?.less_time_driver ?? null;
  const direction = payload.kind === "pair" ? slotOf(less) : "neutral";

  return {
    kind: "map",
    segments,
    headline: {
      text: headline.sentence,
      commonLaps: headline.common_laps,
      direction: direction === "first" || direction === "second" ? direction : "none",
    },
  };
}

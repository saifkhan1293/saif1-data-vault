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
 * a driver NAME (label) unless the server marked it `distinguishable`. By the owner's decision
 * a pair's segment inside the noise threshold is still tinted by the sign of the server's own
 * `difference_s` (marked `leaning`); only an exactly equal segment stays neutral.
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
  /**
   * True when the segment is tinted by the SIGN of the server's per-segment difference although
   * the server did not mark it distinguishable (a gap inside the noise threshold). It is
   * coloured at the owner's request (any gap decides a segment, grey only when exactly equal),
   * never labelled, and the component says so in its legend.
   */
  leaning: boolean;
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
  | {
      kind: "not_computable";
      reason: string;
      text: string;
      commonLaps: number | null;
      segments: [];
    }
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

  // A pair's `difference_s` is first minus second (negative = first spent less). It is the
  // server's own signed value; only its sign is read, and exactly zero stays neutral. A triple
  // has no server field naming a leader below the threshold, so there nothing is inferred.
  // The sign is anchored to `requested`, the order the server computed the difference in
  // (codes[0] minus codes[1]), not to pairs[0], whose order merely happens to agree today.
  const lean = (d: number | undefined): Tint =>
    payload.kind !== "pair" || requested.length !== 2 || d === undefined || d === 0
      ? "neutral"
      : slotOf(d < 0 ? (requested[0] ?? null) : (requested[1] ?? null));

  const segments: SegmentSpec[] = payload.segments.map((s) => {
    const claim = s.distinguishable && s.less_time_driver !== null;
    const leaning = !claim ? lean(s.difference_s) : "neutral";
    return {
      index: s.index,
      path: s.path,
      tint: claim ? slotOf(s.less_time_driver) : leaning,
      opacity: s.intensity,
      label: claim ? `${s.less_time_driver} spent ${formatMargin(s.magnitude_s)} less` : null,
      leaning: !claim && leaning !== "neutral",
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

/**
 * The printed per-segment list. LAP ORDER is load-bearing: interleaved in the order they
 * come round the circuit it reads as places on a track; grouped or sorted by driver it would
 * read as a scoreboard and the eye would do the banned "segments won" sum in one glance.
 * Pinned by a test; do not sort or group.
 */
export function claimedSegments(spec: Extract<TrackMapSpec, { kind: "map" }>) {
  return spec.segments.flatMap((s) =>
    s.label === null ? [] : [{ index: s.index, label: s.label }],
  );
}

/**
 * How a segment's server `intensity` is inked. Intensity is a magnitude and opacity is ink,
 * so some encoding must be chosen. Two ramps, so a segment the method can defend never looks
 * like one whose colour is a coin flip (`leaning`: the gap is inside the noise threshold):
 *  - claimed (distinguishable): 0.6 + 0.4 * intensity, linear and strictly MONOTONIC, so the
 *    weakest claim (intensity 0.25 at the threshold) inks at 0.7 and 1 is solid;
 *  - leaning: a fixed faint 0.35.
 * No clamping, flooring or rescaling inside the claimed set. A neutral segment never comes
 * through here.
 */
export function inkOpacity(intensity: number, leaning = false): number {
  return leaning ? 0.35 : 0.6 + 0.4 * intensity;
}

/** The human sentence for a track map the server reports unavailable. The raw reason is a
 *  machine enum with no sentence beside it, so the wording is ours (presentation). */
export function unavailableText(reason: string): string {
  if (reason === "minisectors_not_persisted") {
    return "This session has no track map yet: it needs telemetry that has not been captured for it.";
  }
  if (reason === "calibration_supports_no_floor") {
    // A DIFFERENT refusal from the one above, and the difference is the whole point: the
    // telemetry is here and the calibration ran. It found no lap count at which this
    // circuit's own instruments back a map, so more laps would not fix it and the wording
    // must not imply waiting. The server refuses this once for the session rather than
    // pair by pair, so the sentence talks about the race, not about these two drivers.
    return "No track map for this race: its own calibration supports one at no lap count, so none is drawn.";
  }
  return "This session has no track map.";
}

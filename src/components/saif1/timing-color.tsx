import { Trophy, Zap } from "lucide-react";

/**
 * F1's own timing-screen colour convention, applied to actual lap times only
 * -- never a median, mean, gap, delta, degradation slope, or pit lane time
 * (pit_lane_time_s is transit time, not a stationary stop; colouring it as a
 * fastest-stop record would misrepresent it, see docs/api_contract.md).
 *
 *   purple  the session's one fastest lap (session.fastest_lap)
 *   green   any other driver's own best lap (race_pace[*].best_lap_time_s)
 *
 * No yellow: "slower than personal best" needs a rolling per-lap comparison
 * that doesn't map onto a settled post-race view.
 *
 * Colour is never the only signal -- each caller pairs it with an icon and a
 * label (or a title attribute), so the meaning survives for a reader who
 * cannot distinguish purple from green.
 */
export type LapTimingKind = "fastest" | "personal-best" | "none";

export function lapTimingKind(params: {
  isSessionFastest: boolean;
  hasOwnBestLap: boolean;
}): LapTimingKind {
  if (params.isSessionFastest) return "fastest";
  if (params.hasOwnBestLap) return "personal-best";
  return "none";
}

export function TimingBadge({ kind }: { kind: LapTimingKind }) {
  if (kind === "none") return null;
  return kind === "fastest" ? (
    <span className="timing-badge is-fastest" title="Fastest lap of the session">
      <Trophy aria-hidden="true" /> FASTEST LAP
    </span>
  ) : (
    <span
      className="timing-badge is-personal-best"
      title="This driver's own best lap of the session"
    >
      <Zap aria-hidden="true" /> PERSONAL BEST
    </span>
  );
}

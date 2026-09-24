import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import type {
  Driver,
  ExclusionReason,
  LapQualityPolicy,
  PositionChange,
  SeasonSessionEntry,
  SessionFile,
  SessionType,
} from "./types";

// ---- queries ----
// Sample-only until the backend ships a season-standings endpoint (per
// advisor ruling: real work, not yet built, do not sum per-session points
// here to fill the gap in the meantime). When it lands, this must carry
// the endpoint's coverage fields (sessions covered, last round included)
// and the UI must label by coverage -- "after round 14", never "current
// standings" -- since 2026 ingestion is partial and will drift further
// behind. Same discipline as the gap definition and pace-policy framing.
export {
  getSeasonSummary,
  getSampleRoundName,
  getSampleRoundCountry,
} from "./sample-season-summary";

export function useSeasons() {
  return useQuery({ queryKey: ["seasons"], queryFn: api.getSeasons });
}

export function useSeasonSessions(year: number | undefined) {
  return useQuery({
    queryKey: ["season-sessions", year],
    queryFn: () => api.getSeasonSessions(year as number),
    enabled: year !== undefined,
  });
}

export function useSession(
  year: number | undefined,
  roundNumber: number | undefined,
  sessionType: SessionType | undefined,
) {
  return useQuery({
    queryKey: ["session", year, roundNumber, sessionType],
    queryFn: () =>
      api.getSession(year as number, roundNumber as number, sessionType as SessionType),
    enabled: year !== undefined && roundNumber !== undefined && sessionType !== undefined,
  });
}

// ---- pure lookups over an already-fetched session ----
// None of these fall back to another driver's or another index's record.
// Missing data returns undefined; the caller decides how to show "missing",
// it is never silently swapped for someone else's numbers.

export function getDriver(session: SessionFile, code: string): Driver | undefined {
  return session.drivers.find((d) => d.driver === code);
}

export function getPositionChange(session: SessionFile, code: string): PositionChange | undefined {
  return session.position_changes.find((p) => p.driver === code);
}

/**
 * The season-sessions list entry for one round/session_type. This is the
 * only source for session_lap_count -- it does not exist on the session
 * file itself (see the comment on PaceRow.total_laps for why race_pace[0]
 * is not a substitute).
 */
export function getSeasonSessionEntry(
  seasonSessions: { sessions: SeasonSessionEntry[] } | undefined,
  roundNumber: number,
  sessionType: SessionType,
): SeasonSessionEntry | undefined {
  return seasonSessions?.sessions.find(
    (s) => s.round_number === roundNumber && s.session_type === sessionType,
  );
}

export type Citation = {
  used: number;
  excluded: number;
  reasons: Record<ExclusionReason, number>;
  policy: LapQualityPolicy;
  policyDescription: string | undefined;
};

/**
 * A citation for one driver's lap-filtering evidence, under one specific
 * policy. There is no default policy: the caller must name the policy the
 * displayed number actually derives from (e.g. a representative-pace value
 * cites the representative_race_pace policy, not all_usable_laps).
 */
export function getCitation(
  session: SessionFile,
  code: string,
  policy: LapQualityPolicy,
): Citation | undefined {
  const record = session.lap_exclusions.find((entry) => entry.driver === code);
  if (!record) return undefined;
  const breakdown = record.policies[policy];
  if (!breakdown) return undefined;
  const reasons = Object.fromEntries(
    Object.entries(breakdown.excluded_by_reason).map(([reason, detail]) => [reason, detail.count]),
  ) as Record<ExclusionReason, number>;
  return {
    used: breakdown.retained_laps,
    excluded: breakdown.excluded_laps,
    reasons,
    policy,
    policyDescription: session.quality_policy_definitions[policy],
  };
}

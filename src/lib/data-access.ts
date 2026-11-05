import { keepPreviousData, useQuery } from "@tanstack/react-query";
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
export function useSeasons() {
  return useQuery({ queryKey: ["seasons"], queryFn: api.getSeasons });
}

/**
 * keepPrevious is only for a season picker that swaps the list in place. Do
 * not use it where the result is looked up against the current year (the
 * race page): the previous year's entry could match the wrong round.
 */
export function useSeasonSessions(year: number | undefined, keepPrevious = false) {
  return useQuery({
    queryKey: ["season-sessions", year],
    queryFn: () => api.getSeasonSessions(year as number),
    enabled: year !== undefined,
    ...(keepPrevious ? { placeholderData: keepPreviousData } : {}),
  });
}

export function useSeasonStandings(year: number | undefined) {
  return useQuery({
    queryKey: ["season-standings", year],
    queryFn: () => api.getSeasonStandings(year as number),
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

/**
 * `drivers` is the picked codes in slot order (A, B, then the optional C).
 * Holes are dropped, so an unset C simply means a two-driver request. The
 * request is held back until there are at least two DISTINCT drivers.
 */
export function useCompare(
  year: number,
  roundNumber: number,
  sessionType: SessionType,
  drivers: readonly (string | undefined)[],
) {
  const codes = drivers.filter((d): d is string => Boolean(d));
  const distinct = new Set(codes).size === codes.length;
  return useQuery({
    queryKey: ["compare", year, roundNumber, sessionType, ...codes],
    queryFn: () => api.getCompare(year, roundNumber, sessionType, codes),
    enabled: codes.length >= 2 && distinct,
    retry: false,
  });
}

/** Same request rules as useCompare; the track map is a separate, heavier payload. */
export function useTrackMap(
  year: number,
  roundNumber: number,
  sessionType: SessionType,
  drivers: readonly (string | undefined)[],
) {
  const codes = drivers.filter((d): d is string => Boolean(d));
  const distinct = new Set(codes).size === codes.length;
  return useQuery({
    queryKey: ["track-map", year, roundNumber, sessionType, ...codes],
    queryFn: () => api.getTrackMap(year, roundNumber, sessionType, codes),
    enabled: codes.length >= 2 && distinct,
    retry: false,
  });
}

/**
 * Polls so a long-open tab (the whole point of a status line meant to be
 * walked past) doesn't keep showing a stale age. null result means
 * ingestion has never run -- render nothing, not an error.
 */
export function useIngestStatus() {
  return useQuery({
    queryKey: ["ingest-status"],
    queryFn: api.getIngestStatus,
    refetchInterval: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
    staleTime: 60 * 1000,
  });
}

export function useClassification(
  year: number | undefined,
  roundNumber: number | undefined,
  sessionType: SessionType | undefined,
) {
  return useQuery({
    queryKey: ["classification", year, roundNumber, sessionType],
    queryFn: () =>
      api.getClassification(year as number, roundNumber as number, sessionType as SessionType),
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

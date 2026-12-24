/**
 * Real SAIF1 API types, generated from docs/api_contract.md and
 * src/fixtures/sample-session.json (2024 Bahrain GP, Round 1, Race).
 *
 * All 19 top-level session-file keys are typed here, per the advisor's
 * scoping ruling: type everything so the contract is fully expressed in
 * code, but wire only what the current pages display. Unwired keys are
 * marked below — they are the roadmap for later rounds, not a gap to
 * close now.
 *
 * WIRED (a real page reads this today): session, drivers, race_pace,
 * stints, tyre_degradation, pit_stops, position_changes, lap_exclusions,
 * track_conditions, quality_policy_definitions.
 *
 * TYPED, NOT WIRED (no current page reads this): schema_version,
 * provenance, compound_performance, position_progression, gap_progression,
 * session_status, fastest_lap, race_control_messages,
 * unrecognized_compound_laps.
 */

export type SessionType = "R" | "S";

// ---- schema_version, provenance (typed, not wired) ----

export type Provenance = {
  data_source: string;
  fastf1_version: string;
  saif1_methodology_version: string;
  generated_at: string;
  /** e.g. "2024-01-R" */
  session_identifier: string;
  lap1_times_source: "ergast" | "unavailable" | "not_applicable" | "unknown";
};

// ---- session ----

export type SessionMeta = {
  year: number;
  event_name: string;
  round_number: number;
  session_type: SessionType;
  location: string;
  country: string;
  /** "YYYY-MM-DD" */
  event_date: string;
  /** ISO datetime */
  session_date: string;
  // No total_laps here -- see the ambiguity noted in the data-layer report.
};

// ---- drivers ----

export type Driver = {
  driver: string;
  driver_number: string;
  full_name: string;
  team: string;
  /** Null in 2/2176 real occurrences -- advisor-measured across all 107 sessions. Cause not documented; render "—". */
  grid_position: number | null;
  /** Null in 2/2176 real occurrences -- same rarity class as grid_position. Render "—". */
  finish_position: number | null;
  status: string;
  points: number;
  laps_completed: number;
  /** Winner's total time; every other driver's gap behind the winner. Null for anyone not classified on the lead lap -- 279/2176 (12.8%), the second most common null in the dataset. */
  finish_time_s: number | null;
};

// ---- race_pace ----

export type PaceRow = {
  driver: string;
  policy: LapQualityPolicy;
  /** Null when usable_laps is 0 -- confirmed against a real case (Monaco 2024, drivers retired lap 1). */
  mean_lap_time_s: number | null;
  median_lap_time_s: number | null;
  best_lap_time_s: number | null;
  usable_laps: number;
  /** This driver's own lap count in this policy -- NOT a session-level total. Do not read index [0] of this array as "the session's lap count": it depends on race_pace being non-empty and on array order (see Ordering guarantees) happening to put the winner first. Use SeasonSessionEntry.session_lap_count instead. */
  total_laps: number;
};

export type RacePace = {
  representative_race_pace: PaceRow[];
  green_flag_pace: PaceRow[];
};

// ---- stints ----

export type Stint = {
  driver: string;
  stint_number: number;
  compound: string;
  start_lap: number;
  end_lap: number;
  stint_length: number;
  lap_times_s: number[];
};

// ---- tyre_degradation ----

export type TyreDegradation = {
  driver: string;
  stint_number: number;
  compound: string;
  /** Null when there are too few usable laps to fit a slope -- 677/4979 (13.6%), the single most common null in the dataset. Render "Too few laps", not "—". */
  slope_s_per_lap: number | null;
  usable_laps: number;
};

// ---- compound_performance (typed, not wired) ----

export type CompoundPerformance = {
  compound: string;
  median_lap_time_s: number;
  usable_laps: number;
};

// ---- pit_stops ----

export type PitStop = {
  driver: string;
  in_lap: number;
  compound_before: string;
  /**
   * Null, along with pit_lane_time_s/tyre_life_out_lap/fresh_after, when
   * the car retired in the pits -- confirmed real case (2024 Britain,
   * RUS's second stop: pitted lap 33, status "Retired", never exited).
   * There is no "after" state to report because there was no exit.
   */
  compound_after: string | null;
  /** Pit entry to exit. Under a red flag this includes the suspension (can exceed 1800s). */
  pit_lane_time_s: number | null;
  /** Null in 3/3226 real occurrences -- rare, cause not documented. Render "—". */
  tyre_life_in_lap: number | null;
  fresh_before: boolean;
  tyre_life_out_lap: number | null;
  fresh_after: boolean | null;
};

// ---- position_changes ----

export type PositionChange = {
  driver: string;
  /** Null in 2/2176 real occurrences -- rare, cause not documented. Render "—". */
  start_position: number | null;
  finish_position: number | null;
  /** Negative = places lost. Do not Math.abs() and re-sign this client-side. Null in 2/2176 occurrences -- render "—", not "0". */
  positions_gained: number | null;
  status: string;
};

// ---- position_progression (typed, not wired) ----

export type PositionProgression = {
  driver: string;
  first_lap: number;
  /** Lap-indexed from first_lap; element i is lap first_lap + i. Can contain null. */
  positions: (number | null)[];
};

// ---- gap_progression (typed, not wired) ----
// The gap-measurement definition (docs/api_contract.md) MUST be shown
// verbatim next to any rendering of gap_ahead_s / gap_leader_s.

export type GapProgression = {
  driver: string;
  first_lap: number;
  gap_ahead_s: (number | null)[];
  gap_leader_s: (number | null)[];
};

// ---- session_status (typed, not wired) ----

export type SessionStatusEntry = {
  time_s: number;
  status: string;
};

// ---- fastest_lap (typed, not wired) ----

export type FastestLap = {
  driver: string;
  lap_number: number;
  lap_time_s: number;
};

// ---- race_control_messages (typed, not wired) ----

export type RaceControlMessage = {
  /** ISO datetime */
  time: string;
  lap: number;
  category: string;
  message: string;
  flag: string | null;
  scope: string | null;
  sector: number | null;
  status: string | null;
  racing_number: string | null;
  drivers: string[];
};

// ---- lap_exclusions ----

export const LAP_QUALITY_POLICIES = [
  "all_usable_laps",
  "representative_race_pace",
  "green_flag_pace",
] as const;
export type LapQualityPolicy = (typeof LAP_QUALITY_POLICIES)[number];

export const EXCLUSION_REASONS = [
  "deleted",
  "pit_in",
  "pit_out",
  "inaccurate",
  "red_flag",
  "safety_car",
  "virtual_safety_car",
  "yellow_flag",
] as const;
export type ExclusionReason = (typeof EXCLUSION_REASONS)[number];

/** Real shape: a reason maps to a {count, lap_numbers} object, not a bare number. */
export type ReasonDetail = {
  count: number;
  lap_numbers: number[];
};

export type ExcludedByReason = Record<ExclusionReason, ReasonDetail>;

export type PolicyBreakdown = {
  retained_laps: number;
  excluded_laps: number;
  excluded_by_reason: ExcludedByReason;
};

export type ExcludedLapDetail = {
  lap_number: number;
  reasons: ExclusionReason[];
  primary_reason: ExclusionReason;
};

export type LapExclusion = {
  driver: string;
  laps_recorded: number;
  excluded_laps_detail: ExcludedLapDetail[];
  policies: Record<LapQualityPolicy, PolicyBreakdown>;
};

// ---- track_conditions ----

export type TrackCondition = {
  condition: string;
  code: string;
  start_lap: number;
  end_lap: number;
};

// ---- unrecognized_compound_laps (typed, not wired) ----
// by_driver maps a driver code to the LIST of lap numbers, not a count --
// confirmed against a populated real example (2023 Canada, round 8):
// {"TSU": [36, 37, ... 70]}, 35 entries. The single fixture this file was
// first built from had an empty {} here, which gave no way to catch this;
// advisor-caught, not self-caught.

export type UnrecognizedCompoundLaps = {
  count: number;
  by_driver: Record<string, number[]>;
};

// ---- quality_policy_definitions ----

export type QualityPolicyDefinitions = Record<LapQualityPolicy, string>;

// ---- the full session file ----

/**
 * Session-level weather (schema 1.5). A range per quantity, NEVER a time series: do not
 * show or imply a trend over the race. `stats_window` says what the ranges cover; with
 * "race_window_with_lead_in" they include the half hour before the start. When
 * `available` is false the block still exists, classification is "unknown" and the
 * range fields are absent. Never read unknown as dry.
 */
export type WeatherRange = { min: number; max: number; mean: number };

export type SessionWeather = {
  available: boolean;
  classification: "dry" | "wet" | "mixed" | "unknown";
  unavailable_reason?: "no_weather_data" | "no_usable_samples" | null;
  unavailable_detail?: string;
  window?: { lead_in_s: number };
  rain?: { race_window_coverage: number };
  air_temp_c?: WeatherRange | null;
  track_temp_c?: WeatherRange | null;
  humidity_pct?: WeatherRange | null;
  stats_window?: "race_window_with_lead_in" | "weather_feed";
};

/**
 * Speed traps (schema 1.6), km/h. `st` is the only trap fit for a headline; `i1`/`i2`/`fl`
 * are supporting. Values are over FastF1's forward-filled series: `carried_forward` of
 * `laps` were supplied by the fill. `feed_regime[trap].regime` is decided by the backend
 * and is only ever mapped, never recomputed from the counts. `laps: 0` means null
 * `median_kmh`/`max_kmh`: show "no data", never 0.
 */
export type TrapId = "st" | "i1" | "i2" | "fl";
export type FeedRegimeKind = "complete" | "deduplicated" | "mixed" | "unknown";
export type FeedRegime = {
  regime: FeedRegimeKind;
  gap_count: number | null;
  equal_adjacent_pairs: number | null;
};
export type TrapSpeed = {
  laps: number;
  carried_forward: number;
  median_kmh: number | null;
  max_kmh: number | null;
};
export type DriverTrapSpeeds = { driver: string; policy_laps: number } & Record<TrapId, TrapSpeed>;
export type SpeedTraps = {
  available: boolean;
  unavailable_reason: string | null;
  feed_regime?: Record<TrapId, FeedRegime>;
  policies?: { policy: string; drivers: DriverTrapSpeeds[] }[];
  definitions?: Record<string, string>;
};

/** Median rests on few laps. A caveat, never a suppression. */
export type FewUsableLapsCaveat = {
  kind: "few_usable_laps";
  threshold: number;
  drivers: { driver: string; usable_laps: number }[];
};

/**
 * `conditions` on the session response (docs/api_contract.md, "Session conditions"): computed
 * at response time, machine values only, no sentence. Not stored in result files, so absent on
 * file fixtures. `weather.classification` is never changed by it. NOTE: this is
 * `sample_caveats` (PLURAL, keyed by pace policy); `/compare` pair policies carry
 * `sample_caveat` (singular). Reading the wrong one is undefined forever, not an error.
 */
export type SessionConditions = {
  weather_available: boolean;
  weather_classification: "dry" | "wet" | "mixed" | "unknown";
  weather_unavailable_reason: string | null;
  wet_tyre_stints: number;
  wet_tyre_drivers: string[];
  kind: CompareConditionsKind | null;
  /** Was the TRACK wet? A different question from `weather_classification`, which answers only
   *  whether sustained rain was RECORDED - and the two diverge, because a track stays wet after
   *  the rain stops. Computed at response time from the rain coverage and the share of laps run
   *  on wet tyres; never stored, and it can only escalate the stored verdict, never soften it.
   *  Absent from an API older than the 2026-12-24 ruling, so treat undefined as "fall back to
   *  weather_classification" rather than as unknown. */
  track_state?: "dry" | "wet" | "mixed" | "unknown";
  /** Share (0-1) of the field's laps run on wet-weather tyres, or null if no stint carried a
   *  lap count. The figure behind `track_state`, for wording, never for re-deciding it. */
  wet_tyre_lap_share?: number | null;
  /** The rule's wet coverage threshold (0-1), computed at response time. Null unless it can
   *  honestly explain this file's stored verdict: then say nothing about a threshold, and
   *  never default it. Explains mixed versus wet only, never dry. */
  wet_race_coverage_threshold?: number | null;
  sample_caveats?: Record<string, FewUsableLapsCaveat | null>;
};

export type SessionFile = {
  schema_version: string;
  weather: SessionWeather;
  /** Spliced in by the session endpoint; absent from persisted result files. */
  conditions?: SessionConditions;
  /** Absent on files older than schema 1.6. */
  speed_traps?: SpeedTraps;
  provenance: Provenance;
  session: SessionMeta;
  drivers: Driver[];
  race_pace: RacePace;
  stints: Stint[];
  tyre_degradation: TyreDegradation[];
  compound_performance: CompoundPerformance[];
  pit_stops: PitStop[];
  position_changes: PositionChange[];
  position_progression: PositionProgression[];
  gap_progression: GapProgression[];
  session_status: SessionStatusEntry[];
  fastest_lap: FastestLap;
  race_control_messages: RaceControlMessage[];
  lap_exclusions: LapExclusion[];
  track_conditions: TrackCondition[];
  unrecognized_compound_laps: UnrecognizedCompoundLaps;
  quality_policy_definitions: QualityPolicyDefinitions;
};

// ---- /seasons/{year}/sessions ----
// Confirmed against docs/api_contract.md re-copied 2026-09-24, byte-identical
// to the backend's own copy. event_date/session_date/location/country/
// winner/schema_version are LIVE. session_lap_count is new and LIVE. Do NOT
// add podium or points -- not live, not approved.

export type SessionWinner = {
  driver: string;
  full_name: string;
};

export type SeasonSessionEntry = {
  year: number;
  round_number: number;
  event_name: string;
  session_type: SessionType;
  event_date: string;
  session_date: string;
  location: string;
  country: string;
  schema_version: string;
  /** {driver} with finish_position == 1, server-computed. Null means no row is classified 1st (e.g. an abandoned race) -- no session in the current 107 has one, but the field stays nullable by contract. */
  winner: SessionWinner | null;
  /** max(drivers[*].laps_completed), server-computed. Null if no driver has a laps_completed value. The only correct source for a session's lap count -- do not read race_pace[0].total_laps for this (see the comment on that field). */
  session_lap_count: number | null;
};

export type SeasonSessionsResponse = {
  year: number;
  sessions: SeasonSessionEntry[];
};

export type SeasonsResponse = {
  seasons: number[];
};

export type HealthResponse = {
  status: string;
  sessions: number;
};

export type ApiErrorBody = {
  detail:
    | string
    | { type: string; loc: (string | number)[]; msg: string; input: unknown }[]
    | NoDataDetail;
};

// ---- /seasons/{year}/standings ----
// Confirmed against docs/api_contract.md (re-copied 2026-09-25) and the live
// response. Every stat carries its own session_types in `rules`; render what
// the API says, never recompute. Coverage must always be shown, as "after
// round N" (last_round_included) -- never "current standings".

export type StandingsCoverage = {
  races_counted: number;
  sprints_counted: number;
  sessions_counted: number;
  first_round_included: number;
  last_round_included: number;
  last_session_date: string;
  race_rounds_included: number[];
  /** Rounds below the last with no Race stored. Normally empty; non-empty means an ingestion hole. */
  rounds_before_last_with_no_race_persisted: number[];
  note: string;
};

export type StandingsRule = {
  session_types: SessionType[];
  definition: string;
};

export type StandingsRuleKey =
  "points" | "wins" | "podiums" | "best_finish" | "races_started" | "races_finished" | "standing";

export type StandingsDriver = {
  standing: number;
  driver: string;
  full_name: string;
  /** Most recent team. */
  team: string;
  /** Every team in order of appearance. */
  teams: string[];
  points: number;
  points_race: number;
  points_sprint: number;
  wins: number;
  podiums: number;
  /** Null if the driver never finished a race. */
  best_finish: number | null;
  races_started: number;
  races_finished: number;
};

export type SeasonStandingsResponse = {
  year: number;
  coverage: StandingsCoverage;
  rules: Record<StandingsRuleKey, StandingsRule>;
  drivers: StandingsDriver[];
};

// ---- /sessions/{year}/{round}/{type}/compare?driver_a=X&driver_b=Y[&driver_c=Z] ----
// Confirmed against docs/api_contract.md on the backend branch
// compare-three-drivers (63cded4) and its live responses: 2024 R1 VER/PER/HAM
// (one same-team pair + two cross-team), 2023 R1 VER/PER/ALO (median and mean
// ORDER the drivers differently), 2023 R3 LEC/VER/HAM (LEC has no usable laps).
//
// BREAKING vs the old two-driver body: there is no a/b slot anywhere. `drivers`
// is a LIST in requested order; same_team, caveat and the pace numbers live on
// each entry of `pairs`; usable_laps is keyed by driver code. Two drivers is
// n=2 of the same shape (one pair). Every delta and every ordering comes from
// the backend -- the frontend computes nothing, and ranks nothing itself.
//
// Render faster_by_median + margin_by_median_s, never the sign of a difference.

export type CompareCaveatKind = "same_team" | "different_team";

export type CompareNotComputable = {
  reason: string;
  drivers: string[];
};

export type ComparePolicy = {
  policy: string;
  /** A minus B; positive = A slower. Null when not computable. Do not derive who was faster from this. */
  median_difference_s: number | null;
  mean_difference_s: number | null;
  /** A driver code, "level" (an exact tie), or null when not computable. */
  faster_by_median: string | null;
  faster_by_mean: string | null;
  /** Always positive when present. */
  margin_by_median_s: number | null;
  /** False = the mean points the other way from the median. Null when not computable. */
  median_and_mean_agree: boolean | null;
  /** Keyed by driver code, e.g. { VER: 51, PER: 52 }. */
  usable_laps: Record<string, number>;
  not_computable: CompareNotComputable | null;
  /** SINGULAR here (this pair, this policy). The session endpoint has `sample_caveats`. */
  sample_caveat?: FewUsableLapsCaveat | null;
};

export type CompareDriverPace = {
  median_lap_time_s: number | null;
  mean_lap_time_s: number | null;
  best_lap_time_s: number | null;
  usable_laps: number;
  total_laps: number;
  excluded_laps: number;
  excluded_by_reason: Record<string, ReasonDetail>;
};

export type CompareStint = {
  stint_number: number;
  compound: string;
  start_lap: number;
  end_lap: number;
  stint_length: number;
};

export type ComparePitStop = {
  in_lap: number;
  compound_before: string;
  compound_after: string | null;
  pit_lane_time_s: number | null;
  tyre_life_in_lap: number | null;
  tyre_life_out_lap: number | null;
  fresh_before: boolean;
  fresh_after: boolean | null;
};

export type CompareDriver = {
  driver: string;
  full_name: string;
  team: string | null;
  grid_position: number | null;
  finish_position: number | null;
  positions_gained: number | null;
  status: string;
  classification: OfficialClassification;
  classification_reason: string | null;
  points: number | null;
  laps_completed: number | null;
  pace: Record<string, CompareDriverPace>;
  stints: { count: number; compounds: string[]; items: CompareStint[] };
  pit_stops: { count: number; in_laps: number[]; items: ComparePitStop[] };
};

/**
 * One pair of the requested drivers. Pairs are (1,2), (1,3), (2,3) over the
 * requested order; `first` is the earlier-requested driver. same_team and
 * caveat are PER PAIR and genuinely differ between pairs: never attach one
 * pair's caveat to another pair's number.
 */
export type ComparePair = {
  first: string;
  second: string;
  same_team: boolean;
  /** Written and chosen by the server; display .text verbatim. */
  caveat: { kind: CompareCaveatKind; text: string };
  policies: Record<string, ComparePolicy>;
};

/**
 * The backend's own ordering of the drivers, fastest first. Never rebuild this
 * client-side. When the two orderings disagree the median one is the headline,
 * and the disagreement is itself the finding.
 */
export type CompareRanking = {
  by_median: string[];
  by_mean: string[];
  median_and_mean_orderings_agree: boolean;
  /** Drivers with no usable laps under this policy: never placed. */
  not_ranked: string[];
};

/**
 * Session-level "did the track change state?" warning (docs/api_contract.md, `conditions`).
 * It is ONE object for the whole comparison, not per pair. Render `caveat.text`
 * verbatim, once, when `caveat` is not null; never write your own, decide whether it
 * applies, or repeat it per pair. `caveat.kind` is for styling only, not logic.
 */
export type CompareConditionsKind =
  "track_changed_state" | "wet_session" | "wet_tyres_in_dry_classification" | "conditions_unknown";

export type CompareConditions = {
  weather_available: boolean;
  weather_classification: "dry" | "wet" | "mixed" | "unknown";
  weather_unavailable_reason: string | null;
  wet_tyre_stints: number;
  wet_tyre_drivers: string[];
  requested_drivers_on_wet_tyres: string[];
  caveat: { kind: CompareConditionsKind; text: string } | null;
};

export type CompareResponse = {
  session: {
    year: number;
    round_number: number;
    session_type: SessionType;
    event_name: string;
    session_date: string;
  };
  conditions: CompareConditions;
  /** The codes asked for, in order (upper-cased by the server). */
  requested: string[];
  /** One full block per driver, in `requested` order. */
  drivers: CompareDriver[];
  pair_order: string;
  pairs: ComparePair[];
  pace: {
    primary_policy: string;
    primary_statistic: string;
    sign_convention: string;
    ranking: Record<string, CompareRanking>;
  };
};

/** 404 body for a refused comparison (docs/api_contract.md "Refusals"). */
export type NoDataDetail = {
  status: "no_data";
  reason: "session_not_persisted" | "driver_not_in_session" | "driver_did_not_run";
  driver: string | null;
};

// ---- /ingest-status ----
// Confirmed against docs/api_contract.md (re-copied 2026-09-29) and the live
// response. THIS IS THE STALENESS SIGNAL: a run that failed recently is worse
// than a healthy run from days ago, so read `outcome` before `age_seconds`.
// Render `age` verbatim -- never compute elapsed time from `timestamp`.

export type IngestOutcome = "ok" | "failed" | "rate_limited";

export type IngestStatus = {
  timestamp: string;
  outcome: IngestOutcome;
  sessions: {
    due: number;
    updated_bookkeeping: number;
    updated_data: number;
    unchanged: number;
    failed: number;
    still_due: number;
  };
  error_summary: string[];
  data_changed_sessions: string[];
  fastf1_version: string;
  methodology_version: string;
  /** Null only if the status file's own timestamp is missing/unparseable. */
  age_seconds: number | null;
  age: string | null;
};

// ---- /sessions/{year}/{round}/{type}/classification ----
// Confirmed against docs/api_contract.md (re-copied 2026-09-29) and the live
// response. Also present on each driver in the /compare response.
// classification/classification_reason come from the backend only -- never
// mapped from `status` client-side (see docs/api_contract.md: "Why derived,
// never looked up from status", the same string means DNS in one session
// and DNF in another). Lapped drivers classify as CLASSIFIED, matching F1's
// own convention -- never rendered as a retirement.

export type OfficialClassification = "DNS" | "DSQ" | "CLASSIFIED" | "DNF";

export type ClassificationDriver = {
  driver: string;
  driver_number: string;
  full_name: string;
  team: string | null;
  grid_position: number | null;
  finish_position: number | null;
  status: string;
  points: number | null;
  laps_completed: number | null;
  finish_time_s: number | null;
  classification: OfficialClassification;
  /** Null for CLASSIFIED and for DSQ; the verbatim status/reason otherwise. */
  classification_reason: string | null;
};

export type ClassificationResponse = {
  session: {
    year: number;
    round_number: number;
    session_type: SessionType;
    event_name: string;
    session_date: string;
  };
  drivers: ClassificationDriver[];
};

/**
 * Track map payload (GET /sessions/{y}/{r}/{type}/track-map), method 1.4.0. Every judgement
 * (which laps, the noise threshold, what direction may be asserted, the colour intensity) is
 * made server-side; a client draws and prints what it is handed. See docs/api_contract.md,
 * "Track map". Fields only the server needs (calibration, reconciliation) are not typed.
 */
export type TrackMapDirection = { less_time_driver: string; more_time_driver: string };

export type TrackMapSegment = {
  index: number;
  length_m: number;
  /** Polyline in the circuit's own units (1/10 m). Drawn as given, never resampled. */
  path: [number, number][];
  per_driver: Record<string, { median_time_s: number | null; full_throttle_share: number | null }>;
  /** Pair: first minus second (negative = first spent less). Absent on a triple. */
  difference_s?: number;
  /** Triple: fastest minus second fastest of the three. Absent on a pair. */
  gap_to_second_s?: number;
  magnitude_s: number;
  distinguishable: boolean;
  /** A driver code ONLY when distinguishable, else null. */
  less_time_driver: string | null;
  /** 0-1 drawing scale, defined by the server: 0 when not distinguishable. */
  intensity: number;
};

export type TrackMapPairLine = {
  first: string;
  second: string;
  common_laps: number;
  computable: boolean;
  not_computable_reason: string | null;
  distinguishable_segments?: number;
  of_segments?: number;
  threshold_s?: number;
  signs_agree?: boolean | null;
  /** Null whenever signs_agree is false: no direction may be asserted. */
  direction?: TrackMapDirection | null;
  sentence: string;
};

export type TrackMapHeadline = {
  computable: boolean;
  not_computable_reason?: string | null;
  common_laps: number;
  distinguishable_segments?: number;
  of_segments?: number;
  threshold_s?: number;
  signs_agree?: boolean | null;
  direction?: TrackMapDirection | null;
  sentence: string;
};

export type TrackMapCornerItem = {
  /** Third-party (MultiViewer) numbering, not official. Never a name: the source has none. */
  number: number;
  /** Null on every circuit measured so far; a value (7A) must be shown with the number. */
  letter: string | null;
  /** For grouping and hit-testing only. A corner near a segment edge belongs to either neighbour. */
  segment_index: number;
  fraction_along_segment: number;
  lap_fraction: number;
  /** Metres between the third-party point and our measured outline. */
  projection_residual_m: number;
  /** The server's projected foot point, in the same frame as segments[].path (1/10 m). */
  x: number;
  y: number;
};

export type TrackMapCornersReason =
  | "corners_not_derived"
  | "corners_unreadable"
  | "outline_changed_since_corners_were_derived"
  | "no_profile";

export type TrackMapCorners = {
  available: boolean;
  reason: TrackMapCornersReason | null;
  circuit_key?: number;
  source?: string;
  /** Written in Python. Printed as given, never paraphrased. */
  disclosure?: string;
  has_names?: boolean;
  residual_median_m?: number;
  residual_max_m?: number;
  /** Written in Python. Printed as given. */
  position_note?: string;
  items?: TrackMapCornerItem[];
};

export type TrackMapPayload = {
  available: boolean;
  unavailable_reason: string | null;
  framing?: string;
  requested?: string[];
  kind?: "pair" | "triple";
  pairs?: TrackMapPairLine[];
  headline: TrackMapHeadline | null;
  segments: TrackMapSegment[];
  /** Null when the map is not drawn. An annotation layer: its absence never blocks the segments. */
  corners?: TrackMapCorners | null;
};

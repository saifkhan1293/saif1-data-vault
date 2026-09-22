import raceJson from "@/mockData/2026-australian-gp.json";
import raceIndexJson from "@/mockData/race-index.json";
import seasonSummaryJson from "@/mockData/season-summary.json";

export type ExclusionReasons = Record<
  | "deleted"
  | "pit_in"
  | "pit_out"
  | "inaccurate"
  | "red_flag"
  | "safety_car"
  | "virtual_safety_car"
  | "yellow_flag",
  number
>;
export type Citation = {
  used: number;
  excluded: number;
  reasons: ExclusionReasons;
  policy: string;
};
export type Compound = "SOFT" | "MEDIUM" | "HARD" | "INTERMEDIATE" | "WET";
export type RaceSession = typeof raceJson;
export type Driver = RaceSession["drivers"][number];
export type SeasonSummary = (typeof seasonSummaryJson)[number];

export const dataAccess = {
  getRaceIndex: () => raceIndexJson,
  getRace: (_slug = "australia-2026"): RaceSession => raceJson,
  getDriver: (code: string) =>
    raceJson.drivers.find((driver) => driver.driver === code) ?? raceJson.drivers[0],
  // Sample-only until the backend ships a season-standings endpoint (per
  // advisor ruling: real work, not yet built, do not sum per-session points
  // here to fill the gap in the meantime). When it lands, this must carry
  // the endpoint's coverage fields (sessions covered, last round included)
  // and the UI must label by coverage -- "after round 14", never "current
  // standings" -- since 2026 ingestion is partial and will drift further
  // behind. Same discipline as the gap definition and pace-policy framing.
  getSeasonSummary: (driver: string): SeasonSummary | undefined =>
    seasonSummaryJson.find((entry) => entry.driver === driver),
  getCitation: (driver: string): Citation => {
    const record =
      raceJson.lap_exclusions.find((entry) => entry.driver === driver) ??
      raceJson.lap_exclusions[0];
    if (!record) {
      throw new Error("Sample race data has no lap exclusion records");
    }
    const policy = record.policies.all_usable_laps;
    return {
      used: policy.retained_laps,
      excluded: policy.excluded_laps,
      reasons: policy.excluded_by_reason,
      policy: "All usable laps",
    };
  },
};

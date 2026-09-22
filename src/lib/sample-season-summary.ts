import seasonSummaryJson from "@/sampleData/season-summary.json";

/**
 * Not real data, and not wired to the API -- see the comment on
 * getSeasonSummary's re-export in data-access.ts. This file exists
 * separately from mockData (deleted) specifically because it is meant to
 * survive that deletion: a deliberate, sample-labelled placeholder for a
 * season-standings feature the backend has not built yet, not leftover
 * scaffolding from before the real API existed.
 */
export type SeasonSummary = (typeof seasonSummaryJson)[number];

// Self-contained round labels for the sample, matching the real 2026
// calendar's first four rounds -- kept here instead of joining against a
// live /seasons/2026/sessions fetch, so this sample feature doesn't
// half-depend on the real API.
const SAMPLE_ROUNDS: Record<number, { event_name: string; country: string }> = {
  1: { event_name: "Australian Grand Prix", country: "Australia" },
  2: { event_name: "Chinese Grand Prix", country: "China" },
  3: { event_name: "Japanese Grand Prix", country: "Japan" },
  4: { event_name: "Bahrain Grand Prix", country: "Bahrain" },
};

export function getSeasonSummary(driver: string): SeasonSummary | undefined {
  return seasonSummaryJson.find((entry) => entry.driver === driver);
}

export function getSampleRoundName(roundNumber: number): string {
  return SAMPLE_ROUNDS[roundNumber]?.event_name ?? `Round ${roundNumber}`;
}

export function getSampleRoundCountry(roundNumber: number): string | undefined {
  return SAMPLE_ROUNDS[roundNumber]?.country;
}

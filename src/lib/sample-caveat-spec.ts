import type { FewUsableLapsCaveat } from "@/lib/types";

/**
 * The words and flags for the backend's `few_usable_laps` caveat, as a pure function. Python
 * decides who is flagged and what the threshold is; nothing here compares a lap count with a
 * number. A caveat, never a suppression: nothing here removes or reorders a median.
 *
 * `published` is the drivers whose medians are on show. When the server flagged every one of
 * them the sentence is about the whole order, because a caveat that reads as being about one
 * driver would leave a full, normal-looking ranking unqualified.
 */
export type FewLaps = {
  /** True when every published median is flagged (and there is more than one). */
  wholeField: boolean;
  /** Usable laps for each flagged driver, as the server sent them. */
  lapsByDriver: Record<string, number>;
  line: string;
};

const laps = (n: number) => `${n} usable ${n === 1 ? "lap" : "laps"}`;

/** One caveat out of several pairs' caveats (the three-driver ordering rests on all of them):
 *  the server's own driver entries, each driver once. Null when no pair carries one. */
export function mergeCaveats(
  caveats: readonly (FewUsableLapsCaveat | null | undefined)[],
): FewUsableLapsCaveat | null {
  const present = caveats.filter((c): c is FewUsableLapsCaveat => !!c);
  const first = present[0];
  if (!first) return null;
  const drivers = new Map<string, FewUsableLapsCaveat["drivers"][number]>();
  for (const c of present) for (const d of c.drivers) drivers.set(d.driver, d);
  return { kind: "few_usable_laps", threshold: first.threshold, drivers: [...drivers.values()] };
}

export function fewLaps(
  caveat: FewUsableLapsCaveat | null | undefined,
  published: readonly string[],
): FewLaps | null {
  if (!caveat || caveat.kind !== "few_usable_laps" || caveat.drivers.length === 0) return null;
  const lapsByDriver: Record<string, number> = {};
  for (const d of caveat.drivers) lapsByDriver[d.driver] = d.usable_laps;
  const wholeField = published.length > 1 && published.every((d) => d in lapsByDriver);
  const t = caveat.threshold;
  const listed = caveat.drivers.map((d) => `${d.driver} ${d.usable_laps}`).join(", ");
  let line: string;
  if (wholeField && published.length === 2) {
    line = `Both medians rest on fewer than ${t} usable laps (${listed}), so this difference is weakly supported.`;
  } else if (wholeField) {
    line = `Every median here rests on fewer than ${t} usable laps, so the whole order is weakly supported.`;
  } else if (caveat.drivers.length === 1) {
    const only = caveat.drivers[0] as FewUsableLapsCaveat["drivers"][number];
    line = `${only.driver}'s median rests on ${laps(only.usable_laps)}, fewer than ${t}, so it is weakly supported.`;
  } else {
    line = `Medians resting on fewer than ${t} usable laps are weakly supported: ${listed}.`;
  }
  return { wholeField, lapsByDriver, line };
}

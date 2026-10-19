import type { ComparePair, CompareDriver } from "@/lib/types";

/**
 * The ONE team-colour source for the whole app (compare-chart lines and race-table
 * stripes). Static presentation config, never API data: team colour was deliberately
 * excluded from the API schema (advisor ruling), so never present it as though it came
 * from the backend. Do not add a second map; derive any other treatment from this one.
 *
 * Line colours for the compare chart, from the team LIVERY.
 *
 * Keyed on the persisted team string, exactly as the data spells it (15 distinct
 * strings over 2023-2026; note "Haas F1 Team", "Red Bull Racing" and "RB"). These are
 * my reading of each livery's dominant colour, then adjusted for the dark chart
 * surface; they are NOT official brand hex values and were not checked against any
 * team's brand guide. Audi and Cadillac are deliberately NEUTRAL: their 2026 liveries
 * could not be verified, so no hue is asserted for them.
 *
 * Livery colour belongs on the chart (lines, pit-stop lines) and in shape-bounded
 * swatches only. It must never become the colour of text, tags, badges or chips
 * anywhere on the page. Timing and status colours never appear on the chart.
 *
 * Three shades per team:
 *  - solo:  the team's driver is the only one of that team in the comparison.
 *  - light / dark: the SAME hue at opposite ends of lightness, for two teammates.
 *    Lightness is the separating channel, so both still read as that team. Every
 *    shade is at least 3:1 against the chart surface, and every light/dark pair is
 *    at least 3.2:1 against each other with a distance of 30+ under normal vision
 *    and all three colour-vision types (see docs/compare-series-colours.md).
 *
 * Sister teams (AlphaTauri, RB, Racing Bulls) share one livery across the years.
 */
export type Livery = { solo: string; dark: string; light: string };

const LIVERY: Record<string, Livery> = {
  "Red Bull Racing": { solo: "#3b89ff", dark: "#146ce5", light: "#bed8ff" },
  Ferrari: { solo: "#ee1016", dark: "#d8000d", light: "#ffc6be" },
  Mercedes: { solo: "#00c2c7", dark: "#008387", light: "#70ecf0" },
  McLaren: { solo: "#d68200", dark: "#a36200", light: "#ffcb96" },
  "Aston Martin": { solo: "#23ac6a", dark: "#008950", light: "#8befb2" },
  Alpine: { solo: "#f992c9", dark: "#ac4c82", light: "#ffc1e0" },
  Williams: { solo: "#2fccfd", dark: "#007fa1", light: "#99e2ff" },
  "Haas F1 Team": { solo: "#909090", dark: "#737373", light: "#d6d6d6" },
  "Kick Sauber": { solo: "#84d04e", dark: "#468600", light: "#aaec81" },
  "Alfa Romeo": { solo: "#d83f68", dark: "#c82e5b", light: "#ffc4cc" },
  AlphaTauri: { solo: "#7380c8", dark: "#616cb3", light: "#cad3ff" },
  RB: { solo: "#7380c8", dark: "#616cb3", light: "#cad3ff" },
  "Racing Bulls": { solo: "#7380c8", dark: "#616cb3", light: "#cad3ff" },
  Audi: { solo: "#aaaaaa", dark: "#737373", light: "#d6d6d6" },
  Cadillac: { solo: "#f5f5f5", dark: "#737373", light: "#d6d6d6" },
};

/**
 * A team string nobody has seen (a mid-season entry or a rename). A documented warm
 * neutral, off every team's grey and off every livery hue, so a new team can never
 * silently inherit another team's colour. It still gets a dark/light pair, so two
 * unknown teammates remain distinguishable.
 */
export const NEUTRAL_FALLBACK: Livery = { solo: "#beb7a8", dark: "#787266", light: "#dad5cc" };

export function liveryFor(team: string | null | undefined): Livery {
  return (team ? LIVERY[team] : undefined) ?? NEUTRAL_FALLBACK;
}

export const KNOWN_LIVERY_TEAMS = Object.keys(LIVERY);

/**
 * One line colour per driver, in driver order.
 *
 * Whether two drivers are teammates is the BACKEND's judgement (a pair's same_team);
 * team strings are used only to look the colour up, never compared. Of two teammates
 * the earlier-requested one gets the light shade (the more prominent line), the later
 * one the dark shade. Everyone else gets their team's solo colour.
 */
export function lineColors(drivers: CompareDriver[], pairs: ComparePair[]): string[] {
  return drivers.map((d) => {
    const livery = liveryFor(d.team);
    const mate = pairs.find((p) => p.same_team && (p.first === d.driver || p.second === d.driver));
    if (!mate) return livery.solo;
    return mate.first === d.driver ? livery.light : livery.dark;
  });
}

/** Race-table stripe: the team's solo shade (a shape-bounded swatch, never text). */
export function getTeamColor(team: string | null | undefined): string {
  return liveryFor(team).solo;
}

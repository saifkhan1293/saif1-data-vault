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
 * strings over 2023-2026; note "Haas F1 Team", "Red Bull Racing" and "RB").
 *
 * Two values per team, both recorded on purpose:
 *  - official: the reference identity, the team hex the user supplied. It is NEVER drawn:
 *    several fail 3:1 against the chart surface (Williams 1.12:1).
 *  - solo / dark / light: what is drawn. Derived from official by keeping the hue (within
 *    a few degrees), raising lightness until it clears contrast and, where two teams
 *    would collide, spreading them by lightness and chroma. Do not "correct" a drawn
 *    value back to its official hex; the relationship is documented in
 *    docs/compare-series-colours.md.
 *  Two deliberate departures on the drawn side: Haas is drawn grey, not its official
 *  red, because that red collides with Ferrari; Cadillac's pure white is drawn slightly
 *  off-white so it never reads as UI chrome. An unknown team string gets
 *  NEUTRAL_FALLBACK (no official value).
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
 * RB (2024) and Racing Bulls (2025-26) share one livery; AlphaTauri has its own.
 */
export type Livery = { official?: string; solo: string; dark: string; light: string };

const LIVERY: Record<string, Livery> = {
  "Red Bull Racing": { official: "#3671c6", solo: "#6086d0", dark: "#4d71b9", light: "#c1d7ff" },
  Ferrari: { official: "#e80020", solo: "#e72531", dark: "#d70223", light: "#ffc6c0" },
  Mercedes: { official: "#27f4d2", solo: "#04eabe", dark: "#00876c", light: "#62f3cc" },
  McLaren: { official: "#ff8000", solo: "#ef8c32", dark: "#ab5b00", light: "#ffc9a2" },
  "Aston Martin": { official: "#00665e", solo: "#3c9f9a", dark: "#16847f", light: "#98e7e1" },
  Alpine: { official: "#0090ff", solo: "#59b2fe", dark: "#1177c0", light: "#b4dbff" },
  Williams: { official: "#041e42", solo: "#a0bff2", dark: "#5774a2", light: "#bfd7ff" },
  "Haas F1 Team": { official: "#e6002b", solo: "#bbbbbb", dark: "#737373", light: "#d6d6d6" },
  "Kick Sauber": { official: "#00e701", solo: "#5ad551", dark: "#078c00", light: "#8ef285" },
  "Alfa Romeo": { official: "#981e32", solo: "#ba4057", dark: "#bc4258", light: "#ffc4c9" },
  AlphaTauri: { official: "#1e5bc6", solo: "#6595ff", dark: "#3f6bd5", light: "#c2d6ff" },
  RB: { official: "#6692ff", solo: "#7893fa", dark: "#5369cc", light: "#c7d5ff" },
  "Racing Bulls": { official: "#6692ff", solo: "#7893fa", dark: "#5369cc", light: "#c7d5ff" },
  Audi: { official: "#c8ced4", solo: "#a4a4a4", dark: "#737373", light: "#d6d6d6" },
  Cadillac: { official: "#ffffff", solo: "#f5f5f5", dark: "#737373", light: "#d6d6d6" },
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

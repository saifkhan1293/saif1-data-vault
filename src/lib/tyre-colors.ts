/**
 * The ONE tyre-compound colour map for the app. Static presentation config, never API
 * data. The values are the --tyre-* tokens in styles.css; every compound surface (the
 * race page's stint bars, pit-entry lines and legend, and the compare page's compound
 * names) reads from here. Do not add a second map: if a treatment needs to differ
 * (a lifted text colour, a fill with dark text), derive it from this one.
 *
 * The data has exactly six compound strings (MEDIUM, HARD, SOFT, INTERMEDIATE, WET,
 * UNRECOGNIZED). UNRECOGNIZED and anything unlisted have NO entry on purpose: callers
 * must give them a neutral treatment, never a compound colour.
 */
export const TYRE_COLOR: Record<string, string> = {
  SOFT: "var(--tyre-soft)",
  MEDIUM: "var(--tyre-medium)",
  HARD: "var(--tyre-hard)",
  INTERMEDIATE: "var(--tyre-inter)",
  WET: "var(--tyre-wet)",
};

/** The compound's colour, or undefined for UNRECOGNIZED / unlisted / null. */
export function tyreColor(compound: string | null | undefined): string | undefined {
  return compound ? TYRE_COLOR[compound] : undefined;
}

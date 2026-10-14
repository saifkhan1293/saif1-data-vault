/**
 * Series identity for the compared drivers, by slot (A, B, optional C).
 *
 * These are SERIES colours: they say "this is the first/second/third driver
 * you picked" and nothing else. They are separate from the TIMING palette
 * (purple fastest lap / green personal best), the STATUS palette
 * (finished green / DNF red) and the caution amber, and none of them reuses
 * one. Slots 1 and 2 are what the two-driver view has always used (brand red
 * and the foreground white), unchanged. Slot 3 is a blue that is clear of
 * every meaning above (see docs/compare-series-colours.md for the figures).
 *
 * Colour is never the only signal: every series is also named by its driver
 * code (legend, table header, tooltip). White against blue is only 1.79:1 in
 * luminance, so with three drivers the chart also prints each driver's code at
 * the end of its line (see progression-chart.tsx).
 */
export const SERIES_COLORS = ["var(--series-1)", "var(--series-2)", "var(--series-3)"] as const;

/** SVG stroke-dasharray per slot; undefined = solid. */
export const SERIES_DASH = [undefined, undefined, undefined] as const;

export const SLOT_LABELS = ["A", "B", "C"] as const;

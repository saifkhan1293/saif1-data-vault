import { createContext, useContext } from "react";

/**
 * Driver code -> line colour for the comparison on screen. Provided once by the
 * compare page so every swatch (table header, strategy header, order list, evidence
 * popover) uses the same livery colour as the chart, without prop-threading.
 */
const SeriesColors = createContext<Record<string, string>>({});
export const SeriesColorsProvider = SeriesColors.Provider;
export function useSeriesColor(code: string): string {
  return useContext(SeriesColors)[code] ?? "var(--muted-foreground)";
}

import { SERIES_COLORS } from "@/components/saif1/compare/series";

/**
 * A driver code in the foreground colour with a small swatch in the driver's
 * series colour. The swatch carries series identity; the text is always
 * foreground so it passes AA regardless of series (brand red measures only
 * 3.70:1 on the panel, below AA for small text). The chart LINE keeps the
 * series colour itself, untouched.
 */
export function SeriesCode({ code, slot }: { code: string; slot: number }) {
  return (
    <span className="cmp-code">
      <i
        className="cmp-swatch"
        style={{ background: SERIES_COLORS[slot] ?? SERIES_COLORS[0] }}
        aria-hidden="true"
      />
      <span>{code}</span>
    </span>
  );
}

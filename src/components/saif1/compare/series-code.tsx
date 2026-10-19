import { useSeriesColor } from "@/components/saif1/compare/series-context";

/**
 * A driver code in the foreground colour with a small swatch in the driver's line
 * colour (their team livery). The swatch carries identity; the text is always
 * foreground, so livery colour is never the colour of text and the code always passes
 * AA. The chart LINE keeps the livery colour itself.
 */
export function SeriesCode({ code }: { code: string }) {
  const color = useSeriesColor(code);
  return (
    <span className="cmp-code">
      <i className="cmp-swatch" style={{ background: color }} aria-hidden="true" />
      <span>{code}</span>
    </span>
  );
}

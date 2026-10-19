/**
 * A tyre compound as a chip: a pill with a coloured dot and the compound's name in
 * ordinary foreground text.
 *
 * The compound colour lives ONLY in the chip's dot, border and faint tint, and never
 * in running text, because three of these colours already mean something else on the
 * page (soft is brand/status red, medium is the caution amber, intermediate is
 * timing/status green). Inside a pill, shape and position say "tyre" before colour
 * says anything; as text colour they would be collisions. Do not place a chip next to
 * a status badge or a timing value.
 *
 * The data has exactly six compound strings (MEDIUM, HARD, SOFT, INTERMEDIATE, WET,
 * UNRECOGNIZED). UNRECOGNIZED, and any string not listed, gets a defined NEUTRAL
 * chip (dashed grey border, hollow ring) that cannot be mistaken for a compound.
 */
const COMPOUND_TOKEN: Record<string, string> = {
  SOFT: "var(--tyre-soft)",
  MEDIUM: "var(--tyre-medium)",
  HARD: "var(--tyre-hard)",
  INTERMEDIATE: "var(--tyre-inter)",
  WET: "var(--tyre-wet)",
};

export function CompoundChip({ compound }: { compound: string }) {
  const token = COMPOUND_TOKEN[compound];
  return (
    <span
      className={`compound-chip${token ? "" : " is-neutral"}`}
      style={token ? ({ "--chip": token } as React.CSSProperties) : undefined}
    >
      <i aria-hidden="true" />
      {compound}
    </span>
  );
}

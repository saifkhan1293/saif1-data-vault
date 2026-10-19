/**
 * A tyre compound's name, set in the compound's colour: plain text, no box, no marker.
 *
 * The user chose this over a pill. It means compound colour IS text colour here, and
 * three of these colours also mean something else on the page (soft is near the brand
 * and status red, medium the caution amber, intermediate the timing/status green).
 * The name always spells the compound, so colour is never the only signal.
 *
 * The data has exactly six compound strings (MEDIUM, HARD, SOFT, INTERMEDIATE, WET,
 * UNRECOGNIZED). UNRECOGNIZED, and any string not listed, is dim italic grey: it
 * carries no compound colour, so it cannot be mistaken for one.
 */
const COMPOUND_TOKEN: Record<string, string> = {
  SOFT: "var(--tyre-soft)",
  MEDIUM: "var(--tyre-medium)",
  HARD: "var(--tyre-hard)",
  INTERMEDIATE: "var(--tyre-inter)",
  WET: "var(--tyre-wet)",
};

export function CompoundName({ compound }: { compound: string }) {
  const token = COMPOUND_TOKEN[compound];
  return (
    <span
      className={`compound-name${token ? "" : " is-neutral"}`}
      style={token ? ({ "--tyre": token } as React.CSSProperties) : undefined}
    >
      {compound}
    </span>
  );
}

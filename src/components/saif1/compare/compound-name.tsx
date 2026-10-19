/**
 * A tyre compound's name, set in the compound's colour: plain text, no box, no marker.
 *
 * The user chose this over a pill. It means compound colour IS text colour here, and
 * three of these colours also mean something else on the page (soft is near the brand
 * and status red, medium the caution amber, intermediate the timing/status green).
 * The name always spells the compound, so colour is never the only signal.
 *
 * UNRECOGNIZED, and any string with no entry in lib/tyre-colors.ts (the one tyre-colour
 * source), is dim italic grey: it carries no compound colour, so it cannot be mistaken
 * for one.
 */
import { tyreColor } from "@/lib/tyre-colors";

export function CompoundName({ compound }: { compound: string }) {
  const token = tyreColor(compound);
  return (
    <span
      className={`compound-name${token ? "" : " is-neutral"}`}
      style={token ? ({ "--tyre": token } as React.CSSProperties) : undefined}
    >
      {compound}
    </span>
  );
}

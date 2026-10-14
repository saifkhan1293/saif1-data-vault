import { AlertTriangle, Info } from "lucide-react";
import type { ComparePair } from "@/lib/types";

/**
 * One pair's own caveat, rendered INSIDE that pair's card so it can never be
 * read as belonging to a different pair. The server chooses and words it
 * (same_team selects the text); this only decides how loud it is: a plain
 * method note for a same-team pair, and a heavier, warning-weight note for a
 * cross-team pair, because that one says the number is a comparison of
 * session outcomes and not of the drivers. The text is rendered verbatim.
 */
export function PairCaveat({
  caveat,
  scope,
}: {
  caveat: ComparePair["caveat"];
  /** Names what the caveat covers, e.g. "VER vs PER" or "this order". */
  scope: string;
}) {
  const warn = caveat.kind === "different_team";
  return (
    <aside
      className={`cmp-pair-caveat ${warn ? "is-warning" : "is-note"}`}
      role={warn ? "alert" : "note"}
      data-kind={caveat.kind}
    >
      {warn ? <AlertTriangle aria-hidden="true" /> : <Info aria-hidden="true" />}
      <div>
        <span className="eyebrow">
          {warn ? "DIFFERENT TEAMS" : "SAME TEAM"} · {scope}
        </span>
        <p>{caveat.text}</p>
      </div>
    </aside>
  );
}

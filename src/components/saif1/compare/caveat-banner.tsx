import { AlertTriangle, Info } from "lucide-react";
import type { CompareResponse } from "@/lib/types";

/**
 * The server chooses and words the caveat (same_team selects it); this only
 * decides how loud it is. Same team: a methodological note. Different team:
 * a warning, because it says the comparison is not what the reader will
 * assume. The text is rendered verbatim.
 */
export function CaveatBanner({ caveat }: { caveat: CompareResponse["caveat"] }) {
  const warn = caveat.kind === "different_team";
  return (
    <aside
      className={`cmp-caveat ${warn ? "is-warning" : "is-note"}`}
      role={warn ? "alert" : "note"}
      data-kind={caveat.kind}
    >
      {warn ? <AlertTriangle aria-hidden="true" /> : <Info aria-hidden="true" />}
      <div>
        <span className="eyebrow">{warn ? "CAUTION" : "METHOD NOTE"}</span>
        <p>{caveat.text}</p>
      </div>
    </aside>
  );
}

import { CloudRain } from "lucide-react";
import type { CompareConditions } from "@/lib/types";

/**
 * The session-level conditions warning, shown ONCE for the whole comparison. The
 * server decides whether it applies and writes the words, so this renders
 * `caveat.text` exactly as sent: no summary, no per-pair copy, no client-side
 * judgement. `caveat.kind` only picks a styling hook. It is independent of the
 * per-pair same-car / different-cars note, and both can show at once.
 */
export function ConditionsNote({ conditions }: { conditions: CompareConditions | undefined }) {
  const caveat = conditions?.caveat;
  if (!caveat) return null;
  return (
    <div className="cmp-conditions" data-kind={caveat.kind} role="note">
      <CloudRain aria-hidden="true" />
      <p>{caveat.text}</p>
    </div>
  );
}

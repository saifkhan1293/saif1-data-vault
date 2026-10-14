import { TeamTag } from "@/components/saif1/compare/team-tag";
import type { ComparePair, CompareCaveatKind } from "@/lib/types";

const SHORT: Record<CompareCaveatKind, string> = {
  same_team:
    "teammates share a car, but the gap still reflects driver pace and track position, which this method cannot separate.",
  different_team:
    "a cross-team gap compares session outcomes, not driver performance: it mixes car performance, strategy and track position, which this method cannot separate.",
};

/**
 * The method line, written ONCE per section rather than once per card: what
 * "same car" / "different cars" means for the tags above it. The server's full
 * caveat text is reachable from here, verbatim, for anyone who wants it. Which
 * kinds appear is read from the pairs' own caveat.kind, never inferred.
 */
export function MethodNote({ pairs }: { pairs: ComparePair[] }) {
  const kinds = (["same_team", "different_team"] as const).filter((k) =>
    pairs.some((p) => p.caveat.kind === k),
  );
  if (kinds.length === 0) return null;
  const fullText = (k: CompareCaveatKind) => pairs.find((p) => p.caveat.kind === k)?.caveat.text;
  return (
    <div className="cmp-method">
      <p>
        {kinds.map((k, i) => (
          <span key={k}>
            {i > 0 && " "}
            <b>{k === "same_team" ? "Same car:" : "Different cars:"}</b> {SHORT[k]}
          </span>
        ))}
      </p>
      <details>
        <summary>Full note</summary>
        {kinds.map((k) => (
          <div className="cmp-method-full" key={k}>
            <TeamTag kind={k} />
            <p>{fullText(k)}</p>
          </div>
        ))}
      </details>
    </div>
  );
}

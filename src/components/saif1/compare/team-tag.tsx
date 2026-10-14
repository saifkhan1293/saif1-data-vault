import type { CompareCaveatKind } from "@/lib/types";

/**
 * "same car" / "different cars": a two-word muted tag, no icon, no alarm.
 * `kind` is always the backend's own judgement (a pair's caveat.kind); team
 * strings are never compared client-side.
 */
export function TeamTag({ kind }: { kind: CompareCaveatKind }) {
  return (
    <span className="cmp-tag" data-kind={kind}>
      {kind === "same_team" ? "same car" : "different cars"}
    </span>
  );
}

import {
  claimedSegments,
  inkOpacity,
  segmentDrawSpec,
  unavailableText,
  type Tint,
} from "@/lib/track-map-spec";
import type { TrackMapPayload } from "@/lib/types";

const SLOT_INDEX: Record<Exclude<Tint, "neutral">, number> = { first: 0, second: 1, third: 2 };

/**
 * Draws the spec from `segmentDrawSpec` and decides nothing: which segment is tinted, how
 * strongly, what it says and whether a direction exists are all in the spec (and, behind
 * it, the server). This component only lays the spec out.
 *
 * The sentence comes first and at body size, not as a footnote: where the server asserts no
 * direction, a reader who sees colours and misses the sentence would be misled by layout.
 */
export function TrackMap({
  payload,
  colorByCode,
}: {
  payload: TrackMapPayload;
  colorByCode: Record<string, string>;
}) {
  const spec = segmentDrawSpec(payload);
  const requested = payload.requested ?? [];

  if (spec.kind === "unavailable") {
    return (
      <p className="text-sm text-muted-foreground" title={spec.reason}>
        {unavailableText(spec.reason)}
      </p>
    );
  }
  if (spec.kind === "not_computable") {
    return (
      <div className="cmp-map-note" role="note">
        <p className="cmp-map-sentence">{spec.text || spec.reason}</p>
        <p className="mt-2 text-xs text-muted-foreground">
          {spec.reason}
          {spec.commonLaps !== null ? ` · ${spec.commonLaps} laps both ran` : ""}
        </p>
      </div>
    );
  }

  // Layout only: the bounding box of the given paths, y flipped so north is up.
  const pts = spec.segments.flatMap((s) => s.path);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const pad = 0.04 * Math.max(maxX - minX, maxY - minY);
  const viewBox = `${minX - pad} ${-maxY - pad} ${maxX - minX + 2 * pad} ${maxY - minY + 2 * pad}`;
  const strokeWidth = 0.012 * Math.max(maxX - minX, maxY - minY);

  const colorOf = (tint: Tint) =>
    tint === "neutral" ? undefined : colorByCode[requested[SLOT_INDEX[tint]] ?? ""];
  const claimed = claimedSegments(spec);

  return (
    <div className="cmp-map" data-direction={spec.headline.direction}>
      <p className="cmp-map-sentence">{spec.headline.text}</p>
      <p className="cmp-map-laps">Based on the {spec.headline.commonLaps} laps all requested drivers ran.</p>
      <svg
        className="cmp-map-svg"
        viewBox={viewBox}
        role="img"
        aria-label={`Track map in ${spec.segments.length} segments; ${claimed.length} have a driver who spent clearly less time. They are listed below.`}
      >
        <g transform="scale(1,-1)">
          {spec.segments.map((s) => (
            <polyline
              key={s.index}
              className={s.tint === "neutral" ? "cmp-map-seg is-neutral" : "cmp-map-seg"}
              points={s.path.map((p) => p.join(",")).join(" ")}
              fill="none"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              {...(s.tint === "neutral"
                ? {}
                : { stroke: colorOf(s.tint) ?? "var(--muted-foreground)", strokeOpacity: inkOpacity(s.opacity) })}
            >
              <title>{s.label ?? `Segment ${s.index + 1}: no difference can be claimed`}</title>
            </polyline>
          ))}
        </g>
      </svg>
      <ul className="cmp-map-key">
        {requested.map((code) => (
          <li key={code}>
            <i style={{ background: colorByCode[code] }} aria-hidden="true" />
            {code}
          </li>
        ))}
        <li className="cmp-map-key-neutral">
          <i aria-hidden="true" />
          no difference can be claimed
        </li>
      </ul>
      {claimed.length > 0 && (
        <ol className="cmp-map-list">
          {claimed.map((s) => (
            <li key={s.index} value={s.index + 1}>
              {s.label}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

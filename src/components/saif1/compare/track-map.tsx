import {
  claimedSegments,
  inkOpacity,
  segmentDrawSpec,
  unavailableText,
  type Tint,
} from "@/lib/track-map-spec";
import { cornerDrawSpec } from "@/lib/corner-spec";
import { landscapeRotation, rotate, type Pt } from "@/lib/track-geometry";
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

  // Layout only. The circuit is turned to fill a landscape frame (as broadcast graphics do),
  // y is flipped so north is up in the telemetry's own frame, and the bounding box of the
  // transformed paths sets the view. The paths themselves are drawn as given.
  const flipped: Pt[] = spec.segments.flatMap((s) => s.path.map((p): Pt => [p[0], -p[1]]));
  const turn = landscapeRotation(flipped);
  const T = (p: Pt): Pt => rotate([p[0], -p[1]], turn);
  const placed = spec.segments.map((s) => ({ ...s, pts: s.path.map(T) }));
  const all = placed.flatMap((s) => s.pts);
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const span = Math.max(maxX - minX, maxY - minY);
  const strokeWidth = 0.026 * span;
  const pad = 0.1 * span;
  const viewBox = `${minX - pad} ${minY - pad} ${maxX - minX + 2 * pad} ${maxY - minY + 2 * pad}`;

  // Put the start / finish label beside the track, on whichever side has more clear space.
  const clearance = (x: number, y: number) =>
    all.reduce((m, p) => Math.min(m, Math.hypot(p[0] - x, p[1] - y)), Infinity);
  const beside = (at: Pt, toward: Pt, distance: number): Pt => {
    const dx = toward[0] - at[0];
    const dy = toward[1] - at[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const a: Pt = [at[0] + nx * distance, at[1] + ny * distance];
    const b: Pt = [at[0] - nx * distance, at[1] - ny * distance];
    return clearance(a[0], a[1]) >= clearance(b[0], b[1]) ? a : b;
  };

  // Lap start: where the first segment begins. The profile pins segment 0 to the lap's first telemetry sample, which is near the timing line but not defined to be it, so it is labelled "lap start", not "start / finish".
  const first = placed[0];
  const a0 = first?.pts[0];
  const a1 = first?.pts[Math.min(3, (first?.pts.length ?? 1) - 1)];
  let finish: { x1: number; y1: number; x2: number; y2: number; lx: number; ly: number } | null = null;
  if (a0 && a1) {
    const dx = a1[0] - a0[0];
    const dy = a1[1] - a0[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const half = 1.9 * strokeWidth;
    finish = {
      x1: a0[0] - nx * half,
      y1: a0[1] - ny * half,
      x2: a0[0] + nx * half,
      y2: a0[1] + ny * half,
      lx: 0,
      ly: 0,
    };
    const [lx, ly] = beside(a0, a1, 4.6 * strokeWidth);
    finish.lx = lx;
    finish.ly = ly;
  }

  const colorOf = (tint: Tint) =>
    tint === "neutral" ? undefined : colorByCode[requested[SLOT_INDEX[tint]] ?? ""];
  const claimed = claimedSegments(spec);

  // Corner markers: an annotation layer over the segments, drawn from the corner spec only. The
  // dot goes where the spec says; the number sits on whichever side of it has the most clear
  // space. Neither touches a segment's tint, label or the headline.
  const corners = cornerDrawSpec(payload);
  const labelOffset = 3.6 * strokeWidth;
  const placedLabels: Pt[] = [];
  const cornerMarks =
    corners.kind === "markers"
      ? corners.markers.flatMap((m) => {
          if (!m.at) return [];
          const at = T(m.at);
          let best: Pt = [at[0] + labelOffset, at[1]];
          let bestRoom = -1;
          for (let k = 0; k < 16; k++) {
            const a = (k * Math.PI) / 8;
            const c: Pt = [at[0] + Math.cos(a) * labelOffset, at[1] + Math.sin(a) * labelOffset];
            // Room = distance to the nearest of the track and the numbers already placed.
            const room = placedLabels.reduce(
              (r, q) => Math.min(r, Math.hypot(q[0] - c[0], q[1] - c[1])),
              clearance(c[0], c[1]),
            );
            if (room > bestRoom) {
              bestRoom = room;
              best = c;
            }
          }
          placedLabels.push(best);
          // The leader stops short of the number so it never strikes through it.
          const stop: Pt = [at[0] + (best[0] - at[0]) * 0.68, at[1] + (best[1] - at[1]) * 0.68];
          return [{ m, at, label: best, stop }];
        })
      : [];

  return (
    <div className="cmp-map" data-direction={spec.headline.direction}>
      <p className="cmp-map-sentence">{spec.headline.text}</p>
      <p className="cmp-map-laps">Based on the {spec.headline.commonLaps} laps all requested drivers ran.</p>
      <svg
        className="cmp-map-svg"
        viewBox={viewBox}
        role="img"
        aria-label={`Track map in ${spec.segments.length} segments; ${claimed.length} clearly differ. They are listed below.`}
      >
        {placed.map((s) => (
          <polyline
            key={s.index}
            className={s.tint === "neutral" ? "cmp-map-seg is-neutral" : "cmp-map-seg"}
            points={s.pts.map((p) => p.join(",")).join(" ")}
            fill="none"
            strokeWidth={strokeWidth}
            strokeLinecap="butt"
            strokeLinejoin="round"
            {...(s.tint === "neutral"
              ? {}
              : { stroke: colorOf(s.tint) ?? "var(--muted-foreground)", strokeOpacity: inkOpacity(s.opacity, s.leaning) })}
          >
            <title>
              {s.label ??
                (s.leaning
                  ? "A gap inside the noise threshold: it leans this way but cannot be claimed."
                  : "Exactly equal time.")}
            </title>
          </polyline>
        ))}
        {cornerMarks.length > 0 && (
          <g className="cmp-map-corners" aria-hidden="true">
            {cornerMarks.map(({ m, at, label, stop }) => (
              <g key={m.key}>
                <title>{m.text}</title>
                <line x1={at[0]} y1={at[1]} x2={stop[0]} y2={stop[1]} strokeWidth={strokeWidth * 0.12} />
                <circle cx={at[0]} cy={at[1]} r={strokeWidth * 0.34} />
                <text x={label[0]} y={label[1]} fontSize={strokeWidth * 0.82} textAnchor="middle" dominantBaseline="central">
                  {m.label}
                </text>
              </g>
            ))}
          </g>
        )}
        {finish && (
          <g className="cmp-map-finish">
            <line x1={finish.x1} y1={finish.y1} x2={finish.x2} y2={finish.y2} strokeWidth={strokeWidth * 0.5} />
            <text x={finish.lx} y={finish.ly} fontSize={strokeWidth * 0.9} textAnchor="middle" dominantBaseline="central">
              LAP START
            </text>
          </g>
        )}
      </svg>
      <ul className="cmp-map-key">
        {requested.map((code) => (
          <li key={code}>
            <i style={{ background: colorByCode[code] }} aria-hidden="true" />
            {code}
          </li>
        ))}
        {spec.segments.some((s) => s.leaning) && (
          <li>
            <i
              style={{
                // The faint segments on the map are each driver's own hue at the leaning ink,
                // so the chip shows exactly that: both hues, split evenly, same opacity.
                background: `linear-gradient(90deg, ${colorByCode[requested[0] ?? ""] ?? "var(--muted-foreground)"} 50%, ${colorByCode[requested[1] ?? ""] ?? "var(--muted-foreground)"} 50%)`,
                opacity: inkOpacity(0, true),
              }}
              aria-hidden="true"
            />
            faint = unsure (gap inside the noise)
          </li>
        )}
        <li className="cmp-map-key-neutral">
          <i aria-hidden="true" />
          exactly equal
        </li>
      </ul>
      <p className="cmp-map-laps">
        Each segment is coloured for the driver who spent less time in it, however small the gap.
        Segments where the gap clears the noise threshold are listed below; the others are
        inside it and are drawn much fainter.
      </p>
      {corners.kind === "notice" && (
        <p className="cmp-map-laps" role="note">
          {corners.text}
        </p>
      )}
      {corners.kind === "markers" && corners.markers.length > 0 && (
        <section className="cmp-map-turns" aria-label="Corner numbers">
          <h4 className="cmp-map-turns-head">Corner numbers</h4>
          <ul className="cmp-map-turns-list">
            {corners.markers.map((m) => (
              <li key={m.key}>{m.text}</li>
            ))}
          </ul>
          {corners.residualSummary && <p className="cmp-map-laps">{corners.residualSummary}</p>}
          {corners.disclosure && <p className="cmp-map-laps">{corners.disclosure}</p>}
          {corners.positionNote && <p className="cmp-map-laps">{corners.positionNote}</p>}
        </section>
      )}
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

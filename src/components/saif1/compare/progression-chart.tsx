import {
  CartesianGrid,
  Customized,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { GAP_DEFINITION } from "@/lib/gap-definition";
import { SERIES_COLORS, SERIES_DASH } from "@/components/saif1/compare/series";
import type { CompareDriver, SessionFile } from "@/lib/types";

// Element i of a progression array is lap first_lap + i (contract).
function valueAt(first: number | undefined, arr: (number | null)[] | undefined, lap: number) {
  if (first === undefined || !arr) return null;
  return arr[lap - first] ?? null;
}

type Row = { lap: number } & Record<string, number | null>;

/**
 * Every compared driver's persisted running position and gap-to-leader, lap by
 * lap. These are plots of stored arrays (position_progression,
 * gap_progression); nothing is derived. The index is only used to place a value
 * on its lap. Series are keyed by driver code, so two or three drivers is the
 * same code path.
 */
function buildRows(session: SessionFile, codes: string[]): Row[] {
  const pos = codes.map((c) => session.position_progression.find((p) => p.driver === c));
  const gap = codes.map((c) => session.gap_progression.find((g) => g.driver === c));
  const spans = pos
    .filter((x): x is NonNullable<typeof x> => x !== undefined)
    .map((x) => ({ first: x.first_lap, last: x.first_lap + x.positions.length - 1 }));
  if (spans.length === 0) return [];
  const first = Math.min(...spans.map((s) => s.first));
  const last = Math.max(...spans.map((s) => s.last));
  const rows: Row[] = [];
  for (let lap = first; lap <= last; lap++) {
    const row: Row = { lap };
    codes.forEach((code, i) => {
      row[`pos_${code}`] = valueAt(pos[i]?.first_lap, pos[i]?.positions, lap);
      row[`gap_${code}`] = valueAt(gap[i]?.first_lap, gap[i]?.gap_leader_s, lap);
    });
    rows.push(row);
  }
  return rows;
}

type AxisMap = Record<string, { scale: (v: number) => number }>;

/**
 * The driver code at the end of each line: a second, non-colour way to tell
 * the lines apart (greyscale, colour-vision deficiency, print). Only drawn for
 * three drivers, where colour alone is weakest: white against the blue measures
 * just 1.79:1 in luminance. It reads each line's last plotted value and nudges
 * labels apart so lines that finish close together do not overprint.
 */
function EndLabels({
  xAxisMap,
  yAxisMap,
  rows,
  prefix,
  codes,
}: {
  xAxisMap?: AxisMap;
  yAxisMap?: AxisMap;
  rows: Row[];
  prefix: "pos" | "gap";
  codes: string[];
}) {
  const xs = xAxisMap ? Object.values(xAxisMap)[0]?.scale : undefined;
  const ys = yAxisMap ? Object.values(yAxisMap)[0]?.scale : undefined;
  if (!xs || !ys) return null;
  const pts: { code: string; x: number; y: number }[] = [];
  for (const code of codes) {
    for (let i = rows.length - 1; i >= 0; i--) {
      const row = rows[i];
      const v = row?.[`${prefix}_${code}`];
      if (row && typeof v === "number") {
        pts.push({ code, x: xs(row.lap), y: ys(v) });
        break;
      }
    }
  }
  pts.sort((a, b) => a.y - b.y);
  const MIN_GAP = 13;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const cur = pts[i];
    if (prev && cur && cur.y - prev.y < MIN_GAP) cur.y = prev.y + MIN_GAP;
  }
  return (
    <g>
      {pts.map((p) => (
        <text
          key={p.code}
          x={p.x + 7}
          y={p.y}
          dy="0.35em"
          fill="var(--foreground)"
          fontSize={11}
          fontWeight={700}
          fontFamily='"JetBrains Mono Variable", "JetBrains Mono", monospace'
        >
          {p.code}
        </text>
      ))}
    </g>
  );
}

const tooltipStyle = {
  background: "var(--elevated)",
  border: "1px solid var(--border)",
  borderRadius: 4,
};
const tick = { fill: "var(--muted-foreground)", fontSize: 11 };

export function ProgressionChart({
  session,
  drivers,
  reduced,
}: {
  session: SessionFile;
  drivers: CompareDriver[];
  reduced: boolean;
}) {
  const codes = drivers.map((d) => d.driver);
  const rows = buildRows(session, codes);
  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No lap-by-lap position data is stored for these drivers in this session.
      </p>
    );
  }
  const stops = drivers.flatMap((d, i) =>
    d.pit_stops.in_laps.map((lap) => (
      <ReferenceLine
        key={`${d.driver}-${lap}`}
        x={lap}
        stroke={SERIES_COLORS[i]}
        strokeDasharray="3 4"
        opacity={0.45}
      />
    )),
  );
  const endLabels = drivers.length === 3;
  const margin = { left: 0, right: endLabels ? 46 : 16, top: 8, bottom: 0 };
  const lines = (prefix: "pos" | "gap", type: "stepAfter" | "monotone") =>
    drivers.map((d, i) => (
      <Line
        key={d.driver}
        type={type}
        dataKey={`${prefix}_${d.driver}`}
        name={d.driver}
        stroke={SERIES_COLORS[i]}
        strokeWidth={2}
        strokeDasharray={SERIES_DASH[i]}
        dot={false}
        connectNulls={false}
        isAnimationActive={!reduced}
      />
    ));
  return (
    <div>
      <div className="cmp-legend">
        {drivers.map((d, i) => (
          <span key={d.driver}>
            <i
              style={
                SERIES_DASH[i]
                  ? {
                      height: 0,
                      background: "transparent",
                      borderTop: `3px dashed ${SERIES_COLORS[i]}`,
                    }
                  : { background: SERIES_COLORS[i] }
              }
            />{" "}
            {d.driver}
          </span>
        ))}
        <span>
          <i className="is-dash" /> pit-in lap
        </span>
      </div>
      <p className="eyebrow mt-4">RUNNING POSITION</p>
      <div className="cmp-chart" role="img" aria-label="Running position by lap for each driver">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={margin}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis dataKey="lap" tick={tick} />
            <YAxis reversed allowDecimals={false} domain={[1, "dataMax"]} tick={tick} width={34} />
            <Tooltip contentStyle={tooltipStyle} labelFormatter={(l) => `Lap ${String(l)}`} />
            {stops}
            {lines("pos", "stepAfter")}
            {endLabels && (
              <Customized component={<EndLabels rows={rows} prefix="pos" codes={codes} />} />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="eyebrow mt-6">GAP TO THE LEADER, SECONDS</p>
      <div className="cmp-chart" role="img" aria-label="Gap to the leader by lap for each driver">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={margin}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis dataKey="lap" tick={tick} />
            <YAxis tick={tick} width={34} />
            <Tooltip contentStyle={tooltipStyle} labelFormatter={(l) => `Lap ${String(l)}`} />
            {stops}
            {lines("gap", "monotone")}
            {endLabels && (
              <Customized component={<EndLabels rows={rows} prefix="gap" codes={codes} />} />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="cmp-gap-definition">{GAP_DEFINITION}</p>
    </div>
  );
}

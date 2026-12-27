import {
  CartesianGrid,
  Customized,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { GAP_DEFINITION } from "@/lib/gap-definition";
import { Expandable } from "@/components/saif1/expandable";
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
  // Labels pushed below the plot would sit on the x-axis ticks: shift the stack back up.
  const axis = yAxisMap
    ? (Object.values(yAxisMap)[0] as { y?: number; height?: number })
    : undefined;
  const floor =
    axis?.y !== undefined && axis.height !== undefined ? axis.y + axis.height - 6 : null;
  if (floor !== null) {
    for (let i = pts.length - 1; i >= 0; i--) {
      const cur = pts[i];
      const next = pts[i + 1];
      if (!cur) continue;
      const limit = next ? next.y - MIN_GAP : floor;
      if (cur.y > limit) cur.y = limit;
    }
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

/**
 * Pit-in stops, drawn so two or three simultaneous stops all stay visible and each is
 * attributable to its driver without a hover.
 *
 *  - One dashed line per stop in the driver's line colour (on the chart, so livery
 *    colour is allowed here).
 *  - Drivers who pit on the SAME lap are fanned out sideways a few px apart, in slot
 *    order, instead of being drawn on one x where the later one hid the earlier.
 *  - Each stop carries its driver's code, in plain foreground text, in a row reserved
 *    for that driver above the plot (slot 0 on the top row), so identity never rests on
 *    colour. Offsets grow with slot and rows run top-down with slot, so a line never
 *    runs through a neighbouring label of a simultaneous stop.
 */
const PIT_ROW = 10;
function pitGeometry(
  xAxisMap: AxisMap | undefined,
  yAxisMap: YAxisMap | undefined,
  drivers: CompareDriver[],
) {
  const xs = xAxisMap ? Object.values(xAxisMap)[0]?.scale : undefined;
  const yAxis = yAxisMap ? Object.values(yAxisMap)[0] : undefined;
  if (!xs || !yAxis) return null;
  const top = yAxis.y;
  const bottom = yAxis.y + yAxis.height;
  const pxPerLap = Math.abs(xs(2) - xs(1)) || 6;
  const step = Math.min(4, Math.max(2.5, pxPerLap * 0.45));
  const byLap = new Map<number, number[]>();
  drivers.forEach((d, i) =>
    d.pit_stops.in_laps.forEach((lap) => byLap.set(lap, [...(byLap.get(lap) ?? []), i])),
  );
  const stops: { slot: number; code: string; lap: number; x: number; rowY: number }[] = [];
  for (const [lap, slots] of byLap) {
    slots.sort((a, b) => a - b);
    slots.forEach((slot, k) => {
      const d = drivers[slot];
      if (!d) return;
      stops.push({
        slot,
        code: d.driver,
        lap,
        x: xs(lap) + (k - (slots.length - 1) / 2) * step,
        rowY: top - 5 - (drivers.length - 1 - slot) * PIT_ROW,
      });
    });
  }
  return { stops, bottom, top };
}

type YAxisMap = Record<string, { scale: (v: number) => number; y: number; height: number }>;

function PitLines({
  xAxisMap,
  yAxisMap,
  drivers,
  colors,
}: {
  xAxisMap?: AxisMap;
  yAxisMap?: YAxisMap;
  drivers: CompareDriver[];
  colors: string[];
}) {
  const g = pitGeometry(xAxisMap, yAxisMap, drivers);
  if (!g) return null;
  return (
    <g>
      {g.stops.map((p) => (
        <line
          key={`${p.code}-${p.lap}`}
          x1={p.x}
          x2={p.x}
          y1={p.rowY + 1}
          y2={g.bottom}
          stroke={colors[p.slot]}
          strokeWidth={1.5}
          strokeDasharray="3 4"
          opacity={0.7}
        />
      ))}
    </g>
  );
}

function PitLabels({
  xAxisMap,
  yAxisMap,
  drivers,
}: {
  xAxisMap?: AxisMap;
  yAxisMap?: YAxisMap;
  drivers: CompareDriver[];
}) {
  const g = pitGeometry(xAxisMap, yAxisMap, drivers);
  if (!g) return null;
  const xs = xAxisMap ? Object.values(xAxisMap)[0]?.scale : undefined;
  const right = xs ? xs(Math.max(...drivers.flatMap((d) => d.pit_stops.in_laps), 1)) : 0;
  return (
    <g>
      {g.stops.map((p) => {
        const flip = p.x > right - 4 && p.lap > 40;
        return (
          <text
            key={`${p.code}-${p.lap}`}
            x={flip ? p.x - 3 : p.x + 3}
            y={p.rowY}
            textAnchor={flip ? "end" : "start"}
            dy="0.35em"
            fontSize={9}
            fontWeight={700}
            fill="var(--foreground)"
            stroke="var(--surface)"
            strokeWidth={3}
            paintOrder="stroke"
            fontFamily='"JetBrains Mono Variable", "JetBrains Mono", monospace'
          >
            {p.code}
          </text>
        );
      })}
    </g>
  );
}

const tooltipStyle = {
  background: "var(--elevated)",
  border: "1px solid var(--border)",
  borderRadius: 4,
};
const tick = { fill: "var(--muted-foreground)", fontSize: 11 };

/**
 * How wide one lap gets in the expanded view. 240px of chart over 70 laps leaves about 4px a
 * lap on a phone, which is why the compact view is unreadable rather than merely small; at
 * this width the sheet scrolls sideways instead of crushing them.
 */
const EXPANDED_PX_PER_LAP = 16;

export function ProgressionChart({
  session,
  drivers,
  colors,
  reduced,
}: {
  session: SessionFile;
  drivers: CompareDriver[];
  /** One line colour per driver, in the same order (livery colour, see team-colors.ts). */
  colors: string[];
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
  const endLabels = drivers.length >= 2;
  // The top margin holds one row of pit-stop labels per driver.
  const margin = {
    left: 0,
    right: endLabels ? 46 : 16,
    top: 8 + PIT_ROW * drivers.length,
    bottom: 0,
  };
  const lines = (prefix: "pos" | "gap", type: "stepAfter" | "monotone") =>
    drivers.map((d, i) => (
      <Line
        key={d.driver}
        type={type}
        dataKey={`${prefix}_${d.driver}`}
        name={d.driver}
        stroke={colors[i]}
        strokeWidth={2}
        dot={false}
        connectNulls={false}
        isAnimationActive={!reduced}
      />
    ));
  // Declared ONCE and rendered twice, compact and expanded, so the two copies cannot drift.
  const positionChart = (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={rows} margin={margin}>
        <CartesianGrid stroke="var(--border)" vertical={false} />
        <XAxis dataKey="lap" tick={tick} />
        <YAxis reversed allowDecimals={false} domain={[1, "dataMax"]} tick={tick} width={34} />
        <Tooltip contentStyle={tooltipStyle} labelFormatter={(l) => `Lap ${String(l)}`} />
        <Customized component={<PitLines drivers={drivers} colors={colors} />} />
        {lines("pos", "stepAfter")}
        {endLabels && (
          <Customized component={<EndLabels rows={rows} prefix="pos" codes={codes} />} />
        )}
        <Customized component={<PitLabels drivers={drivers} />} />
      </LineChart>
    </ResponsiveContainer>
  );
  const gapChart = (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={rows} margin={margin}>
        <CartesianGrid stroke="var(--border)" vertical={false} />
        <XAxis dataKey="lap" tick={tick} />
        <YAxis tick={tick} width={34} />
        <Tooltip contentStyle={tooltipStyle} labelFormatter={(l) => `Lap ${String(l)}`} />
        <Customized component={<PitLines drivers={drivers} colors={colors} />} />
        {lines("gap", "monotone")}
        {endLabels && (
          <Customized component={<EndLabels rows={rows} prefix="gap" codes={codes} />} />
        )}
        <Customized component={<PitLabels drivers={drivers} />} />
      </LineChart>
    </ResponsiveContainer>
  );
  // The expanded copy gets a floor on its width so the laps spread out; the sheet scrolls to
  // it rather than squeezing the whole race into the phone again.
  const wide = (chart: React.ReactNode) => (
    <div className="cmp-chart" style={{ minWidth: rows.length * EXPANDED_PX_PER_LAP }}>
      {chart}
    </div>
  );
  return (
    <div>
      <div className="cmp-legend">
        {drivers.map((d, i) => (
          <span key={d.driver}>
            <i style={{ background: colors[i] }} /> {d.driver}
          </span>
        ))}
        <span>
          <i className="is-dash" /> pit-in lap
        </span>
      </div>
      <p className="eyebrow mt-4">RUNNING POSITION</p>
      <Expandable title="Running position" expanded={wide(positionChart)}>
        <div className="cmp-chart" role="img" aria-label="Running position by lap for each driver">
          {positionChart}
        </div>
      </Expandable>
      <p className="eyebrow mt-6">GAP TO THE LEADER, SECONDS</p>
      <Expandable title="Gap to the leader, seconds" expanded={wide(gapChart)}>
        <div className="cmp-chart" role="img" aria-label="Gap to the leader by lap for each driver">
          {gapChart}
        </div>
      </Expandable>
      <p className="cmp-gap-definition">{GAP_DEFINITION}</p>
    </div>
  );
}

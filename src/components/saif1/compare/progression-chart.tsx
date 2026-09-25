import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { GAP_DEFINITION } from "@/lib/gap-definition";
import type { CompareResponse, SessionFile } from "@/lib/types";

const COLOR_A = "var(--primary)";
const COLOR_B = "var(--foreground)";

type Row = {
  lap: number;
  posA: number | null;
  posB: number | null;
  gapA: number | null;
  gapB: number | null;
};

// Element i of a progression array is lap first_lap + i (contract).
function valueAt(first: number | undefined, arr: (number | null)[] | undefined, lap: number) {
  if (first === undefined || !arr) return null;
  return arr[lap - first] ?? null;
}

/**
 * Both drivers' persisted running position and gap-to-leader, lap by lap.
 * These are plots of stored arrays (position_progression, gap_progression);
 * nothing is derived. The index is only used to place a value on its lap.
 */
function buildRows(session: SessionFile, a: string, b: string): Row[] {
  const pa = session.position_progression.find((p) => p.driver === a);
  const pb = session.position_progression.find((p) => p.driver === b);
  const ga = session.gap_progression.find((g) => g.driver === a);
  const gb = session.gap_progression.find((g) => g.driver === b);
  const spans = [pa, pb]
    .filter((x): x is NonNullable<typeof pa> => x !== undefined)
    .map((x) => ({ first: x.first_lap, last: x.first_lap + x.positions.length - 1 }));
  if (spans.length === 0) return [];
  const first = Math.min(...spans.map((s) => s.first));
  const last = Math.max(...spans.map((s) => s.last));
  const rows: Row[] = [];
  for (let lap = first; lap <= last; lap++) {
    rows.push({
      lap,
      posA: valueAt(pa?.first_lap, pa?.positions, lap),
      posB: valueAt(pb?.first_lap, pb?.positions, lap),
      gapA: valueAt(ga?.first_lap, ga?.gap_leader_s, lap),
      gapB: valueAt(gb?.first_lap, gb?.gap_leader_s, lap),
    });
  }
  return rows;
}

const tooltipStyle = {
  background: "var(--elevated)",
  border: "1px solid var(--border)",
  borderRadius: 4,
};
const tick = { fill: "var(--muted-foreground)", fontSize: 11 };

export function ProgressionChart({
  session,
  data,
  reduced,
}: {
  session: SessionFile;
  data: CompareResponse;
  reduced: boolean;
}) {
  const a = data.drivers.a;
  const b = data.drivers.b;
  const rows = buildRows(session, a.driver, b.driver);
  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No lap-by-lap position data is stored for these drivers in this session.
      </p>
    );
  }
  const stops = [
    ...a.pit_stops.in_laps.map((lap) => ({ lap, color: COLOR_A, key: `a${lap}` })),
    ...b.pit_stops.in_laps.map((lap) => ({ lap, color: COLOR_B, key: `b${lap}` })),
  ].map((s) => (
    <ReferenceLine key={s.key} x={s.lap} stroke={s.color} strokeDasharray="3 4" opacity={0.45} />
  ));
  const margin = { left: 0, right: 16, top: 8, bottom: 0 };
  return (
    <div>
      <div className="cmp-legend">
        <span>
          <i style={{ background: COLOR_A }} /> {a.driver}
        </span>
        <span>
          <i style={{ background: COLOR_B }} /> {b.driver}
        </span>
        <span>
          <i className="is-dash" /> pit-in lap
        </span>
      </div>
      <p className="eyebrow mt-4">RUNNING POSITION</p>
      <div className="cmp-chart" role="img" aria-label="Running position by lap for both drivers">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={margin}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis dataKey="lap" tick={tick} />
            <YAxis reversed allowDecimals={false} domain={[1, "dataMax"]} tick={tick} width={34} />
            <Tooltip contentStyle={tooltipStyle} labelFormatter={(l) => `Lap ${String(l)}`} />
            {stops}
            <Line
              type="stepAfter"
              dataKey="posA"
              name={a.driver}
              stroke={COLOR_A}
              strokeWidth={2}
              dot={false}
              isAnimationActive={!reduced}
            />
            <Line
              type="stepAfter"
              dataKey="posB"
              name={b.driver}
              stroke={COLOR_B}
              strokeWidth={2}
              dot={false}
              isAnimationActive={!reduced}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="eyebrow mt-6">GAP TO THE LEADER, SECONDS</p>
      <div className="cmp-chart" role="img" aria-label="Gap to the leader by lap for both drivers">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={margin}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis dataKey="lap" tick={tick} />
            <YAxis tick={tick} width={34} />
            <Tooltip contentStyle={tooltipStyle} labelFormatter={(l) => `Lap ${String(l)}`} />
            {stops}
            <Line
              type="monotone"
              dataKey="gapA"
              name={a.driver}
              stroke={COLOR_A}
              strokeWidth={2}
              dot={false}
              connectNulls={false}
              isAnimationActive={!reduced}
            />
            <Line
              type="monotone"
              dataKey="gapB"
              name={b.driver}
              stroke={COLOR_B}
              strokeWidth={2}
              dot={false}
              connectNulls={false}
              isAnimationActive={!reduced}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="cmp-gap-definition">{GAP_DEFINITION}</p>
    </div>
  );
}

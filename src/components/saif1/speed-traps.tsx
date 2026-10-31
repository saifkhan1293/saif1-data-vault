import { FigureMarker } from "@/components/saif1/compare/figure-marker";
import type { DriverTrapSpeeds, FeedRegime, SpeedTraps, TrapId, TrapSpeed } from "@/lib/types";

const POLICY = "representative_race_pace";

const TRAP_NAME: Record<TrapId, string> = {
  st: "main trap",
  i1: "first intermediate trap",
  i2: "second intermediate trap",
  fl: "finish-line trap",
};

// Words for the regime the backend decided. Mapped, never recomputed from the counts.
const REGIME_WORDS: Record<FeedRegime["regime"], string> = {
  complete: "no gaps",
  deduplicated: "fill vouched for",
  mixed: "fill not vouched for",
  unknown: "regime unknown",
};

const kmh = (v: number | null) => (v === null ? null : Math.round(v).toString());

/** The marker for one figure: only where the backend says the trap's regime is "mixed". */
function FillMarker({
  driver,
  trap,
  speed,
  regime,
}: {
  driver: string;
  trap: TrapId;
  speed: TrapSpeed;
  regime: FeedRegime;
}) {
  // Both are backend values. The regime is a session fact; carried_forward says whether
  // THIS figure contains any filled value. Nothing carried means nothing to disclose.
  if (regime.regime !== "mixed" || speed.carried_forward === 0) return null;
  return (
    <FigureMarker
      glyph="~"
      label={`${driver} ${TRAP_NAME[trap]} speed: ${speed.carried_forward} of ${speed.laps} laps carried forward, and this session's fill is not vouched for`}
      title="CARRIED-FORWARD VALUES"
    >
      <p>
        {driver}: {speed.carried_forward} of {speed.laps} laps carried forward from an earlier lap rather
        than read for that lap.
      </p>
      <p>
        The timing feed for this session does not strictly omit repeated values, so the fill is
        not vouched for here: a filled value may be invented rather than displaced.{" "}
        Across the session {regime.gap_count ?? "—"} gaps were filled; {regime.equal_adjacent_pairs ?? "—"} adjacent
        laps carried equal raw values.
      </p>
      <p>
        {trap === "st"
          ? "The main trap value is attributed to the lap it arrives on."
          : "A value arriving within about 5 s of a lap start is attributed to the previous lap. That offset is recorded, not measured, so how often it matters is unknown."}
      </p>
    </FigureMarker>
  );
}

function Figure({
  driver,
  trap,
  value,
  speed,
  regime,
}: {
  driver: string;
  trap: TrapId;
  value: number | null;
  speed: TrapSpeed;
  regime: FeedRegime;
}) {
  // laps: 0 means there is nothing to show; a zero km/h would be a lie with a number on it.
  const text = speed.laps === 0 ? null : kmh(value);
  return (
    <span className="trap-figure">
      {text === null ? <span className="muted-cell">no data</span> : <span>{text}</span>}
      {text !== null && <FillMarker driver={driver} trap={trap} speed={speed} regime={regime} />}
    </span>
  );
}

/** Speed through the traps. `st` is the headline; `i1` is supporting and carries its regime. */
export function SpeedTrapsTable({ speedTraps }: { speedTraps: SpeedTraps | undefined }) {
  if (!speedTraps) {
    return (
      <p className="text-sm text-muted-foreground">
        This session file predates speed-trap data.
      </p>
    );
  }
  if (!speedTraps.available) {
    return (
      <p className="text-sm text-muted-foreground">
        Speed-trap data unavailable
        {speedTraps.unavailable_reason ? `: ${speedTraps.unavailable_reason}` : ""}.
      </p>
    );
  }
  const regimes = speedTraps.feed_regime;
  const drivers = speedTraps.policies?.find((p) => p.policy === POLICY)?.drivers;
  if (!regimes || !drivers) {
    return <p className="text-sm text-muted-foreground">No speed-trap rows for this session.</p>;
  }
  // Presentation-only ordering: fastest median through the main trap first, no-data last.
  const rows: DriverTrapSpeeds[] = [...drivers].sort((a, b) => {
    const av = a.st.laps === 0 ? null : a.st.median_kmh;
    const bv = b.st.laps === 0 ? null : b.st.median_kmh;
    if (av === null && bv === null) return 0;
    if (av === null) return 1;
    if (bv === null) return -1;
    return bv - av;
  });
  return (
    <div className="panel divide-y divide-border" role="table" aria-label="Speed through the traps">
      <div className="trap-row trap-row-head" role="row">
        <span role="columnheader">DRV</span>
        <span role="columnheader">LAPS</span>
        <span role="columnheader">
          ST MEDIAN
          <small>{REGIME_WORDS[regimes.st.regime]}</small>
        </span>
        <span role="columnheader">
          ST MAX
          <small>{REGIME_WORDS[regimes.st.regime]}</small>
        </span>
        <span role="columnheader">
          I1 MEDIAN
          <small>{REGIME_WORDS[regimes.i1.regime]}</small>
        </span>
      </div>
      {rows.map((d) => (
        <div key={d.driver} className="trap-row" role="row">
          <b role="rowheader">{d.driver}</b>
          <span role="cell" className="trap-laps">
            {d.st.laps}
          </span>
          <span role="cell">
            <Figure driver={d.driver} trap="st" value={d.st.median_kmh} speed={d.st} regime={regimes.st} />
          </span>
          <span role="cell">
            <Figure driver={d.driver} trap="st" value={d.st.max_kmh} speed={d.st} regime={regimes.st} />
          </span>
          <span role="cell" className="trap-support">
            <Figure driver={d.driver} trap="i1" value={d.i1.median_kmh} speed={d.i1} regime={regimes.i1} />
            {/* i1.laps has equalled policy_laps in all 4,530 driver-policy entries across 112
                sessions, so this has never fired on real data. It exists because i2.laps does
                differ from policy_laps in 36 entries: a trap can be counted over fewer laps than
                the policy offers, and then the count beside the figure must be its own. Covered
                by a synthetic fixture (a hand-run puppeteer script, case "i1laps", kept outside the repo), not by live data. */}
            {d.i1.laps !== d.st.laps && d.i1.laps > 0 && (
              <span className="trap-laps"> ({d.i1.laps} laps)</span>
            )}
          </span>
        </div>
      ))}
    </div>
  );
}

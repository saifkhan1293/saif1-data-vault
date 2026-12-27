import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import { ArrowDown, ArrowRight, ArrowUp } from "lucide-react";
import { fewLaps } from "@/lib/sample-caveat-spec";
import { CompoundName } from "@/components/saif1/compare/compound-name";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import { motion } from "motion/react";
import { useSafeReducedMotion as useReducedMotion } from "@/hooks/use-safe-reduced-motion";
import {
  useSession,
  useSeasonSessions,
  useClassification,
  getCitation,
  getPositionChange,
  getSeasonSessionEntry,
} from "@/lib/data-access";
import { getTeamColor } from "@/lib/team-colors";
import { TYRE_COLOR, tyreColor } from "@/lib/tyre-colors";
import { formatLapTime, formatPitTime, formatPositionsGained, formatPosition } from "@/lib/format";
import type { SessionType } from "@/lib/types";
import { CitationValue } from "@/components/saif1/citation-value";
import { SessionWeatherReadout } from "@/components/saif1/session-weather";
import { ClassificationBadge } from "@/components/saif1/classification-badge";
import { TimingBadge, lapTimingKind } from "@/components/saif1/timing-color";
import { PageMotion } from "@/components/saif1/page-motion";
import { LoadingState, ErrorState } from "@/components/saif1/query-states";
import { ScrollFrame } from "@/components/saif1/scroll-frame";
import { Expandable } from "@/components/saif1/expandable";
import { useScrollEdges } from "@/hooks/use-scroll-edges";

export const Route = createFileRoute("/sessions/$year/$round/$sessionType/")({
  head: () => ({
    meta: [
      { title: "Race Analysis — SAIF1" },
      {
        name: "description",
        content:
          "Inspect race pace, tyre stints, strategy and data quality with source traces for every number.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RacePage,
});

// A dot, not a bar: lap times cluster far from zero, and a bar's length would
// claim a zero baseline. The dot sits at the value; the axis is fitted to the data.
// A hollow ring marks a median the backend flagged as resting on few laps (said in words
// above the chart): still plotted where it is, never hidden.
function PaceDot(props: {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  fill?: string;
  payload?: { driver: string };
  few?: Record<string, number> | undefined;
}) {
  const { x = 0, y = 0, width = 0, height = 0, fill, payload, few } = props;
  const weak = payload !== undefined && few !== undefined && payload.driver in few;
  return (
    <circle
      cx={x + width}
      cy={y + height / 2}
      r={weak ? 4.5 : 5.5}
      fill={weak ? "var(--background)" : fill}
      stroke={weak ? fill : "none"}
      strokeWidth={weak ? 2 : 0}
    />
  );
}

function RacePage() {
  const { year, round, sessionType } = Route.useParams();
  const yearNum = Number(year);
  const roundNum = Number(round);
  const type = sessionType as SessionType;
  const reduced = useReducedMotion();
  const [tab, setTab] = useState("result");
  const tabEdges = useScrollEdges<HTMLDivElement>();
  const { data: session, isPending, isError, error } = useSession(yearNum, roundNum, type);
  const { data: seasonSessions } = useSeasonSessions(yearNum);
  const classification = useClassification(yearNum, roundNum, type);

  if (isPending) {
    return (
      <PageMotion className="page-width py-10">
        <LoadingState label="Loading session…" />
      </PageMotion>
    );
  }
  if (isError) {
    return (
      <PageMotion className="page-width py-10">
        <ErrorState error={error} label="Couldn't load this session" />
      </PageMotion>
    );
  }

  // Presentation-only reordering (sorting creates no new value): the API
  // does not guarantee representative_race_pace's array order matches
  // pace, so rank/fastest must come from our own sort, never array
  // position. See the data-layer report for the finding this replaced.
  // median_lap_time_s is null when usable_laps is 0 (a driver with no
  // completed lap to derive pace from, e.g. retired lap 1) -- those sort
  // last, since there is no time to rank them by.
  const sortedPace = [...session.race_pace.representative_race_pace].sort((a, b) => {
    if (a.median_lap_time_s === null && b.median_lap_time_s === null) return 0;
    if (a.median_lap_time_s === null) return 1;
    if (b.median_lap_time_s === null) return -1;
    return a.median_lap_time_s - b.median_lap_time_s;
  });
  const chartablePace = sortedPace.filter((p) => p.median_lap_time_s !== null);
  // The backend's few-laps caveat for the policy this tab shows. `sample_caveats` (plural).
  const weak = fewLaps(
    session.conditions?.sample_caveats?.["representative_race_pace"],
    chartablePace.map((p) => p.driver),
  );
  // Row rhythm is constant: height follows the number of bars (rows + gap),
  // plus room for the x axis and its unit label.
  const PACE_ROW_PX = 30;
  const paceChartHeight = chartablePace.length * PACE_ROW_PX + 90;
  // Teammates share the team colour; each row is labelled, so the label
  // identifies the driver and the colour the team (no same-team shade split).
  const paceBarColor = (driver: string) => {
    const team = session.drivers.find((r) => r.driver === driver)?.team;
    return team ? getTeamColor(team) : "var(--chart-neutral)";
  };

  // session_lap_count is server-computed (max(drivers[*].laps_completed))
  // and lives only on /seasons/{year}/sessions, not on the session file --
  // this replaces the earlier provisional race_pace[0].total_laps read,
  // which depended on array order happening to put the winner first.
  // Nullable by contract; undefined while seasonSessions is still loading.
  const seasonEntry = getSeasonSessionEntry(seasonSessions, roundNum, type);
  const totalLaps = seasonEntry?.session_lap_count ?? undefined;

  return (
    <PageMotion className="pb-20">
      <section className="race-hero carbon">
        <div className="page-width py-10 md:py-14">
          <div className="flex flex-wrap items-center gap-3">
            <span className="eyebrow">
              {session.session.year} · ROUND {String(session.session.round_number).padStart(2, "0")}{" "}
              · {session.session.session_type === "S" ? "SPRINT" : "RACE"}
            </span>
          </div>
          <div className="mt-5 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-sm text-muted-foreground">{session.session.location}</p>
              <h1 className="display-title mt-2">{session.session.event_name}</h1>
            </div>
            <div className="flex flex-wrap items-end gap-8">
              {totalLaps !== undefined && (
                <div className="grid grid-cols-2 gap-8">
                  <Stat label="LAPS" value={totalLaps} />
                  <Stat label="SEASON" value={session.session.year} />
                </div>
              )}
              {session.fastest_lap && (
                <div className="fastest-lap-stat" title="The single fastest lap of the session">
                  <span className="eyebrow fastest-lap-label">FASTEST LAP</span>
                  <strong>{formatLapTime(session.fastest_lap.lap_time_s)}</strong>
                  <span>
                    {session.fastest_lap.driver} · Lap {session.fastest_lap.lap_number}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
      <Tabs.Root value={tab} onValueChange={setTab} className="page-width mt-8">
        {/* Context for every section except Data quality, which is ingestion accounting. */}
        {tab !== "quality" && (
          <SessionWeatherReadout weather={session.weather} conditions={session.conditions} />
        )}
        {/* The frame is a plain div round the Radix list, which forwards its ref to the
            element that actually scrolls. */}
        <div
          className="scroll-frame"
          data-edge-left={tabEdges.edges.left}
          data-edge-right={tabEdges.edges.right}
        >
          <Tabs.List className="tab-list" aria-label="Race analysis sections" ref={tabEdges.ref}>
            {(
              [
                ["result", "Result"],
                ["pace", "Race pace"],
                ["tyres", "Tyres"],
                ["strategy", "Strategy"],
                ["quality", "Data quality"],
              ] as const
            ).map(([value, label]) => (
              <Tabs.Trigger key={value} value={value} className="tab-trigger">
                {label}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
        </div>

        <Tabs.Content value="result" className="tab-content">
          <SectionTitle
            title="Classification"
            description="Grid position compared with the classified finish."
          />
          <ScrollFrame className="data-table">
            <div className="table-row table-head">
              <span>POS</span>
              <span>DRIVER</span>
              <span>TEAM</span>
              <span>GRID</span>
              <span>CHANGE</span>
              <span>STATUS</span>
            </div>
            {session.drivers.map((d) => {
              const change = getPositionChange(session, d.driver);
              return (
                <div className="table-row" key={d.driver}>
                  <strong className="position">{formatPosition(d.finish_position)}</strong>
                  <Link
                    to="/sessions/$year/$round/$sessionType/driver/$code"
                    params={{ year, round, sessionType, code: d.driver }}
                    className="driver-cell"
                  >
                    <i style={{ backgroundColor: getTeamColor(d.team) }} />
                    <b>{d.driver}</b>
                    <small>{d.full_name}</small>
                  </Link>
                  <span className="muted-cell">{d.team}</span>
                  <span>{formatPosition(d.grid_position)}</span>
                  {change && change.positions_gained !== null ? (
                    <span
                      className={
                        change.positions_gained > 0
                          ? "delta-up"
                          : change.positions_gained < 0
                            ? "delta-down"
                            : "delta-neutral"
                      }
                    >
                      {change.positions_gained > 0 ? (
                        <ArrowUp />
                      ) : change.positions_gained < 0 ? (
                        <ArrowDown />
                      ) : (
                        <ArrowRight />
                      )}
                      {formatPositionsGained(change.positions_gained)}
                    </span>
                  ) : (
                    <span className="muted-cell">—</span>
                  )}
                  {(() => {
                    const c = classification.data?.drivers.find((x) => x.driver === d.driver);
                    return c ? (
                      <ClassificationBadge
                        classification={c.classification}
                        status={c.status}
                        reason={c.classification_reason}
                      />
                    ) : (
                      <span className="status">{d.status}</span>
                    );
                  })()}
                </div>
              );
            })}
          </ScrollFrame>
        </Tabs.Content>

        <Tabs.Content value="pace" className="tab-content">
          <SectionTitle
            title="Representative race pace"
            description="Median lap time from laps retained by the representative-pace policy."
          />
          {weak && (
            <p className="few-laps" role="note">
              {weak.line} Hollow dots and the lap count beside a time mark them.
            </p>
          )}
          <div className="grid gap-5 lg:grid-cols-[1.5fr_.8fr]">
            <div className="panel p-5" style={{ height: paceChartHeight }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartablePace}
                  layout="vertical"
                  margin={{ left: 0, right: 64, bottom: 22 }}
                  barCategoryGap="28%"
                >
                  <CartesianGrid stroke="var(--border)" strokeDasharray="2 4" />
                  <XAxis
                    type="number"
                    domain={[(min: number) => Math.floor(min) - 1, (max: number) => Math.ceil(max)]}
                    tickFormatter={(v: number) => v.toFixed(0)}
                    allowDecimals={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    label={{
                      value: "Median lap time (s)",
                      position: "insideBottom",
                      offset: -14,
                      fill: "var(--muted-foreground)",
                      fontSize: 11,
                    }}
                  />
                  <YAxis
                    type="category"
                    dataKey="driver"
                    interval={0}
                    tick={{
                      fill: "var(--foreground)",
                      fontFamily: "'JetBrains Mono', ui-monospace, monospace",
                      fontWeight: 700,
                    }}
                    width={45}
                  />
                  <Bar
                    dataKey="median_lap_time_s"
                    fill="var(--chart-neutral)"
                    shape={<PaceDot few={weak?.lapsByDriver} />}
                    isAnimationActive={!reduced}
                    animationDuration={320}
                  >
                    {chartablePace.map((p) => (
                      <Cell key={p.driver} fill={paceBarColor(p.driver)} />
                    ))}
                    <LabelList
                      dataKey="median_lap_time_s"
                      position="right"
                      offset={12}
                      formatter={(v: number) => formatLapTime(v)}
                      style={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="panel divide-y divide-border">
              <div className="pace-row pace-row-head">
                <span>DRV</span>
                <span>MEDIAN</span>
                <span>BEST LAP</span>
              </div>
              {sortedPace.map((p) => {
                const cite = getCitation(session, p.driver, "representative_race_pace");
                const kind = lapTimingKind({
                  isSessionFastest:
                    session.fastest_lap !== null && session.fastest_lap.driver === p.driver,
                  hasOwnBestLap: p.best_lap_time_s !== null,
                });
                return (
                  <div key={p.driver} className="pace-row">
                    <b>{p.driver}</b>
                    <span className="pace-median">
                      {cite ? (
                        <CitationValue label={`${p.driver} median race pace`} citation={cite}>
                          {formatLapTime(p.median_lap_time_s)}
                        </CitationValue>
                      ) : (
                        <span>{formatLapTime(p.median_lap_time_s)}</span>
                      )}
                      {weak && p.driver in weak.lapsByDriver && (
                        <small className="few-laps-count">{weak.lapsByDriver[p.driver]} laps</small>
                      )}
                    </span>
                    <span
                      className={
                        kind === "fastest"
                          ? "best-lap is-fastest"
                          : kind === "personal-best"
                            ? "best-lap is-personal-best"
                            : "best-lap"
                      }
                      title={
                        kind === "fastest"
                          ? "Fastest lap of the session"
                          : kind === "personal-best"
                            ? `${p.driver}'s own best lap`
                            : undefined
                      }
                    >
                      {formatLapTime(p.best_lap_time_s)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </Tabs.Content>

        <Tabs.Content value="tyres" className="tab-content">
          <SectionTitle
            title="Stint timeline"
            description="Each bar is one supplied tyre stint; widths follow the provided lap boundaries."
          />
          {totalLaps === undefined ? (
            <p className="text-sm text-muted-foreground">
              No total-laps value available for this session yet.
            </p>
          ) : (
            <Expandable title="Stint timeline">
              <ScrollFrame className="timeline-scroll">
                <div className="timeline min-w-[820px]">
                  <LapScale total={totalLaps} />
                  {session.drivers.map((d) => (
                    <div className="timeline-row" key={d.driver}>
                      <b>{d.driver}</b>
                      <div className="track">
                        {session.stints
                          .filter((s) => s.driver === d.driver)
                          .map((s) => (
                            // Stint boundaries are raw supplied facts, not a
                            // lap-quality-filtered value -- no citation chip,
                            // same rule already applied to grid/finish/status.
                            <span
                              key={s.stint_number}
                              className="stint"
                              style={{
                                background: tyreColor(s.compound),
                                left: `${((s.start_lap - 1) / totalLaps) * 100}%`,
                                width: `${(s.stint_length / totalLaps) * 100}%`,
                              }}
                            >
                              {s.compound} · {s.stint_length}L
                            </span>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollFrame>
            </Expandable>
          )}
          <CompoundLegend />
        </Tabs.Content>

        <Tabs.Content value="strategy" className="tab-content">
          <SectionTitle
            title="Pit stop timeline"
            description="Stops plotted against supplied caution periods."
          />
          {totalLaps === undefined ? (
            <p className="text-sm text-muted-foreground">
              No total-laps value available for this session yet.
            </p>
          ) : (
            <Expandable title="Pit stop timeline">
              <ScrollFrame className="timeline-scroll">
                <div className="timeline min-w-[820px]">
                  <LapScale total={totalLaps} />
                  {session.drivers.map((d) => (
                    <div className="timeline-row" key={d.driver}>
                      <b>{d.driver}</b>
                      <div className="track strategy-track">
                        {session.track_conditions.map((c, i) => (
                          <span
                            key={`${c.condition}-${i}`}
                            className="caution"
                            style={{
                              left: `${((c.start_lap - 1) / totalLaps) * 100}%`,
                              width: `${((c.end_lap - c.start_lap + 1) / totalLaps) * 100}%`,
                            }}
                            title={c.condition}
                          />
                        ))}
                        {session.pit_stops
                          .filter((p) => p.driver === d.driver)
                          .map((p) => (
                            <span
                              key={p.in_lap}
                              className="pit-marker"
                              style={
                                {
                                  left: `${((p.in_lap - 1) / totalLaps) * 100}%`,
                                  "--pit": tyreColor(p.compound_after) ?? "var(--muted-foreground)",
                                } as React.CSSProperties
                              }
                              title={`Fitted at this stop: ${p.compound_after ?? "no out-lap recorded"}`}
                            >
                              <i />L{p.in_lap} · {formatPitTime(p.pit_lane_time_s)}
                            </span>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollFrame>
            </Expandable>
          )}
          <div className="mt-5 flex flex-wrap gap-5 text-xs text-muted-foreground">
            <span>
              <i className="legend-box bg-caution" /> Safety car / VSC / red or yellow flag
            </span>
            <span>
              <i className="legend-line" /> Pit entry, coloured by the tyre fitted
            </span>
          </div>
          <CompoundLegend />
        </Tabs.Content>

        <Tabs.Content value="quality" className="tab-content">
          <SectionTitle
            title="Data quality"
            description="Exactly which recorded laps were retained, and why others were removed."
          />
          <div className="grid gap-4 md:grid-cols-2">
            {session.lap_exclusions.map((x) => {
              const cite = getCitation(session, x.driver, "all_usable_laps");
              if (!cite) return null;
              return (
                <div className="panel quality-card" key={x.driver}>
                  <div className="flex items-center justify-between">
                    <b className="text-xl">{x.driver}</b>
                    <CitationValue label={`${x.driver} retained laps`} citation={cite}>
                      {cite.used} / {x.laps_recorded}
                    </CitationValue>
                  </div>
                  <div className="quality-bar">
                    <motion.span
                      initial={reduced ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      style={{ width: `${(cite.used / x.laps_recorded) * 100}%` }}
                    />
                  </div>
                  <div className="reason-grid">
                    {Object.entries(cite.reasons)
                      .filter(([, v]) => v > 0)
                      .map(([k, v]) => (
                        <span key={k}>
                          {k.replaceAll("_", " ")} <b>{v}</b>
                        </span>
                      ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Tabs.Content>
      </Tabs.Root>
    </PageMotion>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <span className="eyebrow">{label}</span>
      <strong className="hero-stat">{value}</strong>
    </div>
  );
}
function SectionTitle({ title, description }: { title: string; description: string }) {
  return (
    <div className="section-title">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </div>
  );
}
function LapScale({ total }: { total: number }) {
  const ticks = [1, 10, 20, 30, 40, 50, total].filter(
    (n, i, arr) => arr.indexOf(n) === i && n <= total,
  );
  return (
    <div className="timeline-row scale">
      <span>LAP</span>
      <div>
        {ticks.map((n) => (
          <i key={n} style={{ left: `${((n - 1) / (total - 1)) * 100}%` }}>
            {n}
          </i>
        ))}
      </div>
    </div>
  );
}
function CompoundLegend() {
  return (
    <div className="mt-5 flex flex-wrap gap-5">
      {Object.keys(TYRE_COLOR).map((k) => (
        <span className="compound-key" key={k}>
          <i style={{ background: TYRE_COLOR[k] }} />
          <CompoundName compound={k} inline />
        </span>
      ))}
    </div>
  );
}

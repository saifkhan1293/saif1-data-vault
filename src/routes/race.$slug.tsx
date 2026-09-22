import { createFileRoute, Link } from "@tanstack/react-router";
import * as Tabs from "@radix-ui/react-tabs";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ChevronsUp,
  CircleGauge,
  Database,
  Flag,
  Gauge,
  ShieldCheck,
  TimerReset,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { motion } from "motion/react";
import { useSafeReducedMotion as useReducedMotion } from "@/hooks/use-safe-reduced-motion";
import { dataAccess, type Compound } from "@/lib/data-access";
import { CitationValue } from "@/components/saif1/citation-value";
import { SampleBadge } from "@/components/saif1/sample-badge";
import { PageMotion } from "@/components/saif1/page-motion";

export const Route = createFileRoute("/race/$slug")({
  head: () => ({
    meta: [
      { title: "Australian GP Race Analysis — SAIF1" },
      {
        name: "description",
        content:
          "Inspect race pace, tyre stints, strategy and data quality with source traces for every number.",
      },
      { property: "og:title", content: "Australian GP Race Analysis — SAIF1" },
      {
        property: "og:description",
        content: "Transparent sample race analysis with inspectable source traces.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RacePage,
});

const compounds: Record<Compound, string> = {
  SOFT: "bg-tyre-soft",
  MEDIUM: "bg-tyre-medium",
  HARD: "bg-tyre-hard",
  INTERMEDIATE: "bg-tyre-inter",
  WET: "bg-tyre-wet",
};
function RacePage() {
  const race = dataAccess.getRace();
  const reduced = useReducedMotion();
  return (
    <PageMotion className="pb-20">
      <section className="race-hero carbon">
        <div className="page-width py-10 md:py-14">
          <div className="flex flex-wrap items-center gap-3">
            <SampleBadge />
            <span className="eyebrow">
              ROUND {String(race.session.round_number).padStart(2, "0")} ·{" "}
              {race.session.session_type.toUpperCase()}
            </span>
          </div>
          <div className="mt-5 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-sm text-muted-foreground">
                {race.session.location} · {race.session.country}
              </p>
              <h1 className="display-title mt-2">{race.session.event_name}</h1>
            </div>
            <div className="grid grid-cols-2 gap-8">
              <Stat label="LAPS" value={race.session.total_laps} />
              <Stat label="SEASON" value={race.session.year} />
            </div>
          </div>
        </div>
      </section>
      <Tabs.Root defaultValue="result" className="page-width mt-8">
        <Tabs.List className="tab-list" aria-label="Race analysis sections">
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
        <Tabs.Content value="result" className="tab-content">
          <SectionTitle
            icon={<Flag />}
            title="Classification"
            description="Grid position compared with the classified finish."
          />
          <div className="data-table">
            <div className="table-row table-head">
              <span>POS</span>
              <span>DRIVER</span>
              <span>TEAM</span>
              <span>GRID</span>
              <span>CHANGE</span>
              <span>STATUS</span>
            </div>
            {race.drivers.map((d) => (
              <div className="table-row" key={d.driver}>
                <CitationValue
                  label={`${d.driver} finishing position`}
                  citation={dataAccess.getCitation(d.driver)}
                >
                  <strong className="position">{d.finish_position}</strong>
                </CitationValue>
                <Link to="/driver/$code" params={{ code: d.driver }} className="driver-cell">
                  <i style={{ backgroundColor: d.team_color }} />
                  <b>{d.driver}</b>
                  <small>{d.full_name}</small>
                </Link>
                <span className="muted-cell">{d.team}</span>
                <CitationValue
                  label={`${d.driver} grid position`}
                  citation={dataAccess.getCitation(d.driver)}
                >
                  {d.grid_position}
                </CitationValue>
                <CitationValue
                  label={`${d.driver} position change`}
                  citation={dataAccess.getCitation(d.driver)}
                >
                  <span
                    className={
                      d.position_delta > 0
                        ? "delta-up"
                        : d.position_delta < 0
                          ? "delta-down"
                          : "delta-neutral"
                    }
                  >
                    {d.position_delta > 0 ? (
                      <ArrowUp />
                    ) : d.position_delta < 0 ? (
                      <ArrowDown />
                    ) : (
                      <ArrowRight />
                    )}
                    {Math.abs(d.position_delta)}
                  </span>
                </CitationValue>
                <span className="status">{d.status}</span>
              </div>
            ))}
          </div>
        </Tabs.Content>
        <Tabs.Content value="pace" className="tab-content">
          <SectionTitle
            icon={<Gauge />}
            title="Representative race pace"
            description="Median lap time from laps retained by the selected policy."
          />
          <div className="grid gap-5 lg:grid-cols-[1.5fr_.8fr]">
            <div className="panel h-[390px] p-5">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={race.race_pace.representative_race_pace}
                  layout="vertical"
                  margin={{ left: 0, right: 30 }}
                >
                  <CartesianGrid stroke="var(--border)" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[81.5, 82.6]}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="driver"
                    tick={{
                      fill: "var(--foreground)",
                      fontFamily: "JetBrains Mono",
                      fontWeight: 700,
                    }}
                    width={45}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "var(--elevated)",
                      border: "1px solid var(--border)",
                      borderRadius: 4,
                    }}
                  />
                  <Bar
                    dataKey="median_lap_time_s"
                    fill="var(--chart-neutral)"
                    radius={[0, 3, 3, 0]}
                    isAnimationActive={!reduced}
                    animationDuration={320}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="panel divide-y divide-border">
              {race.race_pace.representative_race_pace.map((p, i) => (
                <div key={p.driver} className="pace-row">
                  <span className="rank">{i + 1}</span>
                  <b>{p.driver}</b>
                  <CitationValue
                    label={`${p.driver} median race pace`}
                    citation={dataAccess.getCitation(p.driver)}
                  >
                    {p.display_lap_time}
                  </CitationValue>
                  <span className={i === 0 ? "fastest" : "gap"}>{p.display_gap}</span>
                </div>
              ))}
            </div>
          </div>
        </Tabs.Content>
        <Tabs.Content value="tyres" className="tab-content">
          <SectionTitle
            icon={<CircleGauge />}
            title="Stint timeline"
            description="Each bar is one supplied tyre stint; widths follow the provided lap boundaries."
          />
          <div className="timeline-scroll">
            <div className="timeline min-w-[820px]">
              <LapScale total={race.session.total_laps} />
              {race.drivers.map((d) => (
                <div className="timeline-row" key={d.driver}>
                  <b>{d.driver}</b>
                  <div className="track">
                    {race.stints
                      .filter((s) => s.driver === d.driver)
                      .map((s) => (
                        <CitationValue
                          key={s.stint_number}
                          label={`${d.driver} stint ${s.stint_number}`}
                          citation={dataAccess.getCitation(d.driver)}
                        >
                          <span
                            className={`stint ${compounds[s.compound as Compound]}`}
                            style={{
                              left: `${((s.start_lap - 1) / race.session.total_laps) * 100}%`,
                              width: `${(s.stint_length / race.session.total_laps) * 100}%`,
                            }}
                          >
                            {s.compound} · {s.stint_length}L
                          </span>
                        </CitationValue>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <CompoundLegend />
        </Tabs.Content>
        <Tabs.Content value="strategy" className="tab-content">
          <SectionTitle
            icon={<TimerReset />}
            title="Pit stop timeline"
            description="Stops plotted against supplied caution periods."
          />
          <div className="timeline-scroll">
            <div className="timeline min-w-[820px]">
              <LapScale total={race.session.total_laps} />
              {race.drivers.map((d) => (
                <div className="timeline-row" key={d.driver}>
                  <b>{d.driver}</b>
                  <div className="track strategy-track">
                    {race.track_conditions.map((c) => (
                      <span
                        key={c.condition}
                        className="caution"
                        style={{
                          left: `${((c.start_lap - 1) / 58) * 100}%`,
                          width: `${((c.end_lap - c.start_lap + 1) / 58) * 100}%`,
                        }}
                        title={c.condition}
                      />
                    ))}
                    {race.pit_stops
                      .filter((p) => p.driver === d.driver)
                      .map((p) => (
                        <CitationValue
                          key={p.in_lap}
                          label={`${d.driver} pit lane time`}
                          citation={dataAccess.getCitation(d.driver)}
                        >
                          <span
                            className="pit-marker"
                            style={{ left: `${((p.in_lap - 1) / 58) * 100}%` }}
                          >
                            <i />L{p.in_lap} · {p.display_pit_time}
                          </span>
                        </CitationValue>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-5 text-xs text-muted-foreground">
            <span>
              <i className="legend-box bg-caution" /> Safety car / VSC
            </span>
            <span>
              <i className="legend-line" /> Pit entry
            </span>
          </div>
        </Tabs.Content>
        <Tabs.Content value="quality" className="tab-content">
          <SectionTitle
            icon={<ShieldCheck />}
            title="Data quality"
            description="Exactly which recorded laps were retained, and why others were removed."
          />
          <div className="grid gap-4 md:grid-cols-2">
            {race.lap_exclusions.map((x) => {
              const p = x.policies.all_usable_laps;
              return (
                <div className="panel quality-card" key={x.driver}>
                  <div className="flex items-center justify-between">
                    <b className="text-xl">{x.driver}</b>
                    <CitationValue
                      label={`${x.driver} retained laps`}
                      citation={dataAccess.getCitation(x.driver)}
                    >
                      {p.retained_laps} / {x.laps_recorded}
                    </CitationValue>
                  </div>
                  <div className="quality-bar">
                    <motion.span
                      initial={reduced ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      style={{ width: `${(p.retained_laps / x.laps_recorded) * 100}%` }}
                    />
                  </div>
                  <div className="reason-grid">
                    {Object.entries(p.excluded_by_reason)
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
function SectionTitle({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="section-title">
      <span>{icon}</span>
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </div>
  );
}
function LapScale({ total }: { total: number }) {
  return (
    <div className="timeline-row scale">
      <span>LAP</span>
      <div>
        {[1, 10, 20, 30, 40, 50, total].map((n) => (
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
      {Object.entries(compounds).map(([k, v]) => (
        <span className="compound-key" key={k}>
          <i className={v} />
          {k}
        </span>
      ))}
    </div>
  );
}

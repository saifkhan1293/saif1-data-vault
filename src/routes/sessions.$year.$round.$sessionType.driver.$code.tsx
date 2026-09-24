import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Gauge, TimerReset, Trophy } from "lucide-react";
import {
  useSession,
  getDriver,
  getCitation,
  getSeasonSummary,
  getSampleRoundName,
} from "@/lib/data-access";
import { formatLapTime, formatPitTime, formatPosition } from "@/lib/format";
import type { SessionType } from "@/lib/types";
import { CitationValue } from "@/components/saif1/citation-value";
import { SampleBadge } from "@/components/saif1/sample-badge";
import { PageMotion } from "@/components/saif1/page-motion";
import { LoadingState, ErrorState, NotFoundState } from "@/components/saif1/query-states";

export const Route = createFileRoute("/sessions/$year/$round/$sessionType/driver/$code")({
  head: () => ({
    meta: [
      { title: "Driver Race Analysis — SAIF1" },
      {
        name: "description",
        content: "Inspect one driver's race pace, tyre degradation, pit stops and excluded laps.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DriverPage,
});

// Hidden until the real /seasons/{year}/standings endpoint lands: the sample
// block is fixed at 2026 and sat beside real 2024/2025 race data.
const SHOW_SAMPLE_SEASON_STATS = false;

function DriverPage() {
  const { year, round, sessionType, code } = Route.useParams();
  const yearNum = Number(year);
  const roundNum = Number(round);
  const type = sessionType as SessionType;
  const { data: session, isPending, isError, error } = useSession(yearNum, roundNum, type);

  if (isPending) {
    return (
      <PageMotion className="page-width py-10">
        <LoadingState label="Loading driver report…" />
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

  const driver = getDriver(session, code);
  if (!driver) {
    return (
      <PageMotion className="page-width py-10">
        <NotFoundState label={`No driver "${code}" in this session.`} />
      </PageMotion>
    );
  }

  const paceCite = getCitation(session, driver.driver, "representative_race_pace");
  const pace = session.race_pace.representative_race_pace.find((x) => x.driver === driver.driver);
  const stints = session.stints.filter((x) => x.driver === driver.driver);
  const degradation = session.tyre_degradation.filter((x) => x.driver === driver.driver);
  const pits = session.pit_stops.filter((x) => x.driver === driver.driver);
  const excludedCite = getCitation(session, driver.driver, "all_usable_laps");
  const season = getSeasonSummary(driver.driver);

  return (
    <PageMotion className="page-width py-10 pb-20">
      <Link
        to="/sessions/$year/$round/$sessionType"
        params={{ year, round, sessionType }}
        className="back-link"
      >
        <ArrowLeft /> Race analysis
      </Link>
      <div className="mt-8 flex flex-wrap items-end justify-between gap-6 border-b border-border pb-8">
        <div>
          <span className="eyebrow">DRIVER REPORT</span>
          <h1 className="display-title mt-4">{driver.full_name}</h1>
          <p className="mt-2 text-muted-foreground">
            {driver.team} · #{driver.driver_number} · {session.session.year}{" "}
            {session.session.event_name}
          </p>
        </div>
        <strong className="driver-code">{driver.driver}</strong>
      </div>
      <div className="metric-grid mt-8">
        <Metric label="FINISH" value={formatPosition(driver.finish_position)} />
        <Metric label="GRID" value={formatPosition(driver.grid_position)} />
        {pace && paceCite && (
          <Metric
            label="MEDIAN PACE"
            value={formatLapTime(pace.median_lap_time_s)}
            cite={paceCite}
          />
        )}
        {excludedCite && (
          <Metric label="LAPS USED" value={String(excludedCite.used)} cite={excludedCite} />
        )}
      </div>
      {SHOW_SAMPLE_SEASON_STATS && season && (
        <section className="mt-10">
          <div className="flex items-center gap-3">
            <SampleBadge compact />
            <span className="eyebrow">2026 SEASON · SAMPLE</span>
          </div>
          <h2 className="panel-title mt-3">
            <Trophy /> Season stats
          </h2>
          <div className="stat-tile-grid mt-4">
            <StatTile label="Standing" value={`P${season.standing}`} />
            <StatTile label="Points" value={String(season.points)} sub="Season total" />
            <StatTile
              label="Best finish"
              value={`P${season.best_finish_position}`}
              sub={getSampleRoundName(season.best_finish_round)}
            />
            <StatTile
              label="Best quali"
              value={`P${season.best_quali_position}`}
              sub={getSampleRoundName(season.best_quali_round)}
            />
            <StatTile label="Races" value={String(season.races_completed)} sub="Completed" />
            <StatTile label="Podiums" value={String(season.podiums)} sub="2026 season" />
          </div>
          <p className="mt-3 text-[11px] text-sample">SAMPLE DATA · not the real 2026 standings</p>
          <div className="results-table mt-6">
            <div className="results-row results-head">
              <span>RD</span>
              <span>GRAND PRIX</span>
              <span>QUALI</span>
              <span>FINISH</span>
              <span>PTS</span>
            </div>
            {season.results.map((r) => (
              <div className="results-row" key={r.round_number}>
                <span className="results-round">{r.round_number}</span>
                <span className="results-event">
                  <b>{getSampleRoundName(r.round_number)}</b>
                </span>
                <span>P{r.quali_position}</span>
                <span className="results-finish">P{r.finish_position}</span>
                <span>{r.points}</span>
              </div>
            ))}
          </div>
        </section>
      )}
      <div className="mt-10 grid gap-5 lg:grid-cols-2">
        <section className="panel p-6">
          <h2 className="panel-title">
            <Gauge /> Tyre degradation
          </h2>
          {degradation.map((d) => (
            <div className="detail-row" key={d.stint_number}>
              <span>
                Stint {d.stint_number} · {d.compound}
              </span>
              <span>
                {d.slope_s_per_lap === null
                  ? "Too few laps"
                  : `${d.slope_s_per_lap >= 0 ? "+" : ""}${d.slope_s_per_lap.toFixed(3)} s/lap`}
                <small className="ml-2 text-muted-foreground">({d.usable_laps} laps)</small>
              </span>
            </div>
          ))}
        </section>
        <section className="panel p-6">
          <h2 className="panel-title">
            <TimerReset /> Pit stops
          </h2>
          {pits.map((p) => (
            <div className="detail-row" key={p.in_lap}>
              <span>
                Lap {p.in_lap} · {p.compound_before} → {p.compound_after ?? "no out-lap recorded"}
              </span>
              <span>{formatPitTime(p.pit_lane_time_s)}</span>
            </div>
          ))}
        </section>
        <section className="panel p-6 lg:col-span-2">
          <h2 className="panel-title">Stints</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {stints.map((s) => (
              <div className="stint-card" key={s.stint_number}>
                <span>STINT {s.stint_number}</span>
                <b>{s.compound}</b>
                <span>
                  {s.start_lap}–{s.end_lap} · {s.stint_length} laps
                </span>
              </div>
            ))}
          </div>
        </section>
        {excludedCite && (
          <section className="panel p-6 lg:col-span-2">
            <h2 className="panel-title">Excluded laps</h2>
            <div className="reason-grid mt-4">
              {Object.entries(excludedCite.reasons).map(([k, v]) => (
                <span key={k}>
                  {k.replaceAll("_", " ")} <b>{v}</b>
                </span>
              ))}
            </div>
          </section>
        )}
      </div>
    </PageMotion>
  );
}
function Metric({
  label,
  value,
  cite,
}: {
  label: string;
  value: string;
  cite?: ReturnType<typeof getCitation>;
}) {
  const content = cite ? (
    <CitationValue label={label} citation={cite}>
      {value}
    </CitationValue>
  ) : (
    <strong>{value}</strong>
  );
  return (
    <div className="metric">
      <span>{label}</span>
      {content}
    </div>
  );
}
function StatTile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="stat-tile">
      <span>{label.toUpperCase()}</span>
      <strong>{value}</strong>
      {sub && <small>{sub}</small>}
    </div>
  );
}

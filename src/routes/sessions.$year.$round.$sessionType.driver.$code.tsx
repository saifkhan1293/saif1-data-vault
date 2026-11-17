import { CompoundName } from "@/components/saif1/compare/compound-name";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import {
  useSession,
  useSeasonStandings,
  useClassification,
  getDriver,
  getCitation,
} from "@/lib/data-access";
import { formatLapTime, formatPitTime, formatPosition } from "@/lib/format";
import type { SessionType, StandingsRule } from "@/lib/types";
import { CitationValue } from "@/components/saif1/citation-value";
import { ClassificationBadge } from "@/components/saif1/classification-badge";
import { TimingBadge, lapTimingKind } from "@/components/saif1/timing-color";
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

function DriverPage() {
  const { year, round, sessionType, code } = Route.useParams();
  const yearNum = Number(year);
  const roundNum = Number(round);
  const type = sessionType as SessionType;
  const { data: session, isPending, isError, error } = useSession(yearNum, roundNum, type);
  const standings = useSeasonStandings(yearNum);
  const classification = useClassification(yearNum, roundNum, type);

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
  const seasonRow = standings.data?.drivers.find((d) => d.driver === driver.driver);
  const coverage = standings.data?.coverage;
  const rules = standings.data?.rules;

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
          {(() => {
            const c = classification.data?.drivers.find((x) => x.driver === driver.driver);
            return c ? (
              <div className="mt-4">
                <ClassificationBadge
                  classification={c.classification}
                  status={c.status}
                  reason={c.classification_reason}
                />
              </div>
            ) : null;
          })()}
        </div>
        <div className="flex flex-col items-end gap-4">
          <strong className="driver-code">{driver.driver}</strong>
          <CompareWith
            year={year}
            round={round}
            sessionType={sessionType}
            current={driver.driver}
            drivers={session.drivers}
          />
        </div>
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
        {pace && pace.best_lap_time_s !== null && (
          <Metric
            label="BEST LAP"
            value={formatLapTime(pace.best_lap_time_s)}
            timing={lapTimingKind({
              isSessionFastest:
                session.fastest_lap !== null && session.fastest_lap.driver === driver.driver,
              hasOwnBestLap: true,
            })}
          />
        )}
      </div>
      {seasonRow && coverage && rules && (
        <section className="mt-10">
          <span className="eyebrow">
            {yearNum} SEASON · AFTER ROUND {coverage.last_round_included}
          </span>
          <h2 className="panel-title mt-3">
            Season standing
          </h2>
          <div className="stat-tile-grid mt-4">
            <StatTile label="Standing" value={`P${seasonRow.standing}`} />
            <StatTile
              label="Points"
              value={String(seasonRow.points)}
              sub={scopeLabel(rules.points)}
            />
            <StatTile label="Wins" value={String(seasonRow.wins)} sub={scopeLabel(rules.wins)} />
            <StatTile
              label="Podiums"
              value={String(seasonRow.podiums)}
              sub={scopeLabel(rules.podiums)}
            />
            <StatTile
              label="Best finish"
              value={seasonRow.best_finish === null ? "—" : `P${seasonRow.best_finish}`}
              sub={scopeLabel(rules.best_finish)}
            />
            <StatTile
              label="Races"
              value={`${seasonRow.races_finished}/${seasonRow.races_started}`}
              sub="Finished / started"
            />
          </div>
          {coverage.rounds_before_last_with_no_race_persisted.length > 0 && (
            <p className="mt-3 text-[11px] text-muted-foreground">
              No race stored for round{" "}
              {coverage.rounds_before_last_with_no_race_persisted.join(", ")}, so these standings
              are incomplete.
            </p>
          )}
        </section>
      )}
      <div className="mt-10 grid gap-5 lg:grid-cols-2">
        <section className="panel p-6">
          <h2 className="panel-title">
            Tyre degradation
          </h2>
          {degradation.map((d) => (
            <div className="detail-row" key={d.stint_number}>
              <span>
                Stint {d.stint_number} · <CompoundName compound={d.compound} inline />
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
            Pit stops
          </h2>
          {pits.map((p) => (
            <div className="detail-row" key={p.in_lap}>
              <span>
                Lap {p.in_lap} · <CompoundName compound={p.compound_before} inline /> →{" "}
                {p.compound_after ? (
                  <CompoundName compound={p.compound_after} inline />
                ) : (
                  "no out-lap recorded"
                )}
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
                <b>
                  <CompoundName compound={s.compound} inline />
                </b>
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
/** Entry point into the comparison view, pre-filled with this driver as A. */
function CompareWith({
  year,
  round,
  sessionType,
  current,
  drivers,
}: {
  year: string;
  round: string;
  sessionType: string;
  current: string;
  drivers: { driver: string; full_name: string }[];
}) {
  const navigate = useNavigate();
  return (
    <label className="season-select">
            <span>COMPARE WITH</span>
      <select
        value=""
        onChange={(e) => {
          if (!e.target.value) return;
          void navigate({
            to: "/sessions/$year/$round/$sessionType/compare",
            params: { year, round, sessionType },
            search: { a: current, b: e.target.value },
          });
        }}
      >
        <option value="" disabled>
          Select driver…
        </option>
        {drivers
          .filter((d) => d.driver !== current)
          .map((d) => (
            <option key={d.driver} value={d.driver}>
              {d.driver} · {d.full_name}
            </option>
          ))}
      </select>
    </label>
  );
}
function Metric({
  label,
  value,
  cite,
  timing,
}: {
  label: string;
  value: string;
  cite?: ReturnType<typeof getCitation>;
  timing?: ReturnType<typeof lapTimingKind>;
}) {
  const content = cite ? (
    <CitationValue label={label} citation={cite}>
      {value}
    </CitationValue>
  ) : (
    <strong
      className={
        timing === "fastest"
          ? "is-timing-fastest"
          : timing === "personal-best"
            ? "is-timing-pb"
            : ""
      }
    >
      {value}
    </strong>
  );
  return (
    <div className="metric">
      <span>{label}</span>
      {content}
      {timing && timing !== "none" && <TimingBadge kind={timing} />}
    </div>
  );
}
function scopeLabel(rule: StandingsRule): string {
  const types = rule.session_types;
  if (types.includes("R") && types.includes("S")) return "Races + sprints";
  return types.includes("S") ? "Sprints only" : "Races only";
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

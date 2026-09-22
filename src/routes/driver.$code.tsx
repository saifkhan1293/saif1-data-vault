import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Gauge, TimerReset } from "lucide-react";
import { dataAccess } from "@/lib/data-access";
import { CitationValue } from "@/components/saif1/citation-value";
import { SampleBadge } from "@/components/saif1/sample-badge";
import { PageMotion } from "@/components/saif1/page-motion";
export const Route = createFileRoute("/driver/$code")({
  head: () => ({
    meta: [
      { title: "Driver Race Analysis — SAIF1" },
      {
        name: "description",
        content: "Inspect one driver's race pace, tyre degradation, pit stops and excluded laps.",
      },
      { property: "og:title", content: "Driver Race Analysis — SAIF1" },
      { property: "og:description", content: "Transparent driver-level sample race analysis." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DriverPage,
});
function DriverPage() {
  const { code } = Route.useParams();
  const race = dataAccess.getRace();
  const driver = dataAccess.getDriver(code);
  if (!driver) return null;
  const cite = dataAccess.getCitation(driver.driver);
  const pace = race.race_pace.representative_race_pace.find((x) => x.driver === driver.driver);
  const stints = race.stints.filter((x) => x.driver === driver.driver);
  const deg = race.tyre_degradation.filter((x) => x.driver === driver.driver);
  const pits = race.pit_stops.filter((x) => x.driver === driver.driver);
  return (
    <PageMotion className="page-width py-10 pb-20">
      <Link to="/race/$slug" params={{ slug: "australia-2026" }} className="back-link">
        <ArrowLeft /> Race analysis
      </Link>
      <div className="mt-8 flex flex-wrap items-end justify-between gap-6 border-b border-border pb-8">
        <div>
          <div className="flex items-center gap-3">
            <SampleBadge />
            <span className="eyebrow">DRIVER REPORT</span>
          </div>
          <h1 className="display-title mt-4">{driver.full_name}</h1>
          <p className="mt-2 text-muted-foreground">
            {driver.team} · #{driver.driver_number} · {race.session.event_name}
          </p>
        </div>
        <strong className="driver-code">{driver.driver}</strong>
      </div>
      <div className="metric-grid mt-8">
        <Metric label="FINISH" value={String(driver.finish_position)} cite={cite} />
        <Metric label="GRID" value={String(driver.grid_position)} cite={cite} />
        <Metric label="MEDIAN PACE" value={pace?.display_lap_time ?? "—"} cite={cite} />
        <Metric label="LAPS USED" value={String(cite.used)} cite={cite} />
      </div>
      <div className="mt-10 grid gap-5 lg:grid-cols-2">
        <section className="panel p-6">
          <h2 className="panel-title">
            <Gauge /> Tyre degradation
          </h2>
          {deg.map((d) => (
            <div className="detail-row" key={d.stint_number}>
              <span>Stint {d.stint_number}</span>
              <CitationValue
                label={`${driver.driver} stint ${d.stint_number} degradation`}
                citation={cite}
              >
                {d.display_slope}
              </CitationValue>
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
                Lap {p.in_lap} · {p.compound_before} → {p.compound_after}
              </span>
              <CitationValue label={`${driver.driver} pit time`} citation={cite}>
                {p.display_pit_time}
              </CitationValue>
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
                <CitationValue
                  label={`${driver.driver} stint ${s.stint_number} length`}
                  citation={cite}
                >
                  {s.start_lap}–{s.end_lap} · {s.stint_length} laps
                </CitationValue>
              </div>
            ))}
          </div>
        </section>
        <section className="panel p-6 lg:col-span-2">
          <h2 className="panel-title">Excluded laps</h2>
          <div className="reason-grid mt-4">
            {Object.entries(cite.reasons).map(([k, v]) => (
              <span key={k}>
                {k.replaceAll("_", " ")}{" "}
                <CitationValue label={`${driver.driver} ${k} exclusions`} citation={cite}>
                  {v}
                </CitationValue>
              </span>
            ))}
          </div>
        </section>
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
  cite: ReturnType<typeof dataAccess.getCitation>;
}) {
  return (
    <div className="metric">
      <span>{label}</span>
      <CitationValue label={label} citation={cite}>
        {value}
      </CitationValue>
      <small>SAMPLE DATA</small>
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { useSafeReducedMotion as useReducedMotion } from "@/hooks/use-safe-reduced-motion";
import { useSeasons, useSeasonSessions } from "@/lib/data-access";
import { formatEventDate } from "@/lib/format";
import { PageMotion } from "@/components/saif1/page-motion";
import {
  CircuitFlag,
  CircuitOutline,
  Marquee,
  TelemetryBackdrop,
} from "@/components/saif1/home-motion";
import { LoadingState, ErrorState } from "@/components/saif1/query-states";
import { CarBoundary } from "@/components/saif1/car/car-boundary";
import { CarStage } from "@/components/saif1/car/CarStage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SAIF1 — Deterministic Race Analysis" },
      {
        name: "description",
        content:
          "Independent Formula 1 race data analysis with inspectable evidence behind every number.",
      },
      { property: "og:title", content: "SAIF1 — Deterministic Race Analysis" },
      {
        property: "og:description",
        content: "Race intelligence with every number traceable to its source.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

// No session count here. This page fetches one season, so a total across all of
// them is a number the client does not have and must not assert -- the same rule
// the rest of the UI follows: if the backend does not send it, the page does not
// say it. A hardcoded 107 sat here while the corpus grew to 116.
const marquee = ["DETERMINISTIC ANALYSIS", "EVERY NUMBER TRACEABLE"];

function Home() {
  const reduced = useReducedMotion();
  const seasons = useSeasons();
  const [year, setYear] = useState<number | undefined>(undefined);
  const activeYear = year ?? seasons.data?.seasons.at(-1);
  const sessions = useSeasonSessions(activeYear, true);

  // Sprint weekends list a round twice (its R and its S). One card per
  // round for the archive grid; race-vs-sprint distinction belongs on the
  // session page itself, not this listing.
  const races = sessions.data?.sessions.filter((s) => s.session_type === "R") ?? [];

  return (
    <PageMotion className="pb-20">
      <section className="kinetic-hero">
        <TelemetryBackdrop />
        <div className="page-width hero-stage">
          <p className="hero-eyebrow">DETERMINISTIC F1 RACE ANALYSIS</p>
          <div className="hero-mark" aria-label="SAIF1">
            <span>
              <motion.i
                initial={reduced ? false : { y: "105%" }}
                animate={{ y: 0 }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              >
                SAIF
              </motion.i>
            </span>
            <span>
              <motion.i
                initial={reduced ? false : { y: "105%" }}
                animate={{ y: 0 }}
                transition={{ duration: 0.7, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              >
                1
              </motion.i>
            </span>
          </div>
        </div>
      </section>
      <Marquee items={marquee} />
      <CarBoundary>
        <CarStage />
      </CarBoundary>
      <section className="page-width archive-section py-14">
        <aside className="archive-index">
          <p>01 · RACES</p>
          <h2>
            <span>RACE</span> <span>ARCHIVE</span>
          </h2>
          <p className="archive-copy">Every persisted session opens into its evidence trail.</p>
        </aside>
        <div>
          <div className="flex flex-wrap items-end justify-between gap-5">
            <p className="eyebrow">CIRCUIT INDEX</p>
            <label className="season-select">
              <span>SEASON</span>
              <select
                aria-label="Season"
                value={activeYear ?? ""}
                disabled={!seasons.data}
                onChange={(e) => setYear(Number(e.target.value))}
              >
                {seasons.data?.seasons.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {seasons.isPending && <LoadingState label="Loading seasons…" />}
          {seasons.isError && <ErrorState error={seasons.error} label="Couldn't load seasons" />}
          {sessions.isPending && activeYear !== undefined && (
            <LoadingState label={`Loading ${activeYear} sessions…`} />
          )}
          {sessions.isError && (
            <ErrorState error={sessions.error} label={`Couldn't load ${activeYear} sessions`} />
          )}

          {races.length > 0 && (
            <motion.div
              key={sessions.data?.year}
              className="race-grid mt-8"
              initial="hidden"
              animate="show"
              variants={{
                hidden: {},
                show: { transition: { staggerChildren: reduced ? 0 : 0.025 } },
              }}
            >
              {races.map((r) => (
                <motion.div
                  key={`${r.year}-${r.round_number}`}
                  variants={{
                    hidden: reduced ? {} : { opacity: 0, y: 20 },
                    show: { opacity: 1, y: 0 },
                  }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                >
                  <Link
                    to="/sessions/$year/$round/$sessionType"
                    params={{
                      year: String(r.year),
                      round: String(r.round_number),
                      sessionType: "R",
                    }}
                    className="race-card"
                  >
                    <CircuitFlag location={r.location} />
                    <div className="flex items-start justify-between">
                      <span className="round">R{String(r.round_number).padStart(2, "0")}</span>
                    </div>
                    <CircuitOutline location={r.location} />
                    <h3>{r.event_name}</h3>
                    <p>
                      {r.location}
                    </p>
                    <div className="race-meta">
                      <span>
                        {formatEventDate(r.event_date)}
                      </span>
                      {r.winner && (
                        <span>
                          {r.winner.full_name}
                        </span>
                      )}
                    </div>
                    <span className="card-action">
                      View analysis <ArrowRight />
                    </span>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>
      </section>
    </PageMotion>
  );
}

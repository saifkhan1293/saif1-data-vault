import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, MapPin, Trophy } from "lucide-react";
import { motion } from "motion/react";
import { useSafeReducedMotion as useReducedMotion } from "@/hooks/use-safe-reduced-motion";
import { dataAccess } from "@/lib/data-access";
import { SampleBadge } from "@/components/saif1/sample-badge";
import { PageMotion } from "@/components/saif1/page-motion";
import {
  CarDivider,
  CircuitOutline,
  CountUp,
  Marquee,
  RaceCountdown,
  TelemetryBackdrop,
} from "@/components/saif1/home-motion";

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

const marquee = [
  "DETERMINISTIC ANALYSIS",
  "EVERY NUMBER TRACEABLE",
  "33 SESSIONS ANALYSED",
  "NO AI GUESSWORK",
  "REAL TIMING DATA",
];

function Home() {
  const races = dataAccess.getRaceIndex();
  const reduced = useReducedMotion();
  return (
    <PageMotion className="pb-20">
      <section className="kinetic-hero">
        <TelemetryBackdrop />
        <div className="hero-scanlines" aria-hidden="true" />
        <div className="page-width hero-stage">
          <p className="hero-eyebrow">DETERMINISTIC F1 RACE ANALYSIS</p>
          <div className="stacked-mark" aria-label="SAIF1">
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
          <div className="hero-bottom">
            <div className="hero-stats">
              <span>
                SESSIONS{" "}
                <b>
                  <CountUp value={33} />
                </b>
              </span>
              <span>
                SEASON{" "}
                <b>
                  <CountUp value={2024} />
                </b>
              </span>
              <span>
                DRIVERS{" "}
                <b>
                  <CountUp value={24} />
                </b>
              </span>
            </div>
            <RaceCountdown />
          </div>
        </div>
      </section>
      <Marquee items={marquee} />
      <CarDivider />
      <section className="page-width archive-section py-14">
        <aside className="archive-index">
          <p>01 · RACES</p>
          <h2>
            <span>RACE</span>
            <span>ARCHIVE</span>
          </h2>
          <p className="archive-copy">
            Four sample events. Every result opens into its evidence trail.
          </p>
        </aside>
        <div>
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <SampleBadge />
              <p className="eyebrow mt-4">2026 SEASON · CIRCUIT ATLAS</p>
            </div>
            <label className="season-select">
              <span>SEASON</span>
              <select aria-label="Season">
                <option>2026</option>
              </select>
            </label>
          </div>
          <motion.div
            className="race-grid mt-8"
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.08 }}
            variants={{ hidden: {}, show: { transition: { staggerChildren: reduced ? 0 : 0.08 } } }}
          >
            {races.map((r, index) => (
              <motion.div
                key={r.slug}
                variants={{
                  hidden: reduced ? {} : { opacity: 0, y: 20 },
                  show: { opacity: 1, y: 0 },
                }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              >
                <Link to="/race/$slug" params={{ slug: r.slug }} className="race-card">
                  <div className="flex items-start justify-between">
                    <span className="round">R{String(r.round_number).padStart(2, "0")}</span>
                    <SampleBadge compact />
                  </div>
                  <CircuitOutline index={index} />
                  <h3>{r.event_name}</h3>
                  <p>
                    <MapPin /> {r.country}
                  </p>
                  <div className="circuit-facts">
                    <span>
                      {r.laps}
                      <small>LAPS</small>
                    </span>
                    <span>
                      {r.length}
                      <small>LENGTH</small>
                    </span>
                    <span>
                      {r.corners}
                      <small>CORNERS</small>
                    </span>
                  </div>
                  <div className="race-meta">
                    <span>
                      <CalendarDays /> {r.date}
                    </span>
                    <span>
                      <Trophy /> {r.winner}
                    </span>
                  </div>
                  <span className="card-action">
                    View analysis <ArrowRight />
                  </span>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>
    </PageMotion>
  );
}

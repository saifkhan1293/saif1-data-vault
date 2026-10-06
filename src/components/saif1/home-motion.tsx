import { motion, useInView } from "motion/react";
import { useSafeReducedMotion as useReducedMotion } from "@/hooks/use-safe-reduced-motion";
import { useEffect, useRef, useState } from "react";
import {
  CIRCUIT_OUTLINE_VIEWBOX,
  circuitFlags,
  circuitOutlinePaths,
} from "@/data/circuit-outlines";

export function Marquee({ items }: { items: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { amount: 0 });
  return (
    <div ref={ref} className="marquee" aria-label={items.join(" · ")}>
      <div style={{ animationPlayState: visible ? "running" : "paused" }}>
        {[...items, ...items].map((item, index) => (
          <span key={`${item}-${index}`}>
            {item}
            <i>•</i>
          </span>
        ))}
      </div>
    </div>
  );
}

export function TelemetryBackdrop() {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { amount: 0.1 });
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const move = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || !window.matchMedia("(pointer:fine)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    setOffset({
      x: ((event.clientX - bounds.left) / bounds.width - 0.5) * 10,
      y: ((event.clientY - bounds.top) / bounds.height - 0.5) * 10,
    });
  };
  return (
    <div
      ref={ref}
      className={`telemetry-backdrop${visible ? " is-running" : ""}`}
      onPointerMove={move}
      onPointerLeave={() => setOffset({ x: 0, y: 0 })}
      aria-hidden="true"
    >
      <motion.div
        animate={reduced ? { x: 0, y: 0 } : offset}
        transition={{ type: "spring", stiffness: 90, damping: 20 }}
      >
        <svg viewBox="0 0 1200 560" preserveAspectRatio="none">
          <path d="M-20 410 C70 405 88 190 158 300 S260 462 330 210 430 145 480 320 590 460 650 260 760 125 830 350 940 445 990 225 1090 180 1220 280" />
          <path d="M-10 340 C90 360 130 260 205 280 S300 380 390 350 500 190 575 250 670 410 745 335 850 220 930 285 1040 390 1220 245" />
          <path d="M-20 465 C100 430 170 455 230 400 S340 310 420 390 550 485 640 390 750 310 830 405 950 480 1030 330 1130 280 1220 330" />
        </svg>
      </motion.div>
    </div>
  );
}

/**
 * Keyed on `location` (the API's stable circuit identifier -- event_name
 * carries sponsor text and changes between seasons, location doesn't; per
 * the advisor's ruling). Only 4 of ~25 real circuits have a traced path
 * (see src/data/circuit-outlines.ts). A location with no match renders
 * nothing: a missing outline is an absence a reader accepts, a wrong one
 * is a false claim about which track a race was held on.
 */
export function CircuitOutline({ location }: { location: string }) {
  const d = circuitOutlinePaths[location.toLowerCase()];
  if (!d) return null;
  return (
    <svg
      className="circuit-outline"
      viewBox={CIRCUIT_OUTLINE_VIEWBOX}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <path d={d} />
      <circle r="8">
        <animateMotion dur="2.4s" repeatCount="indefinite" path={d} />
      </circle>
    </svg>
  );
}

/**
 * The flag of the country the VENUE is in, as a heavily darkened card
 * backdrop. Keyed on `location`, never on the API's `country` (FastF1's
 * country follows the event name: round 16 says "Bahrain" for a race run in
 * Malaysia). Purely decorative: alt="" and aria-hidden, no information is
 * carried -- the location text on the card is what tells a reader where the
 * race was. A location with no entry renders nothing, like the outline.
 * Lazy-loaded so only cards that scroll near the viewport fetch their flag.
 */
export function CircuitFlag({ location }: { location: string }) {
  const src = circuitFlags[location.toLowerCase()];
  if (!src) return null;
  return (
    <>
      <img
        className="race-flag"
        src={src}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
      />
      <span className="race-flag-veil" aria-hidden="true" />
    </>
  );
}

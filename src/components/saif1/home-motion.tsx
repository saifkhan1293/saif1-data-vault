import { motion, useInView } from "motion/react";
import { useSafeReducedMotion as useReducedMotion } from "@/hooks/use-safe-reduced-motion";
import { useEffect, useRef, useState } from "react";
import {
  CIRCUIT_OUTLINE_VIEWBOX,
  circuitOutlinePaths,
  fallbackCircuitOutlinePath,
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

// The live /seasons/{year}/sessions endpoint gives event_name only (no
// slug, no country -- those are PROPOSED, not live yet). Matching by a
// keyword in the event name is the only signal available until then; a
// name this doesn't recognise falls back to the generic shape, which is
// expected for the ~103 sessions this 4-circuit set doesn't cover.
const EVENT_NAME_KEYWORDS: Record<string, string> = {
  australian: "australia",
  chinese: "china",
  japanese: "japan",
  bahrain: "bahrain",
};

export function CircuitOutline({ eventName }: { eventName: string }) {
  const lower = eventName.toLowerCase();
  const circuitKey = Object.entries(EVENT_NAME_KEYWORDS).find(([k]) => lower.includes(k))?.[1];
  const d = (circuitKey && circuitOutlinePaths[circuitKey]) || fallbackCircuitOutlinePath;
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

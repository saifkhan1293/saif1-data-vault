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

export function CircuitOutline({ slug }: { slug: string }) {
  const key = slug.split("-")[0] ?? "";
  const d = circuitOutlinePaths[key] ?? fallbackCircuitOutlinePath;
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

export function CarDivider() {
  const reduced = useReducedMotion();
  return (
    <section className="car-divider" aria-label="Abstract single-seater illustration">
      <motion.div
        className="speed-lines"
        initial={reduced ? false : { opacity: 0, x: -80 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true }}
      />
      <motion.svg
        viewBox="0 0 480 270"
        initial={reduced ? false : { x: "-38%" }}
        whileInView={{ x: "18%" }}
        viewport={{ once: true, amount: 0.35 }}
        transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
        aria-hidden="true"
      >
        <path className="car-trail" d="M20 232 H460" />
        <path
          className="car-body"
          d="M105 208 C145 198 190 178 225 155 L225 140 C225 132 232 127 240 127 L262 127 C270 127 277 132 277 140 L277 150 C300 151 325 151 342 149"
        />
        <path className="car-detail" d="M228 141 C228 110 274 110 274 141" />
        <path className="car-wing" d="M45 212 L105 208 L105 219 L45 224 Z" />
        <path className="car-wing" d="M342 149 L342 124 M305 117 L405 110 L405 124 L305 130 Z" />
        <g className="car-wheel">
          <circle cx="115" cy="195" r="40" />
          <circle cx="115" cy="195" r="5" fill="var(--foreground)" stroke="none" />
          <path d="M115 178V212M98 195H132" />
        </g>
        <g className="car-wheel">
          <circle cx="350" cy="195" r="40" />
          <circle cx="350" cy="195" r="5" fill="var(--foreground)" stroke="none" />
          <path d="M350 178V212M333 195H367" />
        </g>
      </motion.svg>
    </section>
  );
}

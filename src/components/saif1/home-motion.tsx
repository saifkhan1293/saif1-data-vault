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
        viewBox="0 0 1000 260"
        initial={reduced ? false : { x: "-38%" }}
        whileInView={{ x: "18%" }}
        viewport={{ once: true, amount: 0.35 }}
        transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
        aria-hidden="true"
      >
        <motion.path
          className="car-trail"
          d="M20 224 H960"
          initial={reduced ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
        />
        <motion.path
          className="car-body"
          d="M250 208 C265 185 285 145 300 110 C325 90 350 85 378 82 C398 80 412 84 420 96 C424 104 416 112 406 114 C460 118 560 118 650 116 C705 114 745 106 775 92 C792 82 802 78 815 72"
          initial={reduced ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.1 }}
        />
        <path className="car-wing" d="M60 217 L250 208 M60 210 L60 224" />
        <path className="car-wing" d="M815 72 L815 50 M758 46 L922 40 L922 54 L758 60 Z" />
        <g className="car-wheel">
          <circle cx="290" cy="180" r="44" />
          <circle cx="290" cy="180" r="17" />
          <path d="M290 160V200M270 180H310M276 166L304 194M304 166L276 194" />
        </g>
        <g className="car-wheel">
          <circle cx="760" cy="180" r="48" />
          <circle cx="760" cy="180" r="18" />
          <path d="M760 158V202M736 180H784M744 164L776 196M776 164L744 196" />
        </g>
      </motion.svg>
    </section>
  );
}

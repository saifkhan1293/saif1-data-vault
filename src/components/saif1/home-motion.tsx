import { motion, useInView } from "motion/react";
import { useSafeReducedMotion as useReducedMotion } from "@/hooks/use-safe-reduced-motion";
import { useEffect, useRef, useState } from "react";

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

// Stylised approximations of each circuit's recognisable shape, hand-drawn from
// its well-known layout (not traced from official survey/geo data). Keyed by the
// leading word of the sample slugs ("australia-2026" -> "australia"). Circuits
// without a bespoke path fall back to a neutral abstract loop — this list only
// covers the four sample circuits and will not scale to the real dataset's full
// circuit list without either more hand-drawn paths or backend-supplied outlines.
const circuitPaths: Record<string, string> = {
  // Albert Park: rounded lakeside loop with the tighter Turn 9-10 kink on the east side.
  australia:
    "M20 60 C15 35 35 18 65 15 L100 14 C125 13 140 28 138 48 L135 75 C133 95 115 108 92 105 C75 103 68 90 55 92 C35 95 24 82 20 60Z",
  // Shanghai International Circuit: signature inward spiral through Turns 1-3.
  china:
    "M25 70 C15 50 25 28 48 20 C62 15 72 24 68 34 C64 44 50 42 48 32 C46 24 56 20 62 26 L100 22 C125 20 140 35 136 55 L130 85 C126 100 108 108 88 102 C60 94 35 92 25 70Z",
  // Suzuka: the only figure-eight track on the calendar, crossing over itself.
  japan:
    "M78 57 C60 30 25 35 22 60 C20 82 45 95 68 82 C82 74 78 60 78 57 C78 54 90 40 112 45 C132 50 138 72 122 85 C105 98 80 88 78 57Z",
  // Bahrain International Circuit: long back straight against a twisty desert infield.
  bahrain:
    "M18 45 C16 28 30 18 50 18 L115 16 C132 15 142 28 140 45 L138 60 C150 62 152 78 138 82 C120 87 108 75 112 62 C100 58 85 62 80 75 C74 90 55 92 45 80 C38 72 42 62 32 60 C18 58 16 55 18 45Z",
};
const fallbackCircuitPath =
  "M19 70 C8 47 24 22 49 18 L109 21 C127 23 137 39 132 55 L120 82 C113 99 91 104 75 92 L58 79 C45 69 32 80 19 70Z";

export function CircuitOutline({ slug }: { slug: string }) {
  const key = slug.split("-")[0] ?? "";
  const d = circuitPaths[key] ?? fallbackCircuitPath;
  return (
    <svg
      className="circuit-outline"
      viewBox="0 0 155 120"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <path d={d} />
      <circle r="3.2">
        <animateMotion dur="1.6s" repeatCount="indefinite" path={d} />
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

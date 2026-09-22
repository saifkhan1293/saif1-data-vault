import { motion, useInView } from "motion/react";
import { useSafeReducedMotion as useReducedMotion } from "@/hooks/use-safe-reduced-motion";
import { useEffect, useRef, useState } from "react";

export function CountUp({ value, pad = 0 }: { value: number; pad?: number }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const visible = useInView(ref, { once: true });
  const [shown, setShown] = useState(reduced ? value : 0);
  useEffect(() => {
    if (!visible || reduced) {
      if (reduced) setShown(value);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const ratio = Math.min(1, (now - start) / 700);
      setShown(Math.round(value * (1 - Math.pow(1 - ratio, 3))));
      if (ratio < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible, reduced, value]);
  return <span ref={ref}>{String(shown).padStart(pad, "0")}</span>;
}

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

export function RaceCountdown() {
  const target = new Date("2026-10-12T05:00:00Z").getTime();
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    const update = () => setRemaining(Math.max(0, target - Date.now()));
    update();
    const timer = window.setInterval(update, 60000);
    return () => clearInterval(timer);
  }, [target]);
  const days = Math.floor(remaining / 86400000);
  const hours = Math.floor((remaining / 3600000) % 24);
  const minutes = Math.floor((remaining / 60000) % 60);
  return (
    <aside className="countdown-card" aria-label="Countdown to next race">
      <span>NEXT RACE</span>
      <div>
        <strong>{String(days).padStart(2, "0")}</strong>
        <i>D</i>
        <strong>{String(hours).padStart(2, "0")}</strong>
        <i>H</i>
        <strong>{String(minutes).padStart(2, "0")}</strong>
        <i>M</i>
      </div>
      <small>12 OCT · 05:00 UTC</small>
    </aside>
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

export function CircuitOutline({ index }: { index: number }) {
  const paths = [
    "M19 70 C8 47 24 22 49 18 L109 21 C127 23 137 39 132 55 L120 82 C113 99 91 104 75 92 L58 79 C45 69 32 80 19 70Z",
    "M17 78 C8 58 20 33 39 29 L73 22 C91 17 102 28 99 43 L96 59 C93 72 109 78 123 68 C137 57 146 70 139 83 C128 102 103 103 86 90 L67 75 C54 65 42 87 17 78Z",
    "M16 57 C21 32 46 17 69 25 L92 33 C109 39 124 30 136 39 C151 52 140 72 123 77 L96 85 C77 91 68 107 48 100 C25 93 11 78 16 57Z",
    "M18 88 C6 73 14 51 31 46 L60 37 C75 32 78 15 95 17 C117 19 130 33 126 49 L120 68 C115 85 142 86 137 99 C130 113 101 108 86 97 L67 83 C49 70 33 106 18 88Z",
  ];
  return (
    <svg
      className="circuit-outline"
      viewBox="0 0 155 120"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <path d={paths[index % paths.length]} />
      <circle r="3.2">
        <animateMotion dur="1.6s" repeatCount="indefinite" path={paths[index % paths.length]} />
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
          d="M40 183 H530"
          initial={reduced ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
        />
        <motion.path
          className="car-body"
          d="M221 168 C275 164 320 137 376 129 L473 119 525 79 588 78 638 126 788 137 866 167 848 183 735 186 C727 145 661 141 647 185 L397 187 C387 143 317 142 303 183 L221 179Z M470 119 L574 119 548 90 515 91Z"
          initial={reduced ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.1 }}
        />
        <g className="car-wheel">
          <circle cx="350" cy="183" r="43" />
          <circle cx="350" cy="183" r="17" />
          <path d="M350 166V200M333 183H367M338 171L362 195M362 171L338 195" />
        </g>
        <g className="car-wheel">
          <circle cx="691" cy="183" r="43" />
          <circle cx="691" cy="183" r="17" />
          <path d="M691 166V200M674 183H708M679 171L703 195M703 171L679 195" />
        </g>
      </motion.svg>
    </section>
  );
}

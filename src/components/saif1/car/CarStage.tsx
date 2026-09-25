import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useSafeReducedMotion as useReducedMotion } from "@/hooks/use-safe-reduced-motion";

// The whole 3D stack (three, r3f, the GLB) is a separate chunk that only
// downloads when the stage is about to scroll into view.
const CarCanvas = lazy(() => import("./CarCanvas"));

// Captions line up with the camera keyframes in car-path.ts (p = 0, .2 ... 1).
// Copy is about what SAIF1 does with race data (see README), with no invented figures.
const CAPTIONS = [
  {
    at: [0.03, 0.08, 0.18, 0.24],
    n: "01",
    label: "THE RESULT IS NOT THE STORY",
    title: "Fastest isn't always first.",
    body: "The finishing order hides the story. SAIF1 shows the pace, tyres and stops behind it.",
  },
  {
    at: [0.3, 0.36, 0.44, 0.5],
    n: "02",
    label: "TYRES",
    title: "Where did the rubber give up?",
    body: "Every stint, every compound, and the seconds lost lap after lap.",
  },
  {
    at: [0.52, 0.57, 0.64, 0.7],
    n: "03",
    label: "WATCH IT COME APART",
    title: "Now see every piece of a race.",
    body: "Pace, stints, pit stops, discarded laps. All of it, in the open, nothing hidden.",
  },
  {
    at: [0.72, 0.77, 0.84, 0.9],
    n: "04",
    label: "STRATEGY",
    title: "Was that stop the right call?",
    body: "Every pit lap and compound change, plus the laps we left out and why.",
  },
  {
    at: [0.92, 0.96, 0.99, 1],
    n: "05",
    label: "SAIF1",
    title: "Don't take our word for it.",
    body: "Every number links to its evidence. Pick a race and check.",
  },
] as const;

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function useMobile() {
  const [mobile, setMobile] = useState(() => window.matchMedia("(max-width: 767px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const on = () => setMobile(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return mobile;
}

function Caption({ progress, c }: { progress: MotionValue<number>; c: (typeof CAPTIONS)[number] }) {
  // The last caption stays on screen at the end of the scroll instead of fading out.
  const last = c.at[3] === 1;
  const opacity = useTransform(progress, [...c.at], last ? [0, 1, 1, 1] : [0, 1, 1, 0]);
  const y = useTransform(progress, [...c.at], last ? [18, 0, 0, 0] : [18, 0, 0, -18]);
  return (
    <motion.div className="car-caption" style={{ opacity, y }}>
      <span className="car-caption-n">
        {c.n} / {c.label}
      </span>
      <h3>{c.title}</h3>
      <p>{c.body}</p>
    </motion.div>
  );
}

export function CarStage() {
  const outer = useRef<HTMLDivElement>(null);
  const [webgl] = useState(hasWebGL);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const reduced = useReducedMotion();
  const mobile = useMobile();
  const { scrollYProgress } = useScroll({ target: outer, offset: ["start start", "end end"] });
  const railScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

  useEffect(() => {
    const el = outer.current;
    if (!el || !webgl) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "100% 0px" },
    );
    io.observe(el);
    // Also warm the model shortly after load, so it is ready before the
    // visitor scrolls here (and so a never-intersecting background tab still loads).
    const warm = window.setTimeout(() => setNear(true), 3000);
    return () => {
      io.disconnect();
      window.clearTimeout(warm);
    };
  }, [webgl]);

  if (!webgl) return null;

  return (
    <section
      ref={outer}
      className={`car-stage${reduced ? " is-static" : ""}`}
      aria-label="Interactive 3D car, scroll to explore"
    >
      <div className="car-sticky">
        <div className="car-grid" aria-hidden="true" />
        <div className={`car-canvas${ready ? " is-ready" : ""}`} aria-hidden="true">
          {near && (
            <Suspense fallback={null}>
              <CarCanvas
                progress={scrollYProgress}
                mobile={mobile}
                reduced={reduced}
                onReady={() => setReady(true)}
              />
            </Suspense>
          )}
        </div>
        {!ready && <span className="car-loading">LOADING MODEL</span>}
        {reduced ? (
          <div className="car-caption is-final">
            <span className="car-caption-n">05 / SAIF1</span>
            <h3>{CAPTIONS[4].title}</h3>
            <p>{CAPTIONS[4].body}</p>
          </div>
        ) : (
          CAPTIONS.map((c) => <Caption key={c.n} progress={scrollYProgress} c={c} />)
        )}
        {!reduced && (
          <div className="car-rail" aria-hidden="true">
            <motion.i style={{ scaleY: railScale }} />
          </div>
        )}
      </div>
    </section>
  );
}

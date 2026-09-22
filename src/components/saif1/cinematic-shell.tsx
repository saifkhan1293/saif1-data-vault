import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

export function CinematicShell() {
  const reduced = useReducedMotion();
  const path = useRouterState({ select: (state) => state.location.pathname });
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, mass: 0.25 });
  const [mounted, setMounted] = useState(false);
  const [intro, setIntro] = useState<"checking" | "show" | "done">("checking");
  const [progress, setProgress] = useState(0);
  const [cursor, setCursor] = useState({ x: -40, y: -40, active: false, visible: false });
  const previousPath = useRef(path);
  const [transitionKey, setTransitionKey] = useState(0);

  useEffect(() => {
    setMounted(true);
    if (reduced || window.sessionStorage.getItem("saif1-intro-seen")) {
      setIntro("done");
      return;
    }
    setIntro("show");
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const next = Math.min(100, Math.round(((now - start) / 1450) * 100));
      setProgress(next);
      if (next < 100) frame = requestAnimationFrame(tick);
      else
        window.setTimeout(() => {
          window.sessionStorage.setItem("saif1-intro-seen", "1");
          setIntro("done");
        }, 120);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduced]);

  useEffect(() => {
    if (previousPath.current !== path) {
      previousPath.current = path;
      setTransitionKey((value) => value + 1);
    }
  }, [path]);

  useEffect(() => {
    if (reduced || !window.matchMedia("(pointer:fine)").matches) return;
    const move = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      setCursor({
        x: event.clientX,
        y: event.clientY,
        active: Boolean(target?.closest("a,button,input,select,[role=button]")),
        visible: true,
      });
    };
    const leave = () => setCursor((value) => ({ ...value, visible: false }));
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("mouseleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("mouseleave", leave);
    };
  }, [reduced]);

  const finishIntro = () => {
    window.sessionStorage.setItem("saif1-intro-seen", "1");
    setIntro("done");
  };

  const active = mounted && !reduced;

  return (
    <>
      {active && <div className="film-grain" aria-hidden="true" />}
      {active && <motion.div className="scroll-progress" style={{ scaleX }} />}
      {active && (
        <div
          className={`kinetic-cursor${cursor.active ? " is-active" : ""}`}
          style={{
            transform: `translate3d(${cursor.x}px,${cursor.y}px,0)`,
            opacity: cursor.visible ? 1 : 0,
          }}
        />
      )}
      <AnimatePresence>
        {intro !== "done" && (
          <motion.div
            className="intro-loader"
            initial={{ y: 0 }}
            exit={{ y: "-100%" }}
            transition={{ duration: 0.36, ease: [0.76, 0, 0.24, 1] }}
          >
            <Button variant="ghost" size="sm" className="intro-skip" onClick={finishIntro}>
              SKIP
            </Button>
            <svg className="intro-mark" viewBox="0 0 760 180" role="img" aria-label="SAIF1">
              <text x="380" y="135" textAnchor="middle">
                SAIF1
              </text>
            </svg>
            <div className="intro-meter">
              <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: progress / 100 }} />
            </div>
            <span className="intro-counter">{String(progress).padStart(3, "0")}</span>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {transitionKey > 0 && (
          <motion.div
            key={transitionKey}
            className="route-wipe"
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{ duration: 0.48, ease: [0.76, 0, 0.24, 1] }}
          >
            <span>
              SAIF<b>1</b>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

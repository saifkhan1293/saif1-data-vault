import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

/** Hydration-safe reduced-motion flag: always false for the first client render. */
export function useSafeReducedMotion() {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? Boolean(reduced) : false;
}

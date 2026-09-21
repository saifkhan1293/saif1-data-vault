import { motion, useReducedMotion } from "motion/react";
export function PageMotion({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  return <motion.main className={className} initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : .2 }}>{children}</motion.main>;
}
export const MotionDiv = motion.div;

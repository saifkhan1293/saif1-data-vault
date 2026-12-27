import type { ReactNode } from "react";
import { useScrollEdges } from "@/hooks/use-scroll-edges";

/**
 * Wraps a horizontally scrolling element and fades whichever edge is still hiding content.
 * See `lib/scroll-edges.ts` for why.
 *
 * `className` goes on the SCROLLER, not on the frame, so the element keeps the border, radius
 * and overflow rules it already had and the frame only supplies the positioning context.
 */
export function ScrollFrame({ className, children }: { className: string; children: ReactNode }) {
  const { ref, edges } = useScrollEdges<HTMLDivElement>();
  return (
    <div className="scroll-frame" data-edge-left={edges.left} data-edge-right={edges.right}>
      <div className={className} ref={ref}>
        {children}
      </div>
    </div>
  );
}

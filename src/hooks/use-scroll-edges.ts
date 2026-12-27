import { useCallback, useEffect, useState } from "react";
import { scrollEdges, type ScrollEdges } from "@/lib/scroll-edges";

/**
 * Watches a horizontal scroller and reports which edges still hide content, so the view can
 * fade them. See `lib/scroll-edges.ts` for why a phone needs this; the decision itself is the
 * pure function there and is tested there.
 *
 * A CALLBACK ref, not useRef. The scrollers here appear after their route has resolved -- the
 * session page renders a loading state first, and the tab strip does not exist on the render
 * that runs the effect. A useRef would be null when the effect fired, and with nothing in the
 * dependency list to change, it would never measure again: the tab strip kept both edges false
 * while overflowing by 85px. Storing the node in state re-runs the effect when it attaches.
 *
 * Re-measured on scroll AND on resize of the element: switching tabs swaps a six-column table
 * for a narrow one, so the element resizes with nobody scrolling it, which a window resize
 * listener would miss.
 */
export function useScrollEdges<T extends HTMLElement>() {
  const [node, setNode] = useState<T | null>(null);
  const [edges, setEdges] = useState<ScrollEdges>({ left: false, right: false });

  const ref = useCallback((el: T | null) => setNode(el), []);

  useEffect(() => {
    if (!node) return;
    const measure = () =>
      setEdges(scrollEdges(node.scrollLeft, node.scrollWidth, node.clientWidth));
    measure();
    node.addEventListener("scroll", measure, { passive: true });
    // ResizeObserver is absent in jsdom and in older browsers; the fade is an affordance, so
    // losing the re-measure is a degraded hint, never a broken table.
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(node);
    return () => {
      node.removeEventListener("scroll", measure);
      ro?.disconnect();
    };
  }, [node]);

  return { ref, edges };
}

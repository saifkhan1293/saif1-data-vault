/**
 * Which edges of a horizontal scroller still have content behind them.
 *
 * Two things on a session page are wider than a phone and scroll sideways: the classification
 * table (840px of columns) and the tab strip. Both are `overflow-x: auto`, so they WORK on a
 * phone -- but a touch device draws no resting scrollbar, so a column sliced by the viewport
 * edge reads as a layout bug rather than as "swipe me". This is what tells the view where to
 * put a fade.
 *
 * Kept as a pure function of three numbers so it can be tested without a layout engine.
 */
export type ScrollEdges = { left: boolean; right: boolean };

/**
 * TOLERANCE, not zero. scrollLeft is fractional on a zoomed or high-DPI viewport and the
 * browser's own value at the far end can land a fraction short of scrollWidth - clientWidth,
 * which would leave a fade painted over a scroller that has nothing left to show.
 */
export const EDGE_TOLERANCE_PX = 1;

export function scrollEdges(
  scrollLeft: number,
  scrollWidth: number,
  clientWidth: number,
): ScrollEdges {
  const overflow = scrollWidth - clientWidth;
  if (overflow <= EDGE_TOLERANCE_PX) return { left: false, right: false };
  return {
    left: scrollLeft > EDGE_TOLERANCE_PX,
    right: scrollLeft < overflow - EDGE_TOLERANCE_PX,
  };
}

import { describe, expect, it } from "vitest";
import { EDGE_TOLERANCE_PX, scrollEdges } from "@/lib/scroll-edges";

describe("scrollEdges", () => {
  it("fades neither edge when everything already fits", () => {
    expect(scrollEdges(0, 341, 341)).toEqual({ left: false, right: false });
  });

  it("fades only the right edge before the first swipe", () => {
    // The real classification table on a 375px phone: 840px of columns in a 341px window.
    expect(scrollEdges(0, 840, 341)).toEqual({ left: false, right: true });
  });

  it("fades both edges in the middle", () => {
    expect(scrollEdges(200, 840, 341)).toEqual({ left: true, right: true });
  });

  it("fades only the left edge at the far end", () => {
    expect(scrollEdges(840 - 341, 840, 341)).toEqual({ left: true, right: false });
  });

  it("treats a sub-pixel resting position as the end, not as more to see", () => {
    // A zoomed or high-DPI viewport lands a fraction short; without the tolerance this
    // would paint a fade over a scroller with nothing left behind it.
    const end = 840 - 341;
    expect(scrollEdges(end - EDGE_TOLERANCE_PX / 2, 840, 341).right).toBe(false);
    expect(scrollEdges(EDGE_TOLERANCE_PX / 2, 840, 341).left).toBe(false);
  });

  it("fades neither edge when the overflow is within the tolerance", () => {
    expect(scrollEdges(0, 341 + EDGE_TOLERANCE_PX, 341)).toEqual({ left: false, right: false });
  });
});

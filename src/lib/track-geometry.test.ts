import { describe, expect, it } from "vitest";
import { landscapeRotation, rotate, type Pt } from "@/lib/track-geometry";

const extent = (pts: Pt[], a: number) => {
  const r = pts.map((p) => rotate(p, a));
  const xs = r.map((p) => p[0]);
  const ys = r.map((p) => p[1]);
  return { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
};

describe("landscapeRotation", () => {
  it("lays a tall diagonal shape out wider than it is tall", () => {
    const pts: Pt[] = [[0, 0], [10, 100], [20, 200], [30, 300], [40, 10], [50, 120]];
    const { w, h } = extent(pts, landscapeRotation(pts));
    expect(w).toBeGreaterThanOrEqual(h);
  });
  it("does not change distances: rotation only", () => {
    const a: Pt = [3, 4];
    const b = rotate(a, 1.1);
    expect(Math.hypot(b[0], b[1])).toBeCloseTo(5, 9);
  });
});

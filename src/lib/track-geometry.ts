/**
 * Layout-only geometry for drawing the track map. Nothing here touches the data: it chooses
 * how to turn the circuit so it fills a landscape frame, and where to put a marker.
 */

export type Pt = [number, number];

/** Rotate a point by `angle` radians about the origin. */
export function rotate([x, y]: Pt, angle: number): Pt {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [x * c - y * s, x * s + y * c];
}

function extent(points: Pt[], angle: number) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    const [x, y] = rotate(p, angle);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { width: maxX - minX, height: maxY - minY };
}

/**
 * The rotation (radians) that gives the circuit the smallest bounding box, turned so the box
 * is wider than it is tall: how circuits are laid out in a broadcast graphic rather than
 * left at whatever angle the telemetry coordinate system happens to have.
 */
export function landscapeRotation(points: Pt[]): number {
  let best = 0;
  let bestArea = Infinity;
  for (let deg = 0; deg < 180; deg++) {
    const a = (deg * Math.PI) / 180;
    const { width, height } = extent(points, a);
    const area = width * height;
    if (area < bestArea - 1e-9) {
      bestArea = area;
      best = a;
    }
  }
  const { width, height } = extent(points, best);
  return width >= height ? best : best + Math.PI / 2;
}

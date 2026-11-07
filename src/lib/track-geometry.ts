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

/**
 * TEMPORARY. The point `fraction` of the way along ONE segment's own polyline. It exists only
 * until the server sends each corner's projected x/y, at which point it is deleted: placing a
 * marker is the server's geometry, and walking a path here is a second implementation of it.
 * Local on purpose: it never walks the whole outline, so no shared joint can be handled
 * differently from the server. Zero-length edges (repeated points) add nothing and are skipped.
 */
export function pointAlongPath(path: Pt[], fraction: number): Pt | null {
  if (path.length === 0 || !Number.isFinite(fraction)) return null;
  const first = path[0] as Pt;
  if (path.length === 1) return first;
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1] as Pt;
    const b = path[i] as Pt;
    total += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  if (total === 0) return first;
  let want = Math.min(1, Math.max(0, fraction)) * total;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1] as Pt;
    const b = path[i] as Pt;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len === 0) continue;
    if (want <= len) {
      const t = want / len;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    want -= len;
  }
  return path[path.length - 1] as Pt;
}

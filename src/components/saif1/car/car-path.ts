import * as THREE from "three";

/**
 * Scroll-driven camera choreography. The car is normalised so its nose points
 * +Z, up is +Y, it is ~5 units long and centred on the origin (see CarModel).
 *
 * Six evenly spaced keyframes (p = 0, .2, .4, .6, .8, 1) so the HTML captions
 * in CarScroll line up with the shots:
 *   0 approach -> 1 three-quarter -> 2 front wing -> 3 profile
 *   -> 4 rear wing / floor -> 5 hero composition
 */
type Shot = { pos: [number, number, number]; look: [number, number, number]; fov: number };

const DESKTOP: Shot[] = [
  { pos: [6.2, 3.1, 11.0], look: [0, 0.45, 0], fov: 30 },
  { pos: [4.6, 1.9, 6.6], look: [0, 0.4, 0.4], fov: 32 },
  { pos: [1.6, 0.7, 5.6], look: [0, 0.3, 1.9], fov: 36 },
  { pos: [8.6, 2.3, 9.6], look: [0, 0.7, 0], fov: 34 },
  { pos: [4.2, 2.3, -6.6], look: [0.4, 0.55, -1.0], fov: 32 },
  { pos: [6.0, 1.7, 7.0], look: [-1.5, 0.45, -0.2], fov: 30 },
];

// Portrait: pull back and widen so the whole car stays in frame, and keep the
// composition centred (no sideways offset for text).
const MOBILE: Shot[] = DESKTOP.map((s) => ({
  pos: [s.pos[0] * 2.1, s.pos[1] * 1.6, s.pos[2] * 2.1],
  look: [s.look[0] * 0.3, s.look[1], s.look[2]],
  fov: s.fov + 6,
}));

export function makePath(mobile: boolean) {
  const shots = mobile ? MOBILE : DESKTOP;
  const v = (a: [number, number, number]) => new THREE.Vector3(...a);
  const pos = new THREE.CatmullRomCurve3(
    shots.map((s) => v(s.pos)),
    false,
    "centripetal",
    0.5,
  );
  const look = new THREE.CatmullRomCurve3(
    shots.map((s) => v(s.look)),
    false,
    "centripetal",
    0.5,
  );
  const fovs = shots.map((s) => s.fov);
  return {
    sample(p: number, outPos: THREE.Vector3, outLook: THREE.Vector3) {
      const t = THREE.MathUtils.clamp(p, 0, 1);
      pos.getPoint(t, outPos);
      look.getPoint(t, outLook);
      const f = t * (fovs.length - 1);
      const i = Math.min(Math.floor(f), fovs.length - 2);
      const k = f - i;
      const e = k * k * (3 - 2 * k);
      return fovs[i]! + (fovs[i + 1]! - fovs[i]!) * e;
    },
  };
}

/** Nose-to-tail reveal: 0 = nothing drawn, 1 = whole car. Finishes by ~30% scroll. */
export function scanFor(p: number): number {
  const t = THREE.MathUtils.clamp((p - 0.02) / 0.3, 0, 1);
  const e = 1 - Math.pow(1 - t, 3);
  return 3.2 - e * 6.4; // z threshold sweeping from beyond the nose to beyond the tail
}

/** Exploded-view amount 0..1: parts pull apart over the profile shot, then reassemble. */
export function explodeFor(p: number): number {
  const ss = (a: number, b: number, x: number) => {
    const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  return ss(0.45, 0.58, p) - ss(0.68, 0.79, p);
}

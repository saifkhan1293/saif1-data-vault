import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { MotionValue } from "motion/react";
import { explodeFor, makePath, scanFor } from "./car-path";
import { carUniforms, makeCarMaterials } from "./car-materials";

type Props = {
  progress: MotionValue<number>;
  mobile: boolean;
  reduced: boolean;
  onReady: () => void;
};

const MODEL_FULL = "/models/car.glb";
const MODEL_LITE = "/models/car-lite.glb";
const CAR_LENGTH = 5;

/** Group tag written by build-car-model.mjs (node names lose their "/" in three). */
function groupOf(o: THREE.Object3D): string {
  for (let n: THREE.Object3D | null = o; n; n = n.parent) {
    const g = n.userData["group"];
    if (typeof g === "string") return g;
  }
  return "";
}

type ExplodePart = { mesh: THREE.Mesh; base: THREE.Vector3; dir: THREE.Vector3 };

/**
 * Exploded view: every part slides along a per-group direction in car space
 * (x = side, y = up, z = nose). Offsets are converted to the GLB root's local
 * frame so they compose with the orientation/scale wrappers.
 */
function buildExplode(root: THREE.Object3D, wrapper: THREE.Object3D, outer: THREE.Object3D) {
  const parts: ExplodePart[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const centre = new THREE.Box3().setFromObject(outer).getCenter(new THREE.Vector3());
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const group = groupOf(mesh);
    const c = new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3()).sub(centre);
    const side = Math.abs(c.x) < 0.08 ? 0 : Math.sign(c.x);
    const d = new THREE.Vector3();
    switch (group) {
      case "frontwing":
        d.set(0, -0.15, 2.0);
        break;
      case "rearwing":
        d.set(0, 0.7, -2.0);
        break;
      case "floor":
        d.set(0, -0.95, 0);
        break;
      case "body":
        d.set(0, 0.55, 0);
        break;
      case "cockpit":
        d.set(0, 1.25, 0.2);
        break;
      case "mirrors":
        d.set(0, 1.1, 0.5);
        break;
      case "suspension":
        d.set(side * 1.0, 0.1, 0);
        break;
      case "wheel":
        d.set(side * 1.5, 0, 0);
        break;
      case "rim":
        d.set(side * 1.85, 0, 0);
        break;
      case "hub":
        d.set(side * 2.05, 0, 0);
        break;
      case "wheelcover":
        d.set(side * 2.35, 0, 0);
        break;
      default:
        break;
    }
    d.applyAxisAngle(up, -wrapper.rotation.y);
    parts.push({ mesh, base: mesh.position.clone(), dir: d });
  });
  return parts;
}

/** Loads the GLB, applies runtime materials, and normalises orientation/scale. */
function CarModel({
  mobile,
  carRef,
  onReady,
}: {
  mobile: boolean;
  carRef: React.RefObject<THREE.Group | null>;
  onReady: () => void;
}) {
  const url = mobile ? MODEL_LITE : MODEL_FULL;
  // Draco is not used (meshopt only), so skip drei's Draco CDN loader entirely.
  const gltf = useGLTF(url, false);
  const materials = useMemo(() => makeCarMaterials(), []);

  const model = useMemo(() => {
    const root = gltf.scene.clone(true);
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const role = (mesh.material as THREE.Material).name;
      mesh.material = materials[role] ?? materials["carbon"]!;
      mesh.frustumCulled = true;
    });

    // Orientation: nose = the end where the front wing sits.
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const groupCentre = (g: string) => {
      const b = new THREE.Box3();
      root.traverse((o) => {
        if ((o as THREE.Mesh).isMesh && groupOf(o) === g) b.expandByObject(o);
      });
      return b.getCenter(new THREE.Vector3());
    };
    const front = groupCentre("frontwing");
    const rear = groupCentre("rearwing");
    const dir = front.sub(rear);
    const longAxisIsX = size.x > size.z;
    const wrapper = new THREE.Group();
    wrapper.add(root);
    if (longAxisIsX) wrapper.rotation.y = dir.x > 0 ? -Math.PI / 2 : Math.PI / 2;
    else if (dir.z < 0) wrapper.rotation.y = Math.PI;
    wrapper.updateMatrixWorld(true);

    const oriented = new THREE.Box3().setFromObject(wrapper);
    const s = CAR_LENGTH / (oriented.max.z - oriented.min.z);
    const c = oriented.getCenter(new THREE.Vector3());
    const outer = new THREE.Group();
    outer.add(wrapper);
    wrapper.position.set(-c.x, -oriented.min.y, -c.z);
    outer.scale.setScalar(s);
    outer.updateMatrixWorld(true);
    outer.userData["explode"] = buildExplode(root, wrapper, outer);
    return outer;
  }, [gltf.scene, materials]);

  useEffect(onReady, [onReady]);
  return <primitive ref={carRef} object={model} />;
}

/** Soft contact shadow: one cheap textured quad instead of real shadow maps. */
function GroundShadow() {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, "rgba(0,0,0,0.85)");
    grad.addColorStop(0.55, "rgba(0,0,0,0.35)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.004, 0]} scale={[3.4, 7.4, 1]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** Reads scroll progress, eases it, and drives camera + car + reveal. */
function Rig({
  progress,
  mobile,
  reduced,
  carRef,
}: {
  progress: MotionValue<number>;
  mobile: boolean;
  reduced: boolean;
  carRef: React.RefObject<THREE.Group | null>;
}) {
  const { camera, invalidate } = useThree();
  const path = useMemo(() => makePath(mobile), [mobile]);
  const cur = useRef(reduced ? 1 : 0);
  const lastEx = useRef(0);
  const pos = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    invalidate();
    return progress.on("change", () => invalidate());
  }, [progress, invalidate]);

  useLayoutEffect(() => {
    invalidate();
  }, [invalidate, mobile, reduced]);

  // ?explode=<0..1> pins a wide preview shot and the exploded state.
  const explodeQ = useMemo(() => {
    const q = new URLSearchParams(window.location.search).get("explode");
    return q === null ? null : THREE.MathUtils.clamp(Number(q) || 0, 0, 1);
  }, []);

  useFrame((_, dt) => {
    if (explodeQ !== null) {
      const car = carRef.current;
      const cam = camera as THREE.PerspectiveCamera;
      cam.position.set(9.5, 3.6, 10.5);
      cam.lookAt(0, 0.7, 0);
      cam.fov = 34;
      cam.updateProjectionMatrix();
      if (car) {
        car.rotation.y = -0.35;
        car.updateMatrixWorld(true);
        carUniforms.uInvCar.value.copy(car.matrixWorld).invert();
        const parts = car.userData["explode"] as ExplodePart[] | undefined;
        parts?.forEach((p) => p.mesh.position.copy(p.base).addScaledVector(p.dir, explodeQ));
      }
      carUniforms.uScan.value = -3.3;
      return;
    }
    const target = reduced ? 1 : progress.get();
    const settled = Math.abs(cur.current - target) < 0.0004;
    cur.current = settled
      ? target
      : THREE.MathUtils.damp(cur.current, target, 5.5, Math.min(dt, 0.05));
    const p = cur.current;

    const fov = path.sample(p, pos, look);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.copy(pos);
    cam.lookAt(look);
    if (Math.abs(cam.fov - fov) > 0.001) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }

    const car = carRef.current;
    if (car) {
      // A slow yaw and drift across the whole scroll, so the car is
      // repositioned in frame rather than merely orbited.
      const e = p * p * (3 - 2 * p);
      car.rotation.y = THREE.MathUtils.lerp(-0.18, 0.12, e);
      car.position.x = mobile ? 0 : THREE.MathUtils.lerp(0.0, 0.5, e);
      car.updateMatrixWorld(true);
      carUniforms.uInvCar.value.copy(car.matrixWorld).invert();
    }
    carUniforms.uScan.value = reduced ? -3.3 : scanFor(p);

    const ex = reduced ? 0 : explodeFor(p);
    if (car && Math.abs(ex - lastEx.current) > 0.0002) {
      lastEx.current = ex;
      const parts = car.userData["explode"] as ExplodePart[] | undefined;
      parts?.forEach((part) => part.mesh.position.copy(part.base).addScaledVector(part.dir, ex));
    }

    if (!settled) invalidate();
  });
  return null;
}

export default function CarCanvas({ progress, mobile, reduced, onReady }: Props) {
  const carRef = useRef<THREE.Group | null>(null);
  return (
    <Canvas
      frameloop="demand"
      dpr={mobile ? [1, 1.25] : [1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={{ fov: 30, near: 0.1, far: 60, position: [6.2, 3.1, 11] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        gl.setClearColor(0x000000, 0);
      }}
    >
      <Suspense fallback={null}>
        <CarModel mobile={mobile} carRef={carRef} onReady={onReady} />
        <GroundShadow />
        {/* Studio lighting built in code: no HDRI file, no network request. */}
        <Environment resolution={256} frames={1}>
          <Lightformer
            form="rect"
            intensity={2.4}
            position={[0, 6, 0]}
            rotation-x={Math.PI / 2}
            scale={[14, 14, 1]}
          />
          <Lightformer
            form="rect"
            intensity={3}
            position={[-7, 2, 3]}
            rotation-y={Math.PI / 2}
            scale={[10, 2.5, 1]}
            color="#ffffff"
          />
          <Lightformer
            form="rect"
            intensity={2}
            position={[7, 1.5, -4]}
            rotation-y={-Math.PI / 2}
            scale={[9, 2, 1]}
            color="#ffd7dc"
          />
          <Lightformer
            form="ring"
            intensity={0.6}
            position={[0, 2, -9]}
            scale={6}
            color="#e0102a"
          />
        </Environment>
      </Suspense>
      <Rig progress={progress} mobile={mobile} reduced={reduced} carRef={carRef} />
    </Canvas>
  );
}

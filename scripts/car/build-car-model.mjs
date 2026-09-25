// Converts the (huge, textured, livery-branded) source OBJ into one small,
// texture-free, meshopt-compressed GLB for the website.
//
//   node --max-old-space-size=6144 scripts/car/build-car-model.mjs <OBJ.obj> [out.glb]
//
// - keeps only the car: drops rig widgets, driver, helmet, steering-wheel
//   internals and every sponsor/team logo mesh
// - drops EVERY texture: no third-party livery or logo survives. Materials are
//   assigned by role here and defined at runtime (see CarModel.tsx)
// - decimates per part, compacts vertices, quantizes, meshopt-compresses
import fs from "node:fs";
import readline from "node:readline";
import { Document, NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression, KHRMeshQuantization } from "@gltf-transform/extensions";
import { meshopt, quantize } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";

const SRC = process.argv[2];
const OUT = process.argv[3] ?? "public/models/car.glb";
const BUDGET_K = Number(process.env.CAR_BUDGET_K ?? 9000); // tris per unit^1.2 of part size

const DROP = [
  /^WGT-/, /^shoes/, /^helmet/, /^shell/, /^vizor/, /^steering_wheel/, /^paddle/,
  /^seatbelt/, /tire_ventil/, /^light_half_sphere/, /^bee\+/, /^ferrari/,
  /_emmiter/, /^mirror_reflective/, /^display/, /^top_vent/, /^Top_vent/, /^rear_led/,
];
// [regex, group, max fraction of source triangles to keep]
const GROUPS = [
  [/^front_wing_mixer|^front_wing_holders|^body_front_wings/, "frontwing", 0.08],
  [/^rear_wing|^drs_/, "rearwing", 0.3],
  [/^floor|^rear_body/, "floor", 0.08],
  [/^body_object|^body_top|^body_side|^gearbox|^exhaust|^ram_intake|^antennas|^pitot/, "body", 0.15],
  [/^mirror/, "mirrors", 0.06],
  [/^cockpit|^seat/, "cockpit", 0.1],
  [/^(fl|fr|rl|rr)_wheel_cover/, "wheelcover", 0.05],
  [/^(fl|fr|rl|rr)_rim/, "rim", 0.08],
  [/^(fl|fr|rl|rr)_wheel_(nut|naboj)/, "hub", 0.15],
  [/^wheel\.|^wheelbrake|^brakes_duct|^rear_brake_duct|^front_brakeduct|^front_inner_cover/, "wheel", 0.6],
  [/arm|rod|suspension|front_arms/, "suspension", 0.6],
];
const MATERIAL_ROLE = [
  [/Tyre|Rubber/, "rubber"],
  [/glass|Polycarbonate/, "glass"],
  [/chrome|Chrome|exhaust|Anodized|BMD_Brass|Metal|titanium|mat_Plastic/, "metal"],
  [/Glossy_Paint_wheel|Paint_wheel_cover|reflex/, "accent"],
  [/Carbon_Fiber_Procedural/, "paint"],
  [/Carbon/, "carbon"],
];
const roleOf = (m) => (MATERIAL_ROLE.find(([re]) => re.test(m)) ?? [null, "carbon"])[1];

// ---- 1. stream the OBJ -------------------------------------------------------
const P = [];
const N = [];
const parts = [];
let cur = null;
let curMat = "none";
const rl = readline.createInterface({ input: fs.createReadStream(SRC), crlfDelay: Infinity });
for await (const line of rl) {
  const a = line.charCodeAt(0);
  const b = line.charCodeAt(1);
  if (a === 118 && b === 32) {
    const s = line.split(" ");
    P.push(+s[1], +s[2], +s[3]);
  } else if (a === 118 && b === 110) {
    const s = line.split(" ");
    N.push(+s[1], +s[2], +s[3]);
  } else if (a === 111 && b === 32) {
    const name = line.slice(2);
    const g = DROP.some((re) => re.test(name)) ? null : GROUPS.find(([re]) => re.test(name));
    cur = g ? { name, group: g[1], ratio: g[2], prims: new Map() } : null;
    if (cur) parts.push(cur);
  } else if (line.startsWith("usemtl ")) {
    curMat = line.slice(7);
  } else if (a === 102 && b === 32 && cur) {
    const role = roleOf(curMat);
    let pr = cur.prims.get(role);
    if (!pr) cur.prims.set(role, (pr = []));
    const idx = line
      .slice(2)
      .split(" ")
      .map((e) => {
        const s = e.split("/");
        return [parseInt(s[0], 10) - 1, s[2] ? parseInt(s[2], 10) - 1 : -1];
      });
    for (let i = 1; i + 1 < idx.length; i++) pr.push(idx[0], idx[i], idx[i + 1]);
  }
}
console.log(`kept ${parts.length} parts of the source; ${P.length / 3} source verts`);

// ---- 2. build, decimate, compact, add to glTF -------------------------------
await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;
const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene("car");
const mats = {};
const mat = (role) => (mats[role] ??= doc.createMaterial(role));
let trisIn = 0;
let trisOut = 0;

for (const p of parts) {
  const mesh = doc.createMesh(p.name);
  for (const [role, faces] of p.prims) {
    // weld by (position index, normal index)
    const map = new Map();
    const pos = [];
    const nor = [];
    const ind = new Uint32Array(faces.length);
    faces.forEach(([vi, ni], k) => {
      const key = vi * 4194304 + (ni + 1);
      let o = map.get(key);
      if (o === undefined) {
        o = pos.length / 3;
        map.set(key, o);
        pos.push(P[vi * 3], P[vi * 3 + 1], P[vi * 3 + 2]);
        if (ni >= 0) nor.push(N[ni * 3], N[ni * 3 + 1], N[ni * 3 + 2]);
        else nor.push(0, 1, 0);
      }
      ind[k] = o;
    });
    const positions = new Float32Array(pos);
    const normals = new Float32Array(nor);
    const tris = ind.length / 3;
    trisIn += tris;

    // part size drives the triangle budget so tiny high-poly parts collapse hard
    let mn = [1e9, 1e9, 1e9];
    let mx = [-1e9, -1e9, -1e9];
    for (let i = 0; i < positions.length; i += 3)
      for (let k = 0; k < 3; k++) {
        mn[k] = Math.min(mn[k], positions[i + k]);
        mx[k] = Math.max(mx[k], positions[i + k]);
      }
    const size = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]);
    const target = Math.max(60, Math.min(tris * p.ratio, BUDGET_K * Math.pow(size, 1.2) + 200));
    let out = ind;
    if (target < tris) {
      const [simplified] = MeshoptSimplifier.simplify(ind, positions, 3, Math.floor(target) * 3, 0.03);
      out = simplified;
    }
    // compact unused vertices
    const remap = new Map();
    const cp = [];
    const cn = [];
    const ci = new Uint32Array(out.length);
    for (let i = 0; i < out.length; i++) {
      let o = remap.get(out[i]);
      if (o === undefined) {
        o = cp.length / 3;
        remap.set(out[i], o);
        cp.push(positions[out[i] * 3], positions[out[i] * 3 + 1], positions[out[i] * 3 + 2]);
        cn.push(normals[out[i] * 3], normals[out[i] * 3 + 1], normals[out[i] * 3 + 2]);
      }
      ci[i] = o;
    }
    trisOut += ci.length / 3;
    mesh.addPrimitive(
      doc
        .createPrimitive()
        .setMaterial(mat(role))
        .setAttribute("POSITION", doc.createAccessor().setType("VEC3").setArray(new Float32Array(cp)).setBuffer(buffer))
        .setAttribute("NORMAL", doc.createAccessor().setType("VEC3").setArray(new Float32Array(cn)).setBuffer(buffer))
        .setIndices(doc.createAccessor().setType("SCALAR").setArray(ci).setBuffer(buffer)),
    );
  }
  scene.addChild(doc.createNode(`${p.group}/${p.name}`).setMesh(mesh).setExtras({ group: p.group }));
}
console.log(`triangles ${trisIn} -> ${trisOut}`);

// ---- 3. quantize + meshopt, write -------------------------------------------
await doc.transform(
  quantize({ quantizePosition: 14, quantizeNormal: 10 }),
  meshopt({ encoder: MeshoptEncoder, level: "high" }),
);
fs.mkdirSync(OUT.replace(/[/\\][^/\\]+$/, ""), { recursive: true });
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({
  "meshopt.encoder": MeshoptEncoder,
});
await io.write(OUT, doc);
console.log(`wrote ${OUT}: ${(fs.statSync(OUT).size / 1e6).toFixed(2)} MB`);

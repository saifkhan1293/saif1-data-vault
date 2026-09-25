import * as THREE from "three";

/**
 * Runtime materials. The GLB ships with no textures and only role names
 * (paint / carbon / rubber / metal / accent); every look, including the
 * SAIF1 livery, is defined here. Nothing from the source model's original
 * team liveries or logos is used.
 */
export const RED = new THREE.Color("#e0102a");

// Decal placement in car space (nose = +Z), tuned against the sidepod.
export const BRAND = { z: -0.35, y: 0.42, w: 1.5, h: 0.375 };

/** SAIF1 wordmark decal, drawn once to a canvas (no image asset). */
function makeBrandTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const draw = () => {
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, 1024, 256);
    g.font = '800 200px "Inter Variable", Inter, "Arial Black", sans-serif';
    g.textBaseline = "middle";
    const saif = g.measureText("SAIF").width;
    const one = g.measureText("1").width;
    const x = (1024 - saif - one) / 2;
    g.fillStyle = "#f4f4f6";
    g.fillText("SAIF", x, 136);
    g.fillStyle = "#e0102a";
    g.fillText("1", x + saif, 136);
    tex.needsUpdate = true;
  };
  draw();
  void document.fonts?.load('800 200px "Inter Variable"').then(draw);
  return tex;
}

/** Shared uniforms, updated per frame by the camera rig. */
export const carUniforms = {
  uBrand: { value: makeBrandTexture() },
  uScan: { value: 3.2 },
  uInvCar: { value: new THREE.Matrix4() },
  uRed: { value: new THREE.Color("#e0102a") },
};

function patch(material: THREE.MeshPhysicalMaterial, role: string, stripe: boolean) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, carUniforms);
    const f = (n: number) => n.toFixed(4);
    const defs = `#define BRAND_Z ${f(BRAND.z)}
#define BRAND_Y ${f(BRAND.y)}
#define BRAND_W ${f(BRAND.w)}
#define BRAND_H ${f(BRAND.h)}
`;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform mat4 uInvCar;
         varying vec3 vCarPos;
         varying vec3 vCarNrm;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
         vec4 carWorld = modelMatrix * vec4(transformed, 1.0);
         vCarPos = (uInvCar * carWorld).xyz;
         vCarNrm = normalize(mat3(uInvCar) * mat3(modelMatrix) * objectNormal);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `${defs}#include <common>
         uniform float uScan;
         uniform vec3 uRed;
         uniform sampler2D uBrand;
         varying vec3 vCarPos;
         varying vec3 vCarNrm;`,
      )
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
         if (vCarPos.z < uScan) discard;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         ${
           stripe
             ? `float topFace = smoothstep(0.55, 0.85, vCarNrm.y);
                float lane = 1.0 - smoothstep(0.055, 0.075, abs(vCarPos.x));
                diffuseColor.rgb = mix(diffuseColor.rgb, uRed * 0.9, topFace * lane);
                // SAIF1 wordmark on both sidepods, reading nose-to-tail from either side
                float sideFace = smoothstep(0.6, 0.85, abs(vCarNrm.x));
                float du = vCarPos.x > 0.0 ? -(vCarPos.z - BRAND_Z) : (vCarPos.z - BRAND_Z);
                vec2 buv = vec2(0.5 + du / BRAND_W, 0.5 + (vCarPos.y - BRAND_Y) / BRAND_H);
                if (buv.x > 0.0 && buv.x < 1.0 && buv.y > 0.0 && buv.y < 1.0) {
                  vec4 b = texture2D(uBrand, buv);
                  diffuseColor.rgb = mix(diffuseColor.rgb, b.rgb, b.a * sideFace);
                }`
             : ""
         }`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
         float scanEdge = 1.0 - smoothstep(0.0, 0.07, abs(vCarPos.z - uScan));
         totalEmissiveRadiance += uRed * scanEdge * 3.0;`,
      );
  };
  material.customProgramCacheKey = () => `saif1-car-${role}-${stripe ? "s" : "n"}`;
  return material;
}

export function makeCarMaterials(): Record<string, THREE.Material> {
  const paint = patch(
    new THREE.MeshPhysicalMaterial({
      name: "paint",
      color: "#0c0c0f",
      metalness: 0.55,
      roughness: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.1,
    }),
    "paint",
    true,
  );
  const carbon = patch(
    new THREE.MeshPhysicalMaterial({
      name: "carbon",
      color: "#151518",
      metalness: 0.35,
      roughness: 0.48,
      clearcoat: 0.5,
      clearcoatRoughness: 0.3,
    }),
    "carbon",
    false,
  );
  const rubber = patch(
    new THREE.MeshStandardMaterial({
      name: "rubber",
      color: "#0a0a0b",
      roughness: 0.92,
      metalness: 0,
    }) as THREE.MeshPhysicalMaterial,
    "rubber",
    false,
  );
  const metal = patch(
    new THREE.MeshPhysicalMaterial({
      name: "metal",
      color: "#a6a6ad",
      metalness: 1,
      roughness: 0.34,
    }),
    "metal",
    false,
  );
  const accent = patch(
    new THREE.MeshPhysicalMaterial({
      name: "accent",
      color: "#9d0d21",
      metalness: 0.25,
      roughness: 0.35,
      clearcoat: 1,
      clearcoatRoughness: 0.15,
    }),
    "accent",
    false,
  );
  return { paint, carbon, rubber, metal, accent };
}

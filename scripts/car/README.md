# Car model build

The home page 3D stage loads `public/models/car.glb` (desktop) and
`public/models/car-lite.glb` (mobile). Both are **gitignored on purpose**: the
source model is BY-NC-SA, "do not share or distribute" (by Peter Kiss,
instagram.com/peterkissdesign). Get permission and give credit before any
public deploy.

Rebuild from the source OBJ (dev-only tooling, Node):

    node --max-old-space-size=6144 scripts/car/build-car-model.mjs <OBJ.obj> public/models/car.glb
    CAR_BUDGET_K=3200 node --max-old-space-size=6144 scripts/car/build-car-model.mjs <OBJ.obj> public/models/car-lite.glb

The script drops the driver, rig, steering wheel and every texture (the source
carries Audi/Ferrari/Leclerc livery), decimates per part, quantizes and
meshopt-compresses. Materials and the SAIF1 red accent are defined in
`src/components/saif1/car/car-materials.ts`. If the GLB is missing, the stage
simply never finishes loading; the rest of the page is unaffected.

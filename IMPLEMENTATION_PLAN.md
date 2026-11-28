# Photorealistic 3D Architectural Visualization — Implementation Plan

**Target:** Transform Flat 601, Gini Sanskruti (`public/data/property-layout.json`) from primitive Three.js geometry into a professionally photographed, PBR-accurate interactive architectural walkthrough while preserving every wall, opening, room boundary, and interactive control.

---

## Stage 1 — Automated Asset Identification & CC0 GLTF Pipeline
1. Write `scripts/fetch-assets.mjs` to automatically download verified CC0 `1K` GLTF models (`.gltf` + `.bin` + `diff`/`nor_gl`/`arm` textures) from Poly Haven into `public/models/` and `1K` PBR surface sets + HDRI into `public/textures/` and `public/hdri/`.
2. Create `src/engine/assetCatalog.js` & `src/engine/modelLoader.js` to:
   - Automatically map each semantic `item.type` in `property-layout.json` to an appropriate real 3D model + orientation + scale policy.
   - Compute exact `THREE.Box3` bounds, ground `min.y = 0`, normalize scale to the furniture slot without distorting aspect ratios, and enable shadow casting/receiving and PBR `envMapIntensity`.
   - Combine GLTF hero furniture (sofa, lounge chair, round coffee table, dining table & 4 chairs, nightstands, chairs, lamps, laptops, brass diyas & vases, ceramic bowls, books, botanical plants, ceiling fans) with bespoke architectural built-ins (8'2" Pooja unit, Master wardrobe + over-door loft, Window seat + Storage 01/02, Kitchen fluted-glass cabinets, Kids bunk bed & piano drawer).

## Stage 2 — Scanned 1K PBR Surfaces & Architectural Micro-Details
1. Upgrade `src/engine/materials.js` to load scanned `1K` Poly Haven PBR `map`, `normalMap`, and `arm` (`aoMap` + `roughnessMap` + `metalnessMap`) for walnut wood, ash/oak flooring, veined marble, interior plaster, terracotta/patterned terrace tiles, and bathroom/kitchen tiles, with instant theme tinting preserved.
2. Add architectural micro-details in `src/engine/buildArchitecture.js`:
   - Molded skirting baseboards (`0.09 m`) and door architrave frames.
   - Realistic wall light switches and power socket plates beside doorways and nightstands.
   - Brushed brass door lever handles, hinges, and pleated drapery curtains.

## Stage 3 — HDRI IBL, Screen-Space Ambient Occlusion (`n8ao`), Shadows & Post-Processing
1. Load `brown_photostudio_02_1k.hdr` via `RGBELoader` + `PMREMGenerator` for realistic multi-directional interior reflections and bounced light.
2. Upgrade `src/main.js` composer pipeline: `RenderPass` → `N8AOPostPass` (true architectural corner/contact AO) → `UnrealBloomPass` (subtle warm photographic halation) → `OutputPass` (`ACESFilmicToneMapping`).
3. Maintain real-time planar `Reflector` mirrors in Master Bedroom & Bathrooms, adaptive mobile quality scaling, and smooth damped camera movement.

## Stage 4 — Automated Room-by-Room Visual Inspection & Regression Checks
1. Capture live WebGL screenshots of every room (`living_room`, `meditation_pooja`, `living_terrace`, `dining`, `kitchen`, `master_bedroom`, `master_bathroom`, `guest_bedroom`, `guest_terrace`, `common_bathroom`, and `dollhouse`) using headless Chromium + Playwright.
2. Visually inspect each rendered image for scale, orientation, grounding, lighting balance, and console cleanliness; fix any issues found.
3. Run `npm run validate` and `npm run build` and verify zero errors/warnings before committing and pushing.

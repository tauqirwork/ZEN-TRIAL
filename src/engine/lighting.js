import * as THREE from 'three';
import { LIGHTING_MODES } from '../data/themes.js';

export function createLightingRig(scene, renderer, isMobile = false) {
  const group = new THREE.Group();
  group.name = 'LightingRig';

  const hemi = new THREE.HemisphereLight(0xdce8f4, 0x8b7d6b, 0.68);
  group.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff4df, 2.55);
  sun.position.set(-13, 15, 10);
  sun.castShadow = true;
  const shadowRes = isMobile ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowRes, shadowRes);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 40;
  sun.shadow.camera.left = -11;
  sun.shadow.camera.right = 13;
  sun.shadow.camera.top = 13;
  sun.shadow.camera.bottom = -11;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  sun.target.position.set(6.5, 0.5, 7.0);
  group.add(sun, sun.target);

  // Natural window daylight bounce portals (cool-neutral sky fill entering openings)
  const windowBounceLights = [];
  const portalSpecs = [
    { pos: [6.45, 1.55, 11.98], dist: 5.5, base: 1.0 }, // Living Terrace French Door
    { pos: [6.45, 1.55, 9.15], dist: 4.5, base: 0.85 }, // Dining 1.50m Window
    { pos: [3.25, 1.45, 2.31], dist: 5.0, base: 0.95 }, // Master Bedroom 1.80m Window
    { pos: [2.55, 1.55, 5.58], dist: 4.8, base: 0.85 }  // Kids Terrace French Door
  ];
  for (const ps of portalSpecs) {
    const wl = new THREE.PointLight(0xeef6ff, ps.base, ps.dist, 1.6);
    wl.position.set(...ps.pos);
    group.add(wl);
    windowBounceLights.push({ light: wl, base: ps.base });
  }

  // Warm 3000K interior ambient & accent fill
  const roomLights = [];
  const warmSpots = [
    { pos: [8.1, 2.55, 11.9], dist: 6.5, base: 1.0 },   // Living room
    { pos: [10.6, 2.35, 10.6], dist: 4.5, base: 1.25 }, // Pooja & Meditation
    { pos: [7.6, 2.55, 8.7], dist: 5.0, base: 0.85 },   // Dining
    { pos: [10.6, 2.55, 8.2], dist: 4.5, base: 0.9 },   // Kitchen
    { pos: [5.1, 2.55, 2.3], dist: 6.0, base: 0.95 },   // Master Bedroom
    { pos: [4.2, 2.55, 6.1], dist: 5.2, base: 0.85 },   // Kids Bedroom
    { pos: [8.1, 2.45, 3.3], dist: 3.5, base: 0.7 },    // Master Bath
    { pos: [8.0, 2.45, 5.9], dist: 3.5, base: 0.65 }    // Common Bath & Vanity
  ];
  for (const spec of warmSpots) {
    const pt = new THREE.PointLight(0xffcb8c, spec.base, spec.dist, 1.8);
    pt.position.set(...spec.pos);
    group.add(pt);
    roomLights.push({ light: pt, base: spec.base });
  }

  scene.add(group);

  function applyMode(modeId, footLightMeshes = [], coveMat = null) {
    const cfg = LIGHTING_MODES[modeId] || LIGHTING_MODES.warm_daylight;
    scene.background = new THREE.Color(cfg.skyTop);
    scene.fog = new THREE.Fog(cfg.skyBottom, 26, 68);

    hemi.color.setHex(cfg.skyTop);
    hemi.groundColor.setHex(0x6b5c4d);
    hemi.intensity = cfg.ambientIntensity;

    sun.color.setHex(cfg.sunColor);
    sun.intensity = cfg.sunIntensity;
    sun.position.set(...cfg.sunPos);

    for (const wl of windowBounceLights) {
      wl.light.intensity = wl.base * cfg.windowBounceIntensity;
    }

    for (const rl of roomLights) {
      rl.light.intensity = rl.base * cfg.interiorWarmIntensity;
    }

    for (const m of footLightMeshes) {
      if (m.material) {
        m.material.emissiveIntensity = 0.85 + cfg.footLightIntensity * 1.45;
      }
    }
    if (coveMat) {
      coveMat.emissiveIntensity = 0.7 + cfg.interiorWarmIntensity * 1.0;
    }
    renderer.toneMappingExposure = cfg.exposure;
  }

  return { group, applyMode };
}

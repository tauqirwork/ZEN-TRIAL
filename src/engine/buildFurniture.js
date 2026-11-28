import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { createFamilyPhotoTexture, createPoojaPanelTexture } from './textures.js';

/**
 * Builds all realistic interior & terrace furniture and interactive design option groups
 * directly from property-layout.json coordinates using the shared reactive material registry.
 */
export function buildFurniture(layout, mats, options, isMobile = false) {
  const root = new THREE.Group();
  root.name = 'FurnitureRoot';

  const footLightMeshes = [];
  const dynamicRefs = {
    masterWallBronzeMirror: null,
    masterWallPhotoPanel: null,
    livingMediaTV: null,
    livingMediaProjector: null,
    cncJaliPartition: null,
    jhulaSwingPivot: null,
    footLightMeshes
  };

  const addFootLight = (parent, w, d, y = 0.015) => {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(0.2, w - 0.12), 0.014, Math.max(0.15, d - 0.12)),
      mats.footGlow
    );
    strip.position.y = y;
    parent.add(strip);
    footLightMeshes.push(strip);
  };

  const addContactShadow = (parent, w, d, y = 0.011) => {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.24, d + 0.24), mats.contactShadow);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = y;
    parent.add(plane);
  };

  for (const item of layout.furniture) {
    const g = new THREE.Group();
    g.name = item.id;
    g.position.set(item.x, 0, item.z);
    g.rotation.y = item.rotY || 0;

    switch (item.type) {
      case 'pooja_unit':
        buildPoojaUnit(g, item, mats, addFootLight);
        break;
      case 'cnc_jali_partition':
        buildCncJaliPartition(g, item, mats);
        dynamicRefs.cncJaliPartition = g;
        break;
      case 'sofa_3seater':
        addContactShadow(g, item.w, item.d);
        buildSofa(g, item, mats, addFootLight);
        break;
      case 'coffee_table_bob':
        addContactShadow(g, 0.95, 0.95, 0.014);
        buildCoffeeTableAndRug(g, item, mats);
        break;
      case 'lounge_chair':
        addContactShadow(g, item.w, item.d);
        buildLoungeChair(g, mats);
        break;
      case 'living_media_option':
        buildLivingMediaOptions(g, mats, dynamicRefs);
        break;
      case 'entry_console':
        addContactShadow(g, item.w, item.d);
        buildConsoleCabinet(g, item.w, item.d, item.h, mats, addFootLight);
        break;
      case 'jhula_swing':
        dynamicRefs.jhulaSwingPivot = buildJhulaSwing(g, item, mats);
        break;
      case 'dining_set':
        addContactShadow(g, item.w + 0.4, item.d + 0.4);
        buildDiningSet(g, item, mats);
        break;
      case 'crockery_unit':
        buildCrockeryUnit(g, item, mats, addFootLight);
        break;
      case 'kitchen_counter_n':
        buildKitchenNorth(g, item, mats, addFootLight);
        break;
      case 'kitchen_counter_e':
        buildKitchenEast(g, item, mats, addFootLight);
        break;
      case 'kitchen_counter_s':
        buildKitchenSouth(g, item, mats, addFootLight);
        break;
      case 'refrigerator':
        addContactShadow(g, item.w, item.d);
        buildRefrigerator(g, item, mats);
        break;
      case 'washing_machine':
        buildAppliance(g, item, mats, 'washer');
        break;
      case 'dishwasher':
        buildAppliance(g, item, mats, 'dishwasher');
        break;
      case 'king_bed':
        addContactShadow(g, item.w, item.d);
        buildKingBed(g, item, mats, addFootLight);
        break;
      case 'nightstand':
        addContactShadow(g, item.w, item.d);
        buildNightstand(g, item, mats);
        break;
      case 'window_seat':
        buildWindowSeat(g, item, mats, addFootLight);
        break;
      case 'tall_cabinet':
        buildTallCabinet(g, item, mats, false);
        break;
      case 'tall_cabinet_niche':
        buildTallCabinet(g, item, mats, true);
        break;
      case 'master_wardrobe':
        buildMasterWardrobe(g, item, mats, addFootLight);
        break;
      case 'adult_desk':
        addContactShadow(g, item.w, item.d);
        buildWorkDesk(g, item, mats, false);
        break;
      case 'master_wall_option':
        buildMasterLeakageWallOptions(g, mats, dynamicRefs, isMobile);
        break;
      case 'bathtub':
        buildBathtub(g, item, mats);
        break;
      case 'bath_vanity':
        buildBathVanity(g, item, mats, addFootLight, isMobile);
        break;
      case 'wc':
        addContactShadow(g, 0.5, 0.5);
        buildWC(g, mats);
        break;
      case 'bunk_bed':
        addContactShadow(g, item.w, item.d);
        buildBunkBed(g, item, mats, addFootLight);
        break;
      case 'kids_study':
        addContactShadow(g, item.w, item.d);
        buildWorkDesk(g, item, mats, true);
        break;
      case 'bookshelf':
        buildBookshelf(g, item, mats);
        break;
      case 'kids_wardrobe_piano':
        buildKidsWardrobeWithPiano(g, item, mats, addFootLight);
        break;
      default:
        break;
    }

    root.add(g);
  }

  addDecorativeProps(root, mats);
  applyClientOptions(dynamicRefs, options);

  return {
    furnitureGroup: root,
    dynamicRefs
  };
}

export function applyClientOptions(dynamicRefs, options) {
  if (!dynamicRefs) return;
  const masterOpt = options.masterWall || 'bronze_mirror';
  if (dynamicRefs.masterWallBronzeMirror) {
    dynamicRefs.masterWallBronzeMirror.visible = masterOpt === 'bronze_mirror';
  }
  if (dynamicRefs.masterWallPhotoPanel) {
    dynamicRefs.masterWallPhotoPanel.visible = masterOpt === 'photo_wall';
  }

  const mediaOpt = options.livingMedia || 'tv';
  if (dynamicRefs.livingMediaTV) {
    dynamicRefs.livingMediaTV.visible = mediaOpt === 'tv';
  }
  if (dynamicRefs.livingMediaProjector) {
    dynamicRefs.livingMediaProjector.visible = mediaOpt === 'projector';
  }

  if (dynamicRefs.cncJaliPartition) {
    dynamicRefs.cncJaliPartition.visible = (options.partition || 'cnc_jali') === 'cnc_jali';
  }
}

function buildPoojaUnit(g, item, mats, addFootLight) {
  const w = item.w;
  const d = item.d;
  const baseH = 0.46;

  addFootLight(g, w - 0.1, d - 0.08, 0.02);

  // Walnut base plinth + 4 drawers with brass knobs (WA0004.jpg)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w, baseH - 0.06, d - 0.04), mats.laminateSecondary);
  plinth.position.set(0, baseH / 2 + 0.02, 0);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  const dw = (w - 0.08) / 4;
  for (let i = 0; i < 4; i++) {
    const dx = -w / 2 + 0.04 + dw * (i + 0.5);
    const front = new THREE.Mesh(new THREE.BoxGeometry(dw - 0.015, baseH - 0.11, 0.02), mats.laminateSecondary);
    front.position.set(dx, baseH / 2 + 0.02, d / 2 - 0.01);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 10), mats.brass);
    knob.position.set(dx, baseH / 2 + 0.02, d / 2 + 0.012);
    g.add(front, knob);
  }

  // Travertine marble top
  const stoneTop = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.05, d), mats.counterTop);
  stoneTop.position.set(0, baseH + 0.025, 0);
  stoneTop.castShadow = true;
  stoneTop.receiveShadow = true;
  g.add(stoneTop);

  const backdrop = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 2.02, 0.04), mats.laminatePrimary);
  backdrop.position.set(0, baseH + 1.04, -d / 2 + 0.04);
  backdrop.receiveShadow = true;
  g.add(backdrop);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.08, 0.34), mats.laminateSecondary);
  canopy.position.set(0, baseH + 2.06, -d / 2 + 0.17);
  canopy.castShadow = true;
  g.add(canopy);

  // 3 recessed warm spotlights in canopy
  for (const sx of [-0.74, 0, 0.74]) {
    const spotRing = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 12), mats.footGlow);
    spotRing.position.set(sx, baseH + 2.018, -d / 2 + 0.22);
    g.add(spotRing);
  }

  // Left slatted screen + backlit Om medallion + planter pedestal + trailing plant (WA0004.jpg)
  for (let i = 0; i < 6; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.025, 2.02, 0.06), mats.laminateSecondary);
    slat.position.set(-w / 2 + 0.03 + i * 0.055, baseH + 1.04, -d / 2 + 0.24);
    g.add(slat);
  }
  const omDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 20), mats.brass);
  omDisc.rotation.x = Math.PI / 2;
  omDisc.position.set(-w / 2 + 0.17, baseH + 1.42, -d / 2 + 0.28);
  const omHalo = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.19, 24), mats.flameGlow);
  omHalo.position.set(-w / 2 + 0.17, baseH + 1.42, -d / 2 + 0.268);
  const topPot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.12, 12), mats.pot);
  topPot.position.set(-w / 2 + 0.14, baseH + 2.16, -d / 2 + 0.24);
  const topLeaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 1), mats.leaf);
  topLeaf.position.set(-w / 2 + 0.14, baseH + 2.28, -d / 2 + 0.24);
  const trailVine = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.02, 0.55, 8), mats.leaf);
  trailVine.position.set(-w / 2 + 0.02, baseH + 1.88, -d / 2 + 0.24);
  g.add(omDisc, omHalo, topPot, topLeaf, trailVine);

  // Right backlit CNC lattice pillar
  const lattice = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.02, 0.04), mats.laminateSecondary);
  lattice.position.set(w / 2 - 0.12, baseH + 1.04, -d / 2 + 0.22);
  const latticeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.88, 0.02), mats.footGlow);
  latticeGlow.position.set(w / 2 - 0.12, baseH + 1.04, -d / 2 + 0.19);
  g.add(lattice, latticeGlow);

  // Triptych artworks (WA0007.jpg)
  const panelSpecs = [
    { kind: 'vitthal', x: -0.74, pw: 0.54, ph: 0.72 },
    { kind: 'avighna', x: 0.0, pw: 0.84, ph: 0.78 },
    { kind: 'sadhguru', x: 0.74, pw: 0.54, ph: 0.72 }
  ];
  for (const p of panelSpecs) {
    const tex = createPoojaPanelTexture(p.kind);
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(p.pw, p.ph, 0.035),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0.18 })
    );
    frame.position.set(p.x, baseH + 1.12, -d / 2 + 0.075);
    g.add(frame);
  }

  // Hanging brass temple bells
  for (const bx of [-w / 2 + 0.34, w / 2 - 0.32]) {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.72, 6), mats.brass);
    chain.position.set(bx, baseH + 1.66, -d / 2 + 0.26);
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.11, 12), mats.brass);
    bell.position.set(bx, baseH + 1.26, -d / 2 + 0.26);
    g.add(chain, bell);
  }

  // Brass Ganesha, Yantra stand, diyas & floral vases (WA0004.jpg)
  const centerYantra = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.32), mats.brass);
  centerYantra.position.set(0, baseH + 0.08, 0.04);
  g.add(centerYantra);
  for (const vx of [-0.46, 0.46]) {
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.15, 12), mats.brass);
    vase.position.set(vx, baseH + 0.12, -0.08);
    const flowers = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 0), mats.bedLinen);
    flowers.position.set(vx, baseH + 0.24, -0.08);
    g.add(vase, flowers);
  }
  for (const ix of [-0.95, -0.78, 0.75, 0.94]) {
    const idol = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.06, 0.14, 12), mats.brass);
    idol.position.set(ix, baseH + 0.12, -0.04);
    g.add(idol);
  }
  // Glowing brass diyas
  for (const dx of [-0.26, 0.26]) {
    const diya = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.02, 0.025, 12), mats.brass);
    diya.position.set(dx, baseH + 0.062, 0.18);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.032, 8), mats.flameGlow);
    flame.position.set(dx, baseH + 0.088, 0.18);
    g.add(diya, flame);
  }
}

function buildCncJaliPartition(g, item, mats) {
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.06, item.h, item.d), mats.laminateSecondary);
  frame.position.y = item.h / 2;
  frame.castShadow = true;
  g.add(frame);
  for (let i = -3; i <= 3; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, item.h - 0.16, 0.025), mats.brass);
    bar.position.set(0, item.h / 2, i * 0.11);
    g.add(bar);
  }
  for (let y = 0.4; y < item.h - 0.2; y += 0.38) {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.022, item.d - 0.08), mats.laminateSecondary);
    cross.position.set(0, y, 0);
    g.add(cross);
  }
}

function buildSofa(g, item, mats, addFootLight) {
  const w = item.w;
  const d = item.d;
  addFootLight(g, w - 0.12, d - 0.14, 0.012);

  const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, d), mats.laminateSecondary);
  base.position.y = 0.20;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const cw = (w - 0.24) / 3;
  for (let i = -1; i <= 1; i++) {
    const seat = new THREE.Mesh(new RoundedBoxGeometry(cw - 0.02, 0.16, d - 0.14, 3, 0.03), mats.sofa);
    seat.position.set(i * cw, 0.39, -0.03);
    seat.castShadow = true;
    seat.receiveShadow = true;
    const back = new THREE.Mesh(new RoundedBoxGeometry(cw - 0.02, 0.42, 0.18, 3, 0.035), mats.sofa);
    back.position.set(i * cw, 0.62, d / 2 - 0.11);
    back.castShadow = true;
    g.add(seat, back);
  }
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.46, d, 3, 0.03), mats.sofa);
    arm.position.set(side * (w / 2 - 0.07), 0.44, 0);
    arm.castShadow = true;
    g.add(arm);
  }
  for (const px of [-w * 0.34, w * 0.34]) {
    const pil = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.34, 0.12, 3, 0.03), mats.cushionAccent);
    pil.position.set(px, 0.58, d / 2 - 0.24);
    pil.rotation.z = px < 0 ? 0.18 : -0.18;
    g.add(pil);
  }

  // Sculptural brass floor lamp beside sofa
  const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 1.58, 10), mats.brass);
  lampPole.position.set(-w / 2 - 0.22, 0.79, 0.12);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 16), mats.brass);
  lampBase.position.set(-w / 2 - 0.22, 0.015, 0.12);
  const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 0.22, 16), mats.footGlow);
  lampShade.position.set(-w / 2 - 0.22, 1.56, 0.12);
  g.add(lampPole, lampBase, lampShade);
}

function buildCoffeeTableAndRug(g, item, mats) {
  const rug = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.012, 1.65), mats.rug);
  rug.position.set(0.05, 0.008, 0.15);
  rug.receiveShadow = true;
  g.add(rug);

  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.035, 28), mats.counterTop);
  top.position.y = 0.36;
  top.castShadow = true;
  top.receiveShadow = true;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.26, 0.34, 20), mats.laminateSecondary);
  base.position.y = 0.17;
  base.castShadow = true;
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.018, 18), mats.brass);
  tray.position.set(-0.08, 0.388, -0.05);
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.17), mats.cushionAccent);
  book.position.set(0.11, 0.39, 0.08);
  book.rotation.y = 0.35;
  g.add(top, base, tray, book);
}

function buildLoungeChair(g, mats) {
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.32, 0.16, 18), mats.cushionAccent);
  seat.position.y = 0.36;
  seat.castShadow = true;
  const backMat = mats.cushionAccent.clone();
  backMat.side = THREE.DoubleSide;
  const back = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.40, 18, 1, true, Math.PI * 0.65, Math.PI * 0.7),
    backMat
  );
  back.position.y = 0.55;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.22, 0.28, 14), mats.brass);
  base.position.y = 0.14;
  g.add(seat, back, base);
}

function buildLivingMediaOptions(g, mats, dynamicRefs) {
  const tvGroup = new THREE.Group();
  const backdrop = new THREE.Mesh(new THREE.BoxGeometry(1.72, 2.25, 0.04), mats.laminatePrimary);
  backdrop.position.set(0, 1.38, -0.06);
  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.28, 0.32), mats.laminateSecondary);
  consoleBox.position.set(0, 0.42, 0.08);
  consoleBox.castShadow = true;
  const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.78, 0.04), mats.metalDark);
  tvFrame.position.set(0, 1.32, 0.0);
  const tvPanel = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.73, 0.01), mats.tvScreen);
  tvPanel.position.set(0, 1.32, 0.022);
  const artifact = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 10, 20), mats.brass);
  artifact.position.set(-0.56, 0.69, 0.12);
  tvGroup.add(backdrop, consoleBox, tvFrame, tvPanel, artifact);
  g.add(tvGroup);
  dynamicRefs.livingMediaTV = tvGroup;

  const projGroup = new THREE.Group();
  const housing = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.10, 0.11), mats.metalDark);
  housing.position.set(0, 2.68, 0.02);
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0xf7f7f5,
    emissive: 0x202733,
    emissiveIntensity: 0.35,
    roughness: 0.42
  });
  const screen = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.02, 0.015), screenMat);
  screen.position.set(0, 2.08, 0.02);
  const lowShelf = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.18, 0.26), mats.laminateSecondary);
  lowShelf.position.set(0, 0.36, 0.06);
  projGroup.add(housing, screen, lowShelf);
  g.add(projGroup);
  dynamicRefs.livingMediaProjector = projGroup;
}

function buildConsoleCabinet(g, w, d, h, mats, addFootLight) {
  addFootLight(g, w, d, 0.014);
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.08, d), mats.laminatePrimary);
  body.position.y = h / 2 + 0.02;
  body.castShadow = true;
  const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.03, d + 0.02), mats.counterTop);
  top.position.y = h;
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.18, 12), mats.brass);
  vase.position.set(0, h + 0.10, 0);
  g.add(body, top, vase);
}

function buildJhulaSwing(g, item, mats) {
  const pivot = new THREE.Group();
  pivot.position.set(0, 2.82, 0);

  for (const sz of [-0.58, 0.58]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 2.28, 10), mats.brass);
    rod.position.set(0, -1.14, sz);
    pivot.add(rod);
  }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(item.w, 0.06, item.d), mats.laminateSecondary);
  seat.position.set(0, -2.28, 0);
  seat.castShadow = true;
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(item.w - 0.06, 0.08, item.d - 0.1), mats.cushionAccent);
  cushion.position.set(0, -2.21, 0);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, item.d - 0.08), mats.laminateSecondary);
  back.position.set(-item.w / 2 + 0.04, -2.07, 0);
  pivot.add(seat, cushion, back);
  g.add(pivot);
  return pivot;
}

function buildDiningSet(g, item, mats) {
  const top = new THREE.Mesh(new THREE.BoxGeometry(item.w, 0.045, item.d), mats.counterTop);
  top.position.y = 0.74;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  for (const lx of [-item.w * 0.36, item.w * 0.36]) {
    for (const lz of [-item.d * 0.38, item.d * 0.38]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.72, 10), mats.laminateSecondary);
      leg.position.set(lx, 0.36, lz);
      leg.castShadow = true;
      g.add(leg);
    }
  }
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.07, 16), mats.brass);
  bowl.position.set(0, 0.79, 0);
  g.add(bowl);

  // Warm linear pendant chandelier above dining table
  for (const pz of [-0.36, 0.36]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.92, 6), mats.metalDark);
    cord.position.set(0, 2.42, pz);
    g.add(cord);
  }
  const pendantBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 1.08), mats.brass);
  pendantBar.position.set(0, 1.96, 0);
  const pendantGlow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 1.02), mats.footGlow);
  pendantGlow.position.set(0, 1.93, 0);
  g.add(pendantBar, pendantGlow);

  const chairSpecs = [
    [0.52, -0.35, -Math.PI / 2],
    [0.52, 0.35, -Math.PI / 2],
    [0, -0.82, 0],
    [0, 0.82, Math.PI]
  ];
  for (const [cx, cz, ry] of chairSpecs) {
    const ch = new THREE.Group();
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.42), mats.sofa);
    s.position.y = 0.45;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.05), mats.sofa);
    b.position.set(0, 0.68, -0.19);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.36), mats.laminateSecondary);
    l.position.y = 0.21;
    ch.add(s, b, l);
    ch.position.set(cx, 0, cz);
    ch.rotation.y = ry;
    g.add(ch);
  }
}

function buildCrockeryUnit(g, item, mats, addFootLight) {
  addFootLight(g, item.w, item.d, 0.012);
  const lower = new THREE.Mesh(new THREE.BoxGeometry(item.w, 0.84, item.d), mats.laminatePrimary);
  lower.position.y = 0.46;
  lower.castShadow = true;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(item.w, 1.12, item.d - 0.02), mats.flutedGlass);
  upper.position.y = 1.66;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.02, 1.14, item.d - 0.04), mats.metalDark);
  frame.position.set(0, 1.66, -0.02);
  g.add(lower, frame, upper);
}

function buildKitchenNorth(g, item, mats, addFootLight) {
  addFootLight(g, item.w, item.d, 0.012);
  const base = new THREE.Mesh(new THREE.BoxGeometry(item.w, 0.80, item.d - 0.02), mats.laminatePrimary);
  base.position.y = 0.44;
  base.castShadow = true;
  const top = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.02, 0.04, item.d), mats.counterTop);
  top.position.y = 0.85;
  top.receiveShadow = true;
  g.add(base, top);

  // Fluted glass-profile upper shutters (client line 210) + warm task strip
  const upperCarcass = new THREE.Mesh(new THREE.BoxGeometry(item.w, 0.78, 0.34), mats.laminateSecondary);
  upperCarcass.position.set(0, 2.02, -item.d / 2 + 0.17);
  const shutter = new THREE.Mesh(new THREE.BoxGeometry(item.w - 0.04, 0.74, 0.025), mats.flutedGlass);
  shutter.position.set(0, 2.02, -item.d / 2 + 0.35);
  const underGlow = new THREE.Mesh(new THREE.BoxGeometry(item.w - 0.1, 0.015, 0.03), mats.footGlow);
  underGlow.position.set(0, 1.62, -item.d / 2 + 0.25);

  // Countertop coffee machine & ceramic canister
  const espresso = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.30, 0.28), mats.metalDark);
  espresso.position.set(-0.48, 1.02, -0.05);
  const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 12), mats.ceramic);
  canister.position.set(0.32, 0.95, -0.08);
  g.add(upperCarcass, shutter, underGlow, espresso, canister);
}

function buildKitchenEast(g, item, mats, addFootLight) {
  addFootLight(g, item.w, item.d, 0.012);
  const base = new THREE.Mesh(new THREE.BoxGeometry(item.w - 0.02, 0.80, item.d), mats.laminatePrimary);
  base.position.y = 0.44;
  base.castShadow = true;
  const top = new THREE.Mesh(new THREE.BoxGeometry(item.w, 0.04, item.d), mats.counterTop);
  top.position.y = 0.85;
  top.receiveShadow = true;
  g.add(base, top);

  const sink = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.52), mats.chrome);
  sink.position.set(-0.02, 0.87, -0.78);
  const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.26, 10), mats.chrome);
  faucet.position.set(0.18, 1.0, -0.78);
  const hob = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.025, 0.72), mats.metalDark);
  hob.position.set(-0.02, 0.875, 0.02);
  for (const bz of [-0.18, 0.04, 0.22]) {
    const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.015, 14), mats.brass);
    burner.position.set(-0.02, 0.895, bz);
    g.add(burner);
  }
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.78), mats.metalDark);
  hood.position.set(0.04, 1.68, 0.02);
  const flue = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.15, 0.28), mats.metalDark);
  flue.position.set(0.14, 2.30, 0.02);
  g.add(sink, faucet, hob, hood, flue);
}

function buildKitchenSouth(g, item, mats, addFootLight) {
  addFootLight(g, item.w, item.d, 0.012);
  const base = new THREE.Mesh(new THREE.BoxGeometry(item.w, 0.80, item.d), mats.laminatePrimary);
  base.position.y = 0.44;
  const top = new THREE.Mesh(new THREE.BoxGeometry(item.w, 0.04, item.d), mats.counterTop);
  top.position.y = 0.85;
  g.add(base, top);
}

function buildRefrigerator(g, item, mats) {
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(item.w, item.h, item.d),
    new THREE.MeshStandardMaterial({ color: 0x3b4046, roughness: 0.26, metalness: 0.72 })
  );
  body.position.y = item.h / 2;
  body.castShadow = true;
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.01, item.h - 0.1, 0.02), mats.metalDark);
  seam.position.set(0, item.h / 2, -item.d / 2 - 0.005);
  g.add(body, seam);
}

function buildAppliance(g, item, mats, kind) {
  const body = new THREE.Mesh(new THREE.BoxGeometry(item.w, item.h, item.d), mats.ceramic);
  body.position.y = item.h / 2;
  body.castShadow = true;
  g.add(body);
  if (kind === 'washer') {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 20), mats.metalDark);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(-item.w / 2 - 0.01, 0.44, 0);
    g.add(drum);
  }
}

function buildKingBed(g, item, mats, addFootLight) {
  addFootLight(g, item.w - 0.1, item.d - 0.1, 0.015);
  const frame = new THREE.Mesh(new RoundedBoxGeometry(item.w, 0.30, item.d, 2, 0.02), mats.laminateSecondary);
  frame.position.y = 0.20;
  frame.castShadow = true;
  const mattress = new THREE.Mesh(new RoundedBoxGeometry(item.w - 0.08, 0.22, item.d - 0.08, 3, 0.04), mats.bedLinen);
  mattress.position.y = 0.46;
  mattress.castShadow = true;
  const throwBlanket = new THREE.Mesh(new RoundedBoxGeometry(item.w - 0.05, 0.23, 0.72, 3, 0.03), mats.cushionAccent);
  throwBlanket.position.set(0, 0.465, item.d * 0.25);
  const headboard = new THREE.Mesh(new RoundedBoxGeometry(item.w + 0.08, 1.12, 0.09, 3, 0.025), mats.sofa);
  headboard.position.set(0, 0.56, -item.d / 2 + 0.04);
  headboard.castShadow = true;
  g.add(frame, mattress, throwBlanket, headboard);

  for (const px of [-0.44, 0.44]) {
    const pillow = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.14, 0.42, 3, 0.04), mats.bedLinen);
    pillow.position.set(px, 0.62, -item.d / 2 + 0.34);
    g.add(pillow);
  }
}

function buildNightstand(g, item, mats) {
  const box = new THREE.Mesh(new THREE.BoxGeometry(item.w, item.h, item.d), mats.laminatePrimary);
  box.position.y = item.h / 2;
  box.castShadow = true;
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.14, 12), mats.brass);
  lampBase.position.y = item.h + 0.07;
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.14, 14), mats.footGlow);
  shade.position.y = item.h + 0.18;
  g.add(box, lampBase, shade);
}

function buildWindowSeat(g, item, mats, addFootLight) {
  addFootLight(g, item.w, item.d, 0.015);
  const box = new THREE.Mesh(new THREE.BoxGeometry(item.w, item.h - 0.08, item.d), mats.wardrobe);
  box.position.y = (item.h - 0.08) / 2 + 0.03;
  box.castShadow = true;
  g.add(box);
  for (let i = -1; i <= 1; i++) {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), mats.brass);
    knob.position.set(item.w / 2 + 0.012, 0.24, i * 0.56);
    g.add(knob);
  }
  const cushion = new THREE.Mesh(new RoundedBoxGeometry(item.w - 0.03, 0.09, item.d - 0.02, 3, 0.03), mats.windowCushion);
  cushion.position.y = item.h + 0.03;
  g.add(cushion);

  // 4 layered pillows matching WA0006.jpg
  for (const [pz, offX, mat] of [
    [-0.72, -0.05, mats.cushionAccent],
    [-0.54, 0.06, mats.bedLinen],
    [0.72, -0.05, mats.cushionAccent],
    [0.54, 0.06, mats.bedLinen]
  ]) {
    const pil = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.30, 0.32, 3, 0.03), mat);
    pil.position.set(offX, item.h + 0.22, pz);
    pil.rotation.x = pz < 0 ? 0.2 : -0.2;
    g.add(pil);
  }

  // Overhead loft spanning above window seating with brass knobs (WA0006.jpg)
  const loft = new THREE.Mesh(new THREE.BoxGeometry(item.w, 0.62, item.d), mats.wardrobe);
  loft.position.y = 2.54;
  g.add(loft);
  for (let i = -1; i <= 1; i++) {
    const lKnob = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), mats.brass);
    lKnob.position.set(item.w / 2 + 0.01, 2.30, i * 0.54);
    g.add(lKnob);
  }
}

function buildTallCabinet(g, item, mats, hasOpenNiche) {
  if (!hasOpenNiche) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(item.w, item.h, item.d), mats.wardrobe);
    box.position.y = item.h / 2;
    box.castShadow = true;
    g.add(box);
    return;
  }
  // Storage 01 w/ backlit open display shelves per WA0006.jpg
  const closedPart = new THREE.Mesh(new THREE.BoxGeometry(item.w, item.h, item.d * 0.62), mats.wardrobe);
  closedPart.position.set(0, item.h / 2, -item.d * 0.19);
  closedPart.castShadow = true;
  const nicheBack = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.85, item.d * 0.36), mats.laminatePrimary);
  nicheBack.position.set(-item.w / 2 + 0.03, 1.30, item.d * 0.31);
  const nicheGlow = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.75, item.d * 0.30), mats.footGlow);
  nicheGlow.position.set(-item.w / 2 + 0.05, 1.30, item.d * 0.31);
  const baseBox = new THREE.Mesh(new THREE.BoxGeometry(item.w, 0.42, item.d * 0.38), mats.wardrobe);
  baseBox.position.set(0, 0.21, item.d * 0.31);
  const loftBox = new THREE.Mesh(new THREE.BoxGeometry(item.w, 0.60, item.d * 0.38), mats.wardrobe);
  loftBox.position.set(0, 2.50, item.d * 0.31);
  g.add(closedPart, nicheBack, nicheGlow, baseBox, loftBox);
  for (const sy of [0.82, 1.25, 1.68]) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(item.w - 0.04, 0.025, item.d * 0.36), mats.laminatePrimary);
    shelf.position.set(0, sy, item.d * 0.31);
    g.add(shelf);
  }
  const idol = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.14, 10), mats.brass);
  idol.position.set(0.05, 1.34, item.d * 0.31);
  const books = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.24), mats.cushionAccent);
  books.position.set(0.05, 0.92, item.d * 0.31);
  g.add(idol, books);
}

function buildMasterWardrobe(g, item, mats, addFootLight) {
  addFootLight(g, item.w, item.d, 0.012);
  const body = new THREE.Mesh(new THREE.BoxGeometry(item.w, 2.22, item.d), mats.wardrobe);
  body.position.y = 1.15;
  body.castShadow = true;
  const loft = new THREE.Mesh(new THREE.BoxGeometry(item.w, 0.58, item.d + 1.45), mats.wardrobe);
  loft.position.set(0, 2.56, 0.72);
  g.add(body, loft);

  // Vertical fluted timber accent trim at far edge (WA0003.jpg)
  for (let i = 0; i < 4; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.22, 0.02), mats.laminateSecondary);
    slat.position.set(-item.w / 2 - 0.005, 1.15, -item.d / 2 + 0.04 + i * 0.04);
    g.add(slat);
  }

  for (const hz of [-0.95, -0.78, -0.05, 0.12, 0.72, 0.89]) {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.85, 0.018), mats.brass);
    handle.position.set(-item.w / 2 - 0.015, 1.15, hz);
    g.add(handle);
  }

  // Center illuminated open display niche w/ decor per WA0003.jpg
  const nichePanel = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.38, 0.38), mats.footGlow);
  nichePanel.position.set(-item.w / 2 - 0.005, 1.35, -0.45);
  g.add(nichePanel);
  for (const sy of [0.82, 1.24, 1.66]) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.38), mats.laminatePrimary);
    shelf.position.set(-item.w / 2 - 0.04, sy, -0.45);
    g.add(shelf);
  }
  const buddha = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.16, 10), mats.brass);
  buddha.position.set(-item.w / 2 - 0.06, 1.34, -0.45);
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 10), mats.ceramic);
  vase.position.set(-item.w / 2 - 0.06, 0.90, -0.45);
  g.add(buddha, vase);
}

function buildWorkDesk(g, item, mats, isKids) {
  const topMat = isKids ? mats.kidsWardrobe : mats.laminateSecondary;
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(item.w, 0.038, item.d), topMat);
  deskTop.position.y = item.h;
  deskTop.castShadow = true;
  g.add(deskTop);
  for (const lx of [-item.w / 2 + 0.05, item.w / 2 - 0.05]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, item.h, item.d - 0.06), mats.metalDark);
    leg.position.set(lx, item.h / 2, 0);
    g.add(leg);
  }
  // Sleek laptop on desk
  const laptop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.015, 0.22), mats.chrome);
  laptop.position.set(0, item.h + 0.028, 0);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.20, 0.012), mats.tvScreen);
  screen.position.set(0, item.h + 0.12, -0.10);
  screen.rotation.x = -0.18;
  g.add(laptop, screen);

  const chair = new THREE.Group();
  const cSeat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.07, 0.44), mats.sofa);
  cSeat.position.y = 0.46;
  const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.05), mats.sofa);
  cBack.position.set(0, 0.70, 0.20);
  const cStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.22, 0.42, 10), mats.metalDark);
  cStem.position.y = 0.21;
  chair.add(cSeat, cBack, cStem);
  chair.position.set(0, 0, isKids ? 0.42 : -0.42);
  if (!isKids) chair.rotation.y = Math.PI;
  g.add(chair);

  if (isKids) {
    const glassBoard = new THREE.Mesh(new THREE.BoxGeometry(item.w - 0.1, 0.75, 0.02), mats.whiteGlass);
    glassBoard.position.set(0, 1.38, -item.d / 2 + 0.02);
    g.add(glassBoard);
  }
}

function buildMasterLeakageWallOptions(g, mats, dynamicRefs, isMobile = false) {
  const refSize = isMobile ? 512 : 1024;
  const bronzeGroup = new THREE.Group();
  const backing = new THREE.Mesh(new RoundedBoxGeometry(0.92, 2.08, 0.03, 2, 0.015), mats.laminateSecondary);
  backing.position.set(0, 1.15, 0.02);
  // Real-time planar Reflector tinted warm bronze for realistic room reflections
  const mirror = new Reflector(new THREE.PlaneGeometry(0.84, 1.98), {
    clipBias: 0.003,
    textureWidth: refSize,
    textureHeight: refSize,
    color: 0xb68b67
  });
  mirror.rotation.y = Math.PI;
  mirror.position.set(0, 1.15, 0.002);
  const halo = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.11, 0.012), mats.footGlow);
  halo.position.set(0, 1.15, 0.032);
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.04, 0.22), mats.laminateSecondary);
  ledge.position.set(0, 0.74, -0.09);
  bronzeGroup.add(halo, backing, mirror, ledge);
  g.add(bronzeGroup);
  dynamicRefs.masterWallBronzeMirror = bronzeGroup;

  const photoGroup = new THREE.Group();
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.38, 2.18, 0.035), mats.laminatePrimary);
  panel.position.set(0, 1.20, 0.02);
  photoGroup.add(panel);
  for (let i = -1; i <= 1; i++) {
    const tex = createFamilyPhotoTexture(i + 1);
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.48, 0.025),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 })
    );
    frame.position.set(i * 0.42, 1.42, -0.008);
    const border = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.51, 0.015), mats.brass);
    border.position.set(i * 0.42, 1.42, 0.0);
    photoGroup.add(border, frame);
  }
  g.add(photoGroup);
  dynamicRefs.masterWallPhotoPanel = photoGroup;
}

function buildBathtub(g, item, mats) {
  const apron = new THREE.Mesh(new THREE.BoxGeometry(item.w, item.h, item.d), mats.ceramic);
  apron.position.y = item.h / 2;
  apron.castShadow = true;
  const basin = new THREE.Mesh(
    new THREE.BoxGeometry(item.w - 0.14, 0.08, item.d - 0.14),
    new THREE.MeshStandardMaterial({ color: 0xcbe3ea, roughness: 0.12 })
  );
  basin.position.y = item.h - 0.02;
  const mixer = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.04), mats.chrome);
  mixer.position.set(-item.w / 2 + 0.04, 0.85, 0);
  const glassDiv = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.95, 0.015), mats.flutedGlass);
  glassDiv.position.set(-0.18, 0.98, item.d / 2 + 0.32);
  g.add(apron, basin, mixer, glassDiv);
}

function buildBathVanity(g, item, mats, addFootLight, isMobile = false) {
  addFootLight(g, item.w, item.d, 0.15);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(item.w, 0.56, item.d), mats.laminateSecondary);
  cab.position.y = 0.52;
  cab.castShadow = true;
  const top = new THREE.Mesh(new RoundedBoxGeometry(item.w + 0.02, 0.04, item.d + 0.02, 2, 0.01), mats.counterTop);
  top.position.y = 0.82;
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.12, 16), mats.ceramic);
  basin.position.set(0, 0.88, 0);
  const isHoriz = item.w > item.d;
  const refSize = isMobile ? 256 : 512;
  const mirror = new Reflector(new THREE.PlaneGeometry(isHoriz ? item.w * 0.78 : item.d * 0.78, 0.95), {
    clipBias: 0.003,
    textureWidth: refSize,
    textureHeight: refSize,
    color: 0xd9e4e8
  });
  if (isHoriz) {
    mirror.rotation.y = Math.PI;
    mirror.position.set(0, 1.52, item.d / 2 - 0.025);
  } else {
    mirror.rotation.y = -Math.PI / 2;
    mirror.position.set(item.w / 2 - 0.025, 1.52, 0);
  }
  const mirrorBack = new THREE.Mesh(
    new THREE.BoxGeometry(isHoriz ? item.w * 0.80 : 0.016, 0.97, isHoriz ? 0.016 : item.d * 0.80),
    mats.footGlow
  );
  mirrorBack.position.set(isHoriz ? 0 : item.w / 2 - 0.015, 1.52, isHoriz ? item.d / 2 - 0.015 : 0);
  g.add(cab, top, basin, mirrorBack, mirror);
}

function buildWC(g, mats) {
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.40, 14), mats.ceramic);
  bowl.position.set(0, 0.22, 0.06);
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.18), mats.ceramic);
  tank.position.set(0, 0.58, -0.18);
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 14), mats.ceramic);
  seat.position.set(0, 0.43, 0.06);
  g.add(bowl, tank, seat);
}

function buildBunkBed(g, item, mats, addFootLight) {
  addFootLight(g, item.w - 0.1, item.d - 0.1, 0.015);
  for (const px of [-item.w / 2 + 0.04, item.w / 2 - 0.04]) {
    for (const pz of [-item.d / 2 + 0.04, item.d / 2 - 0.04]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, item.h, 0.06), mats.laminatePrimary);
      post.position.set(px, item.h / 2, pz);
      post.castShadow = true;
      g.add(post);
    }
  }
  for (const by of [0.38, 1.36]) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(item.w - 0.04, 0.08, item.d - 0.04), mats.laminateSecondary);
    deck.position.y = by;
    const mat = new THREE.Mesh(new THREE.BoxGeometry(item.w - 0.12, 0.15, item.d - 0.12), mats.bedLinen);
    mat.position.y = by + 0.11;
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.10, 0.52), mats.cushionAccent);
    pillow.position.set(-item.w / 2 + 0.28, by + 0.22, 0);
    g.add(deck, mat, pillow);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(item.w - 0.45, 0.24, 0.03), mats.laminatePrimary);
  rail.position.set(0.15, 1.68, -item.d / 2 + 0.04);
  const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.42, 0.04), mats.laminateSecondary);
  ladder.position.set(-item.w / 2 + 0.28, 0.82, -item.d / 2 + 0.01);
  g.add(rail, ladder);
}

function buildBookshelf(g, item, mats) {
  const back = new THREE.Mesh(new THREE.BoxGeometry(item.w, item.h, 0.025), mats.kidsWardrobe);
  back.position.set(0, item.h / 2, -item.d / 2 + 0.012);
  g.add(back);
  for (const sx of [-item.w / 2 + 0.02, item.w / 2 - 0.02]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.025, item.h, item.d), mats.laminatePrimary);
    side.position.set(sx, item.h / 2, 0);
    g.add(side);
  }
  for (let i = 0; i < 5; i++) {
    const sy = 0.22 + i * 0.38;
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(item.w, 0.025, item.d), mats.laminatePrimary);
    shelf.position.set(0, sy, 0);
    g.add(shelf);
    if (i > 0 && i < 4) {
      const books = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.18), mats.cushionAccent);
      books.position.set(i % 2 === 0 ? -0.15 : 0.15, sy + 0.12, 0);
      g.add(books);
    }
  }
}

function buildKidsWardrobeWithPiano(g, item, mats, addFootLight) {
  addFootLight(g, item.w, item.d, 0.012);
  const body = new THREE.Mesh(new THREE.BoxGeometry(item.w, 2.20, item.d), mats.kidsWardrobe);
  body.position.y = 1.14;
  body.castShadow = true;
  const glassFront = new THREE.Mesh(new THREE.BoxGeometry(0.015, 2.12, item.d - 0.04), mats.whiteGlass);
  glassFront.position.set(-item.w / 2 - 0.008, 1.14, 0);
  const loft = new THREE.Mesh(new THREE.BoxGeometry(item.w, 0.56, item.d), mats.kidsWardrobe);
  loft.position.y = 2.55;
  g.add(body, glassFront, loft);

  const pianoTray = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 1.15), mats.metalDark);
  pianoTray.position.set(-item.w / 2 - 0.16, 0.72, 0.15);
  const keys = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 1.05), mats.ceramic);
  keys.position.set(-item.w / 2 - 0.19, 0.76, 0.15);
  const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.46, 14), mats.laminatePrimary);
  stool.position.set(-item.w / 2 - 0.48, 0.23, 0.15);
  g.add(pianoTray, keys, stool);
}

function addDecorativeProps(root, mats) {
  // Multi-branch indoor & terrace potted plants with contact shadows (WA0004/WA0010/WA0011 greenery)
  const potGeo = new THREE.CylinderGeometry(0.15, 0.10, 0.28, 14);
  const stemGeo = new THREE.CylinderGeometry(0.012, 0.016, 0.34, 6);
  const leafClusterGeo = new THREE.SphereGeometry(0.14, 10, 8);
  const spots = [
    [2.65, 10.65],
    [2.65, 12.75],
    [0.95, 5.45],
    [0.95, 6.65],
    [9.25, 10.35],
    [6.55, 12.95]
  ];
  for (const [px, pz] of spots) {
    const plant = new THREE.Group();
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), mats.contactShadow);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.012;
    const pot = new THREE.Mesh(potGeo, mats.pot);
    pot.position.y = 0.14;
    pot.castShadow = true;
    plant.add(shadow, pot);

    const branches = [
      [0, 0.46, 0, 1.15, mats.leaf],
      [-0.10, 0.40, 0.08, 0.88, mats.leafLight],
      [0.11, 0.42, -0.07, 0.92, mats.leaf],
      [0.02, 0.56, 0.04, 0.78, mats.leafLight]
    ];
    for (const [bx, by, bz, sc, leafMat] of branches) {
      const stem = new THREE.Mesh(stemGeo, mats.laminateSecondary);
      stem.position.set(bx * 0.5, by - 0.14, bz * 0.5);
      const crown = new THREE.Mesh(leafClusterGeo, leafMat);
      crown.scale.set(sc, sc * 0.85, sc);
      crown.position.set(bx, by, bz);
      crown.castShadow = true;
      plant.add(stem, crown);
    }
    plant.position.set(px, 0, pz);
    root.add(plant);
  }
}

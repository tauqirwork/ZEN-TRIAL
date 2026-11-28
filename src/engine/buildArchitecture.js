import * as THREE from 'three';
import { DECOR_MODEL_IDS } from './assetCatalog.js';
import { instantiateFittedModel } from './modelLoader.js';
import { createOutdoorBackdropTexture, createSkyDomeTexture } from './textures.js';

/**
 * Builds the structural architecture (floors, walls, curved terrace bay,
 * doors, French terrace doors with curtains, windows with Roman blinds,
 * outdoor sky/tree context & ceiling coves) from property-layout.json
 * using the shared reactive material registry.
 */
export function buildArchitecture(layout, materials) {
  const root = new THREE.Group();
  root.name = 'ArchitectureRoot';

  const ceilingGroup = new THREE.Group();
  ceilingGroup.name = 'CeilingGroup';

  const openingMap = new Map(layout.openings.map((o) => [o.id, o]));

  // 1. Structural base plinth & sunlit exterior context deck
  const baseSlab = new THREE.Mesh(
    new THREE.BoxGeometry(13.2, 0.16, 14.8),
    new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.9 })
  );
  baseSlab.position.set(6.2, -0.09, 6.9);
  baseSlab.receiveShadow = true;
  root.add(baseSlab);

  const groundPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshStandardMaterial({ color: 0x3b4440, roughness: 0.96 })
  );
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.set(6.2, -0.22, 6.9);
  root.add(groundPlane);

  // Atmospheric gradient sky dome for realistic window/terrace horizon
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(52, 24, 16),
    new THREE.MeshBasicMaterial({ map: createSkyDomeTexture(), side: THREE.BackSide, fog: false })
  );
  skyDome.position.set(6.2, 1.5, 6.9);
  root.add(skyDome);

  // Subtle daylight backdrop vistas outside west/south windows & terraces (WA0006/WA0010/WA0011)
  const vistaMat = new THREE.MeshBasicMaterial({
    map: createOutdoorBackdropTexture(),
    side: THREE.DoubleSide
  });
  const westVista = new THREE.Mesh(new THREE.PlaneGeometry(24, 9.5), vistaMat);
  westVista.position.set(-4.2, 2.2, 6.8);
  westVista.rotation.y = Math.PI / 2;
  const northVista = new THREE.Mesh(new THREE.PlaneGeometry(22, 9.5), vistaMat);
  northVista.position.set(5.5, 2.2, -4.5);
  const southVista = new THREE.Mesh(new THREE.PlaneGeometry(22, 9.5), vistaMat);
  southVista.position.set(6.5, 2.2, 18.0);
  southVista.rotation.y = Math.PI;
  root.add(westVista, northVista, southVista);

  // 2. Room floor slabs
  for (const room of layout.rooms) {
    const { x1, z1, x2, z2 } = room.bounds;
    const w = x2 - x1;
    const d = z2 - z1;
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;

    const mat = materials.floors[room.floorMaterial] || materials.floors.vitrified_marble;
    const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), mat);
    floor.position.set(cx, room.isOutdoor ? -0.015 : 0.0, cz);
    floor.receiveShadow = true;
    floor.userData = { roomId: room.id };
    root.add(floor);
  }

  // Corridor & alcove floor continuity
  const corridorFloor = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.018, 5.4),
    materials.floors.vitrified_marble
  );
  corridorFloor.position.set(7.6, -0.002, 7.2);
  corridorFloor.receiveShadow = true;
  root.add(corridorFloor);

  // Kids curved terrace floor extension + patterned outdoor tile inlay (WA0010.jpg)
  const arcFloorShape = new THREE.Shape();
  arcFloorShape.absarc(0, 0, 0.62, -Math.PI / 2, Math.PI / 2, false);
  const arcFloorGeo = new THREE.ExtrudeGeometry(arcFloorShape, { depth: 0.02, bevelEnabled: false });
  arcFloorGeo.rotateX(Math.PI / 2);
  arcFloorGeo.rotateY(Math.PI);
  const arcFloor = new THREE.Mesh(arcFloorGeo, materials.floors.terracotta_tile);
  arcFloor.position.set(0.42, 0.005, 6.044);
  arcFloor.receiveShadow = true;
  root.add(arcFloor);

  const kidsTerraceInlay = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.006, 1.35), materials.terraceMat);
  kidsTerraceInlay.position.set(1.25, -0.002, 6.02);
  kidsTerraceInlay.receiveShadow = true;
  root.add(kidsTerraceInlay);

  // Living room recessed sofa bay floor extension
  const nicheFloor = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.02, 0.52),
    materials.floors.vitrified_marble
  );
  nicheFloor.position.set(8.65, 0.0, 13.45);
  nicheFloor.receiveShadow = true;
  root.add(nicheFloor);

  // 3. Walls, Door Hosts, Window Hosts & Parapets
  const wallH = layout.dimensionsSummary.ceilingHeightM;
  for (const wall of layout.walls) {
    const w = wall.x2 - wall.x1;
    const d = wall.z2 - wall.z1;
    const cx = (wall.x1 + wall.x2) / 2;
    const cz = (wall.z1 + wall.z2) / 2;
    const h = wall.height ?? wallH;

    if (wall.type === 'door_host' && wall.openingId) {
      const op = openingMap.get(wall.openingId);
      const doorH = op ? op.height : 2.15;
      const lintelH = Math.max(0.05, h - doorH);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(w, lintelH, d), materials.wall);
      lintel.position.set(cx, doorH + lintelH / 2, cz);
      lintel.castShadow = true;
      lintel.receiveShadow = true;
      root.add(lintel);

      if (op && op.kind !== 'archway') {
        root.add(buildDoorAssembly(wall, op, materials));
      } else if (op && op.kind === 'archway') {
        root.add(buildPortalTrim(wall, doorH, materials.doorFrame));
      }
      continue;
    }

    if (wall.type === 'window_host' && wall.openingId) {
      const op = openingMap.get(wall.openingId);
      const sill = op ? op.sill : 0.9;
      const winH = op ? op.height : 1.25;
      const headY = sill + winH;

      if (sill > 0.02) {
        const sillMesh = new THREE.Mesh(new THREE.BoxGeometry(w, sill, d), materials.wall);
        sillMesh.position.set(cx, sill / 2, cz);
        sillMesh.castShadow = true;
        sillMesh.receiveShadow = true;
        root.add(sillMesh);
      }
      if (h - headY > 0.02) {
        const lintelMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h - headY, d), materials.wall);
        lintelMesh.position.set(cx, headY + (h - headY) / 2, cz);
        lintelMesh.castShadow = true;
        lintelMesh.receiveShadow = true;
        root.add(lintelMesh);
      }
      root.add(buildWindowAssembly(wall, op, materials));
      continue;
    }

    const mat = wall.type === 'parapet' ? materials.parapet : materials.wall;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(cx, h / 2, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);

    // Molded architectural skirting trim & soft wall-floor ambient occlusion strip
    if (wall.type !== 'parapet') {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.018, 0.09, d + 0.018), materials.laminatePrimary);
      skirt.position.set(cx, 0.045, cz);
      skirt.receiveShadow = true;
      root.add(skirt);

      const aoSpan = Math.max(w, d);
      const aoDepth = Math.min(w, d) + 0.36;
      const aoPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(w > d ? aoSpan : aoDepth, w > d ? aoDepth : aoSpan),
        materials.wallAO
      );
      aoPlane.rotation.x = -Math.PI / 2;
      if (d > w) aoPlane.rotation.z = Math.PI / 2;
      aoPlane.position.set(cx, 0.012, cz);
      root.add(aoPlane);
    }

    if (wall.type === 'parapet') {
      const coping = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.03, 0.04, d + 0.03),
        materials.parapetCoping
      );
      coping.position.set(cx, h + 0.02, cz);
      root.add(coping);

      const isHoriz = w > d;
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(isHoriz ? w : 0.03, 0.03, isHoriz ? 0.03 : d),
        materials.metalDark
      );
      rail.position.set(cx, h + 0.18, cz);
      root.add(rail);
      const postCount = Math.max(2, Math.round(Math.max(w, d) / 0.9));
      for (let i = 0; i <= postCount; i++) {
        const t = i / postCount - 0.5;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.16, 0.024), materials.metalDark);
        post.position.set(
          cx + (isHoriz ? t * (w - 0.05) : 0),
          h + 0.1,
          cz + (isHoriz ? 0 : t * (d - 0.05))
        );
        root.add(post);
      }
    }
  }

  // 4. Curved Terrace Parapet Bay (Kids/Guest Terrace)
  for (const cw of layout.curvedWalls || []) {
    const outerR = cw.radiusOuter;
    const innerR = cw.radiusInner;
    const startRad = (cw.startAngleDeg * Math.PI) / 180;
    const endRad = (cw.endAngleDeg * Math.PI) / 180;

    const arcShape = new THREE.Shape();
    arcShape.absarc(0, 0, outerR, startRad, endRad, false);
    arcShape.absarc(0, 0, innerR, endRad, startRad, true);
    arcShape.closePath();

    const geo = new THREE.ExtrudeGeometry(arcShape, {
      depth: cw.height,
      bevelEnabled: false,
      curveSegments: 24
    });
    geo.rotateX(-Math.PI / 2);
    const curvedMesh = new THREE.Mesh(geo, materials.parapet);
    curvedMesh.position.set(cw.centerX, 0, cw.centerZ);
    curvedMesh.castShadow = true;
    curvedMesh.receiveShadow = true;
    root.add(curvedMesh);

    const capGeo = new THREE.ExtrudeGeometry(arcShape, {
      depth: 0.04,
      bevelEnabled: false,
      curveSegments: 24
    });
    capGeo.rotateX(-Math.PI / 2);
    const cap = new THREE.Mesh(capGeo, materials.parapetCoping);
    cap.position.set(cw.centerX, cw.height, cw.centerZ);
    root.add(cap);
  }

  // 5. Wallpaper Feature Wall in Living Room Sofa Niche
  const wallpaperPanel = new THREE.Mesh(
    new THREE.BoxGeometry(2.62, 2.84, 0.015),
    materials.wallpaper
  );
  wallpaperPanel.position.set(8.25, 1.43, 13.668);
  wallpaperPanel.receiveShadow = true;
  root.add(wallpaperPanel);

  // Concealed AC pelmet bulkhead w/ linear slot diffuser above Living Terrace Door (WA0009.jpg solved cleanly)
  const acBulkhead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 1.82), materials.wall);
  acBulkhead.position.set(6.48, 2.66, 11.98);
  acBulkhead.castShadow = true;
  const acGrille = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.06, 1.15), materials.metalDark);
  acGrille.position.set(6.645, 2.62, 11.98);
  root.add(acBulkhead, acGrille);

  // 6. Wall light switches & sockets (realistic residential details)
  addWallSwitchesAndOutlets(root, materials);

  // 7. False Ceiling + Warm Cove Lighting + GLTF Ceiling Fans
  const fanAnchors = buildCeilings(layout, ceilingGroup, materials);
  root.add(ceilingGroup);

  return {
    archGroup: root,
    ceilingGroup,
    fanAnchors
  };
}

function buildPortalTrim(wall, height, frameMat) {
  const g = new THREE.Group();
  const w = wall.x2 - wall.x1;
  const d = wall.z2 - wall.z1;
  const cx = (wall.x1 + wall.x2) / 2;
  const cz = (wall.z1 + wall.z2) / 2;
  const isVertical = d > w;
  const jamb1 = new THREE.Mesh(
    new THREE.BoxGeometry(isVertical ? w + 0.02 : 0.04, height, isVertical ? 0.04 : d + 0.02),
    frameMat
  );
  const jamb2 = jamb1.clone();
  if (isVertical) {
    jamb1.position.set(cx, height / 2, wall.z1 + 0.02);
    jamb2.position.set(cx, height / 2, wall.z2 - 0.02);
  } else {
    jamb1.position.set(wall.x1 + 0.02, height / 2, cz);
    jamb2.position.set(wall.x2 - 0.02, height / 2, cz);
  }
  const head = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.04, d + 0.02), frameMat);
  head.position.set(cx, height - 0.02, cz);
  g.add(jamb1, jamb2, head);
  return g;
}

function buildDoorAssembly(wall, op, materials) {
  const g = new THREE.Group();
  const w = wall.x2 - wall.x1;
  const d = wall.z2 - wall.z1;
  const cx = (wall.x1 + wall.x2) / 2;
  const cz = (wall.z1 + wall.z2) / 2;
  const isVerticalWall = d > w;
  const span = isVerticalWall ? d : w;
  const frameMat = op.style === 'french_double' ? materials.windowFrameWhite : materials.doorFrame;
  g.add(buildPortalTrim(wall, op.height, frameMat));

  if (op.style === 'french_double') {
    const leafW = (span - 0.08) / 2;
    const openRad = ((op.openAngleDeg ?? 35) * Math.PI) / 180;
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      if (isVerticalWall) {
        pivot.position.set(cx, 0, cz + side * (span / 2 - 0.04));
        pivot.rotation.y = side === -1 ? openRad : -openRad;
      } else {
        pivot.position.set(cx + side * (span / 2 - 0.04), 0, cz);
        pivot.rotation.y = side === -1 ? -openRad : openRad;
      }
      const leaf = buildFrenchLeaf(
        leafW,
        op.height - 0.04,
        materials.windowFrameWhite,
        materials.glass,
        materials.brass
      );
      if (isVerticalWall) {
        leaf.rotation.y = Math.PI / 2;
        leaf.position.z = -side * (leafW / 2);
      } else {
        leaf.position.x = -side * (leafW / 2);
      }
      pivot.add(leaf);
      g.add(pivot);
    }

    // Stainless curtain rod + tied-back warm drapes per WA0010.jpg & WA0011.jpg
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, span + 0.24, 10), materials.chrome);
    rod.position.set(cx + (isVerticalWall ? 0.14 : 0), op.height + 0.08, cz + (isVerticalWall ? 0 : 0.14));
    if (isVerticalWall) rod.rotation.x = Math.PI / 2;
    else rod.rotation.z = Math.PI / 2;
    g.add(rod);

    for (const side of [-1, 1]) {
      const curtGeo = createPleatedCurtainGeometry(0.32, op.height + 0.06, 6);
      const curt = new THREE.Mesh(curtGeo, materials.curtain);
      curt.castShadow = true;
      if (isVerticalWall) {
        curt.rotation.y = Math.PI / 2;
        curt.position.set(cx + 0.14, (op.height + 0.06) / 2, cz + side * (span / 2 + 0.02));
      } else {
        curt.position.set(cx + side * (span / 2 + 0.02), (op.height + 0.06) / 2, cz + 0.14);
      }
      g.add(curt);
    }
    return g;
  }

  const leafW = span - 0.08;
  const openRad = ((op.openAngleDeg ?? 68) * Math.PI) / 180;
  const pivot = new THREE.Group();
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, op.height - 0.04, 0.038), materials.doorLaminate);
  leaf.castShadow = true;

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.022, 0.09), materials.brass);
  handle.position.set(leafW * 0.4, 1.0, 0);
  const escutcheon = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.046, 12), materials.brass);
  escutcheon.rotation.x = Math.PI / 2;
  escutcheon.position.set(leafW * 0.43, 1.0, 0);
  leaf.add(handle, escutcheon);
  for (const hy of [0.35, 1.05, 1.75]) {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 8), materials.brass);
    hinge.position.set(-leafW / 2 + 0.005, hy - op.height / 2, 0);
    leaf.add(hinge);
  }

  if (isVerticalWall) {
    const hingeEnd = op.hinge === 'top' ? -1 : 1;
    pivot.position.set(cx, 0, cz + hingeEnd * (span / 2 - 0.04));
    leaf.rotation.y = Math.PI / 2;
    leaf.position.z = -hingeEnd * (leafW / 2);
    const sign = wall.id === 'w_main_entrance' ? -1 : 1;
    pivot.rotation.y = sign * hingeEnd * openRad;
  } else {
    const hingeEnd = op.hinge === 'left' ? -1 : 1;
    pivot.position.set(cx + hingeEnd * (span / 2 - 0.04), 0, cz);
    leaf.position.x = -hingeEnd * (leafW / 2);
    pivot.rotation.y = -hingeEnd * openRad;
  }
  leaf.position.y = (op.height - 0.04) / 2;
  pivot.add(leaf);
  g.add(pivot);
  return g;
}

function buildFrenchLeaf(w, h, frameMat, glassMat, brassMat) {
  const g = new THREE.Group();
  const stile = 0.055;
  const pane = new THREE.Mesh(new THREE.BoxGeometry(w - stile, h - stile, 0.012), glassMat);
  pane.position.y = h / 2;
  g.add(pane);

  const leftStile = new THREE.Mesh(new THREE.BoxGeometry(stile, h, 0.042), frameMat);
  leftStile.position.set(-w / 2 + stile / 2, h / 2, 0);
  const rightStile = leftStile.clone();
  rightStile.position.x = w / 2 - stile / 2;
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(w, stile, 0.042), frameMat);
  topRail.position.set(0, h - stile / 2, 0);
  const botRail = topRail.clone();
  botRail.position.y = stile / 2;
  const midRail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.042), frameMat);
  midRail.position.set(0, h * 0.45, 0);
  g.add(leftStile, rightStile, topRail, botRail, midRail);

  const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.018, h - stile, 0.026), frameMat);
  vBar.position.set(-w * 0.16, h / 2, 0);
  const vBar2 = vBar.clone();
  vBar2.position.x = w * 0.16;
  g.add(vBar, vBar2);

  for (const ry of [0.2, 0.32, 0.62, 0.78]) {
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(w - stile, 0.018, 0.026), frameMat);
    hBar.position.set(0, h * ry, 0);
    g.add(hBar);
  }

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.12, 0.08), brassMat);
  handle.position.set(w * 0.38, 1.05, 0);
  g.add(handle);
  return g;
}

function buildWindowAssembly(wall, op, materials) {
  const g = new THREE.Group();
  const w = wall.x2 - wall.x1;
  const d = wall.z2 - wall.z1;
  const cx = (wall.x1 + wall.x2) / 2;
  const cz = (wall.z1 + wall.z2) / 2;
  const isVertical = d > w;
  const span = isVertical ? d : w;
  const sill = op.sill;
  const h = op.height;
  const cy = sill + h / 2;

  const paneMat = op.frosted ? materials.frostedGlass : materials.glass;
  const pane = new THREE.Mesh(
    new THREE.BoxGeometry(isVertical ? 0.015 : span - 0.08, h - 0.08, isVertical ? span - 0.08 : 0.015),
    paneMat
  );
  pane.position.set(cx, cy, cz);
  g.add(pane);

  const frameDepth = 0.07;
  const topF = new THREE.Mesh(
    new THREE.BoxGeometry(isVertical ? frameDepth : span, 0.04, isVertical ? span : frameDepth),
    materials.metalDark
  );
  topF.position.set(cx, sill + h - 0.02, cz);
  const botF = topF.clone();
  botF.position.y = sill + 0.02;
  const midMullion = new THREE.Mesh(
    new THREE.BoxGeometry(isVertical ? frameDepth : 0.035, h, isVertical ? 0.035 : frameDepth),
    materials.metalDark
  );
  midMullion.position.set(cx, cy, cz);
  g.add(topF, botF, midMullion);

  // Horizontal safety bars + Roman textile blind per WA0006.jpg
  if (op.id === 'w_master_seat') {
    for (let i = 1; i <= 4; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.015, span - 0.08), materials.metalDark);
      bar.position.set(cx - 0.04, sill + (h * i) / 5, cz);
      g.add(bar);
    }
    // Folded Roman blind at top of window bay
    const blind = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, span - 0.06), materials.curtain);
    blind.position.set(cx + 0.06, sill + h - 0.18, cz);
    blind.castShadow = true;
    g.add(blind);
  }
  return g;
}

function buildCeilings(layout, ceilingGroup, materials) {
  const H = layout.dimensionsSummary.ceilingHeightM;
  const fanAnchors = [];
  for (const room of layout.rooms) {
    if (room.isOutdoor) continue;
    const { x1, z1, x2, z2 } = room.bounds;
    const w = x2 - x1;
    const d = z2 - z1;
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;

    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), materials.ceiling);
    slab.position.set(cx, H + 0.03, cz);
    ceilingGroup.add(slab);

    if (['living_room', 'meditation_pooja', 'dining', 'master_bedroom', 'guest_bedroom'].includes(room.id)) {
      const coveW = Math.max(0.6, w - 0.55);
      const coveD = Math.max(0.6, d - 0.55);
      const drop = new THREE.Mesh(new THREE.BoxGeometry(coveW, 0.07, coveD), materials.ceiling);
      drop.position.set(cx, H - 0.035, cz);
      ceilingGroup.add(drop);

      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(coveW + 0.03, 0.018, coveD + 0.03),
        materials.coveEmissive
      );
      strip.position.set(cx, H - 0.006, cz);
      ceilingGroup.add(strip);
    }

    if (['living_room', 'master_bedroom', 'guest_bedroom'].includes(room.id)) {
      const fanSlot = new THREE.Group();
      fanSlot.position.set(cx, H - 0.07, cz);
      ceilingGroup.add(fanSlot);
      fanAnchors.push(fanSlot);
      instantiateFittedModel(DECOR_MODEL_IDS.ceilingFan, {
        targetW: 1.24,
        targetH: 0.44,
        targetD: 1.24,
        hangFromTop: true
      }).then((fanModel) => {
        if (fanModel) fanSlot.add(fanModel);
        else fanSlot.add(buildCeilingFan(materials.brass));
      });
    }

    const potOffsets = w > 2.2 && d > 2.2
      ? [[-w * 0.26, -d * 0.26], [w * 0.26, -d * 0.26], [-w * 0.26, d * 0.26], [w * 0.26, d * 0.26]]
      : [[0, -d * 0.22], [0, d * 0.22]];
    for (const [ox, oz] of potOffsets) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.015, 14), materials.metalDark);
      ring.position.set(cx + ox, H - 0.008, cz + oz);
      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.018, 12), materials.footGlow);
      bulb.position.set(cx + ox, H - 0.011, cz + oz);
      ceilingGroup.add(ring, bulb);
    }
  }

  const corrSlab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 5.4), materials.ceiling);
  corrSlab.position.set(7.6, H + 0.03, 7.2);
  ceilingGroup.add(corrSlab);

  for (let i = 0; i < 4; i++) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 0.08), materials.doorLaminate);
    beam.position.set(4.15, H - 0.05, 10.6 + i * 0.72);
    beam.castShadow = true;
    ceilingGroup.add(beam);
  }
  return fanAnchors;
}

function addWallSwitchesAndOutlets(root, materials) {
  // Modular switch plates beside doorways & bedsides
  const placements = [
    [11.83, 1.22, 12.28, -Math.PI / 2, 3], // Main entrance switchboard
    [6.345, 1.22, 11.02, Math.PI / 2, 3],  // Living terrace switchboard
    [9.08, 1.22, 7.36, Math.PI / 2, 2],    // Kitchen entry switchboard
    [6.18, 1.22, 4.435, Math.PI, 3],       // Master bedroom door switch
    [3.92, 0.65, 0.188, 0, 2],             // Master bedside left socket/switch
    [6.28, 0.65, 0.188, 0, 2],             // Master bedside right socket/switch
    [6.14, 1.22, 6.55, -Math.PI / 2, 2],   // Kids bedroom door switch
    [7.405, 1.22, 3.16, Math.PI / 2, 2]    // Master bath switch
  ];
  for (const [x, y, z, ry, gang] of placements) {
    const plate = new THREE.Group();
    const w = 0.04 + gang * 0.026;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.085, 0.012), materials.switchPlate);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.008, 0.093, 0.006), materials.brass);
    trim.position.z = -0.004;
    plate.add(trim, base);
    for (let i = 0; i < gang; i++) {
      const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.036, 0.008), materials.switchPlate);
      rocker.position.set(-w / 2 + 0.026 + i * 0.026, 0, 0.006);
      rocker.rotation.x = 0.08;
      plate.add(rocker);
    }
    plate.position.set(x, y, z);
    plate.rotation.y = ry;
    root.add(plate);
  }
}

function buildCeilingFan(brassMat) {
  const g = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 10), brassMat);
  rod.position.y = -0.12;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 14), brassMat);
  hub.position.y = -0.25;
  g.add(rod, hub);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.01, 0.11), brassMat);
    const ang = (i * Math.PI * 2) / 3;
    blade.position.set(Math.cos(ang) * 0.34, -0.25, Math.sin(ang) * 0.34);
    blade.rotation.y = -ang;
    g.add(blade);
  }
  return g;
}

function createPleatedCurtainGeometry(width, height, pleats = 6) {
  const geo = new THREE.PlaneGeometry(width, height, pleats * 6, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = (x + width / 2) / width;
    const ny = (y + height / 2) / height; // 0 bottom, 1 top
    const pinch = 0.72 + 0.28 * Math.abs(ny - 0.42);
    const zWave = Math.sin(t * Math.PI * pleats * 2) * 0.042 * (1.2 - ny * 0.35);
    pos.setX(i, x * pinch);
    pos.setZ(i, zWave);
  }
  geo.computeVertexNormals();
  return geo;
}

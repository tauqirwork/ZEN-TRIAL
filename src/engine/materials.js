import * as THREE from 'three';
import {
  createContactShadowTexture,
  createFabricBumpMap,
  createFlutedGlassBumpMap,
  createRugTexture,
  createWallAOStripTexture,
  createWallpaperTexture
} from './textures.js';

const pbrLoader = new THREE.TextureLoader();

function loadPbrSet(id, repeatX = 2, repeatY = 2) {
  const base = `/textures/${id}`;
  const prep = (file, isColor) => {
    const tex = pbrLoader.load(`${base}/${file}`);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 4;
    return tex;
  };
  return {
    map: prep('diff.jpg', true),
    normalMap: prep('nor_gl.jpg', false),
    armMap: prep('arm.jpg', false) // R=AO, G=Roughness, B=Metalness
  };
}

/**
 * Shared reactive PBR Material Registry backed by real scanned 1K Poly Haven PBR maps.
 */
export function createMaterialRegistry(theme) {
  const fabricBump = createFabricBumpMap();
  const flutedBump = createFlutedGlassBumpMap();

  const plasterSet = loadPbrSet('beige_wall_001', 3, 2);
  const walnutSet = loadPbrSet('american_walnut_veneer', 1.5, 1.5);
  const ashSet = loadPbrSet('ash_veneer', 3, 3);
  const marbleSet = loadPbrSet('marble_01', 3, 3);
  const terracottaSet = loadPbrSet('terracotta_floor_tiles', 3, 3);
  const patternedTerracottaSet = loadPbrSet('patterned_terracotta_tiling', 2, 2);
  const tileSet = loadPbrSet('brown_floor_tiles', 2.5, 2.5);

  const mats = {
    wall: new THREE.MeshStandardMaterial({
      color: theme.wallColor,
      map: plasterSet.map,
      normalMap: plasterSet.normalMap,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughnessMap: plasterSet.armMap,
      aoMap: plasterSet.armMap,
      aoMapIntensity: 0.35,
      roughness: theme.wallRoughness,
      metalness: 0.02
    }),
    parapet: new THREE.MeshStandardMaterial({
      color: 0xe6dfd6,
      map: plasterSet.map,
      normalMap: plasterSet.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.88
    }),
    parapetCoping: new THREE.MeshStandardMaterial({
      color: 0x5d5750,
      roughness: 0.52,
      metalness: 0.14
    }),
    ceiling: new THREE.MeshStandardMaterial({
      color: theme.ceilingColor,
      roughness: 0.92
    }),
    coveEmissive: new THREE.MeshStandardMaterial({
      color: 0xffe6bf,
      emissive: 0xffc472,
      emissiveIntensity: 1.65,
      roughness: 0.3
    }),
    footGlow: new THREE.MeshStandardMaterial({
      color: 0xffdeb0,
      emissive: 0xffb662,
      emissiveIntensity: 1.9,
      roughness: 0.3
    }),
    flameGlow: new THREE.MeshStandardMaterial({
      color: 0xfff0cc,
      emissive: 0xffa840,
      emissiveIntensity: 3.4,
      roughness: 0.2
    }),
    contactShadow: new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      opacity: 0.44,
      depthWrite: false
    }),
    wallAO: new THREE.MeshBasicMaterial({
      map: createWallAOStripTexture(),
      transparent: true,
      opacity: 0.24,
      depthWrite: false
    }),
    metalDark: new THREE.MeshStandardMaterial({
      color: 0x26282c,
      roughness: 0.28,
      metalness: 0.84,
      envMapIntensity: 1.25
    }),
    windowFrameWhite: new THREE.MeshStandardMaterial({
      color: 0xf4f1eb,
      roughness: 0.26,
      metalness: 0.1
    }),
    doorLaminate: new THREE.MeshStandardMaterial({
      color: theme.doorLaminate,
      map: walnutSet.map,
      normalMap: walnutSet.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: walnutSet.armMap,
      roughness: 0.44,
      metalness: 0.04
    }),
    doorFrame: new THREE.MeshStandardMaterial({
      color: 0x241d19,
      roughness: 0.42
    }),
    brass: new THREE.MeshStandardMaterial({
      color: theme.brassColor,
      roughness: 0.18,
      metalness: 0.92,
      envMapIntensity: 1.55
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: 0xe6eaee,
      roughness: 0.11,
      metalness: 0.96,
      envMapIntensity: 1.6
    }),
    switchPlate: new THREE.MeshStandardMaterial({
      color: 0xf5f2eb,
      roughness: 0.28,
      metalness: 0.15
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xdff0f5,
      transparent: true,
      opacity: 0.25,
      roughness: 0.04,
      metalness: 0.05,
      reflectivity: 0.96,
      clearcoat: 1.0,
      envMapIntensity: 1.6
    }),
    frostedGlass: new THREE.MeshPhysicalMaterial({
      color: 0xeaf2f5,
      transparent: true,
      opacity: 0.62,
      roughness: 0.62
    }),
    flutedGlass: new THREE.MeshPhysicalMaterial({
      color: 0xd2dada,
      transparent: true,
      opacity: 0.54,
      roughness: 0.22,
      metalness: 0.08,
      bumpMap: flutedBump,
      bumpScale: 0.016,
      clearcoat: 0.92,
      envMapIntensity: 1.45
    }),
    whiteGlass: new THREE.MeshPhysicalMaterial({
      color: 0xf8fbfc,
      roughness: 0.06,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.35
    }),
    wallpaper: new THREE.MeshStandardMaterial({
      map: createWallpaperTexture(theme.wallpaperBg, theme.wallpaperAccent),
      bumpMap: fabricBump,
      bumpScale: 0.005,
      roughness: 0.84
    }),
    laminatePrimary: new THREE.MeshStandardMaterial({
      color: theme.laminatePrimary,
      roughness: 0.38,
      metalness: 0.04
    }),
    laminateSecondary: new THREE.MeshStandardMaterial({
      color: theme.laminateSecondary,
      map: walnutSet.map,
      normalMap: walnutSet.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: walnutSet.armMap,
      roughness: 0.46,
      metalness: 0.04
    }),
    wardrobe: new THREE.MeshStandardMaterial({
      color: theme.wardrobeColor,
      roughness: 0.32,
      metalness: 0.05
    }),
    kidsWardrobe: new THREE.MeshStandardMaterial({
      color: theme.kidsWardrobeColor,
      roughness: 0.22,
      metalness: 0.05
    }),
    counterTop: new THREE.MeshPhysicalMaterial({
      color: theme.counterTopColor,
      map: marbleSet.map,
      normalMap: marbleSet.normalMap,
      normalScale: new THREE.Vector2(0.25, 0.25),
      roughnessMap: marbleSet.armMap,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.72,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.35
    }),
    sofa: new THREE.MeshPhysicalMaterial({
      color: theme.sofaColor,
      bumpMap: fabricBump,
      bumpScale: 0.009,
      roughness: 0.88,
      sheen: 0.72,
      sheenRoughness: 0.68,
      sheenColor: new THREE.Color(theme.sofaSheen)
    }),
    cushionAccent: new THREE.MeshPhysicalMaterial({
      color: theme.cushionAccent,
      bumpMap: fabricBump,
      bumpScale: 0.009,
      roughness: 0.84,
      sheen: 0.6,
      sheenRoughness: 0.68
    }),
    windowCushion: new THREE.MeshPhysicalMaterial({
      color: theme.windowSeatCushion,
      bumpMap: fabricBump,
      bumpScale: 0.009,
      roughness: 0.84,
      sheen: 0.65,
      sheenRoughness: 0.66
    }),
    curtain: new THREE.MeshPhysicalMaterial({
      color: theme.curtainColor,
      bumpMap: fabricBump,
      bumpScale: 0.006,
      roughness: 0.84,
      sheen: 0.58,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide
    }),
    bedLinen: new THREE.MeshPhysicalMaterial({
      color: 0xf6f2ec,
      bumpMap: fabricBump,
      bumpScale: 0.005,
      roughness: 0.8,
      sheen: 0.42
    }),
    ceramic: new THREE.MeshPhysicalMaterial({
      color: 0xf8f8f6,
      roughness: 0.12,
      clearcoat: 0.88,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.25
    }),
    tvScreen: new THREE.MeshStandardMaterial({
      color: 0x101318,
      emissive: 0x263a52,
      emissiveIntensity: 0.65,
      roughness: 0.08,
      metalness: 0.3,
      envMapIntensity: 1.4
    }),
    rug: new THREE.MeshStandardMaterial({
      map: createRugTexture(theme.rugBg, theme.rugAccent),
      bumpMap: fabricBump,
      bumpScale: 0.01,
      roughness: 0.94
    }),
    terraceMat: new THREE.MeshStandardMaterial({
      map: patternedTerracottaSet.map,
      normalMap: patternedTerracottaSet.normalMap,
      roughnessMap: patternedTerracottaSet.armMap,
      roughness: 0.78
    }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x3e6f3d, roughness: 0.62 }),
    leafLight: new THREE.MeshStandardMaterial({ color: 0x5c8f4b, roughness: 0.58 }),
    pot: new THREE.MeshStandardMaterial({ color: 0xb76f4c, roughness: 0.72 }),
    floors: {
      vitrified_marble: new THREE.MeshPhysicalMaterial({
        color: theme.vitrifiedTileTint,
        map: marbleSet.map,
        normalMap: marbleSet.normalMap,
        normalScale: new THREE.Vector2(0.22, 0.22),
        roughnessMap: marbleSet.armMap,
        aoMap: marbleSet.armMap,
        aoMapIntensity: 0.3,
        roughness: 0.16,
        metalness: 0.04,
        clearcoat: 0.78,
        clearcoatRoughness: 0.12,
        envMapIntensity: 1.4
      }),
      warm_wood: new THREE.MeshStandardMaterial({
        color: theme.woodFloorTint,
        map: ashSet.map,
        normalMap: ashSet.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: ashSet.armMap,
        aoMap: ashSet.armMap,
        aoMapIntensity: 0.35,
        roughness: 0.42,
        metalness: 0.03,
        envMapIntensity: 0.85
      }),
      terracotta_tile: new THREE.MeshStandardMaterial({
        color: theme.terraceTileTint,
        map: terracottaSet.map,
        normalMap: terracottaSet.normalMap,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughnessMap: terracottaSet.armMap,
        roughness: 0.76,
        metalness: 0.02
      }),
      bath_tile: new THREE.MeshStandardMaterial({
        color: theme.bathTileTint,
        map: tileSet.map,
        normalMap: tileSet.normalMap,
        normalScale: new THREE.Vector2(0.4, 0.4),
        roughnessMap: tileSet.armMap,
        roughness: 0.28,
        metalness: 0.04,
        envMapIntensity: 0.95
      }),
      kitchen_tile: new THREE.MeshStandardMaterial({
        color: theme.kitchenTileTint,
        map: tileSet.map,
        normalMap: tileSet.normalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughnessMap: tileSet.armMap,
        roughness: 0.26,
        metalness: 0.04,
        envMapIntensity: 1.0
      })
    }
  };

  return mats;
}

export function applyThemeToMaterials(mats, theme) {
  mats.wall.color.setHex(theme.wallColor);
  mats.wall.roughness = theme.wallRoughness;
  mats.ceiling.color.setHex(theme.ceilingColor);
  mats.brass.color.setHex(theme.brassColor);
  mats.laminatePrimary.color.setHex(theme.laminatePrimary);
  mats.laminateSecondary.color.setHex(theme.laminateSecondary);
  mats.doorLaminate.color.setHex(theme.doorLaminate);
  mats.wardrobe.color.setHex(theme.wardrobeColor);
  mats.kidsWardrobe.color.setHex(theme.kidsWardrobeColor);
  mats.counterTop.color.setHex(theme.counterTopColor);
  mats.sofa.color.setHex(theme.sofaColor);
  mats.sofa.sheenColor.setHex(theme.sofaSheen);
  mats.cushionAccent.color.setHex(theme.cushionAccent);
  mats.windowCushion.color.setHex(theme.windowSeatCushion);
  mats.curtain.color.setHex(theme.curtainColor);

  mats.floors.warm_wood.color.setHex(theme.woodFloorTint);
  mats.floors.vitrified_marble.color.setHex(theme.vitrifiedTileTint);
  mats.floors.terracotta_tile.color.setHex(theme.terraceTileTint);
  mats.floors.bath_tile.color.setHex(theme.bathTileTint);
  mats.floors.kitchen_tile.color.setHex(theme.kitchenTileTint);

  mats.wallpaper.map = createWallpaperTexture(theme.wallpaperBg, theme.wallpaperAccent);
  mats.wallpaper.needsUpdate = true;

  mats.rug.map = createRugTexture(theme.rugBg, theme.rugAccent);
  mats.rug.needsUpdate = true;
}

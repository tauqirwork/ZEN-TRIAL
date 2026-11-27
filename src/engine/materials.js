import * as THREE from 'three';
import {
  createFabricBumpMap,
  createFlutedGlassBumpMap,
  createRugTexture,
  createTerracePatternMatTexture,
  createTileTextures,
  createWallpaperTexture,
  createWoodTextures
} from './textures.js';

/**
 * Shared reactive PBR Material Registry.
 * Allows instant theme switching across the entire 3D scene without rebuilding geometry or reloading.
 */
export function createMaterialRegistry(theme) {
  const fabricBump = createFabricBumpMap();
  const flutedBump = createFlutedGlassBumpMap();

  const woodFloor = createWoodTextures(theme.woodFloorTint, 3, 3);
  const woodDark = createWoodTextures(theme.laminateSecondary, 1, 1);
  const doorWood = createWoodTextures(theme.doorLaminate, 1, 2);
  const vitrified = createTileTextures(theme.vitrifiedTileTint, 3, 0.1, false, 3, 3);
  const terracotta = createTileTextures(theme.terraceTileTint, 5, 0.22, true, 3, 3);
  const bathTile = createTileTextures(theme.bathTileTint, 4, 0.16, false, 2, 2);
  const kitchenTile = createTileTextures(theme.kitchenTileTint, 4, 0.14, false, 3, 3);

  const mats = {
    wall: new THREE.MeshStandardMaterial({
      color: theme.wallColor,
      roughness: theme.wallRoughness,
      metalness: 0.02
    }),
    parapet: new THREE.MeshStandardMaterial({
      color: 0xe6dfd6,
      roughness: 0.88
    }),
    parapetCoping: new THREE.MeshStandardMaterial({
      color: 0x5d5750,
      roughness: 0.55,
      metalness: 0.12
    }),
    ceiling: new THREE.MeshStandardMaterial({
      color: theme.ceilingColor,
      roughness: 0.92
    }),
    coveEmissive: new THREE.MeshStandardMaterial({
      color: 0xffe6bf,
      emissive: 0xffc67a,
      emissiveIntensity: 1.35,
      roughness: 0.3
    }),
    footGlow: new THREE.MeshStandardMaterial({
      color: 0xffdeb0,
      emissive: 0xffb866,
      emissiveIntensity: 1.6,
      roughness: 0.3
    }),
    metalDark: new THREE.MeshStandardMaterial({
      color: 0x26282c,
      roughness: 0.34,
      metalness: 0.78
    }),
    windowFrameWhite: new THREE.MeshStandardMaterial({
      color: 0xf4f1eb,
      roughness: 0.32,
      metalness: 0.1
    }),
    doorLaminate: new THREE.MeshStandardMaterial({
      map: doorWood.map,
      roughnessMap: doorWood.roughnessMap,
      roughness: 0.5,
      metalness: 0.04
    }),
    doorFrame: new THREE.MeshStandardMaterial({
      color: 0x241d19,
      roughness: 0.48
    }),
    brass: new THREE.MeshStandardMaterial({
      color: theme.brassColor,
      roughness: 0.22,
      metalness: 0.9,
      envMapIntensity: 1.25
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: 0xe0e4e8,
      roughness: 0.14,
      metalness: 0.94,
      envMapIntensity: 1.35
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xdff0f5,
      transparent: true,
      opacity: 0.28,
      roughness: 0.05,
      metalness: 0.05,
      reflectivity: 0.95,
      clearcoat: 1.0,
      envMapIntensity: 1.4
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
      opacity: 0.56,
      roughness: 0.26,
      metalness: 0.08,
      bumpMap: flutedBump,
      bumpScale: 0.015,
      clearcoat: 0.85,
      envMapIntensity: 1.3
    }),
    whiteGlass: new THREE.MeshPhysicalMaterial({
      color: 0xf8fbfc,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.15
    }),
    wallpaper: new THREE.MeshStandardMaterial({
      map: createWallpaperTexture(theme.wallpaperBg, theme.wallpaperAccent),
      bumpMap: fabricBump,
      bumpScale: 0.004,
      roughness: 0.84
    }),
    laminatePrimary: new THREE.MeshStandardMaterial({
      color: theme.laminatePrimary,
      roughness: 0.46,
      metalness: 0.04
    }),
    laminateSecondary: new THREE.MeshStandardMaterial({
      map: woodDark.map,
      roughnessMap: woodDark.roughnessMap,
      roughness: 0.5,
      metalness: 0.04
    }),
    wardrobe: new THREE.MeshStandardMaterial({
      color: theme.wardrobeColor,
      roughness: 0.36,
      metalness: 0.05
    }),
    kidsWardrobe: new THREE.MeshStandardMaterial({
      color: theme.kidsWardrobeColor,
      roughness: 0.24,
      metalness: 0.05
    }),
    counterTop: new THREE.MeshPhysicalMaterial({
      color: theme.counterTopColor,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.45,
      clearcoatRoughness: 0.2
    }),
    sofa: new THREE.MeshPhysicalMaterial({
      color: theme.sofaColor,
      bumpMap: fabricBump,
      bumpScale: 0.008,
      roughness: 0.88,
      sheen: 0.65,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color(theme.sofaSheen)
    }),
    cushionAccent: new THREE.MeshPhysicalMaterial({
      color: theme.cushionAccent,
      bumpMap: fabricBump,
      bumpScale: 0.008,
      roughness: 0.84,
      sheen: 0.55,
      sheenRoughness: 0.7
    }),
    windowCushion: new THREE.MeshPhysicalMaterial({
      color: theme.windowSeatCushion,
      bumpMap: fabricBump,
      bumpScale: 0.008,
      roughness: 0.84,
      sheen: 0.6,
      sheenRoughness: 0.68
    }),
    curtain: new THREE.MeshPhysicalMaterial({
      color: theme.curtainColor,
      bumpMap: fabricBump,
      bumpScale: 0.006,
      roughness: 0.86,
      sheen: 0.5,
      side: THREE.DoubleSide
    }),
    bedLinen: new THREE.MeshPhysicalMaterial({
      color: 0xf6f2ec,
      bumpMap: fabricBump,
      bumpScale: 0.004,
      roughness: 0.82,
      sheen: 0.35
    }),
    ceramic: new THREE.MeshPhysicalMaterial({
      color: 0xf8f8f6,
      roughness: 0.14,
      clearcoat: 0.75,
      clearcoatRoughness: 0.1
    }),
    bronzeMirror: new THREE.MeshStandardMaterial({
      color: 0x9b724f,
      roughness: 0.04,
      metalness: 0.96,
      envMapIntensity: 1.75
    }),
    clearMirror: new THREE.MeshStandardMaterial({
      color: 0xe6edf0,
      roughness: 0.03,
      metalness: 0.97,
      envMapIntensity: 1.8
    }),
    tvScreen: new THREE.MeshStandardMaterial({
      color: 0x101318,
      emissive: 0x223348,
      emissiveIntensity: 0.58,
      roughness: 0.12,
      metalness: 0.25
    }),
    rug: new THREE.MeshStandardMaterial({
      map: createRugTexture(theme.rugBg, theme.rugAccent),
      bumpMap: fabricBump,
      bumpScale: 0.008,
      roughness: 0.94
    }),
    terraceMat: new THREE.MeshStandardMaterial({
      map: createTerracePatternMatTexture(),
      roughness: 0.78
    }),
    leaf: new THREE.MeshStandardMaterial({
      color: 0x416e40,
      roughness: 0.68
    }),
    pot: new THREE.MeshStandardMaterial({
      color: 0xb76f4c,
      roughness: 0.74
    }),
    floors: {
      vitrified_marble: new THREE.MeshPhysicalMaterial({
        map: vitrified.map,
        roughnessMap: vitrified.roughnessMap,
        roughness: 0.24,
        metalness: 0.03,
        clearcoat: 0.45,
        clearcoatRoughness: 0.18,
        envMapIntensity: 0.95
      }),
      warm_wood: new THREE.MeshStandardMaterial({
        map: woodFloor.map,
        roughnessMap: woodFloor.roughnessMap,
        roughness: 0.44,
        metalness: 0.03,
        envMapIntensity: 0.65
      }),
      terracotta_tile: new THREE.MeshStandardMaterial({
        map: terracotta.map,
        roughnessMap: terracotta.roughnessMap,
        roughness: 0.76,
        metalness: 0.02
      }),
      bath_tile: new THREE.MeshStandardMaterial({
        map: bathTile.map,
        roughnessMap: bathTile.roughnessMap,
        roughness: 0.34,
        metalness: 0.04
      }),
      kitchen_tile: new THREE.MeshStandardMaterial({
        map: kitchenTile.map,
        roughnessMap: kitchenTile.roughnessMap,
        roughness: 0.32,
        metalness: 0.04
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
  mats.wardrobe.color.setHex(theme.wardrobeColor);
  mats.kidsWardrobe.color.setHex(theme.kidsWardrobeColor);
  mats.counterTop.color.setHex(theme.counterTopColor);
  mats.sofa.color.setHex(theme.sofaColor);
  mats.sofa.sheenColor.setHex(theme.sofaSheen);
  mats.cushionAccent.color.setHex(theme.cushionAccent);
  mats.windowCushion.color.setHex(theme.windowSeatCushion);
  mats.curtain.color.setHex(theme.curtainColor);

  const woodFloor = createWoodTextures(theme.woodFloorTint, 3, 3);
  mats.floors.warm_wood.map = woodFloor.map;
  mats.floors.warm_wood.roughnessMap = woodFloor.roughnessMap;
  mats.floors.warm_wood.needsUpdate = true;

  const woodDark = createWoodTextures(theme.laminateSecondary, 1, 1);
  mats.laminateSecondary.map = woodDark.map;
  mats.laminateSecondary.roughnessMap = woodDark.roughnessMap;
  mats.laminateSecondary.needsUpdate = true;

  const doorWood = createWoodTextures(theme.doorLaminate, 1, 2);
  mats.doorLaminate.map = doorWood.map;
  mats.doorLaminate.roughnessMap = doorWood.roughnessMap;
  mats.doorLaminate.needsUpdate = true;

  const vitrified = createTileTextures(theme.vitrifiedTileTint, 3, 0.1, false, 3, 3);
  mats.floors.vitrified_marble.map = vitrified.map;
  mats.floors.vitrified_marble.roughnessMap = vitrified.roughnessMap;
  mats.floors.vitrified_marble.needsUpdate = true;

  const terracotta = createTileTextures(theme.terraceTileTint, 5, 0.22, true, 3, 3);
  mats.floors.terracotta_tile.map = terracotta.map;
  mats.floors.terracotta_tile.roughnessMap = terracotta.roughnessMap;
  mats.floors.terracotta_tile.needsUpdate = true;

  const bathTile = createTileTextures(theme.bathTileTint, 4, 0.16, false, 2, 2);
  mats.floors.bath_tile.map = bathTile.map;
  mats.floors.bath_tile.roughnessMap = bathTile.roughnessMap;
  mats.floors.bath_tile.needsUpdate = true;

  const kitchenTile = createTileTextures(theme.kitchenTileTint, 4, 0.14, false, 3, 3);
  mats.floors.kitchen_tile.map = kitchenTile.map;
  mats.floors.kitchen_tile.roughnessMap = kitchenTile.roughnessMap;
  mats.floors.kitchen_tile.needsUpdate = true;

  mats.wallpaper.map = createWallpaperTexture(theme.wallpaperBg, theme.wallpaperAccent);
  mats.wallpaper.needsUpdate = true;

  mats.rug.map = createRugTexture(theme.rugBg, theme.rugAccent);
  mats.rug.needsUpdate = true;
}

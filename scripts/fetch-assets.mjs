import fs from 'node:fs';
import path from 'node:path';

const MODELS_DIR = path.resolve('public/models');
const TEXTURES_DIR = path.resolve('public/textures');
const HDRI_DIR = path.resolve('public/hdri');

const MODEL_IDS = [
  'Sofa_01',
  'mid_century_lounge_chair',
  'coffee_table_round_01',
  'dining_table',
  'dining_chair_02',
  'modern_wooden_cabinet',
  'ClassicNightstand_01',
  'GreenChair_01',
  'classic_laptop',
  'desk_lamp_arm_01',
  'brass_diya_lantern',
  'brass_vase_01',
  'ceramic_vase_01',
  'decorative_book_set_01',
  'wooden_bowl_01',
  'vintage_electric_kettle',
  'potted_plant_01',
  'potted_plant_02',
  'potted_plant_04',
  'calathea_orbifolia_01',
  'ceiling_fan',
  'throw_pillows_01'
];

const TEXTURE_IDS = [
  'american_walnut_veneer',
  'ash_veneer',
  'marble_01',
  'beige_wall_001',
  'terracotta_floor_tiles',
  'patterned_terracotta_tiling',
  'brown_floor_tiles'
];

const HDRI_IDS = [
  'brown_photostudio_02'
];

async function downloadFile(url, destPath) {
  if (fs.existsSync(destPath) && fs.statSync(destPath).size > 0) return;
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(destPath, buf);
}

async function fetchModel(id) {
  const outDir = path.join(MODELS_DIR, id);
  const gltfPath = path.join(outDir, `${id}.gltf`);
  if (fs.existsSync(gltfPath)) {
    console.log(`  [skip] model ${id}`);
    return;
  }
  const files = await (await fetch(`https://api.polyhaven.com/files/${id}`)).json();
  const gltfMeta = files?.gltf?.['1k']?.gltf || files?.gltf?.['2k']?.gltf;
  if (!gltfMeta?.url) {
    console.warn(`  [warn] no gltf for ${id}, skipping`);
    return;
  }

  await downloadFile(gltfMeta.url, gltfPath);
  const includes = gltfMeta.include || {};
  await Promise.all(
    Object.entries(includes).map(([rel, info]) =>
      downloadFile(info.url, path.join(outDir, rel))
    )
  );
  console.log(`  [ok] model ${id} (${Object.keys(includes).length + 1} files)`);
}

async function fetchTexture(id) {
  const outDir = path.join(TEXTURES_DIR, id);
  if (fs.existsSync(path.join(outDir, 'diff.jpg'))) {
    console.log(`  [skip] texture ${id}`);
    return;
  }
  const files = await (await fetch(`https://api.polyhaven.com/files/${id}`)).json();
  const mapTypes = {
    Diffuse: 'diff',
    col_01: 'diff',
    nor_gl: 'nor_gl',
    arm: 'arm'
  };
  const tasks = [];
  const seenOut = new Set();
  for (const [phKey, outName] of Object.entries(mapTypes)) {
    if (seenOut.has(outName)) continue;
    const entry = files?.[phKey]?.['1k']?.jpg || files?.[phKey]?.['1k']?.png;
    if (entry?.url) {
      seenOut.add(outName);
      const ext = entry.url.endsWith('.png') ? 'png' : 'jpg';
      tasks.push(downloadFile(entry.url, path.join(outDir, `${outName}.${ext}`)));
    }
  }
  await Promise.all(tasks);
  console.log(`  [ok] texture ${id} (${tasks.length} maps)`);
}

async function fetchHdri(id) {
  const outPath = path.join(HDRI_DIR, `${id}_1k.hdr`);
  if (fs.existsSync(outPath)) {
    console.log(`  [skip] hdri ${id}`);
    return;
  }
  const files = await (await fetch(`https://api.polyhaven.com/files/${id}`)).json();
  const url = files?.hdri?.['1k']?.hdr?.url;
  if (!url) throw new Error(`No 1k hdr for ${id}`);
  await downloadFile(url, outPath);
  console.log(`  [ok] hdri ${id}`);
}

async function main() {
  console.log('Fetching CC0 3D models from Poly Haven...');
  for (const id of MODEL_IDS) {
    await fetchModel(id);
  }
  console.log('Fetching CC0 1K PBR surface textures...');
  for (const id of TEXTURE_IDS) {
    await fetchTexture(id);
  }
  console.log('Fetching CC0 1K HDRI...');
  for (const id of HDRI_IDS) {
    await fetchHdri(id);
  }
  console.log('All assets downloaded cleanly.');
}

main().catch((err) => {
  console.error('Asset fetch failed:', err);
  process.exit(1);
});

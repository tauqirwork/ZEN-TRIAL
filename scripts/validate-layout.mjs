import fs from 'node:fs';
import path from 'node:path';

const layoutPath = path.resolve('public/data/property-layout.json');
const layout = JSON.parse(fs.readFileSync(layoutPath, 'utf8'));

let errors = 0;
let warnings = 0;

function assert(cond, msg) {
  if (!cond) {
    console.error('FAIL:', msg);
    errors++;
  }
}

function warn(cond, msg) {
  if (!cond) {
    console.warn('WARN:', msg);
    warnings++;
  }
}

// 1. Metadata & required sections
assert(layout.metadata?.unit === 'meters', 'Unit must be meters');
assert(Array.isArray(layout.assumptions) && layout.assumptions.length >= 4, 'Assumptions list required');
assert(
  Array.isArray(layout.architecturalInconsistencies) && layout.architecturalInconsistencies.length >= 3,
  'Architectural inconsistencies list required'
);
assert(Array.isArray(layout.rooms) && layout.rooms.length === 11, `Expected 11 spaces, found ${layout.rooms?.length}`);

// 2. Wall & Opening Alignment Check
const openingMap = new Map(layout.openings.map((o) => [o.id, o]));
for (const w of layout.walls) {
  assert(w.x2 > w.x1 && w.z2 > w.z1, `Wall ${w.id} has invalid bounds`);
  if (w.type === 'door_host' || w.type === 'window_host') {
    const op = openingMap.get(w.openingId);
    assert(Boolean(op), `Wall ${w.id} missing opening ${w.openingId}`);
    if (op) {
      const span = Math.max(w.x2 - w.x1, w.z2 - w.z1);
      warn(
        Math.abs(span - op.width) <= 0.05,
        `Opening ${op.id} width (${op.width}m) differs from host wall ${w.id} span (${span.toFixed(3)}m)`
      );
    }
  }
}

// 3. Build 2D collision boxes (same logic as navigation.js)
const PLAYER_R = 0.23;
const boxes = [];
for (const w of layout.walls) {
  if (w.type === 'door_host') continue;
  boxes.push({ id: w.id, x1: w.x1, z1: w.z1, x2: w.x2, z2: w.z2 });
}
for (const f of layout.furniture) {
  if (!f.collidable) continue;
  const hw = Math.max(0.08, f.w / 2 - 0.04);
  const hd = Math.max(0.08, f.d / 2 - 0.04);
  boxes.push({ id: f.id, x1: f.x - hw, z1: f.z - hd, x2: f.x + hw, z2: f.z + hd });
}

function isFree(x, z) {
  if (x < 0.25 || x > 12.6 || z < 0.25 || z > 14.0) return false;
  for (const b of boxes) {
    const cx = Math.max(b.x1, Math.min(x, b.x2));
    const cz = Math.max(b.z1, Math.min(z, b.z2));
    const dx = x - cx;
    const dz = z - cz;
    if (dx * dx + dz * dz < PLAYER_R * PLAYER_R) return false;
  }
  return true;
}

// 4. Verify every room's cameraView start point is collision-free
for (const r of layout.rooms) {
  const [cx, , cz] = r.cameraView.pos;
  assert(isFree(cx, cz), `Room ${r.id} cameraView [${cx}, ${cz}] collides with wall/furniture`);
}

// 5. Grid BFS Reachability from Main Entrance (11.2, 12.8) to all rooms
const STEP = 0.1;
const NX = Math.ceil(13.0 / STEP);
const NZ = Math.ceil(14.5 / STEP);
const visited = new Uint8Array(NX * NZ);
const idx = (ix, iz) => iz * NX + ix;

const startX = Math.round(11.2 / STEP);
const startZ = Math.round(12.8 / STEP);
assert(isFree(startX * STEP, startZ * STEP), 'Main Entrance spawn (11.2, 12.8) must be free');

const queue = [[startX, startZ]];
visited[idx(startX, startZ)] = 1;
let head = 0;
while (head < queue.length) {
  const [cx, cz] = queue[head++];
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = cx + dx;
    const nz = cz + dz;
    if (nx < 0 || nx >= NX || nz < 0 || nz >= NZ) continue;
    if (visited[idx(nx, nz)]) continue;
    if (isFree(nx * STEP, nz * STEP)) {
      visited[idx(nx, nz)] = 1;
      queue.push([nx, nz]);
    }
  }
}

for (const r of layout.rooms) {
  const [rx, , rz] = r.cameraView.pos;
  const gx = Math.round(rx / STEP);
  const gz = Math.round(rz / STEP);
  let reachable = visited[idx(gx, gz)] === 1;
  if (!reachable) {
    // Check 1-cell neighborhood due to 0.1m quantization
    for (let ox = -1; ox <= 1 && !reachable; ox++) {
      for (let oz = -1; oz <= 1 && !reachable; oz++) {
        if (visited[idx(gx + ox, gz + oz)] === 1) reachable = true;
      }
    }
  }
  assert(reachable, `Room ${r.id} cameraView [${rx}, ${rz}] is NOT reachable from Main Entrance!`);
}

console.log('--- Flat 601 Gini Sanskruti Architectural Validation ---');
console.log(`Rooms verified: ${layout.rooms.length}`);
console.log(`Walls checked:  ${layout.walls.length}`);
console.log(`Openings:       ${layout.openings.length}`);
console.log(`Furniture items:${layout.furniture.length}`);
console.log(`Reachable grid cells from Main Entrance: ${queue.length}`);
console.log(`Warnings: ${warnings}, Errors: ${errors}`);

if (errors > 0) {
  process.exit(1);
}
console.log('VALIDATION PASSED: All rooms connected, doorways passable, and schema consistent.');

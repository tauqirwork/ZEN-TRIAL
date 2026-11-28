import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const OUT_DIR = 'C:\\Users\\tauqi\\.gemini\\antigravity\\brain\\636a512b-074c-4735-9e6c-4d555b988b9a\\scratch\\qa';
fs.mkdirSync(OUT_DIR, { recursive: true });

const ROOMS = [
  'living_room',
  'meditation_pooja',
  'living_terrace',
  'dining',
  'kitchen',
  'master_bedroom',
  'master_bathroom',
  'guest_bedroom'
];

async function run() {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
    args: [
      '--no-sandbox',
      '--enable-webgl',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist'
    ]
  });

  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => {
    console.error('PAGEERROR:', e.message);
    errors.push(`PAGEERROR: ${e.message}`);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.error('CONSOLE ERROR:', msg.text());
      errors.push(`CONSOLE ERROR: ${msg.text()}`);
    }
  });

  await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  for (let i = 0; i < 40; i++) {
    const ready = await page.evaluate(() => window.__ZEN_READY__ === true);
    if (ready) break;
    await page.waitForTimeout(500);
  }
  await page.waitForTimeout(1000);
  await page.evaluate(() => { window.__ZEN_PAUSE__ = true; });
  await page.waitForTimeout(200);

  // 1. UI + Living Room
  await page.evaluate(() => window.__ZEN_GOTO__('living_room', false));
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(OUT_DIR, '00-ui-living.png') });
  console.log('Captured 00-ui-living.png');

  // 2. Test Warm Scandinavian theme + Dollhouse
  await page.click('[data-theme="warm_scandinavian"]');
  await page.waitForTimeout(200);
  await page.evaluate(() => window.__ZEN_GOTO__('dollhouse', false));
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(OUT_DIR, '00-ui-dollhouse.png') });
  console.log('Captured 00-ui-dollhouse.png');

  // Switch back to Modern Luxury for clean room shots
  await page.click('[data-theme="modern_luxury"]');
  await page.waitForTimeout(200);

  // 3. Clean room-by-room captures
  for (const room of ROOMS) {
    await page.evaluate((r) => window.__ZEN_GOTO__(r, true), room);
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(OUT_DIR, `${room}.png`) });
    console.log(`Captured ${room}.png`);
  }

  await browser.close();
  console.log(`Inspection finished. Console/page errors: ${errors.length}`);
}

run().catch((err) => {
  console.error('Inspection failed:', err);
  process.exit(1);
});

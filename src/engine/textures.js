import * as THREE from 'three';

const textureCache = new Map();

function makeCanvas(w = 256, h = 256) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createWoodTextures(baseHex = 0xc9a37b, repeatX = 3, repeatY = 3) {
  const key = `wood_${baseHex}_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const [c, ctx] = makeCanvas(512, 512);
  const [rc, rctx] = makeCanvas(512, 512);
  const col = new THREE.Color(baseHex);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);

  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, 512, 512);
  rctx.fillStyle = 'rgb(115,115,115)';
  rctx.fillRect(0, 0, 512, 512);

  const planks = 6;
  const pw = 512 / planks;
  for (let p = 0; p < planks; p++) {
    const shade = (p % 2 === 0 ? 7 : -7) + ((p * 17) % 9) - 4;
    ctx.fillStyle = `rgb(${Math.min(255, Math.max(0, r + shade))},${Math.min(255, Math.max(0, g + shade))},${Math.min(255, Math.max(0, b + shade))})`;
    ctx.fillRect(p * pw, 0, pw - 2, 512);

    const rShade = 108 + (p % 3) * 12;
    rctx.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
    rctx.fillRect(p * pw, 0, pw - 2, 512);

    ctx.strokeStyle = `rgba(${Math.max(0, r - 38)},${Math.max(0, g - 38)},${Math.max(0, b - 38)},0.18)`;
    ctx.lineWidth = 1.2;
    rctx.strokeStyle = 'rgba(165,165,165,0.28)';
    rctx.lineWidth = 1.1;

    for (let i = 0; i < 22; i++) {
      const x = p * pw + (i / 22) * pw;
      const cx1 = x + Math.sin(i + p) * 5;
      const cx2 = x - Math.cos(i) * 5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(cx1, 170, cx2, 340, x, 512);
      ctx.stroke();

      rctx.beginPath();
      rctx.moveTo(x, 0);
      rctx.bezierCurveTo(cx1, 170, cx2, 340, x, 512);
      rctx.stroke();
    }

    const jointY = ((p * 173 + 90) % 440) + 30;
    ctx.fillStyle = 'rgba(35,22,12,0.32)';
    ctx.fillRect(p * pw, jointY, pw, 2);
    ctx.fillRect(p * pw + pw - 2, 0, 2, 512);

    rctx.fillStyle = 'rgb(215,215,215)';
    rctx.fillRect(p * pw, jointY, pw, 2);
    rctx.fillRect(p * pw + pw - 2, 0, 2, 512);
  }

  const out = {
    map: finalizeTexture(c, repeatX, repeatY, true),
    roughnessMap: finalizeTexture(rc, repeatX, repeatY, false)
  };
  textureCache.set(key, out);
  return out;
}

export function createTileTextures(baseHex = 0xeee8df, gridCount = 3, groutAlpha = 0.12, terracotta = false, repeatX = 3, repeatY = 3) {
  const key = `tile_${baseHex}_${gridCount}_${terracotta}_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const [c, ctx] = makeCanvas(512, 512);
  const [rc, rctx] = makeCanvas(512, 512);
  const col = new THREE.Color(baseHex);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);

  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, 512, 512);

  rctx.fillStyle = terracotta ? 'rgb(195,195,195)' : 'rgb(52,52,52)';
  rctx.fillRect(0, 0, 512, 512);

  const step = 512 / gridCount;
  for (let gx = 0; gx < gridCount; gx++) {
    for (let gy = 0; gy < gridCount; gy++) {
      const jitter = (((gx * 7 + gy * 13) % 7) - 3) * (terracotta ? 5 : 2);
      ctx.fillStyle = `rgb(${Math.min(255, Math.max(0, r + jitter))},${Math.min(255, Math.max(0, g + jitter))},${Math.min(255, Math.max(0, b + jitter))})`;
      ctx.fillRect(gx * step + 2, gy * step + 2, step - 4, step - 4);

      if (!terracotta) {
        // Organic bookmatched marble veining
        ctx.strokeStyle = 'rgba(165,152,135,0.20)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(gx * step + 6, gy * step + ((gy * 37) % step));
        ctx.bezierCurveTo(
          gx * step + step * 0.35, gy * step + step * 0.25,
          gx * step + step * 0.68, gy * step + step * 0.78,
          gx * step + step - 6, gy * step + step * 0.75
        );
        ctx.stroke();

        ctx.strokeStyle = 'rgba(205,195,180,0.14)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(gx * step + step * 0.15, gy * step + step - 8);
        ctx.quadraticCurveTo(gx * step + step * 0.55, gy * step + step * 0.45, gx * step + step - 10, gy * step + 10);
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(75,28,14,0.09)';
        for (let k = 0; k < 14; k++) {
          ctx.fillRect(
            gx * step + 6 + ((k * 37 + gx * 13) % (step - 12)),
            gy * step + 6 + ((k * 53 + gy * 29) % (step - 12)),
            2, 2
          );
        }
      }
    }
  }

  // Grout lines (matte in roughnessMap)
  ctx.strokeStyle = `rgba(60,50,40,${groutAlpha})`;
  ctx.lineWidth = 3;
  rctx.strokeStyle = 'rgb(220,220,220)';
  rctx.lineWidth = 4;
  for (let i = 0; i <= gridCount; i++) {
    for (const targetCtx of [ctx, rctx]) {
      targetCtx.beginPath();
      targetCtx.moveTo(i * step, 0);
      targetCtx.lineTo(i * step, 512);
      targetCtx.stroke();
      targetCtx.beginPath();
      targetCtx.moveTo(0, i * step);
      targetCtx.lineTo(512, i * step);
      targetCtx.stroke();
    }
  }

  const out = {
    map: finalizeTexture(c, repeatX, repeatY, true),
    roughnessMap: finalizeTexture(rc, repeatX, repeatY, false)
  };
  textureCache.set(key, out);
  return out;
}

export function createTerracePatternMatTexture() {
  const key = 'terrace_moroccan_mat';
  if (textureCache.has(key)) return textureCache.get(key);
  // Inspired directly by patterned Spanish/Moroccan outdoor rug tiles in WA0010.jpg
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#ede7dd';
  ctx.fillRect(0, 0, 256, 256);
  const step = 64;
  for (let x = 0; x < 256; x += step) {
    for (let y = 0; y < 256; y += step) {
      ctx.strokeStyle = '#b9643d';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 4, y + 4, step - 8, step - 8);
      ctx.fillStyle = '#3f5f68';
      ctx.beginPath();
      ctx.arc(x + step / 2, y + step / 2, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d39a5d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + step / 2, y + step / 2, 20, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const tex = finalizeTexture(c, 2, 1, true);
  textureCache.set(key, tex);
  return tex;
}

export function createFabricBumpMap() {
  const key = 'fabric_bump';
  if (textureCache.has(key)) return textureCache.get(key);
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      ctx.fillStyle = (x + y) % 8 === 0 ? '#a8a8a8' : '#585858';
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = finalizeTexture(c, 8, 8, false);
  textureCache.set(key, tex);
  return tex;
}

export function createFlutedGlassBumpMap() {
  const key = 'fluted_bump';
  if (textureCache.has(key)) return textureCache.get(key);
  const [c, ctx] = makeCanvas(256, 64);
  for (let x = 0; x < 256; x++) {
    const v = Math.round(127 + Math.sin((x / 256) * Math.PI * 24) * 110);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, 0, 1, 64);
  }
  const tex = finalizeTexture(c, 3, 1, false);
  textureCache.set(key, tex);
  return tex;
}

export function createWallpaperTexture(bgHex = '#dfd4c6', accentHex = '#b8a28c') {
  const key = `wp_${bgHex}_${accentHex}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = accentHex;
  ctx.globalAlpha = 0.24;
  ctx.lineWidth = 1.4;
  for (let x = 0; x < 512; x += 8) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.2;
  ctx.lineWidth = 2;
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      ctx.beginPath();
      ctx.arc(x + 32, y + 64, 28, Math.PI, 0);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  const tex = finalizeTexture(c, 3, 2, true);
  textureCache.set(key, tex);
  return tex;
}

export function createRugTexture(baseHex = '#ddd3c6', accentHex = '#ae9275') {
  const key = `rug_${baseHex}_${accentHex}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 228, 228);
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, 204, 204);
  ctx.globalAlpha = 0.1;
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? '#000' : '#fff';
    ctx.fillRect(0, y, 256, 1);
  }
  ctx.globalAlpha = 1;
  const tex = finalizeTexture(c, 1, 1, true);
  textureCache.set(key, tex);
  return tex;
}

export function createOutdoorBackdropTexture() {
  const key = 'outdoor_sky_trees';
  if (textureCache.has(key)) return textureCache.get(key);
  const [c, ctx] = makeCanvas(512, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#96bedc');
  grad.addColorStop(0.52, '#e6edf0');
  grad.addColorStop(0.68, '#b6c2b4');
  grad.addColorStop(0.84, '#607855');
  grad.addColorStop(1, '#3b4e38');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Soft distant Pune apartment skyline & hazy hills (no flat hard circles)
  ctx.filter = 'blur(3px)';
  ctx.fillStyle = 'rgba(205, 206, 202, 0.55)';
  for (let i = 0; i < 12; i++) {
    const bw = 28 + (i % 4) * 10;
    const bh = 38 + ((i * 29) % 44);
    ctx.fillRect(i * 44 + 4, 175 - bh, bw, bh);
  }
  ctx.filter = 'blur(5px)';
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(66, 98, 56, 0.75)' : 'rgba(88, 124, 70, 0.7)';
    ctx.beginPath();
    ctx.ellipse(i * 22 + 8, 195 + Math.sin(i * 1.4) * 8, 28, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.filter = 'none';
  const tex = finalizeTexture(c, 1, 1, true);
  textureCache.set(key, tex);
  return tex;
}

export function createOmMedallionTexture() {
  const key = 'om_medallion';
  if (textureCache.has(key)) return textureCache.get(key);
  const [c, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 128);
  grad.addColorStop(0, '#734828');
  grad.addColorStop(0.85, '#3b2110');
  grad.addColorStop(1, '#d8b05b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#e5be6a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f5d27e';
  ctx.font = 'bold 126px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ॐ', 128, 136);
  const tex = finalizeTexture(c, 1, 1, true);
  textureCache.set(key, tex);
  return tex;
}

export function createPoojaPanelTexture(kind) {
  const key = `pooja_${kind}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const [c, ctx] = makeCanvas(512, 512);
  if (kind === 'vitthal') {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#5a3a22');
    grad.addColorStop(1, '#2d1a0d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgba(235,185,95,0.28)';
    ctx.beginPath();
    ctx.arc(195, 195, 85, 0, Math.PI * 2);
    ctx.arc(325, 215, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b1412';
    ctx.fillRect(150, 220, 90, 240);
    ctx.beginPath(); ctx.arc(195, 185, 36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9a441';
    ctx.beginPath(); ctx.moveTo(165, 160); ctx.lineTo(195, 95); ctx.lineTo(225, 160); ctx.fill();
    ctx.fillStyle = '#a83324';
    ctx.fillRect(285, 235, 80, 225);
    ctx.fillStyle = '#5c3828';
    ctx.beginPath(); ctx.arc(325, 205, 32, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e5b85c';
    ctx.beginPath(); ctx.moveTo(298, 185); ctx.lineTo(325, 128); ctx.lineTo(352, 185); ctx.fill();
    ctx.strokeStyle = '#f2cc6b';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(195, 290, 42, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.beginPath(); ctx.arc(325, 295, 36, 0.2, Math.PI - 0.2); ctx.stroke();
  } else if (kind === 'avighna') {
    const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 300);
    grad.addColorStop(0, '#c8753e');
    grad.addColorStop(0.6, '#87441f');
    grad.addColorStop(1, '#3d1c0c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(248,195,120,0.45)';
    ctx.lineWidth = 5;
    for (let r = 80; r <= 200; r += 40) {
      ctx.beginPath(); ctx.arc(256, 256, r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#d8894c';
    ctx.beginPath(); ctx.ellipse(256, 256, 62, 118, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2b872';
    ctx.beginPath(); ctx.arc(256, 200, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c8281c';
    ctx.beginPath(); ctx.arc(256, 224, 9, 0, Math.PI * 2); ctx.fill();
    for (const side of [-1, 1]) {
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(256 + side * 62, 256 + i * 26);
        ctx.lineTo(256 + side * 142, 240 + i * 36);
        ctx.lineTo(256 + side * 62, 274 + i * 26);
        ctx.fillStyle = '#b96934';
        ctx.fill();
      }
    }
  } else {
    const grad = ctx.createRadialGradient(256, 220, 20, 256, 256, 280);
    grad.addColorStop(0, '#5a4e42');
    grad.addColorStop(1, '#1d1916');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#d8cec0';
    ctx.beginPath(); ctx.ellipse(256, 170, 95, 72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9c8a78';
    ctx.beginPath(); ctx.ellipse(256, 225, 55, 58, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ece6dc';
    ctx.beginPath();
    ctx.moveTo(195, 240);
    ctx.quadraticCurveTo(256, 440, 317, 240);
    ctx.fill();
    ctx.fillStyle = '#2d2722';
    ctx.fillRect(130, 350, 252, 162);
  }
  ctx.strokeStyle = '#d4af5c';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 498);
  const tex = finalizeTexture(c, 1, 1, true);
  textureCache.set(key, tex);
  return tex;
}

export function createFamilyPhotoTexture(variant = 0) {
  const key = `fam_${variant}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const [c, ctx] = makeCanvas(256, 320);
  const palettes = [
    ['#d7c7b4', '#4e4138', '#8a6953'],
    ['#c9d4d2', '#3a4b4c', '#748a86'],
    ['#dfd2c3', '#5a473a', '#a37b5d']
  ];
  const [bg, dark, mid] = palettes[variant % palettes.length];
  ctx.fillStyle = '#f8f5ef';
  ctx.fillRect(0, 0, 256, 320);
  ctx.fillStyle = bg;
  ctx.fillRect(24, 24, 208, 272);
  ctx.fillStyle = mid;
  ctx.beginPath(); ctx.arc(105, 130, 28, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(158, 145, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.ellipse(105, 225, 42, 65, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(158, 232, 36, 58, 0, 0, Math.PI * 2); ctx.fill();
  const tex = finalizeTexture(c, 1, 1, true);
  textureCache.set(key, tex);
  return tex;
}

export function createWallPlasterBumpMap() {
  const key = 'wall_plaster_bump';
  if (textureCache.has(key)) return textureCache.get(key);
  const [c, ctx] = makeCanvas(256, 256);
  const img = ctx.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = 122 + ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 18;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.max(0, Math.min(255, n));
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = finalizeTexture(c, 6, 3, false);
  textureCache.set(key, tex);
  return tex;
}

export function createContactShadowTexture() {
  const key = 'contact_shadow_radial';
  if (textureCache.has(key)) return textureCache.get(key);
  const [c, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  grad.addColorStop(0, 'rgba(12, 10, 8, 0.72)');
  grad.addColorStop(0.55, 'rgba(12, 10, 8, 0.34)');
  grad.addColorStop(1, 'rgba(12, 10, 8, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function createWallAOStripTexture() {
  const key = 'wall_ao_strip';
  if (textureCache.has(key)) return textureCache.get(key);
  const [c, ctx] = makeCanvas(32, 128);
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(14, 12, 10, 0.45)');
  grad.addColorStop(0.35, 'rgba(14, 12, 10, 0.14)');
  grad.addColorStop(1, 'rgba(14, 12, 10, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function createSkyDomeTexture() {
  const key = 'sky_dome_grad';
  if (textureCache.has(key)) return textureCache.get(key);
  const [c, ctx] = makeCanvas(512, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#6a9fd0');
  grad.addColorStop(0.45, '#b6d5eb');
  grad.addColorStop(0.62, '#f5ece0');
  grad.addColorStop(0.76, '#909c86');
  grad.addColorStop(1, '#38403c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

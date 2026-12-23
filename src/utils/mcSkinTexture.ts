import { SKIN_PRESETS } from '../data/seedData';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shade(hex: string, delta: number): string {
  const [r, g, b] = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${clamp(r + delta)}, ${clamp(g + delta)}, ${clamp(b + delta)})`;
}

// Deterministic pixel hash for organic shading across Minecraft textures
function pnoise(x: number, y: number, seed = 1): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function fillNoisyRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  baseHex: string,
  variance = 12,
  seed = 1
) {
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const n = (pnoise(x + px, y + py, seed) - 0.5) * 2 * variance;
      ctx.fillStyle = shade(baseHex, n);
      ctx.fillRect(x + px, y + py, 1, 1);
    }
  }
}

/**
 * Generates an authentic 64x64 Minecraft Java Edition skin canvas
 * with base layers + outer overlay layers (hat, jacket, sleeves, pants).
 * Follows exact Mojang UV layout so textures map identically to real MC skins.
 */
export function generateMcSkinCanvas(presetId: string, slim = false): HTMLCanvasElement {
  const p = SKIN_PRESETS.find((s) => s.id === presetId) || SKIN_PRESETS[0];
  const armW = slim ? 3 : 4;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 64, 64);

  // 1. HEAD BASE (0,0 -> 32,16)
  // Top (8,0,8,8), Bottom (16,0,8,8)
  fillNoisyRect(ctx, 8, 0, 8, 8, p.hair, 10, 2);
  fillNoisyRect(ctx, 16, 0, 8, 8, p.skin, 6, 3);
  // Right (0,8,8,8), Front (8,8,8,8), Left (16,8,8,8), Back (24,8,8,8)
  fillNoisyRect(ctx, 0, 8, 8, 8, p.skin, 6, 4);
  fillNoisyRect(ctx, 8, 8, 8, 8, p.skin, 5, 5);
  fillNoisyRect(ctx, 16, 8, 8, 8, p.skin, 6, 6);
  fillNoisyRect(ctx, 24, 8, 8, 8, p.hair, 10, 7);

  // Hair wrap around sides & forehead
  fillNoisyRect(ctx, 0, 8, 8, 3, p.hair, 10, 8);
  fillNoisyRect(ctx, 0, 11, 5, 2, p.hair, 8, 9);
  fillNoisyRect(ctx, 16, 8, 8, 3, p.hair, 10, 10);
  fillNoisyRect(ctx, 19, 11, 5, 2, p.hair, 8, 11);
  fillNoisyRect(ctx, 8, 8, 8, 2, p.hair, 11, 12);
  fillNoisyRect(ctx, 8, 10, 2, 1, p.hair, 8, 13);
  fillNoisyRect(ctx, 15, 10, 1, 1, p.hair, 8, 14);

  // Authentic Minecraft 1x1 eyes + sclera + subtle brows
  ctx.fillStyle = shade(p.hair, -10);
  ctx.fillRect(9, 11, 2, 1);
  ctx.fillRect(13, 11, 2, 1);
  ctx.fillStyle = '#F2F4F7';
  ctx.fillRect(9, 12, 1, 1);
  ctx.fillRect(14, 12, 1, 1);
  ctx.fillStyle = p.eyes;
  ctx.fillRect(10, 12, 1, 1);
  ctx.fillRect(13, 12, 1, 1);
  // Subtle nose & mouth shadow
  ctx.fillStyle = shade(p.skin, -18);
  ctx.fillRect(11, 13, 2, 1);
  ctx.fillStyle = shade(p.skin, -30);
  ctx.fillRect(11, 14, 2, 1);

  // HEAD OUTER OVERLAY (32,0 -> 64,16): styled hair bangs & headset/visor accent
  fillNoisyRect(ctx, 40, 8, 8, 2, shade(p.hair, 8), 8, 21);
  ctx.fillStyle = shade(p.hair, 12);
  ctx.fillRect(40, 10, 1, 2);
  ctx.fillRect(42, 10, 1, 1);
  ctx.fillRect(47, 10, 1, 2);
  // Sleek side earpieces / hair strands
  ctx.fillStyle = p.accent;
  ctx.fillRect(36, 12, 1, 2);
  ctx.fillRect(51, 12, 1, 2);
  ctx.fillStyle = shade(p.jacket, -8);
  ctx.fillRect(35, 11, 3, 1);
  ctx.fillRect(50, 11, 3, 1);

  // 2. TORSO BASE (16,16 -> 40,32)
  fillNoisyRect(ctx, 20, 16, 8, 4, p.undershirt, 8, 30); // top
  fillNoisyRect(ctx, 28, 16, 8, 4, p.pants, 6, 31); // bottom
  fillNoisyRect(ctx, 16, 20, 4, 12, p.jacket, 9, 32); // right
  fillNoisyRect(ctx, 20, 20, 8, 12, p.jacket, 8, 33); // front
  fillNoisyRect(ctx, 28, 20, 4, 12, p.jacket, 9, 34); // left
  fillNoisyRect(ctx, 32, 20, 8, 12, p.jacket, 9, 35); // back

  // Front undershirt / vertical zipper seam + subtle orange collar pull
  fillNoisyRect(ctx, 23, 20, 2, 10, p.undershirt, 6, 36);
  ctx.fillStyle = '#4A515E';
  ctx.fillRect(23, 22, 1, 8);
  ctx.fillStyle = '#6B7382';
  ctx.fillRect(24, 22, 1, 8);
  ctx.fillStyle = p.accent;
  ctx.fillRect(23, 21, 2, 1);
  ctx.fillRect(23, 25, 1, 1);
  // Jacket belt
  fillNoisyRect(ctx, 16, 30, 24, 2, '#111318', 4, 37);
  ctx.fillStyle = '#C7CDD6';
  ctx.fillRect(23, 30, 2, 1);
  ctx.fillStyle = p.accent;
  ctx.fillRect(23, 31, 2, 1);

  // TORSO OUTER OVERLAY (jacket lapels, collar, pockets)
  fillNoisyRect(ctx, 20, 36, 2, 10, shade(p.jacket, 10), 6, 40);
  fillNoisyRect(ctx, 26, 36, 2, 10, shade(p.jacket, 10), 6, 41);
  ctx.fillStyle = p.accent;
  ctx.fillRect(21, 36, 1, 1);
  ctx.fillRect(26, 36, 1, 1);
  fillNoisyRect(ctx, 32, 36, 8, 3, shade(p.jacket, 12), 6, 42); // back hood

  // 3. RIGHT ARM (40,16) + LEFT ARM (32,48)
  const paintArm = (ox: number, oy: number, sleeveOy: number, seed: number) => {
    fillNoisyRect(ctx, ox + 4, oy, armW, 4, p.jacket, 8, seed); // top
    fillNoisyRect(ctx, ox + 4 + armW, oy, armW, 4, p.skin, 6, seed + 1); // hand bottom
    // Full sleeve & hand
    const totalW = 4 + armW + 4 + armW;
    fillNoisyRect(ctx, ox, oy + 4, totalW, 9, p.jacket, 9, seed + 2);
    fillNoisyRect(ctx, ox, oy + 13, totalW, 3, p.skin, 6, seed + 3);
    // Cuff trim
    ctx.fillStyle = p.accent;
    ctx.fillRect(ox, oy + 12, totalW, 1);
    // Outer sleeve overlay
    fillNoisyRect(ctx, ox, sleeveOy + 4, totalW, 2, shade(p.jacket, 14), 6, seed + 4);
    fillNoisyRect(ctx, ox, sleeveOy + 11, totalW, 1, shade(p.boots, 12), 5, seed + 5);
  };
  paintArm(40, 16, 40, 50); // right arm (inner at 40,16, overlay at 40,32)
  paintArm(32, 48, 48, 60); // left arm (inner at 32,48, overlay at 48,48)

  // 4. RIGHT LEG (0,16) + LEFT LEG (16,48)
  const paintLeg = (ox: number, oy: number, overlayOx: number, overlayOy: number, seed: number) => {
    fillNoisyRect(ctx, ox + 4, oy, 4, 4, p.pants, 7, seed);
    fillNoisyRect(ctx, ox + 8, oy, 4, 4, shade(p.boots, -10), 6, seed + 1);
    fillNoisyRect(ctx, ox, oy + 4, 16, 8, p.pants, 8, seed + 2);
    fillNoisyRect(ctx, ox, oy + 12, 16, 4, p.boots, 9, seed + 3);
    // Knee seam / boot top outer overlay
    fillNoisyRect(ctx, overlayOx, overlayOy + 11, 16, 2, shade(p.boots, 14), 6, seed + 4);
    ctx.fillStyle = p.accent;
    ctx.fillRect(overlayOx + 5, overlayOy + 12, 2, 1);
  };
  paintLeg(0, 16, 0, 32, 70); // right leg
  paintLeg(16, 48, 0, 48, 80); // left leg

  return canvas;
}

const headCache = new Map<string, string>();

/**
 * Extracts and composites the 8x8 Minecraft face + outer hat overlay into a crisp 64x64 avatar PNG.
 */
export function renderSkinHeadDataUrl(presetId: string, customSkinDataUrl?: string): string {
  const key = customSkinDataUrl ? `custom:${customSkinDataUrl.slice(-32)}` : `preset:${presetId}`;
  const cached = headCache.get(key);
  if (cached && !customSkinDataUrl) return cached;

  const out = document.createElement('canvas');
  out.width = 64;
  out.height = 64;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const skinCanvas = generateMcSkinCanvas(presetId, false);
  // Base head front: (8,8,8,8)
  ctx.drawImage(skinCanvas, 8, 8, 8, 8, 0, 0, 64, 64);
  // Hat overlay front: (40,8,8,8)
  ctx.drawImage(skinCanvas, 40, 8, 8, 8, 0, 0, 64, 64);

  const url = out.toDataURL('image/png');
  if (!customSkinDataUrl) headCache.set(key, url);
  return url;
}

/**
 * Builds an authentic pixel-art Minecraft diamond/steel sword texture (16x16).
 */
export function createSteelSwordTexture(accent = '#FF7924'): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 16, 16);
  const px = (x: number, y: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, 1, 1);
  };
  // Handle
  px(2, 13, '#4A311F');
  px(3, 12, '#61412A');
  px(1, 14, '#8A93A0');
  px(2, 14, '#59616E');
  // Crossguard
  px(3, 9, '#C7CDD6');
  px(4, 10, '#828894');
  px(5, 11, '#C7CDD6');
  px(4, 11, accent);
  px(6, 12, '#636A75');
  // Blade
  for (let i = 0; i < 9; i++) {
    px(5 + i, 10 - i, '#E2E7EE');
    px(6 + i, 10 - i, i % 3 === 0 ? accent : '#98A2B0');
    px(5 + i, 9 - i, '#F4F5F7');
  }
  px(14, 1, '#F4F5F7');
  px(14, 2, '#C7CDD6');
  return c;
}

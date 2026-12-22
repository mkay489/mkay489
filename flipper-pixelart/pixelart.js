const fs = require('fs');
const { GIFEncoder } = require('gifenc');

const W = 80, H = 76, S = 2, FRAMES = 8;

const palette = [
  [7, 13, 18],
  [12, 22, 29],
  [24, 35, 42],
  [15, 24, 29],
  [44, 62, 71],
  [63, 88, 99],
  [4, 22, 28],
  [13, 95, 110],
  [53, 224, 245],
  [157, 246, 255],
  [255, 138, 42],
  [255, 192, 107],
  [36, 50, 58],
  [53, 73, 82],
  [14, 42, 51],
  [20, 65, 78],
  [217, 246, 251],
];

function frame(i) {
  const buf = new Uint8Array(W * H).fill(0);
  const px = (x, y, c) => {
    x |= 0; y |= 0;
    if (x >= 0 && x < W && y >= 0 && y < H) buf[y * W + x] = c;
  };
  const rect = (x, y, w, h, c) => {
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) px(x + xx, y + yy, c);
  };

  for (let y = 6; y < H - 4; y += 10) { px(1, y, 14); px(W - 2, y + 4, 14); }

  const x0 = 14, y0 = 4, w = 52, h = 68;
  const t = i / FRAMES;

  const seeds = [[4, 12, 8, 8], [6, 46, 10, 10], [71, 16, 9, 11], [73, 56, 8, 7], [3, 30, 6, 9], [74, 38, 9, 8]];
  for (const [sx, sy, c1, c2] of seeds) {
    const ph = (t + sx * 0.07) % 1;
    const yy = Math.round((sy + H - (ph * 16)) % H);
    const blink = Math.floor(ph * FRAMES) % 3;
    const c = blink === 0 ? c1 : blink === 1 ? c2 : 7;
    if (yy > 2 && yy < H - 3) { px(sx, yy, c); px(sx + 1, yy, c === c1 ? c2 : c1); }
  }

  const pulse = Math.floor((Math.sin(t * Math.PI * 2) + 1) * 1.5);
  for (let y = y0 + 2; y < y0 + h - 2; y += 1) {
    if ((y + i) % 5 < 2) { px(x0 - 2, y, pulse > 1 ? 15 : 14); px(x0 + w + 1, y, 14); }
  }
  for (let x = x0 + 3; x < x0 + w - 3; x += 1) {
    if ((x + i) % 6 < 2) { px(x, y0 - 2, pulse > 1 ? 15 : 14); px(x, y0 + h + 1, 14); }
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const cx = x < 3 ? 3 - x : x >= w - 3 ? x - (w - 4) : 0;
      const cy = y < 3 ? 3 - y : y >= h - 3 ? y - (h - 4) : 0;
      if (cx * cx + cy * cy > 10) continue;
      let c = 2;
      const border = x === 0 || y === 0 || x === w - 1 || y === h - 1;
      const innerEdge = x === 1 || y === 1 || x === w - 2 || y === h - 2;
      if (border) c = 4;
      else if (innerEdge) c = 5;
      else if (y > h - 16) c = 3;
      px(x0 + x, y0 + y, c);
    }
  }
  rect(x0 + 6, y0 + 2, 18, 1, 5);
  rect(x0 + w, y0 + 22, 2, 6, 4);
  rect(x0 + w + 1, y0 + 23, 1, 4, 12);
  rect(x0 + w, y0 + 34, 2, 8, 4);
  rect(x0 + w + 1, y0 + 35, 1, 6, 12);

  const ledPhase = i % 7;
  const ledC = ledPhase < 4 ? 8 : 10;
  const ledB = ledPhase < 4 ? 9 : 11;
  px(x0 + 6, y0 + 3, ledB); px(x0 + 7, y0 + 3, ledC);
  px(x0 + 6, y0 + 4, ledC); px(x0 + 7, y0 + 4, 7);
  for (let k = 0; k < 3; k++) rect(x0 + w - 12 + k * 3, y0 + 3, 2, 2, 4);

  const sx = x0 + 5, sy = y0 + 7, sw = w - 10, sh = 22;
  rect(sx - 1, sy - 1, sw + 2, sh + 2, 4);
  rect(sx, sy, sw, sh, 6);
  rect(sx, sy, sw, 1, 7);

  const typed = Math.min(sw - 6, Math.floor(((i + 1) / FRAMES) * (sw - 6) * 2));
  rect(sx + 3, sy + 4, 2, 2, 8);
  rect(sx + 6, sy + 4, 2, 2, 9);
  let remaining = typed;
  for (let k = 0; k < 5; k++) {
    const bw = 3 + ((k * 5 + 3) % 5);
    if (remaining <= 0) break;
    const ww = Math.min(bw, remaining);
    rect(sx + 10 + k * 6 - k, sy + 5, ww, 2, k % 2 ? 8 : 9);
    remaining -= ww;
  }
  if (i % 2 === 0) rect(sx + 3 + Math.min(sw - 8, typed), sy + 5, 2, 3, 9);
  rect(sx + 3, sy + 13, sw - 6, 4, 6);
  const fill = Math.round(((i + 1) / FRAMES) * (sw - 8));
  rect(sx + 3, sy + 13, fill, 4, 8);
  rect(sx + 3, sy + 13, fill, 1, 9);
  for (let x = 2; x < sw - 2; x++) {
    const yy = sy + 11 + Math.round(Math.sin((x + i * 2) * 0.55) * 1.2);
    px(sx + x, yy, (x + i) % 7 < 3 ? 7 : 8);
  }
  const glint = (i * 5) % (sh + 6) - 3;
  for (let x = 0; x < sw; x++) if (x % 2 === 0) px(sx + x, sy + glint, 7);

  const keys = [];
  const kw = 7, kh = 5, gap = 1;
  const totalW = 5 * kw + 4 * gap;
  const kx0 = x0 + Math.floor((w - totalW) / 2);
  const ky0 = sy + sh + 5;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const kx = kx0 + col * (kw + gap), ky = ky0 + row * (kh + gap);
      rect(kx, ky, kw, kh, 12);
      rect(kx, ky, kw, 1, 13);
      rect(kx, ky + kh - 1, kw, 1, 3);
      keys.push([kx, ky]);
    }
  }
  const by = ky0 + 3 * (kh + gap);
  rect(kx0, by, 19, kh, 12); rect(kx0, by, 19, 1, 13);
  rect(kx0 + 20, by, 10, kh, 12); rect(kx0 + 20, by, 10, 1, 13);
  rect(kx0 + 31, by, totalW - 31, kh, 12); rect(kx0 + 31, by, totalW - 31, 1, 13);

  const seq = [0, 7, 14, 3, 9, 12, 5, 11, 2, 8];
  const pressed = seq[i % seq.length];
  if (keys[pressed]) {
    const [kx, ky] = keys[pressed];
    rect(kx, ky, kw, kh, 10);
    rect(kx, ky, kw, 1, 11);
  }
  rect(kx0 + totalW - 3, by + 2, 3, 3, 10);
  rect(kx0 + totalW - 3, by + 2, 3, 1, 11);

  rect(x0 + 22, y0 + h - 8, 3, 1, 8);
  rect(x0 + 26, y0 + h - 8, 2, 1, 8);
  rect(x0 + 29, y0 + h - 8, 2, 1, 7);

  return buf;
}

function upscale(buf) {
  const out = new Uint8Array(W * S * H * S);
  for (let y = 0; y < H * S; y++) {
    for (let x = 0; x < W * S; x++) {
      out[y * W * S + x] = buf[((y / S) | 0) * W + ((x / S) | 0)];
    }
  }
  return out;
}

const gif = GIFEncoder();
const pal = palette.map(([r, g, b]) => [r, g, b]);
for (let i = 0; i < FRAMES; i++) {
  const idx = upscale(frame(i));
  gif.writeFrame(idx, W * S, H * S, { palette: pal, delay: 110, repeat: 0 });
}
gif.finish();
fs.writeFileSync('flipper-one.gif', gif.bytes());
console.log('wrote', fs.statSync('flipper-one.gif').size, 'bytes');

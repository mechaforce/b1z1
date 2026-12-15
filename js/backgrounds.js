// Scenery behind the players, one per theme. Drawn every frame.

import { drawFlake } from './effects.js';
import { shamrock } from './toon.js';

const rnd = Math.random;
const fog = Array.from({ length: 6 }, (_, i) => ({ x: rnd(), y: 0.6 + rnd() * 0.4, r: 0.25 + rnd() * 0.2, sp: 0.01 + rnd() * 0.02, ph: i }));
const stars = Array.from({ length: 90 }, () => ({ x: rnd(), y: rnd() * 0.7, r: 0.5 + rnd() * 1.6, ph: rnd() * 7 }));
const snow = Array.from({ length: 170 }, () => ({ x: rnd(), y: rnd(), r: 1 + rnd() * 3.2, sp: 0.03 + rnd() * 0.07, ph: rnd() * 7, big: rnd() < 0.08 }));
const city = Array.from({ length: 22 }, (_, i) => ({ w: 0.035 + rnd() * 0.05, h: 0.18 + rnd() * 0.32, seed: i * 7.3, antenna: rnd() < 0.3 }));
const clouds = Array.from({ length: 5 }, () => ({ x: rnd(), y: 0.08 + rnd() * 0.25, s: 0.6 + rnd() * 0.8, sp: 0.006 + rnd() * 0.01 }));
const flowers = Array.from({ length: 26 }, () => ({ x: rnd(), y: 0.82 + rnd() * 0.16, c: ['#ff6fae', '#ffd23f', '#a678ff', '#ff8c42', '#ffffff'][Math.floor(rnd() * 5)], s: 0.7 + rnd() * 0.6, ph: rnd() * 7 }));
const clovers = Array.from({ length: 30 }, () => ({ x: rnd(), y: 0.8 + rnd() * 0.18, s: 0.6 + rnd() * 0.7, r: rnd() * 6 }));
const BULBS = ['#ff3b3b', '#ffd23f', '#3bc6ff', '#7dff6a', '#ff7af0'];

// Overlay colour that tints the camera image to suit each theme.
const TINT = {
  skeleton: 'rgba(18, 4, 38, 0.6)', elves: 'rgba(4, 16, 48, 0.5)', hero: 'rgba(8, 14, 50, 0.5)',
  easter: 'rgba(255, 230, 245, 0.22)', paddy: 'rgba(0, 50, 20, 0.35)',
};
const SKY = {
  skeleton: ['#120526', '#05020a'], elves: ['#0b1d44', '#040a1a'], hero: ['#1a0b3d', '#0a0a24'],
  easter: ['#a8dcff', '#fff0f8'], paddy: ['#8fd0ff', '#e8fbe8'],
};

function moon(ctx, W, H, color, craters) {
  const mx = W * 0.85, my = H * 0.16, mr = Math.min(W, H) * 0.07;
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 60;
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.fillStyle = craters;
  ctx.beginPath(); ctx.arc(mx - mr * 0.3, my - mr * 0.2, mr * 0.18, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + mr * 0.25, my + mr * 0.3, mr * 0.12, 0, 7); ctx.fill();
}

function hills(ctx, W, H, color, base, a1, a2, f1, f2) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += W / 40) ctx.lineTo(x, H * base + Math.sin(x / W * f1) * H * a1 + Math.sin(x / W * f2) * H * a2);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
}

function cloud(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(255,255,255,.92)';
  for (const [dx, dy, r] of [[0, 0, 1], [0.9, 0.15, 0.8], [-0.9, 0.2, 0.75], [0.4, -0.45, 0.75], [-0.4, -0.35, 0.65]]) {
    ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, 7); ctx.fill();
  }
}

function sun(ctx, W, H, now) {
  const x = W * 0.86, y = H * 0.15, r = Math.min(W, H) * 0.07;
  ctx.save(); ctx.translate(x, y); ctx.rotate(now * 0.2);
  ctx.fillStyle = 'rgba(255, 220, 90, .5)';
  for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(r * 1.1, -r * 0.12); ctx.lineTo(r * 1.7, 0); ctx.lineTo(r * 1.1, r * 0.12); ctx.fill(); }
  ctx.restore();
  ctx.save(); ctx.shadowColor = '#ffe680'; ctx.shadowBlur = 50;
  ctx.fillStyle = '#ffe14d'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
}

function scenery(ctx, W, H, now, id) {
  if (id === 'skeleton') moon(ctx, W, H, '#fff3c4', 'rgba(200,180,120,.35)');
  else if (id === 'elves') {
    ctx.fillStyle = '#fff';
    for (const s of stars) { ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(now * 1.5 + s.ph)); ctx.fillRect(s.x * W, s.y * H, s.r, s.r); }
    ctx.globalAlpha = 1;
    moon(ctx, W, H, '#f3f7ff', 'rgba(170,185,220,.4)');
    hills(ctx, W, H, '#dfeaf7', 0.86, 0.025, 0.01, 7, 17);
  } else if (id === 'hero') {
    ctx.fillStyle = '#fff';
    for (const s of stars) { ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(now + s.ph)); ctx.fillRect(s.x * W, s.y * H * 0.6, s.r, s.r); }
    ctx.globalAlpha = 1;
    // Searchlights sweeping the sky
    for (const [bx, sp, ph] of [[0.2, 0.5, 0], [0.75, 0.4, 2]]) {
      const a = -Math.PI / 2 + Math.sin(now * sp + ph) * 0.5;
      const g = ctx.createLinearGradient(bx * W, H, bx * W + Math.cos(a) * H, H + Math.sin(a) * H);
      g.addColorStop(0, 'rgba(255, 240, 160, .35)'); g.addColorStop(1, 'rgba(255, 240, 160, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(bx * W, H);
      ctx.lineTo(bx * W + Math.cos(a - 0.08) * H * 1.3, H + Math.sin(a - 0.08) * H * 1.3);
      ctx.lineTo(bx * W + Math.cos(a + 0.08) * H * 1.3, H + Math.sin(a + 0.08) * H * 1.3);
      ctx.closePath(); ctx.fill();
    }
    moon(ctx, W, H, '#e8e4ff', 'rgba(160,150,210,.4)');
    // Skyline with lit windows
    let x = 0, i = 0;
    while (x < W) {
      const b = city[i % city.length], bw = b.w * W, bh = b.h * H, top = H - bh;
      ctx.fillStyle = i % 2 ? '#141030' : '#1c1640';
      ctx.fillRect(x, top, bw + 1, bh);
      if (b.antenna) { ctx.fillRect(x + bw / 2 - 2, top - H * 0.04, 4, H * 0.04); ctx.fillStyle = Math.sin(now * 3 + i) > 0 ? '#ff4d4d' : '#552222'; ctx.beginPath(); ctx.arc(x + bw / 2, top - H * 0.04, 4, 0, 7); ctx.fill(); }
      const ww = Math.max(4, bw / 7), wh = Math.max(5, H * 0.012);
      for (let wy = top + wh; wy < H - wh; wy += wh * 2.2) for (let wx = x + ww; wx < x + bw - ww; wx += ww * 2) {
        const on = Math.sin(b.seed + wx * 0.13 + wy * 0.071) > 0.2;
        if (on) { ctx.fillStyle = 'rgba(255, 220, 120, .8)'; ctx.fillRect(wx, wy, ww, wh); }
      }
      x += bw; i++;
    }
  } else if (id === 'easter') {
    sun(ctx, W, H, now);
    for (const c of clouds) cloud(ctx, (((c.x + now * c.sp) % 1.3) - 0.15) * W, c.y * H, c.s * Math.min(W, H) * 0.05);
    hills(ctx, W, H, '#9be27a', 0.78, 0.03, 0.012, 5, 13);
    hills(ctx, W, H, '#7ccf5c', 0.86, 0.02, 0.01, 9, 21);
    for (const f of flowers) {
      const x = f.x * W, y = f.y * H, r = f.s * Math.min(W, H) * 0.012, sway = Math.sin(now * 2 + f.ph) * r * 0.4;
      ctx.strokeStyle = '#3f9e3a'; ctx.lineWidth = Math.max(1.5, r * 0.3);
      ctx.beginPath(); ctx.moveTo(x, y + r * 3); ctx.lineTo(x + sway, y); ctx.stroke();
      ctx.fillStyle = f.c;
      for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5; ctx.beginPath(); ctx.arc(x + sway + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.7, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x + sway, y, r * 0.5, 0, 7); ctx.fill();
    }
  } else if (id === 'paddy') {
    for (const c of clouds) cloud(ctx, (((c.x + now * c.sp) % 1.3) - 0.15) * W, c.y * H, c.s * Math.min(W, H) * 0.045);
    // A big soft rainbow behind the hills
    const rx = W * 0.62, ry = H * 0.95, rr = Math.min(W, H) * 0.75;
    ['#ff3b3b', '#ff9f1c', '#ffe14d', '#3fd16b', '#3b8bff', '#9b4dff'].forEach((c, i) => {
      ctx.beginPath(); ctx.arc(rx, ry, rr - i * rr * 0.045, Math.PI, Math.PI * 2);
      ctx.strokeStyle = c; ctx.globalAlpha = 0.45; ctx.lineWidth = rr * 0.045; ctx.stroke();
    });
    ctx.globalAlpha = 1;
    hills(ctx, W, H, '#4cbb4c', 0.74, 0.04, 0.015, 4, 11);
    hills(ctx, W, H, '#2e9e3e', 0.84, 0.025, 0.012, 7, 19);
    for (const c of clovers) shamrock(ctx, c.x * W, c.y * H, c.s * Math.min(W, H) * 0.018, c.r + Math.sin(now + c.r) * 0.1, '#5fd36f', 1);
  }
}

export function drawBackground(ctx, W, H, now, id, video) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  const [top, bottom] = SKY[id] || SKY.skeleton;
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  if (video) {
    const r = video.rect;
    ctx.save();
    ctx.translate(W, 0); ctx.scale(-1, 1);
    ctx.drawImage(video.el, r.ox, r.oy, r.dw, r.dh);
    ctx.restore();
    ctx.fillStyle = TINT[id] || TINT.skeleton;
    ctx.fillRect(0, 0, W, H);
  } else scenery(ctx, W, H, now, id);

  if (id === 'elves') {
    // Falling snow over everything (video too)
    ctx.fillStyle = '#fff';
    for (const f of snow) {
      const y = ((f.y + now * f.sp) % 1.05) * H - 10, x = (f.x + Math.sin(now * 0.8 + f.ph) * 0.01) * W;
      if (f.big) drawFlake(ctx, x, y, f.r * 5, now * 0.5 + f.ph);
      else { ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(x, y, f.r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    }
    // String of Christmas lights along the top
    const sag = H * 0.035, n = Math.max(4, Math.round(W / 300)), seg = W / n;
    ctx.strokeStyle = '#123d1c'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < n; i++) { ctx.moveTo(i * seg, 4); ctx.quadraticCurveTo(i * seg + seg / 2, sag * 2 + 4, (i + 1) * seg, 4); }
    ctx.stroke();
    let k = 0;
    for (let i = 0; i < n; i++) for (let j = 1; j < 6; j++) {
      const t = j / 6, x = i * seg + seg * t, y = 4 + 2 * (1 - t) * t * sag * 2;
      const on = (Math.floor(now * 2) + k) % 4 !== 0, c = BULBS[k % 5];
      ctx.save();
      if (on) { ctx.shadowColor = c; ctx.shadowBlur = 14; }
      ctx.fillStyle = on ? c : '#333';
      ctx.beginPath(); ctx.ellipse(x, y + 9, 5, 8, 0, 0, 7); ctx.fill();
      ctx.restore();
      k++;
    }
  } else if (id === 'skeleton') {
    for (const f of fog) {
      const x = (((f.x + now * f.sp) % 1.4) - 0.2) * W, y = f.y * H, r = f.r * Math.max(W, H);
      const fg = ctx.createRadialGradient(x, y, 0, x, y, r);
      fg.addColorStop(0, 'rgba(150, 120, 200, 0.10)'); fg.addColorStop(1, 'rgba(150, 120, 200, 0)');
      ctx.fillStyle = fg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  ctx.drawImage(vignette(W, H, id), 0, 0, W, H);
}

// The dark edges never change, so draw them once (small; it's a soft gradient) and reuse.
const vig = document.createElement('canvas');
let vigKey = '';
function vignette(W, H, id) {
  const key = `${W}x${H}:${id}`;
  if (key !== vigKey) {
    vigKey = key;
    const k = 0.25, w = Math.ceil(W * k), h = Math.ceil(H * k), c = vig.getContext('2d');
    vig.width = w; vig.height = h;
    const v = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
    const edge = { skeleton: 'rgba(0,0,0,0.7)', elves: 'rgba(0,0,10,0.55)', hero: 'rgba(0,0,10,0.55)', easter: 'rgba(80,40,90,0.18)', paddy: 'rgba(0,40,10,0.25)' }[id];
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, edge);
    c.fillStyle = v; c.fillRect(0, 0, w, h);
  }
  return vig;
}

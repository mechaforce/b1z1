// Draws a cartoon Christmas elf on top of 33 MediaPipe pose landmarks.

import { FX_DURATION } from './poses.js';
import { headGeom, INK } from './skeleton.js';

const TAU = Math.PI * 2;
const SKIN = '#f6c79c', SKIN_DARK = '#e3a27a', GOLD = '#ffd23f', WHITE = '#fbfbf7', BROWN = '#8b5a2b';
const BULBS = ['#ff3b3b', '#ffd23f', '#3bc6ff', '#7dff6a', '#ff7af0'];

export const ELF_PALETTES = [
  { tunic: '#22a24a', hat: '#d7263d', stripe: '#d7263d', shoe: '#1b8a3d' },
  { tunic: '#d7263d', hat: '#22a24a', stripe: '#22a24a', shoe: '#b51f33' },
];

const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const mid = (a, b) => lerp(a, b, 0.5);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const add = (a, v, k = 1) => ({ x: a.x + v.x * k, y: a.y + v.y * k });
const unit = (a, b) => { const d = dist(a, b) || 1; return { x: (b.x - a.x) / d, y: (b.y - a.y) / d }; };
const easeOut = t => 1 - Math.pow(1 - t, 3);

function poly(ctx, pts) { ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y); }

// Thick rounded limb with an ink outline.
function limb(ctx, pts, w, color, ol) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  poly(ctx, pts); ctx.strokeStyle = INK; ctx.lineWidth = w + ol * 2; ctx.stroke();
  poly(ctx, pts); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
}
function fillStroke(ctx, color, ol) { ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = ol; ctx.stroke(); }
function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, TAU); }

function star(ctx, x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

/**
 * @param P 33 landmark points in screen pixels
 * @param o { color, now, fx: {poseId: startTime}, side: 'L'|'R', label, palette, seed }
 */
export function drawElf(ctx, P, o) {
  const s = dist(P[11], P[12]);
  if (s < 12) return;
  const now = o.now, fx = o.fx || {}, pal = o.palette;
  const prog = id => {
    const st = fx[id]; if (st == null) return -1;
    const p = (now - st) / FX_DURATION[id];
    return p >= 0 && p < 1 ? p : -1;
  };
  const pTop = prog('topper'), pAng = prog('angel'), pDeer = prog('reindeer'), pHo = prog('hohoho'), pKick = prog('kick');
  const ol = Math.max(2.5, s * 0.022);

  const sh = mid(P[11], P[12]), hip = mid(P[23], P[24]);
  const dir = unit(sh, hip);
  const spineAng = Math.atan2(dir.y, dir.x) - Math.PI / 2;
  const outL = unit(sh, P[11]), outR = unit(sh, P[12]);
  const head = headGeom(P, s), hw = head.w;
  const headBase = { x: head.x - Math.sin(head.ang) * hw * 0.5, y: head.y + Math.cos(head.ang) * hw * 0.5 };

  // ---- Angel wings (behind everything)
  if (pAng >= 0) {
    const e = easeOut(Math.min(1, pAng * 4)) * (pAng > 0.85 ? (1 - pAng) / 0.15 : 1);
    const c = lerp(sh, hip, 0.25), flap = Math.sin(now * 14) * 0.3;
    for (const k of [1, -1]) {
      ctx.save();
      ctx.translate(c.x, c.y); ctx.rotate(spineAng); ctx.scale(k * e, e); ctx.rotate(-0.15 - flap);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(s * 0.6, -s * 1.1, s * 1.7, -s * 0.9);
      for (let i = 0; i < 4; i++) {
        const x0 = s * (1.7 - i * 0.38), y0 = -s * (0.9 - i * 0.32);
        ctx.quadraticCurveTo(x0 + s * 0.05, y0 + s * 0.35, x0 - s * 0.38, y0 + s * 0.32);
      }
      ctx.closePath();
      ctx.globalAlpha = 0.95;
      fillStroke(ctx, WHITE, ol);
      ctx.restore();
    }
  }

  // ---- Legs: striped tights and curly shoes with bells
  for (const side of ['L', 'R']) {
    const I = side === 'L' ? [23, 25, 27, 29, 31] : [24, 26, 28, 30, 32];
    const pts = [P[I[0]], P[I[1]], P[I[2]]], w = s * 0.17;
    limb(ctx, pts, w, WHITE, ol);
    ctx.setLineDash([s * 0.09, s * 0.09]);
    poly(ctx, pts); ctx.strokeStyle = pal.stripe; ctx.lineWidth = w; ctx.lineCap = 'butt'; ctx.stroke();
    ctx.setLineDash([]);
    // Shoe
    const heel = P[I[3]], toe = P[I[4]], u = unit(heel, toe);
    const tip = add(heel, u, dist(heel, toe) * 1.5 + s * 0.05);
    limb(ctx, [P[I[2]], heel, tip], s * 0.2, pal.shoe, ol);
    const kicking = pKick >= 0 && side === o.side;
    const wag = kicking ? Math.sin(now * 30) * 0.5 : 0;
    const up = { x: -dir.x, y: -dir.y };
    const curl = add(add(tip, u, s * 0.14), up, s * 0.16);
    ctx.lineCap = 'round';
    for (const [col, lw] of [[INK, s * 0.1 + ol * 2], [pal.shoe, s * 0.1]]) {
      ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo(tip.x + u.x * s * 0.2, tip.y + u.y * s * 0.2, curl.x + Math.cos(wag) * 0, curl.y);
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke();
    }
    ctx.save();
    if (kicking) { ctx.shadowColor = GOLD; ctx.shadowBlur = s * 0.4; }
    circle(ctx, curl.x + Math.sin(now * 30) * (kicking ? s * 0.05 : 0), curl.y, s * (kicking ? 0.09 : 0.06));
    fillStroke(ctx, GOLD, ol * 0.8);
    ctx.restore();
  }

  // ---- Tunic
  const bulge = 0.12 + (pHo >= 0 ? Math.sin(Math.PI * pHo) * (0.55 + 0.12 * Math.sin(now * 28)) : 0);
  const shL = add(P[11], outL, s * 0.08), shR = add(P[12], outR, s * 0.08);
  const hipL = P[23], hipR = P[24];
  const hemL = add(add(hip, unit(hip, hipL), dist(hip, hipL) * 2.0 + s * 0.1), dir, s * 0.38);
  const hemR = add(add(hip, unit(hip, hipR), dist(hip, hipR) * 2.0 + s * 0.1), dir, s * 0.38);
  const sideCtl = (a, b, out) => add(lerp(a, b, 0.55), out, s * bulge * 1.6);
  const ctlL = sideCtl(shL, hemL, outL), ctlR = sideCtl(shR, hemR, outR);
  ctx.beginPath();
  ctx.moveTo(shL.x, shL.y);
  ctx.quadraticCurveTo(ctlL.x, ctlL.y, hemL.x, hemL.y);
  const zig = 6;
  for (let i = 1; i <= zig * 2; i++) {
    const p = lerp(hemL, hemR, i / (zig * 2));
    const q = i % 2 ? add(p, dir, s * 0.13) : p;
    ctx.lineTo(q.x, q.y);
  }
  ctx.quadraticCurveTo(ctlR.x, ctlR.y, shR.x, shR.y);
  ctx.closePath();
  ctx.lineJoin = 'round';
  fillStroke(ctx, pal.tunic, ol);

  // Belt + buckle
  const bt = 0.8;
  const curveAt = (a, c, b, t) => ({ x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t * t * b.y });
  const bL = curveAt(shL, ctlL, hemL, bt), bR = curveAt(shR, ctlR, hemR, bt);
  ctx.lineCap = 'butt';
  poly(ctx, [bL, bR]); ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = s * 0.13; ctx.stroke();
  const bm = mid(bL, bR);
  ctx.save(); ctx.translate(bm.x, bm.y); ctx.rotate(spineAng);
  ctx.strokeStyle = GOLD; ctx.lineWidth = s * 0.04; ctx.strokeRect(-s * 0.1, -s * 0.08, s * 0.2, s * 0.16);
  ctx.restore();
  // Buttons
  for (const t of [0.3, 0.5]) { const b = lerp(sh, hip, t); circle(ctx, b.x, b.y, s * 0.045); fillStroke(ctx, GOLD, ol * 0.7); }

  // Topper: string of blinking lights wrapped around the tunic
  if (pTop >= 0) {
    const pts = [];
    for (let i = 0; i <= 5; i++) {
      const t = 0.12 + i * 0.13;
      const a = curveAt(shL, ctlL, hemL, t), b = curveAt(shR, ctlR, hemR, t);
      pts.push(lerp(a, b, i % 2 ? 0.95 : 0.05));
    }
    poly(ctx, pts); ctx.strokeStyle = '#0d3b16'; ctx.lineWidth = Math.max(2, s * 0.02); ctx.lineCap = 'round'; ctx.stroke();
    let n = 0;
    for (let i = 0; i < pts.length - 1; i++) for (const t of [0.2, 0.5, 0.8]) {
      const b = lerp(pts[i], pts[i + 1], t), on = (Math.floor(now * 8) + n) % 3 !== 0;
      ctx.save();
      if (on) { ctx.shadowColor = BULBS[n % 5]; ctx.shadowBlur = s * 0.25; }
      ctx.beginPath(); ctx.ellipse(b.x, b.y, s * 0.035, s * 0.055, 0, 0, TAU);
      ctx.fillStyle = on ? BULBS[n % 5] : '#444'; ctx.fill();
      ctx.restore();
      n++;
    }
  }

  // Collar: pointy zig-zag
  const neck = lerp(sh, headBase, 0.1);
  const cw = s * 0.42;
  for (let i = 0; i < 5; i++) {
    const t0 = -1 + i * 0.4, t1 = t0 + 0.4;
    const a = add(neck, outR, cw * t0), b = add(neck, outR, cw * t1), m = add(add(neck, outR, cw * (t0 + 0.2)), dir, s * 0.2);
    poly(ctx, [a, b, m]); ctx.closePath();
    fillStroke(ctx, i % 2 ? pal.hat : WHITE, ol * 0.8);
  }

  // ---- Arms: sleeves, fur cuffs, hands
  for (const side of ['L', 'R']) {
    const I = side === 'L' ? [11, 13, 15, 17, 19, 21] : [12, 14, 16, 18, 20, 22];
    const shp = P[I[0]], el = P[I[1]], wr = P[I[2]];
    limb(ctx, [shp, el, lerp(el, wr, 0.9)], s * 0.17, pal.tunic, ol);
    limb(ctx, [lerp(el, wr, 0.8), lerp(el, wr, 0.97)], s * 0.22, WHITE, ol);
  }
  // Hands are drawn after the head (below) so they can rest on top of it.
  const drawHands = () => {
    for (const I of [[15, 17, 19, 21], [16, 18, 20, 22]]) {
      const wr = P[I[0]], hand = lerp(wr, mid(P[I[1]], P[I[2]]), 0.55);
      circle(ctx, hand.x, hand.y, s * 0.1); fillStroke(ctx, SKIN, ol);
      const th = lerp(wr, P[I[3]], 0.9);
      circle(ctx, th.x, th.y, s * 0.045); fillStroke(ctx, SKIN, ol * 0.8);
    }
  };

  // ---- Neck + head
  limb(ctx, [sh, headBase], s * 0.14, SKIN, ol);
  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(head.ang);
  // Pointy ears
  for (const k of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(k * 0.42 * hw, -0.14 * hw); ctx.lineTo(k * 1.02 * hw, -0.52 * hw); ctx.lineTo(k * 0.48 * hw, 0.16 * hw); ctx.closePath();
    fillStroke(ctx, SKIN, ol);
    ctx.beginPath(); ctx.moveTo(k * 0.5 * hw, -0.06 * hw); ctx.lineTo(k * 0.85 * hw, -0.4 * hw);
    ctx.strokeStyle = '#e88f86'; ctx.lineWidth = hw * 0.05; ctx.stroke();
  }
  // Face
  ctx.beginPath(); ctx.ellipse(0, 0, 0.52 * hw, 0.56 * hw, 0, 0, TAU); fillStroke(ctx, SKIN, ol);
  ctx.fillStyle = 'rgba(255, 110, 120, .45)';
  for (const k of [-1, 1]) { circle(ctx, k * 0.3 * hw, 0.2 * hw, 0.1 * hw); ctx.fill(); }
  ctx.fillStyle = '#b5703f';
  for (const k of [-1, 1]) for (const [fx2, fy] of [[0.24, 0.12], [0.32, 0.1], [0.28, 0.16]]) { circle(ctx, k * fx2 * hw, fy * hw, 0.018 * hw); ctx.fill(); }
  // Eyes
  for (const k of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(k * 0.18 * hw, -0.04 * hw, 0.06 * hw, 0.085 * hw, 0, 0, TAU); ctx.fillStyle = INK; ctx.fill();
    circle(ctx, k * 0.18 * hw + 0.02 * hw, -0.07 * hw, 0.022 * hw); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.beginPath(); ctx.arc(k * 0.18 * hw, -0.2 * hw, 0.08 * hw, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = hw * 0.035; ctx.lineCap = 'round'; ctx.stroke();
  }
  // Ho ho ho: Santa beard
  if (pHo >= 0) {
    const e = easeOut(Math.min(1, pHo * 4));
    ctx.fillStyle = WHITE; ctx.strokeStyle = INK; ctx.lineWidth = ol;
    for (let i = 0; i <= 6; i++) {
      const a = 0.1 * Math.PI + i * (0.8 * Math.PI / 6);
      circle(ctx, Math.cos(a) * 0.42 * hw, 0.18 * hw + Math.sin(a) * 0.42 * hw, 0.19 * hw * e); ctx.fill(); ctx.stroke();
    }
    for (let i = 0; i <= 6; i++) {
      const a = 0.1 * Math.PI + i * (0.8 * Math.PI / 6);
      circle(ctx, Math.cos(a) * 0.42 * hw, 0.18 * hw + Math.sin(a) * 0.42 * hw, 0.19 * hw * e - ol / 2); ctx.fill();
    }
  }
  // Mouth
  if (pHo >= 0) {
    ctx.beginPath(); ctx.ellipse(0, 0.3 * hw, 0.13 * hw, (0.07 + 0.07 * Math.abs(Math.sin(now * 18))) * hw, 0, 0, TAU);
    ctx.fillStyle = '#7a1020'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = ol * 0.8; ctx.stroke();
    // moustache
    for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(k * 0.12 * hw, 0.2 * hw, 0.14 * hw, 0.07 * hw, k * 0.3, 0, TAU); fillStroke(ctx, WHITE, ol * 0.8); }
  } else {
    ctx.beginPath(); ctx.arc(0, 0.2 * hw, 0.17 * hw, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = INK; ctx.lineWidth = hw * 0.04; ctx.lineCap = 'round'; ctx.stroke();
  }
  // Nose (a glowing red one when you're a reindeer)
  if (pDeer >= 0) {
    ctx.save(); ctx.shadowColor = '#ff2020'; ctx.shadowBlur = hw * (0.6 + 0.4 * Math.sin(now * 12));
    circle(ctx, 0, 0.11 * hw, 0.13 * hw * (1 + 0.12 * Math.sin(now * 12))); fillStroke(ctx, '#ff2a2a', ol);
    circle(ctx, -0.04 * hw, 0.07 * hw, 0.035 * hw); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.restore();
  } else {
    circle(ctx, 0, 0.11 * hw, 0.065 * hw); ctx.fillStyle = SKIN_DARK; ctx.fill();
  }
  // Hat with a floppy tip
  const sway = Math.sin(now * 2.5 + (o.seed || 0)) * 0.12 * hw + (pKick >= 0 ? Math.sin(now * 25) * 0.2 * hw : 0);
  const tip = { x: 0.85 * hw + sway, y: -1.25 * hw };
  ctx.beginPath();
  ctx.moveTo(-0.55 * hw, -0.42 * hw);
  ctx.quadraticCurveTo(-0.2 * hw, -1.6 * hw, tip.x, tip.y);
  ctx.quadraticCurveTo(0.25 * hw, -1.0 * hw, 0.55 * hw, -0.42 * hw);
  ctx.closePath();
  fillStroke(ctx, pal.hat, ol);
  ctx.beginPath(); ctx.roundRect(-0.62 * hw, -0.56 * hw, 1.24 * hw, 0.25 * hw, 0.12 * hw); fillStroke(ctx, WHITE, ol);
  circle(ctx, tip.x, tip.y, 0.15 * hw); fillStroke(ctx, WHITE, ol);
  // Reindeer antlers
  if (pDeer >= 0) {
    const e = easeOut(Math.min(1, pDeer * 3)) * (pDeer > 0.85 ? (1 - pDeer) / 0.15 : 1);
    for (const k of [-1, 1]) {
      const base = { x: k * 0.4 * hw, y: -0.55 * hw };
      const top = { x: k * (0.4 + 0.55 * e) * hw, y: (-0.55 - 1.0 * e) * hw };
      const t1a = lerp(base, top, 0.45), t1b = { x: t1a.x + k * 0.4 * e * hw, y: t1a.y - 0.15 * e * hw };
      const t2a = lerp(base, top, 0.75), t2b = { x: t2a.x - k * 0.25 * e * hw, y: t2a.y - 0.35 * e * hw };
      for (const [a, b] of [[base, top], [t1a, t1b], [t2a, t2b]]) limb(ctx, [a, b], 0.1 * hw, BROWN, ol);
    }
  }
  // Angel halo
  if (pAng >= 0) {
    ctx.save(); ctx.shadowColor = GOLD; ctx.shadowBlur = hw * 0.5;
    ctx.beginPath(); ctx.ellipse(0, -1.6 * hw, 0.5 * hw, 0.13 * hw, 0, 0, TAU);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 0.08 * hw; ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  drawHands();

  // Tree topper star, floating above the head
  if (pTop >= 0) {
    const e = easeOut(Math.min(1, pTop * 4)) * (pTop > 0.85 ? (1 - pTop) / 0.15 : 1);
    const sx = head.x, sy = head.y - hw * 2.1 + Math.sin(now * 5) * hw * 0.08;
    ctx.save();
    ctx.shadowColor = GOLD; ctx.shadowBlur = hw * 0.9;
    star(ctx, sx, sy, hw * 0.65 * e, Math.sin(now * 3) * 0.3);
    fillStroke(ctx, GOLD, ol);
    ctx.restore();
  }

  if (o.label) {
    const y = head.y - hw * (pTop >= 0 ? 3.0 : 1.75);
    ctx.save();
    ctx.font = `${Math.max(14, s * 0.22)}px Creepster, Impact, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(o.label, head.x, y);
    ctx.fillStyle = o.color; ctx.fillText(o.label, head.x, y);
    ctx.restore();
  }
}

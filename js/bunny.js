// Easter bunny costume: fluffy suit, long ears, whiskers, buck teeth, big feet.

import { drawToon, TAU, INK, lerp, mid, dist, add, unit, pulse, limb, fillStroke, circle, poly } from './toon.js';

const PALETTES = [
  { fur: '#ffc2e0', dark: '#e98bbd', belly: '#fff5fb', bow: '#9b4dff', inner: '#ff8cc6' },
  { fur: '#bfe0ff', dark: '#7fb5ef', belly: '#f5faff', bow: '#ffb31a', inner: '#ff9ec9' },
];
const EGG_COLORS = ['#ff8fc7', '#8fd3ff', '#b5f28c', '#ffe680', '#c9a4ff'];

export function egg(ctx, x, y, rx, ry, color, ol, rot = 0, band = '#fff') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(0, -ry);
    ctx.bezierCurveTo(rx * 0.9, -ry, rx, ry * 0.2, rx, ry * 0.35);
    ctx.bezierCurveTo(rx, ry * 0.85, rx * 0.5, ry, 0, ry);
    ctx.bezierCurveTo(-rx * 0.5, ry, -rx, ry * 0.85, -rx, ry * 0.35);
    ctx.bezierCurveTo(-rx, ry * 0.2, -rx * 0.9, -ry, 0, -ry);
  };
  path(); ctx.fillStyle = color; ctx.fill();
  ctx.save(); path(); ctx.clip();
  ctx.strokeStyle = band; ctx.lineWidth = ry * 0.12; ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) ctx.lineTo(-rx + i * rx / 4, (i % 2 ? -0.05 : 0.15) * ry);
  ctx.stroke();
  ctx.fillStyle = band;
  for (const [dx, dy] of [[-0.4, -0.45], [0.35, -0.4], [0, 0.6], [-0.45, 0.55], [0.45, 0.55]]) { circle(ctx, dx * rx, dy * ry, ry * 0.07); ctx.fill(); }
  ctx.restore();
  path(); ctx.strokeStyle = INK; ctx.lineWidth = ol; ctx.stroke();
  ctx.restore();
}

function ear(ctx, g, k, len, bend, pal, wiggle) {
  const hw = g.hw, ol = g.ol;
  ctx.save();
  ctx.translate(k * 0.22 * hw, -0.42 * hw);
  ctx.rotate(k * 0.18 + wiggle);
  const seg = len * hw * 0.55;
  const part = (l) => {
    ctx.beginPath(); ctx.ellipse(0, -l / 2, 0.16 * hw, l / 2 + 0.05 * hw, 0, 0, TAU); fillStroke(ctx, pal.fur, ol);
    ctx.beginPath(); ctx.ellipse(0, -l / 2, 0.08 * hw, l / 2 - 0.04 * hw, 0, 0, TAU); ctx.fillStyle = pal.inner; ctx.fill();
  };
  part(seg);
  ctx.translate(0, -seg + 0.04 * hw);
  ctx.rotate(bend * k);
  part(seg * 0.9);
  ctx.restore();
}

const style = (pal, idx) => ({
  legW: 0.24, armW: 0.2, leg: pal.fur, sleeve: pal.fur, hand: pal.belly, skin: pal.fur, faceColor: pal.fur, neck: pal.fur,
  shoe: (ctx, g, side, an, heel, tip) => {
    const c = lerp(heel, tip, 0.55), a = Math.atan2(tip.y - heel.y, tip.x - heel.x), l = dist(heel, tip) * 0.75 + g.s * 0.1;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, l, g.s * 0.13, a, 0, TAU); fillStroke(ctx, pal.fur, g.ol);
    ctx.fillStyle = pal.inner;
    for (const t of [0.3, 0.55, 0.8]) { const q = lerp(c, tip, t); circle(ctx, q.x, q.y, g.s * 0.035); ctx.fill(); }
  },
  torso: { color: pal.fur, flare: 1.7, drop: 0.25, bulge: 0.14, hem: 'round' },
  bulge: g => 0.3 * pulse(g.prog('carrot')),
  faceOpts: g => ({ brows: false, mouth: false, nose: false, eyeR: 1.35, cheekR: 0.1 + 0.08 * pulse(g.prog('carrot')) }),
  labelUp: 2.4,

  behind: (ctx, g) => {
    // Giant Egg, part 1: the top of the shell, flying off after it hatches
    const p = g.prog('egg');
    if (p < 0.55) return;
    const { s, sh, hip } = g, c = lerp(sh, hip, 0.35);
    const k = (p - 0.55) / 0.45;
    ctx.save();
    ctx.translate(c.x + k * s * 1.2, c.y - k * s * 3);
    ctx.rotate(k * 2.5);
    ctx.beginPath(); ctx.rect(-s * 2, -s * 3, s * 4, s * 3); ctx.clip();
    egg(ctx, 0, 0, s * 1.25, s * 2.0, EGG_COLORS[idx * 2], g.ol);
    ctx.restore();
  },

  afterTorso: (ctx, g) => {
    const { s, sh, hip, ol } = g;
    const c = lerp(sh, hip, 0.62);
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(g.spineAng);
    const b = 1 + 0.35 * pulse(g.prog('carrot'));
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.34 * b, s * 0.48, 0, 0, TAU); ctx.fillStyle = pal.belly; ctx.fill();
    ctx.restore();
    // Bow tie
    const n = lerp(sh, g.headBase, 0.15);
    ctx.save(); ctx.translate(n.x, n.y); ctx.rotate(g.spineAng);
    for (const k of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(k * s * 0.22, -s * 0.11); ctx.lineTo(k * s * 0.22, s * 0.11); ctx.closePath();
      fillStroke(ctx, pal.bow, ol);
    }
    circle(ctx, 0, 0, s * 0.05); fillStroke(ctx, pal.bow, ol);
    ctx.restore();
  },

  headBack: (ctx, g) => {
    const pe = pulse(g.prog('ears'), 0.2, 0.2);
    const wig = pe > 0 ? Math.sin(g.now * 22) * 0.25 * pe : Math.sin(g.now * 2 + g.seed) * 0.05;
    const len = 1.35 + 1.1 * pe;
    ear(ctx, g, -1, len, 0.1 * (1 - pe), pal, wig);
    ear(ctx, g, 1, len, 1.1 * (1 - pe), pal, -wig);
  },

  faceExtra: (ctx, g) => {
    const hw = g.hw, ol = g.ol;
    const chew = g.prog('carrot') >= 0 ? Math.abs(Math.sin(g.now * 16)) * 0.05 * hw : 0;
    // Whiskers
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1, hw * 0.018); ctx.lineCap = 'round';
    for (const k of [-1, 1]) for (const a of [-0.15, 0, 0.15]) {
      ctx.beginPath(); ctx.moveTo(k * 0.12 * hw, 0.17 * hw); ctx.lineTo(k * 0.6 * hw, (0.13 + a) * hw); ctx.stroke();
    }
    // Teeth, mouth, nose
    ctx.beginPath(); ctx.rect(-0.07 * hw, 0.24 * hw + chew, 0.065 * hw, 0.1 * hw); ctx.rect(0.005 * hw, 0.24 * hw + chew, 0.065 * hw, 0.1 * hw);
    fillStroke(ctx, '#fff', ol * 0.6);
    ctx.beginPath(); ctx.moveTo(-0.12 * hw, 0.2 * hw); ctx.quadraticCurveTo(-0.06 * hw, 0.27 * hw, 0, 0.2 * hw);
    ctx.quadraticCurveTo(0.06 * hw, 0.27 * hw, 0.12 * hw, 0.2 * hw);
    ctx.strokeStyle = INK; ctx.lineWidth = hw * 0.03; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.07 * hw, 0.08 * hw); ctx.lineTo(0.07 * hw, 0.08 * hw); ctx.lineTo(0, 0.17 * hw); ctx.closePath();
    fillStroke(ctx, pal.inner, ol * 0.6);
  },

  front: (ctx, g) => {
    const { s, P, now, ol } = g;
    // Egg Basket
    const pb = pulse(g.prog('basket'), 0.15, 0.15);
    if (pb > 0) {
      const c = add(mid(P[15], P[16]), g.dir, s * 0.2);
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(g.spineAng); ctx.scale(pb, pb);
      ctx.beginPath(); ctx.arc(0, -s * 0.05, s * 0.36, Math.PI, TAU);
      ctx.strokeStyle = INK; ctx.lineWidth = s * 0.07 + ol * 2; ctx.stroke(); ctx.strokeStyle = '#c68642'; ctx.lineWidth = s * 0.07; ctx.stroke();
      EGG_COLORS.slice(0, 3).forEach((col, i) => egg(ctx, (i - 1) * s * 0.22, -s * 0.06, s * 0.11, s * 0.15, col, ol * 0.7, (i - 1) * 0.3));
      ctx.beginPath(); ctx.roundRect(-s * 0.42, -s * 0.05, s * 0.84, s * 0.4, s * 0.08); fillStroke(ctx, '#d99a55', ol);
      ctx.strokeStyle = '#a8692f'; ctx.lineWidth = Math.max(1.5, s * 0.02);
      for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-s * 0.42 + i * s * 0.14, -s * 0.05); ctx.lineTo(-s * 0.42 + i * s * 0.14, s * 0.35); ctx.stroke(); }
      for (let j = 1; j < 3; j++) { ctx.beginPath(); ctx.moveTo(-s * 0.42, -s * 0.05 + j * s * 0.13); ctx.lineTo(s * 0.42, -s * 0.05 + j * s * 0.13); ctx.stroke(); }
      ctx.restore();
    }
    // Carrot Crunch: a carrot in the hand nearest the mouth, getting shorter
    const pc = g.prog('carrot');
    if (pc >= 0) {
      const hand = dist(P[15], P[0]) < dist(P[16], P[0]) ? P[15] : P[16];
      const mouth = { x: g.head.x, y: g.head.y + g.hw * 0.3 };
      const u = unit(hand, mouth), len = s * 0.55 * (1 - 0.65 * Math.min(1, pc * 1.3));
      const tipP = add(hand, u, len * 0.8), back = add(hand, u, -len * 0.2), n = { x: -u.y, y: u.x };
      ctx.beginPath(); ctx.moveTo(add(back, n, s * 0.08).x, add(back, n, s * 0.08).y);
      ctx.lineTo(tipP.x, tipP.y); ctx.lineTo(add(back, n, -s * 0.08).x, add(back, n, -s * 0.08).y); ctx.closePath();
      fillStroke(ctx, '#ff8c1a', ol);
      for (const a of [-0.5, 0, 0.5]) {
        const d = { x: -u.x * Math.cos(a) - -u.y * Math.sin(a), y: -u.x * Math.sin(a) + -u.y * Math.cos(a) };
        limb(ctx, [back, add(back, d, s * 0.22)], s * 0.05, '#3fbf3f', ol * 0.7);
      }
    }
    // Giant Egg, part 2: the shell around the body (bottom half stays after hatching)
    const pe = g.prog('egg');
    if (pe >= 0) {
      const c = lerp(g.sh, g.hip, 0.35);
      ctx.save();
      if (pe >= 0.55) { ctx.beginPath(); ctx.rect(c.x - s * 2, c.y, s * 4, s * 3); ctx.clip(); }
      ctx.globalAlpha = pe < 0.55 ? 0.78 : 0.92;
      const wob = pe < 0.55 ? Math.sin(now * 30) * 0.06 * Math.min(1, pe * 3) : 0;
      egg(ctx, c.x, c.y, s * 1.25, s * 2.0, EGG_COLORS[idx * 2], ol, wob);
      ctx.restore();
      if (pe > 0.3 && pe < 0.55) {       // cracks
        ctx.beginPath(); ctx.moveTo(c.x - s * 1.25, c.y);
        for (let i = 1; i <= 8; i++) ctx.lineTo(c.x - s * 1.25 + i * s * 0.3125, c.y + (i % 2 ? -s * 0.12 : s * 0.05));
        ctx.strokeStyle = INK; ctx.lineWidth = ol * 1.2; ctx.stroke();
      }
    }
  },
});

const STYLES = PALETTES.map(style);
export function drawBunny(ctx, P, o) { drawToon(ctx, P, o, STYLES[o.index || 0]); }

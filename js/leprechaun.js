// Leprechaun costume: green tailcoat, top hat with buckle, ginger beard,
// breeches, white stockings and buckled shoes.

import { drawToon, TAU, INK, lerp, mid, dist, add, unit, pulse, limb, fillStroke, circle, poly, shamrock } from './toon.js';

const PALETTES = [
  { coat: '#1f9d47', dark: '#137034', hat: '#1f9d47', beard: '#e0731f', skin: '#f6c79c' },
  { coat: '#0f7a3a', dark: '#0a5428', hat: '#2f6b2f', beard: '#c0392b', skin: '#e7b48d' },
];
const GOLD = '#ffd23f';
const RAINBOW = ['#ff3b3b', '#ff9f1c', '#ffe14d', '#3fd16b', '#3b8bff', '#9b4dff'];

function topHat(ctx, hw, pal, ol) {
  ctx.beginPath(); ctx.moveTo(-0.38 * hw, -0.5 * hw); ctx.lineTo(-0.42 * hw, -1.45 * hw); ctx.lineTo(0.42 * hw, -1.45 * hw); ctx.lineTo(0.38 * hw, -0.5 * hw); ctx.closePath();
  fillStroke(ctx, pal.hat, ol);
  ctx.beginPath(); ctx.rect(-0.39 * hw, -0.78 * hw, 0.78 * hw, 0.2 * hw); fillStroke(ctx, '#1b1b1b', ol * 0.8);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 0.05 * hw; ctx.strokeRect(-0.12 * hw, -0.76 * hw, 0.24 * hw, 0.16 * hw);
  shamrock(ctx, 0.3 * hw, -0.82 * hw, 0.14 * hw, 0.3, '#3fd16b', ol * 0.6);
  ctx.beginPath(); ctx.ellipse(0, -0.5 * hw, 0.72 * hw, 0.12 * hw, 0, 0, TAU); fillStroke(ctx, pal.hat, ol);
}

const style = pal => ({
  legW: 0.19, armW: 0.17, leg: pal.dark, lowerLeg: '#fbfbf7', lowerFrom: 0.45, sleeve: pal.coat, cuff: '#fbfbf7',
  skin: pal.skin,
  shoe: (ctx, g, side, an, heel, tip) => {
    limb(ctx, [an, heel, tip], g.s * 0.2, '#1b1b1b', g.ol);
    const b = lerp(heel, tip, 0.55), jig = g.prog('jig') >= 0;
    ctx.save();
    if (jig) { ctx.shadowColor = GOLD; ctx.shadowBlur = g.s * 0.4; }
    ctx.strokeStyle = GOLD; ctx.lineWidth = g.s * 0.035;
    ctx.strokeRect(b.x - g.s * 0.07, b.y - g.s * 0.07, g.s * 0.14, g.s * 0.12);
    ctx.restore();
  },
  torso: { color: pal.coat, flare: 1.5, drop: 0.35, bulge: 0.08, hem: 'tails', belt: '#1b1b1b', beltAt: 0.78, buckle: GOLD },
  faceOpts: { mouth: false, brow: '#b4541a', cheekR: 0.13, noseR: 0.09, noseColor: 'rgba(230, 110, 90, .55)' },
  labelUp: 2.1,

  behind: (ctx, g) => {
    // Rainbow arching overhead, with a pot of gold at the end
    const p = g.prog('rainbow');
    if (p < 0) return;
    const { s, sh, ol } = g;
    const grow = Math.min(1, p / 0.3), fade = p > 0.85 ? (1 - p) / 0.15 : 1;
    const c = { x: sh.x, y: sh.y + s * 0.2 };
    ctx.save(); ctx.globalAlpha = 0.9 * fade; ctx.lineCap = 'butt';
    RAINBOW.forEach((col, i) => {
      ctx.beginPath(); ctx.arc(c.x, c.y, s * (2.4 - i * 0.14), Math.PI, Math.PI + Math.PI * grow);
      ctx.strokeStyle = col; ctx.lineWidth = s * 0.15; ctx.stroke();
    });
    ctx.restore();
    if (grow >= 1) {
      const px = c.x + s * 1.75, py = c.y + s * 0.15;
      ctx.save(); ctx.globalAlpha = fade;
      ctx.fillStyle = GOLD;
      for (let i = 0; i < 7; i++) { circle(ctx, px + (i - 3) * s * 0.09, py - s * 0.32 - Math.abs(Math.sin(i)) * s * 0.08, s * 0.08); fillStroke(ctx, GOLD, ol * 0.6); }
      ctx.beginPath(); ctx.arc(px, py - s * 0.3, s * 0.42, 0.05 * Math.PI, 0.95 * Math.PI); ctx.closePath();
      fillStroke(ctx, '#1b1b1b', ol);
      ctx.restore();
    }
  },

  afterTorso: (ctx, g) => {
    const { s, sh, hip, ol } = g;
    for (const t of [0.22, 0.4, 0.58]) {
      const b = lerp(sh, hip, t);
      circle(ctx, b.x, b.y, s * 0.045); fillStroke(ctx, GOLD, ol * 0.7);
    }
    // White shirt collar
    const n = lerp(sh, g.headBase, 0.12);
    for (const k of [-1, 1]) {
      const a = add(n, g.outR, k * s * 0.2);
      poly(ctx, [n, a, add(add(n, g.outR, k * s * 0.1), g.dir, s * 0.22)]); ctx.closePath();
      fillStroke(ctx, '#fbfbf7', ol * 0.8);
    }
  },

  headBack: (ctx, g) => {
    const hw = g.hw;
    for (const k of [-1, 1]) { circle(ctx, k * 0.48 * hw, -0.08 * hw, 0.16 * hw); fillStroke(ctx, pal.beard, g.ol); }
    // Hair on top (shows when the hat flies off)
    ctx.beginPath(); ctx.ellipse(0, -0.3 * hw, 0.5 * hw, 0.32 * hw, 0, Math.PI, TAU); ctx.closePath();
    fillStroke(ctx, pal.beard, g.ol);
  },

  headFront: (ctx, g) => {
    const hw = g.hw, ol = g.ol;
    // Beard, moustache, smile
    ctx.fillStyle = pal.beard; ctx.strokeStyle = INK; ctx.lineWidth = ol;
    const beard = [];
    for (let i = 0; i <= 7; i++) { const a = 0.05 * Math.PI + i * (0.9 * Math.PI / 7); beard.push([Math.cos(a) * 0.44 * hw, 0.12 * hw + Math.sin(a) * 0.42 * hw]); }
    for (const [x, y] of beard) { circle(ctx, x, y, 0.17 * hw); ctx.fill(); ctx.stroke(); }
    for (const [x, y] of beard) { circle(ctx, x, y, 0.17 * hw - ol / 2); ctx.fill(); }
    ctx.beginPath(); ctx.arc(0, 0.24 * hw, 0.1 * hw, 0.1 * Math.PI, 0.9 * Math.PI); ctx.fillStyle = '#7a1020'; ctx.fill();
    for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(k * 0.12 * hw, 0.2 * hw, 0.14 * hw, 0.065 * hw, k * 0.35, 0, TAU); fillStroke(ctx, pal.beard, ol * 0.8); }
    // Top hat (Hat Tip: it pops up and spins)
    const p = g.prog('hattip');
    ctx.save();
    if (p >= 0) {
      const e = Math.sin(Math.PI * p);
      ctx.translate(0, -e * hw * 2.6 - hw);       // spin around the hat's middle
      ctx.rotate(p * TAU * 2);
      ctx.translate(0, hw);
    }
    topHat(ctx, hw, pal, ol);
    ctx.restore();
  },

  front: (ctx, g) => {
    // Shamrock Shower: a giant spinning shamrock overhead
    const p = pulse(g.prog('shamrock'), 0.2, 0.2);
    if (p > 0) shamrock(ctx, g.head.x, g.head.y - g.hw * 2.6, g.hw * 0.8 * p, g.now * 2, '#3fd16b', g.ol);
  },
});

const STYLES = PALETTES.map(style);
export function drawLeprechaun(ctx, P, o) { drawToon(ctx, P, o, STYLES[o.index || 0]); }

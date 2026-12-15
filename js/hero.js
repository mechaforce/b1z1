// Superhero costume: suit, cape, mask, chest emblem, boots and gloves.

import { drawToon, TAU, INK, lerp, mid, dist, add, unit, pulse, limb, fillStroke, circle, poly } from './toon.js';

const PALETTES = [
  { suit: '#12a89a', dark: '#0b6f66', cape: '#ff7a1a', accent: '#ffe14d', hair: '#2b1a10', skin: '#f6c79c' },
  { suit: '#7b3fe4', dark: '#4f24a3', cape: '#e0247a', accent: '#5cf2ff', hair: '#16121f', skin: '#c68b5e' },
];

function bolt(ctx, r, color, ol) {
  ctx.beginPath();
  const pts = [[0.15, -0.75], [-0.4, 0.1], [-0.02, 0.1], [-0.18, 0.78], [0.42, -0.15], [0.04, -0.15], [0.22, -0.75]];
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * r, y * r) : ctx.moveTo(x * r, y * r)));
  ctx.closePath();
  fillStroke(ctx, color, ol);
}

const style = pal => ({
  legW: 0.18, armW: 0.17, leg: pal.suit, lowerLeg: pal.accent, lowerFrom: 0.5, sleeve: pal.suit,
  cuff: pal.accent, hand: pal.accent, skin: pal.skin,
  shoe: (ctx, g, side, an, heel, tip) => limb(ctx, [an, heel, tip], g.s * 0.21, pal.accent, g.ol),
  torso: { color: pal.suit, flare: 1.25, drop: 0.12, bulge: 0.04, belt: pal.accent, beltAt: 0.86, buckle: pal.dark, buckleRound: true },
  faceOpts: { brows: false },
  labelUp: 1.6,

  // Up, Up & Away: lift off the ground
  offset: g => { const p = g.prog('fly'); return p < 0 ? null : { x: 0, y: -Math.sin(Math.PI * p) * g.s * 1.4 }; },
  under: (ctx, g) => {          // dust clouds left on the ground at take-off
    const p = g.prog('fly');
    if (p < 0) return;
    ctx.save(); ctx.globalAlpha = 0.7 * (1 - p); ctx.fillStyle = '#d8d8e8';
    for (const i of [27, 28]) for (let k = -2; k <= 2; k++) {
      circle(ctx, g.P[i].x + k * g.s * 0.18 * (1 + p * 2), g.P[i].y + g.s * 0.1, g.s * (0.12 + p * 0.15)); ctx.fill();
    }
    ctx.restore();
  },

  behind: (ctx, g) => {
    const { s, now, sh, hip, dir, outL, outR, P, ol } = g;
    // Power Pose: golden rays
    const pw = pulse(g.prog('power'), 0.2, 0.2);
    if (pw > 0) {
      const c = lerp(sh, hip, 0.3);
      ctx.save(); ctx.globalAlpha = 0.4 * pw; ctx.fillStyle = '#ffe680';
      for (let i = 0; i < 14; i++) {
        const a = now * 0.8 + i * TAU / 14;
        ctx.beginPath(); ctx.moveTo(c.x, c.y);
        ctx.lineTo(c.x + Math.cos(a - 0.09) * s * 3.2, c.y + Math.sin(a - 0.09) * s * 3.2);
        ctx.lineTo(c.x + Math.cos(a + 0.09) * s * 3.2, c.y + Math.sin(a + 0.09) * s * 3.2);
        ctx.fill();
      }
      ctx.restore();
    }
    // Fly: speed lines under the feet
    const pf = g.prog('fly');
    if (pf >= 0) {
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, s * 0.03);
      for (let i = -3; i <= 3; i++) {
        const x = hip.x + i * s * 0.22, y = P[27].y + s * (0.3 + ((now * 4 + i * 0.37) % 1) * 0.6);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + s * 0.5); ctx.stroke();
      }
      ctx.restore();
    }
    // Cape
    const shake = pulse(g.prog('supershake'), 0.1, 0.15);
    const billow = Math.max(pw, shake, pulse(g.prog('flex')));
    // During the Super Shake the cape flips up so the booty can be seen.
    const width = s * (0.95 + 0.6 * billow), len = s * (1.6 + (pf >= 0 ? 0.4 : 0) - 1.0 * shake);
    const wave = Math.sin(now * 3 + g.seed) * s * 0.12 + Math.sin(now * 17) * s * 0.08 * billow;
    const a = add(P[11], outL, s * 0.02), b = add(P[12], outR, s * 0.02);
    const bot = add(sh, dir, len);
    const perpL = outL, perpR = outR;
    const bL = add(add(bot, perpL, width), { x: wave, y: 0 }), bR = add(add(bot, perpR, width), { x: wave, y: 0 });
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    const cL = add(lerp(a, bL, 0.5), perpL, s * 0.25), cR = add(lerp(b, bR, 0.5), perpR, s * 0.25);
    ctx.quadraticCurveTo(cL.x, cL.y, bL.x, bL.y);
    for (let i = 1; i <= 4; i++) {
      const q = lerp(bL, bR, i / 4), c = add(lerp(bL, bR, (i - 0.5) / 4), dir, s * (0.15 + 0.08 * Math.sin(now * 5 + i)));
      ctx.quadraticCurveTo(c.x, c.y, q.x, q.y);
    }
    ctx.quadraticCurveTo(cR.x, cR.y, b.x, b.y);
    ctx.closePath();
    fillStroke(ctx, pal.cape, ol);
  },

  afterTorso: (ctx, g) => {
    const { s, sh, hip, ol } = g;
    const c = lerp(sh, hip, 0.32);
    const glow = Math.max(pulse(g.prog('power')), pulse(g.prog('flex')));
    ctx.save();
    ctx.translate(c.x, c.y); ctx.rotate(g.spineAng);
    if (glow > 0) { ctx.shadowColor = pal.accent; ctx.shadowBlur = s * 0.6 * glow; }
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.26, s * 0.22, 0, 0, TAU); fillStroke(ctx, pal.accent, ol);
    ctx.shadowBlur = 0;
    bolt(ctx, s * 0.2, pal.dark, ol * 0.6);
    ctx.restore();
  },

  arm: (ctx, g, side, shp, el, wr) => {
    // Mega Flex: bulging biceps
    const f = pulse(g.prog('flex'), 0.2, 0.2);
    if (f <= 0) return;
    const c = add(lerp(shp, el, 0.55), { x: -g.dir.x, y: -g.dir.y }, g.s * 0.08);
    circle(ctx, c.x, c.y, g.s * (0.12 + 0.05 * f + 0.02 * Math.sin(g.now * 14)));
    fillStroke(ctx, pal.suit, g.ol);
  },

  handR: (g, side) => {
    // Super Punch: the punching fist gets huge
    const p = g.prog('punch');
    if (p < 0) return 0.11;
    const P = g.P, dL = dist(P[15], P[11]), dR = dist(P[16], P[12]);
    const punching = (dL > dR ? 'L' : 'R') === side;
    return punching ? 0.11 * (1 + 1.2 * Math.sin(Math.PI * Math.min(1, p * 1.4))) : 0.11;
  },

  headBack: (ctx, g) => {
    const hw = g.hw;
    ctx.beginPath(); ctx.ellipse(0, -0.22 * hw, 0.58 * hw, 0.45 * hw, 0, Math.PI, TAU); ctx.closePath();
    fillStroke(ctx, pal.hair, g.ol);
  },

  headFront: (ctx, g) => {
    const hw = g.hw, ol = g.ol;
    // Hair swoop
    ctx.beginPath();
    ctx.moveTo(-0.5 * hw, -0.28 * hw);
    ctx.quadraticCurveTo(-0.1 * hw, -0.75 * hw, 0.45 * hw, -0.38 * hw);
    ctx.quadraticCurveTo(0.1 * hw, -0.45 * hw, 0.05 * hw, -0.2 * hw);
    ctx.quadraticCurveTo(-0.2 * hw, -0.38 * hw, -0.5 * hw, -0.28 * hw);
    fillStroke(ctx, pal.hair, ol);
    // Mask
    ctx.beginPath(); ctx.roundRect(-0.5 * hw, -0.17 * hw, hw, 0.26 * hw, 0.12 * hw); fillStroke(ctx, pal.dark, ol);
    const laser = g.prog('laser');
    for (const k of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(k * 0.19 * hw, -0.04 * hw, 0.11 * hw, 0.07 * hw, k * -0.15, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
      circle(ctx, k * 0.18 * hw, -0.04 * hw, 0.045 * hw); ctx.fillStyle = laser >= 0 ? '#ff2a2a' : INK; ctx.fill();
    }
    // Laser Eyes: beams out to the edges of the screen
    if (laser >= 0) {
      const w = hw * (0.1 + 0.04 * Math.sin(g.now * 60)) * pulse(laser, 0.1, 0.15);
      ctx.save(); ctx.lineCap = 'round';
      for (const k of [-1, 1]) {
        const x0 = k * 0.19 * hw, y0 = -0.04 * hw, x1 = k * 40 * hw, y1 = 12 * hw;
        ctx.shadowColor = '#ff2a2a'; ctx.shadowBlur = hw * 0.6;
        ctx.strokeStyle = '#ff2a2a'; ctx.lineWidth = w * 2.2;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.shadowBlur = 0; ctx.strokeStyle = '#fff6f0'; ctx.lineWidth = w * 0.7; ctx.stroke();
      }
      ctx.restore();
    }
  },
});

const STYLES = PALETTES.map(style);
export function drawHero(ctx, P, o) { drawToon(ctx, P, o, STYLES[o.index || 0]); }

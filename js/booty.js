// The booty shake: a big cartoon booty that pokes out behind the character
// and wiggles, plus exaggerated hip swing. Shared by every theme.

import { INK } from './skeleton.js';

const TAU = Math.PI * 2;

// Booty look per theme and player.
export const BOOTY_STYLE = {
  skeleton: () => ({ fill: '#f4eedb', kind: 'bone' }),
  elves: i => ({ fill: i ? '#d7263d' : '#22a24a', kind: 'stripe', stripe: i ? '#22a24a' : '#d7263d' }),
  hero: i => ({ fill: i ? '#7b3fe4' : '#12a89a', kind: 'star', mark: i ? '#5cf2ff' : '#ffe14d' }),
  easter: i => ({ fill: i ? '#bfe0ff' : '#ffc2e0', kind: 'tail' }),
  paddy: i => ({ fill: i ? '#0a5428' : '#137034', kind: 'patch' }),
};

/** How hard the booty is shaking right now, 0..1. */
export function shakeAmount(start, now, dur) {
  if (start == null) return 0;
  const p = (now - start) / dur;
  if (p < 0 || p >= 1) return 0;
  return Math.min(1, p / 0.12) * (p > 0.85 ? (1 - p) / 0.15 : 1);
}

/** Exaggerate the hip swing: hips move a lot, knees some, feet stay put. */
export function wiggle(P, amt, now) {
  if (!amt) return P;
  const s = Math.hypot(P[11].x - P[12].x, P[11].y - P[12].y);
  const w = Math.sin(now * 22) * s * 0.22 * amt;
  const k = { 23: 1, 24: 1, 25: 0.55, 26: 0.55, 27: 0.1, 28: 0.1 };
  return P.map((q, i) => (k[i] ? { x: q.x + w * k[i], y: q.y, v: q.v } : q));
}

export function drawBooty(ctx, P, amt, now, st) {
  if (!amt) return;
  const s = Math.hypot(P[11].x - P[12].x, P[11].y - P[12].y);
  const hip = { x: (P[23].x + P[24].x) / 2, y: (P[23].y + P[24].y) / 2 };
  const sh = { x: (P[11].x + P[12].x) / 2, y: (P[11].y + P[12].y) / 2 };
  const ang = Math.atan2(hip.y - sh.y, hip.x - sh.x) - Math.PI / 2;
  const ol = Math.max(2.5, s * 0.022);
  const r = s * 0.55 * amt * (1 + 0.07 * Math.sin(now * 30));
  if (r < ol * 2) return;            // too small to draw while it grows in
  const tilt = Math.sin(now * 22) * 0.25 * amt;
  ctx.save();
  ctx.translate(hip.x, hip.y + s * 0.15);
  ctx.rotate(ang + tilt);
  // Motion lines
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, s * 0.035);
  for (const k of [-1, 1]) for (let j = 0; j < 3; j++) {
    const ph = Math.sin(now * 22 + j) > 0 === (k > 0);
    if (!ph) continue;
    ctx.beginPath(); ctx.arc(k * (r * 1.1), 0, r * (1.25 + j * 0.25), k > 0 ? -0.5 : Math.PI - 0.5, k > 0 ? 0.5 : Math.PI + 0.5); ctx.stroke();
  }
  // Two cheeks
  for (const k of [-1, 1]) {
    ctx.beginPath(); ctx.arc(k * r * 0.88, 0, r, 0, TAU);
    ctx.fillStyle = st.fill; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = ol; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(-r * 0.88, 0, r - ol / 2, 0, TAU); ctx.arc(r * 0.88, 0, r - ol / 2, 0, TAU); ctx.fillStyle = st.fill; ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, -r * 0.5); ctx.quadraticCurveTo(r * 0.06, r * 0.2, 0, r * 0.75);
  ctx.strokeStyle = INK; ctx.lineWidth = ol; ctx.stroke();
  // Decorations
  if (st.kind === 'bone') {
    ctx.strokeStyle = INK; ctx.lineWidth = ol * 0.8;
    ctx.beginPath(); ctx.moveTo(-r * 1.3, -r * 0.4); ctx.lineTo(-r * 1.1, -r * 0.2); ctx.lineTo(-r * 1.25, 0); ctx.lineTo(-r * 1.05, r * 0.2); ctx.stroke();
  } else if (st.kind === 'stripe') {
    ctx.save();
    ctx.beginPath(); ctx.arc(-r * 0.88, 0, r - ol, 0, TAU); ctx.arc(r * 0.88, 0, r - ol, 0, TAU); ctx.clip();
    ctx.strokeStyle = st.stripe; ctx.lineWidth = r * 0.18;
    for (let x = -r * 2.2; x < r * 2.2; x += r * 0.45) { ctx.beginPath(); ctx.moveTo(x, -r); ctx.lineTo(x + r * 0.5, r); ctx.stroke(); }
    ctx.restore();
  } else if (st.kind === 'star') {
    for (const k of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.16 : r * 0.38; ctx.lineTo(k * r * 0.95 + Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fillStyle = st.mark; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = ol * 0.7; ctx.stroke();
    }
  } else if (st.kind === 'patch') {
    ctx.save(); ctx.translate(r * 1.0, r * 0.1); ctx.rotate(0.2);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(-r * 0.32, -r * 0.28, r * 0.64, r * 0.56);
    ctx.setLineDash([r * 0.08, r * 0.06]); ctx.strokeStyle = INK; ctx.lineWidth = ol * 0.6;
    ctx.strokeRect(-r * 0.27, -r * 0.23, r * 0.54, r * 0.46); ctx.setLineDash([]);
    ctx.restore();
  } else if (st.kind === 'tail') {
    // A fluffy cottontail that wags out to the side
    const tx = Math.sin(now * 22) * r * 0.9, ty = r * 0.45;
    for (let i = 0; i < 7; i++) {
      const a = i * TAU / 7;
      ctx.beginPath(); ctx.arc(tx + Math.cos(a) * r * 0.22, ty + Math.sin(a) * r * 0.22, r * 0.24, 0, TAU);
      ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = ol * 0.7; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(tx, ty, r * 0.3, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
  }
  ctx.restore();
}

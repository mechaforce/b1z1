// A reusable cartoon person (legs, torso, arms, head, hands) drawn on the
// pose landmarks. Each costume theme (hero, bunny, leprechaun) passes a
// style object with colours and optional hooks to add its own details.

import { FX_DURATION } from './poses.js';
import { headGeom, INK } from './skeleton.js';

export const TAU = Math.PI * 2;
export { INK };
export const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
export const mid = (a, b) => lerp(a, b, 0.5);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const add = (a, v, k = 1) => ({ x: a.x + v.x * k, y: a.y + v.y * k });
export const unit = (a, b) => { const d = dist(a, b) || 1; return { x: (b.x - a.x) / d, y: (b.y - a.y) / d }; };
export const easeOut = t => 1 - Math.pow(1 - t, 3);
/** 0→1→0 envelope: grows in fast, holds, fades out at the end. */
export const pulse = (p, inT = 0.25, outT = 0.15) => p < 0 ? 0 : easeOut(Math.min(1, p / inT)) * (p > 1 - outT ? (1 - p) / outT : 1);

export function poly(ctx, pts) { ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y); }
export function limb(ctx, pts, w, color, ol) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  poly(ctx, pts); ctx.strokeStyle = INK; ctx.lineWidth = w + ol * 2; ctx.stroke();
  poly(ctx, pts); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
}
export function fillStroke(ctx, color, ol) { ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = ol; ctx.stroke(); }
export function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, TAU); }
export function star(ctx, x, y, r, rot, points = 5, inner = 0.45) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = rot - Math.PI / 2 + i * Math.PI / points, rr = i % 2 ? r * inner : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}
export function shamrock(ctx, x, y, r, rot, color, ol) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath(); ctx.moveTo(0, r * 0.2); ctx.quadraticCurveTo(r * 0.15, r * 0.8, r * 0.05, r * 1.1);
  ctx.strokeStyle = INK; ctx.lineWidth = r * 0.22 + ol; ctx.stroke(); ctx.strokeStyle = color; ctx.lineWidth = r * 0.22; ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.save(); ctx.rotate(-Math.PI / 2 + i * TAU / 3 + Math.PI / 2);
    ctx.beginPath();
    ctx.arc(-r * 0.22, -r * 0.42, r * 0.3, 0, TAU); ctx.arc(r * 0.22, -r * 0.42, r * 0.3, 0, TAU);
    ctx.moveTo(0, 0); ctx.lineTo(-r * 0.5, -r * 0.35); ctx.lineTo(r * 0.5, -r * 0.35); ctx.closePath();
    fillStroke(ctx, color, ol * 0.6);
    ctx.restore();
  }
  ctx.restore();
}

/** Everything a costume hook might want to know about the body. */
export function geom(P, o) {
  const s = dist(P[11], P[12]);
  if (s < 12) return null;
  const now = o.now, fx = o.fx || {};
  const prog = id => {
    const st = fx[id]; if (st == null) return -1;
    const p = (now - st) / FX_DURATION[id];
    return p >= 0 && p < 1 ? p : -1;
  };
  const sh = mid(P[11], P[12]), hip = mid(P[23], P[24]);
  const dir = unit(sh, hip);
  const head = headGeom(P, s), hw = head.w;
  return {
    P, s, now, prog, o, pal: o.palette, side: o.side, color: o.color, seed: o.seed || 0,
    ol: Math.max(2.5, s * 0.022), sh, hip, dir, perp: { x: -dir.y, y: dir.x },
    spineAng: Math.atan2(dir.y, dir.x) - Math.PI / 2,
    outL: unit(sh, P[11]), outR: unit(sh, P[12]),
    head, hw, headBase: { x: head.x - Math.sin(head.ang) * hw * 0.5, y: head.y + Math.cos(head.ang) * hw * 0.5 },
  };
}

const quadAt = (a, c, b, t) => ({ x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t * t * b.y });

// Torso outline: shoulders → (bulging sides) → hem. Saves points on g.torso
// so costumes can add belts, buttons and so on.
function torso(ctx, g, T) {
  const { P, s, hip, dir, outL, outR, ol } = g, t = T.torso || {};
  const flare = t.flare ?? 1.6, drop = t.drop ?? 0.3, bulge = (t.bulge ?? 0.1) + (T.bulge?.(g) || 0);
  const shL = add(P[11], outL, s * 0.08), shR = add(P[12], outR, s * 0.08);
  const hemL = add(add(hip, unit(hip, P[23]), dist(hip, P[23]) * flare + s * 0.08), dir, s * drop);
  const hemR = add(add(hip, unit(hip, P[24]), dist(hip, P[24]) * flare + s * 0.08), dir, s * drop);
  const ctlL = add(lerp(shL, hemL, 0.55), outL, s * bulge * 1.6), ctlR = add(lerp(shR, hemR, 0.55), outR, s * bulge * 1.6);
  ctx.beginPath();
  ctx.moveTo(shL.x, shL.y);
  ctx.quadraticCurveTo(ctlL.x, ctlL.y, hemL.x, hemL.y);
  if (t.hem === 'round') {
    const c = add(mid(hemL, hemR), dir, s * 0.3);
    ctx.quadraticCurveTo(c.x, c.y, hemR.x, hemR.y);
  } else if (t.hem === 'tails') {
    const a = add(lerp(hemL, hemR, 0.12), dir, s * 0.35), b = add(lerp(hemL, hemR, 0.88), dir, s * 0.35);
    const m1 = add(lerp(hemL, hemR, 0.3), dir, s * 0.02), m2 = add(lerp(hemL, hemR, 0.7), dir, s * 0.02);
    for (const q of [a, m1, m2, b]) ctx.lineTo(q.x, q.y);
    ctx.lineTo(hemR.x, hemR.y);
  } else ctx.lineTo(hemR.x, hemR.y);
  ctx.quadraticCurveTo(ctlR.x, ctlR.y, shR.x, shR.y);
  ctx.closePath();
  ctx.lineJoin = 'round';
  fillStroke(ctx, t.color, ol);
  g.torso = { shL, shR, hemL, hemR, ctlL, ctlR, at: (side, k) => side === 'L' ? quadAt(shL, ctlL, hemL, k) : quadAt(shR, ctlR, hemR, k) };
  if (t.belt) {
    const bL = g.torso.at('L', t.beltAt ?? 0.8), bR = g.torso.at('R', t.beltAt ?? 0.8);
    ctx.lineCap = 'butt';
    poly(ctx, [bL, bR]); ctx.strokeStyle = t.belt; ctx.lineWidth = s * 0.13; ctx.stroke();
    if (t.buckle) {
      const bm = mid(bL, bR);
      ctx.save(); ctx.translate(bm.x, bm.y); ctx.rotate(g.spineAng);
      if (t.buckleRound) { circle(ctx, 0, 0, s * 0.1); fillStroke(ctx, t.buckle, ol * 0.8); }
      else { ctx.strokeStyle = t.buckle; ctx.lineWidth = s * 0.045; ctx.strokeRect(-s * 0.12, -s * 0.09, s * 0.24, s * 0.18); }
      ctx.restore();
    }
  }
}

/** Default face (head-local coordinates, hw = head width). */
export function face(ctx, g, f = {}) {
  const hw = g.hw;
  ctx.fillStyle = f.cheek || 'rgba(255, 110, 120, .45)';
  for (const k of [-1, 1]) { circle(ctx, k * 0.3 * hw, 0.2 * hw, (f.cheekR || 0.1) * hw); ctx.fill(); }
  const er = f.eyeR || 1;
  for (const k of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(k * 0.18 * hw, -0.04 * hw, 0.06 * hw * er, 0.085 * hw * er, 0, 0, TAU); ctx.fillStyle = INK; ctx.fill();
    circle(ctx, k * 0.18 * hw + 0.02 * hw * er, -0.07 * hw, 0.022 * hw * er); ctx.fillStyle = '#fff'; ctx.fill();
    if (f.brows !== false) {
      ctx.beginPath(); ctx.arc(k * 0.18 * hw, -0.2 * hw, 0.08 * hw, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.strokeStyle = f.brow || '#7a4a22'; ctx.lineWidth = hw * 0.035; ctx.lineCap = 'round'; ctx.stroke();
    }
  }
  if (f.mouth !== false) {
    ctx.beginPath(); ctx.arc(0, 0.2 * hw, 0.17 * hw, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = INK; ctx.lineWidth = hw * 0.04; ctx.lineCap = 'round'; ctx.stroke();
  }
  if (f.nose !== false) { circle(ctx, 0, 0.11 * hw, (f.noseR || 0.065) * hw); ctx.fillStyle = f.noseColor || 'rgba(170, 90, 60, .35)'; ctx.fill(); }
}

/**
 * @param T style: { legW, armW, leg, lowerLeg, lowerFrom, shoe, torso:{...}, sleeve, cuff, hand, handR,
 *   skin, faceColor, faceOpts, and optional hooks: offset, under, behind, legs, afterTorso, arm,
 *   headBack, faceExtra, headFront, front }
 */
export function drawToon(ctx, P, o, T) {
  const g = geom(P, o);
  if (!g) return;
  const { s, ol, now } = g;
  T.under?.(ctx, g);
  const off = T.offset?.(g);
  ctx.save();
  if (off) ctx.translate(off.x, off.y);
  T.behind?.(ctx, g);

  // Legs + shoes
  for (const side of ['L', 'R']) {
    const I = side === 'L' ? [23, 25, 27, 29, 31] : [24, 26, 28, 30, 32];
    const hp = P[I[0]], kn = P[I[1]], an = P[I[2]], heel = P[I[3]], toe = P[I[4]];
    const w = s * (T.legW || 0.18);
    limb(ctx, [hp, kn, an], w, T.leg, ol);
    if (T.lowerLeg) limb(ctx, [lerp(kn, an, T.lowerFrom ?? 0.5), an], w * 1.06, T.lowerLeg, ol);
    const u = unit(heel, toe), tip = add(heel, u, dist(heel, toe) * 1.4 + s * 0.05);
    if (T.shoe) T.shoe(ctx, g, side, an, heel, tip);
    else limb(ctx, [an, heel, tip], s * 0.2, T.shoeColor || INK, ol);
  }
  T.legs?.(ctx, g);

  torso(ctx, g, T);
  T.afterTorso?.(ctx, g);

  // Arms
  for (const side of ['L', 'R']) {
    const I = side === 'L' ? [11, 13, 15] : [12, 14, 16];
    const shp = P[I[0]], el = P[I[1]], wr = P[I[2]];
    limb(ctx, [shp, el, lerp(el, wr, 0.92)], s * (T.armW || 0.17), T.sleeve, ol);
    if (T.cuff) limb(ctx, [lerp(el, wr, 0.82), lerp(el, wr, 0.97)], s * (T.armW || 0.17) * 1.25, T.cuff, ol);
    T.arm?.(ctx, g, side, shp, el, wr);
  }

  // Neck + head (head-local coordinates: origin at the face centre, rotated with the head)
  limb(ctx, [g.sh, g.headBase], s * 0.14, T.neck || T.skin, ol);
  ctx.save();
  ctx.translate(g.head.x, g.head.y);
  ctx.rotate(g.head.ang);
  T.headBack?.(ctx, g);
  ctx.beginPath(); ctx.ellipse(0, 0, 0.52 * g.hw, 0.56 * g.hw, 0, 0, TAU); fillStroke(ctx, T.faceColor || T.skin, ol);
  face(ctx, g, (typeof T.faceOpts === 'function' ? T.faceOpts(g) : T.faceOpts) || {});
  T.faceExtra?.(ctx, g);
  T.headFront?.(ctx, g);
  ctx.restore();

  // Hands (on top of the head, so hands-on-head looks right)
  for (const I of [[15, 17, 19, 21], [16, 18, 20, 22]]) {
    const wr = P[I[0]], c = lerp(wr, mid(P[I[1]], P[I[2]]), 0.55);
    const r = s * (T.handR?.(g, I[0] === 15 ? 'L' : 'R') || 0.1);
    circle(ctx, c.x, c.y, r); fillStroke(ctx, T.hand || T.skin, ol);
    const th = lerp(wr, P[I[3]], 0.9);
    circle(ctx, th.x, th.y, r * 0.45); fillStroke(ctx, T.hand || T.skin, ol * 0.8);
  }
  T.front?.(ctx, g);

  if (o.label) {
    const y = g.head.y - g.hw * (T.labelUp || 1.75);
    ctx.font = `${Math.max(14, s * 0.22)}px Creepster, Impact, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(o.label, g.head.x, y);
    ctx.fillStyle = o.color; ctx.fillText(o.label, g.head.x, y);
  }
  ctx.restore();
}

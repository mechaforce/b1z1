// Draws a cartoon skeleton on top of 33 MediaPipe pose landmarks.

import { FX_DURATION } from './poses.js';

const TAU = Math.PI * 2;
export const BONE = '#f4eedb';
export const INK = '#0e0a12';

const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const mid = (a, b) => lerp(a, b, 0.5);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const ext = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }); // from a through b, k times
const easeInOut = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

// A classic cartoon bone: a shaft with two round knobs at each end.
// `pad` grows it, so drawing once in ink with padding then in bone colour
// without padding gives a clean outline. `xf` optionally moves/rotates it.
function bone(ctx, a, b, w, pad, xf) {
  if (xf) {
    const m = mid(a, b);
    ctx.save();
    ctx.translate(m.x + xf.dx, m.y + xf.dy);
    ctx.rotate(xf.rot);
    ctx.translate(-m.x, -m.y);
  }
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
  const sw = w * 0.24 + pad, r = w * 0.3 + pad, off = w * 0.24;
  ctx.beginPath();
  ctx.moveTo(a.x + nx * sw, a.y + ny * sw);
  ctx.lineTo(b.x + nx * sw, b.y + ny * sw);
  ctx.lineTo(b.x - nx * sw, b.y - ny * sw);
  ctx.lineTo(a.x - nx * sw, a.y - ny * sw);
  ctx.closePath();
  ctx.fill();
  for (const [p, dir] of [[a, 1], [b, -1]]) {
    for (const k of [1, -1]) {
      ctx.beginPath();
      ctx.arc(p.x + ux * dir * w * 0.1 + nx * k * off, p.y + uy * dir * w * 0.1 + ny * k * off, r, 0, TAU);
      ctx.fill();
    }
  }
  if (xf) ctx.restore();
}

function dot(ctx, p, r) { ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill(); }

/** Small standalone bone, used for flying particles. */
export function drawMiniBone(ctx, x, y, len, rot, color = BONE) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const a = { x: -len / 2, y: 0 }, b = { x: len / 2, y: 0 }, w = len * 0.38;
  ctx.fillStyle = INK; bone(ctx, a, b, w, 2.5);
  ctx.fillStyle = color; bone(ctx, a, b, w, 0);
  ctx.restore();
}

export function headGeom(P, s) {
  const le = P[7], re = P[8], n = P[0];
  const w = Math.max(dist(le, re) * 1.05, s * 0.42);
  let ang = Math.atan2(re.y - le.y, re.x - le.x);
  if (ang > Math.PI / 2) ang -= Math.PI;
  if (ang < -Math.PI / 2) ang += Math.PI;
  ang = Math.max(-0.8, Math.min(0.8, ang));
  const em = mid(le, re);
  return { x: em.x * 0.5 + n.x * 0.5, y: em.y - w * 0.05, w, ang };
}

function skullShape(ctx, h, pad, jaw) {
  const w = h.w;
  ctx.beginPath(); ctx.ellipse(0, -0.12 * w, 0.55 * w + pad, 0.58 * w + pad, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-0.36 * w - pad, 0.05 * w - pad, 0.72 * w + 2 * pad, 0.42 * w + 2 * pad, 0.12 * w); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-0.3 * w - pad, (0.44 + jaw) * w - pad, 0.6 * w + 2 * pad, 0.22 * w + 2 * pad, 0.1 * w); ctx.fill();
}

function skullDetails(ctx, h, jaw, o, now, pS, pD) {
  const w = h.w;
  // Eye sockets
  ctx.fillStyle = INK;
  for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(k * 0.2 * w, 0.02 * w, 0.15 * w, 0.17 * w, k * 0.15, 0, TAU); ctx.fill(); }
  // Glowing pupils: player colour normally, angry red flames while chattering
  const angry = pS >= 0;
  ctx.save();
  ctx.shadowBlur = w * (angry ? 0.5 : 0.25);
  ctx.shadowColor = angry ? '#ff2a2a' : o.color;
  ctx.fillStyle = angry ? '#ff3b2a' : o.color;
  for (const k of [-1, 1]) {
    const r = angry ? 0.07 * w * (1 + 0.3 * Math.sin(now * 30 + k)) : 0.04 * w;
    ctx.beginPath(); ctx.arc(k * 0.2 * w, 0.04 * w, r, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // Nose hole
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.moveTo(0, 0.17 * w); ctx.lineTo(-0.07 * w, 0.31 * w); ctx.lineTo(0.07 * w, 0.31 * w); ctx.closePath(); ctx.fill();
  // Teeth
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, w * 0.022);
  const tw = 0.075 * w;
  for (let i = -3; i < 3; i++) {
    ctx.strokeRect(i * tw, 0.36 * w, tw, 0.11 * w);
    ctx.strokeRect(i * tw, (0.44 + jaw) * w, tw, 0.09 * w);
  }
  // A little crack, for character
  ctx.beginPath();
  ctx.moveTo(0.18 * w, -0.66 * w); ctx.lineTo(0.24 * w, -0.5 * w); ctx.lineTo(0.17 * w, -0.42 * w); ctx.lineTo(0.25 * w, -0.3 * w);
  ctx.stroke();

  // Dab: sunglasses drop in
  if (pD >= 0) {
    const drop = Math.min(1, pD / 0.25);
    const y = -1.6 * w * (1 - drop * drop) + 0.0 * w;
    ctx.save();
    ctx.translate(0, y);
    ctx.fillStyle = '#050505';
    ctx.beginPath(); ctx.roundRect(-0.42 * w, -0.08 * w, 0.38 * w, 0.2 * w, 0.06 * w); ctx.fill();
    ctx.beginPath(); ctx.roundRect(0.04 * w, -0.08 * w, 0.38 * w, 0.2 * w, 0.06 * w); ctx.fill();
    ctx.fillRect(-0.62 * w, -0.08 * w, 1.24 * w, 0.05 * w);
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.fillRect(-0.36 * w, -0.04 * w, 0.08 * w, 0.04 * w);
    ctx.fillRect(0.1 * w, -0.04 * w, 0.08 * w, 0.04 * w);
    ctx.restore();
  }
}

function drawSpring(ctx, a, b, width, color) {
  const coils = 9, len = dist(a, b) || 1;
  const ux = (b.x - a.x) / len, uy = (b.y - a.y) / len, nx = -uy, ny = ux;
  const path = () => {
    ctx.beginPath(); ctx.moveTo(a.x, a.y);
    for (let i = 1; i < coils * 2; i++) {
      const t = i / (coils * 2), k = i % 2 ? 1 : -1;
      ctx.lineTo(a.x + ux * len * t + nx * k * width, a.y + uy * len * t + ny * k * width);
    }
    ctx.lineTo(b.x, b.y);
  };
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  path(); ctx.strokeStyle = INK; ctx.lineWidth = Math.max(5, width * 0.35); ctx.stroke();
  path(); ctx.strokeStyle = color; ctx.lineWidth = Math.max(2.5, width * 0.18); ctx.stroke();
}

/**
 * @param P 33 landmark points in screen pixels
 * @param o { color, now, fx: {poseId: startTime}, side: 'L'|'R', label }
 */
export function drawSkeleton(ctx, P, o) {
  let s = dist(P[11], P[12]);
  if (s < 12) return;
  const now = o.now, fx = o.fx || {};
  const prog = id => {
    const st = fx[id]; if (st == null) return -1;
    const p = (now - st) / FX_DURATION[id];
    return p >= 0 && p < 1 ? p : -1;
  };
  const pR = prog('raise'), pT = prog('tbone'), pS = prog('scratch'), pF = prog('flamingo'), pD = prog('dab');

  // T-Bone: rattle the whole skeleton
  if (pT >= 0) {
    const j = s * 0.05 * (1 - pT);
    P = P.map(q => ({ x: q.x + (Math.random() - 0.5) * j, y: q.y + (Math.random() - 0.5) * j }));
  }

  const sh = mid(P[11], P[12]), hip = mid(P[23], P[24]);
  const spineLen = dist(sh, hip) || 1;
  const dir = { x: (hip.x - sh.x) / spineLen, y: (hip.y - sh.y) / spineLen };
  const perp = { x: -dir.y, y: dir.x };
  const head = headGeom(P, s);

  // Skull effects
  let skOff = { x: 0, y: 0 }, skRot = 0, skSX = 1;
  if (pR >= 0) { skOff.y = -Math.sin(Math.PI * pR) * s * 2.2; skRot = easeInOut(pR) * TAU * 2; }
  if (pD >= 0 && pD > 0.25) skSX = Math.cos((pD - 0.25) / 0.75 * TAU * 2);
  if (Math.abs(skSX) < 0.08) skSX = 0.08 * Math.sign(skSX || 1);
  let jaw = 0;
  if (pS >= 0) jaw = Math.abs(Math.sin(now * 38)) * 0.22;
  else if (pR >= 0) jaw = 0.2 * Math.sin(Math.PI * pR);
  else if (pD >= 0) jaw = 0.06;

  // Flamingo: raised leg flies apart and snaps back together
  const legSide = o.side || 'L';
  const legXf = k => {
    if (pF < 0) return null;
    const e = Math.sin(Math.PI * Math.min(1, pF * 1.1));
    const ang = -Math.PI / 2 + (k - 2) * 0.7 + (legSide === 'L' ? -0.3 : 0.3);
    const d = e * s * (1.2 + 0.35 * k);
    return { dx: Math.cos(ang) * d, dy: Math.sin(ang) * d, rot: e * TAU * (k % 2 ? 1.5 : -1.5) };
  };
  const L = legSide === 'L' ? { hip: 23, knee: 25, ank: 27, heel: 29, toe: 31 } : { hip: 24, knee: 26, ank: 28, heel: 30, toe: 32 };

  const skullBase = { x: head.x - Math.sin(head.ang) * head.w * 0.6, y: head.y + Math.cos(head.ang) * head.w * 0.6 };

  if (pR >= 0) drawSpring(ctx, sh, { x: skullBase.x + skOff.x, y: skullBase.y + skOff.y }, s * 0.12, '#c9c9d6');

  const outline = Math.max(2.5, s * 0.02);
  // The coloured glow is added once for the whole figure by the caller.
  const passes = [{ pad: outline, color: INK, glow: true }, { pad: 0, color: BONE }];
  for (const pass of passes) {
    const pad = pass.pad;
    ctx.save();
    ctx.fillStyle = ctx.strokeStyle = pass.color;
    ctx.lineCap = 'round';

    // Spine
    for (let i = 0; i <= 9; i++) dot(ctx, lerp(sh, hip, i / 9), s * 0.05 + pad);
    // Neck
    for (let i = 1; i <= 3; i++) dot(ctx, lerp(sh, skullBase, i / 4), s * 0.045 + pad);

    // Pelvis
    for (const hp of [P[23], P[24]]) {
      const c = { x: hip.x + (hp.x - hip.x) * 1.15 - dir.x * s * 0.1, y: hip.y + (hp.y - hip.y) * 1.15 - dir.y * s * 0.1 };
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, s * 0.24 + pad, s * 0.19 + pad, Math.atan2(hp.y - hip.y, hp.x - hip.x), 0, TAU);
      ctx.fill();
    }
    ctx.beginPath();
    const sa = { x: hip.x - dir.x * s * 0.2, y: hip.y - dir.y * s * 0.2 };
    ctx.moveTo(sa.x + perp.x * (s * 0.12 + pad), sa.y + perp.y * (s * 0.12 + pad));
    ctx.lineTo(sa.x - perp.x * (s * 0.12 + pad), sa.y - perp.y * (s * 0.12 + pad));
    ctx.lineTo(hip.x + dir.x * (s * 0.2 + pad), hip.y + dir.y * (s * 0.2 + pad));
    ctx.closePath(); ctx.fill();

    // Ribs
    ctx.lineWidth = s * 0.055 + pad * 2;
    const ribs = 6;
    for (let i = 0; i < ribs; i++) {
      const t = 0.1 + i * 0.085;
      const S = lerp(sh, hip, t);
      const w = s * 0.5 * (0.72 + 0.28 * Math.sin(Math.PI * (i + 1.5) / (ribs + 1)));
      if (!pass.glow && pT >= 0) {
        const lit = Math.floor(pT * 14) % ribs;
        ctx.strokeStyle = i === lit ? `hsl(${(i * 60 + now * 400) % 360} 100% 65%)` : BONE;
      }
      for (const k of [1, -1]) {
        ctx.beginPath();
        ctx.moveTo(S.x, S.y);
        ctx.quadraticCurveTo(
          S.x + perp.x * k * w * 1.15 - dir.x * s * 0.05, S.y + perp.y * k * w * 1.15 - dir.y * s * 0.05,
          S.x + perp.x * k * w * 0.85 + dir.x * s * 0.22, S.y + perp.y * k * w * 0.85 + dir.y * s * 0.22);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = pass.color;
    // Sternum
    ctx.lineWidth = s * 0.08 + pad * 2;
    const st0 = lerp(sh, hip, 0.06), st1 = lerp(sh, hip, 0.45);
    ctx.beginPath(); ctx.moveTo(st0.x, st0.y); ctx.lineTo(st1.x, st1.y); ctx.stroke();

    // Collarbones
    const neck = lerp(sh, skullBase, 0.15);
    bone(ctx, neck, P[11], s * 0.1, pad);
    bone(ctx, neck, P[12], s * 0.1, pad);

    // Legs
    for (const side of ['L', 'R']) {
      const I = side === 'L' ? { hip: 23, knee: 25, ank: 27, heel: 29, toe: 31 } : { hip: 24, knee: 26, ank: 28, heel: 30, toe: 32 };
      const fly = side === legSide;
      const hp = P[I.hip], kn = P[I.knee], an = P[I.ank];
      bone(ctx, hp, kn, s * 0.2, pad, fly ? legXf(0) : null);                          // femur
      const tib = (a, b, off, w, k) => {
        const o2 = { x: perp.x * off, y: perp.y * off };
        bone(ctx, { x: a.x + o2.x, y: a.y + o2.y }, { x: b.x + o2.x, y: b.y + o2.y }, w, pad, fly ? legXf(k) : null);
      };
      tib(kn, an, s * 0.035, s * 0.15, 1);                                             // tibia
      tib(kn, an, -s * 0.06, s * 0.08, 2);                                             // fibula
      bone(ctx, P[I.heel], ext(P[I.heel], P[I.toe], 1.2), s * 0.11, pad, fly ? legXf(3) : null); // foot
      const kx = fly ? legXf(4) : null;
      ctx.beginPath(); ctx.arc(kn.x + (kx ? kx.dx : 0), kn.y + (kx ? kx.dy : 0), s * 0.07 + pad, 0, TAU); ctx.fill(); // kneecap
    }

    // Arms
    for (const side of ['L', 'R']) {
      const I = side === 'L' ? { sh: 11, el: 13, wr: 15, pk: 17, ix: 19, th: 21 } : { sh: 12, el: 14, wr: 16, pk: 18, ix: 20, th: 22 };
      const shp = P[I.sh], el = P[I.el], wr = P[I.wr];
      bone(ctx, shp, el, s * 0.16, pad);                                               // humerus
      const fl = dist(el, wr) || 1, fn = { x: -(wr.y - el.y) / fl, y: (wr.x - el.x) / fl };
      for (const [off, w] of [[s * 0.035, s * 0.1], [-s * 0.035, s * 0.08]]) {          // radius + ulna
        bone(ctx, { x: el.x + fn.x * off, y: el.y + fn.y * off }, { x: wr.x + fn.x * off, y: wr.y + fn.y * off }, w, pad);
      }
      // Hand: palm + bony fingers fanning out
      const pk = P[I.pk], ix = P[I.ix], th = P[I.th];
      const knuck = mid(pk, ix);
      dot(ctx, lerp(wr, knuck, 0.45), s * 0.07 + pad);
      for (const f of [pk, lerp(pk, ix, 0.5), ix]) bone(ctx, lerp(wr, f, 0.7), ext(wr, f, 2.1), s * 0.055, pad);
      bone(ctx, lerp(wr, th, 0.4), ext(wr, th, 1.7), s * 0.055, pad);
    }

    // Skull
    ctx.save();
    ctx.translate(head.x + skOff.x, head.y + skOff.y);
    ctx.rotate(head.ang + skRot);
    ctx.scale(skSX, 1);
    skullShape(ctx, head, pad, jaw);
    ctx.restore();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(head.x + skOff.x, head.y + skOff.y);
  ctx.rotate(head.ang + skRot);
  ctx.scale(skSX, 1);
  if (Math.abs(skSX) > 0.3) skullDetails(ctx, head, jaw, o, now, pS, pD);
  ctx.restore();

  // Player tag floating above the skull
  if (o.label) {
    const y = head.y + skOff.y - head.w * 0.95;
    ctx.save();
    ctx.font = `${Math.max(14, s * 0.22)}px Creepster, Impact, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(o.label, head.x + skOff.x, y);
    ctx.fillStyle = o.color; ctx.fillText(o.label, head.x + skOff.x, y);
    ctx.restore();
  }
}

/** Handy anchor points for spawning effects. */
export function anchors(P) {
  const s = dist(P[11], P[12]);
  const sh = mid(P[11], P[12]), hip = mid(P[23], P[24]);
  return { s, head: P[0], chest: lerp(sh, hip, 0.3), hip, kneeL: P[25], kneeR: P[26] };
}

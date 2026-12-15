// The five poses, how long each effect lasts, and how to recognise them from
// MediaPipe's 33 body landmarks (already converted to screen pixels).

export const POSES = [
  { id: 'raise',    name: 'Raise the Dead',  emoji: '🙌', hint: 'Both arms up high',
    shouts: ['RAISE THE DEAD!', 'HEADS UP!', 'OUT OF MY SKULL!'] },
  { id: 'tbone',    name: 'T-Bone',          emoji: '✈️', hint: 'Arms straight out to the sides',
    shouts: ['T-BONE!', 'RIB-TICKLING!', 'XYLO-BONE!'] },
  { id: 'scratch',  name: 'Skull Scratcher', emoji: '🤯', hint: 'Both hands on your head',
    shouts: ['NYEH HEH HEH!', 'CHATTERBOX!', 'NO BRAIN, NO PAIN!'] },
  { id: 'flamingo', name: 'Flamingo',        emoji: '🦩', hint: 'Lift one knee up high',
    shouts: ['FLAMINGO!', 'LEG DAY!', 'BONE VOYAGE!'] },
  { id: 'dab',      name: 'Dab',             emoji: '😎', hint: 'Face in one elbow, other arm up & out',
    shouts: ['BONE-AFIDE!', 'SKELE-DAB!', 'SPINE-TINGLING!'] },
];

export const POSE_BY_ID = Object.fromEntries(POSES.map(p => [p.id, p]));

// Seconds each effect animation runs.
export const FX_DURATION = { raise: 1.6, tbone: 1.6, scratch: 1.8, flamingo: 2.0, dab: 1.8 };

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * @param L array of 33 points {x, y, v} in screen pixels (mirrored like a selfie).
 * @returns {{id: string, side?: 'L'|'R'} | null}
 */
export function detectPose(L) {
  if (!L) return null;
  const vis = i => (L[i].v ?? 1) > 0.4;
  const ls = L[11], rs = L[12];
  const s = dist(ls, rs);                 // shoulder width = our unit of size
  if (s < 15) return null;
  if (![11, 12, 13, 14, 15, 16].every(vis)) return null;

  const nose = L[0], le = L[13], re = L[14], lw = L[15], rw = L[16];
  const shY = (ls.y + rs.y) / 2, shX = (ls.x + rs.x) / 2;

  // DAB: one arm straight up-and-out, the other elbow tucked at the face,
  // both hands pointing the same way.
  for (const [wa, sa, eb, wb] of [[lw, ls, re, rw], [rw, rs, le, lw]]) {
    if (wa.y < sa.y - 0.3 * s &&
        Math.abs(wa.x - shX) > 1.3 * s &&
        dist(eb, nose) < 0.75 * s &&
        Math.sign(wb.x - nose.x) === Math.sign(wa.x - nose.x)) {
      return { id: 'dab' };
    }
  }

  // RAISE THE DEAD: both wrists well above the nose.
  if (lw.y < nose.y - 0.55 * s && rw.y < nose.y - 0.55 * s) return { id: 'raise' };

  // SKULL SCRATCHER: both wrists close to the top of the head.
  const head = { x: nose.x, y: nose.y - 0.25 * s };
  if (dist(lw, head) < 0.75 * s && dist(rw, head) < 0.75 * s &&
      lw.y < shY - 0.15 * s && rw.y < shY - 0.15 * s) return { id: 'scratch' };

  // T-BONE: elbows and wrists level with the shoulders, arms spread wide.
  if (Math.abs(lw.y - shY) < 0.5 * s && Math.abs(rw.y - shY) < 0.5 * s &&
      Math.abs(le.y - shY) < 0.45 * s && Math.abs(re.y - shY) < 0.45 * s &&
      Math.abs(lw.x - rw.x) > 2.3 * s) return { id: 'tbone' };

  // FLAMINGO: one knee clearly higher than the other.
  if ([23, 24, 25, 26].every(vis)) {
    const lk = L[25], rk = L[26];
    if (lk.y < rk.y - 0.35 * s) return { id: 'flamingo', side: 'L' };
    if (rk.y < lk.y - 0.35 * s) return { id: 'flamingo', side: 'R' };
  }
  return null;
}

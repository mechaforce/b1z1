// The two themes, their five poses each, how long each effect lasts, and how
// to recognise the poses from MediaPipe's 33 body landmarks (in screen pixels).

const SKELETON_POSES = [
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

const ELF_POSES = [
  { id: 'topper',   name: 'Tree Topper', emoji: '⭐', hint: 'Hands together high above your head',
    shouts: ['TREE-MENDOUS!', 'STAR POWER!', 'LIT!'] },
  { id: 'angel',    name: 'Snow Angel',  emoji: '👼', hint: 'Arms up and out in a big V',
    shouts: ['SNOW ANGEL!', 'HARK!', 'FLAKE-TASTIC!'] },
  { id: 'reindeer', name: 'Reindeer',    emoji: '🦌', hint: 'Hands on your head like antlers',
    shouts: ['DEER ME!', 'SLEIGH-HAY!', 'NOSE GLOW!'] },
  { id: 'hohoho',   name: 'Ho Ho Ho',    emoji: '🎅', hint: 'Both hands on your belly',
    shouts: ['HO HO HO!', 'JOLLY!', 'BELLY JELLY!'] },
  { id: 'kick',     name: 'Jingle Kick', emoji: '🔔', hint: 'Lift one knee up high',
    shouts: ['JINGLE KICK!', 'SLEIGH IT!', 'YULE ROCK!'] },
];

export const FX_DURATION = {
  raise: 1.6, tbone: 1.6, scratch: 1.8, flamingo: 2.0, dab: 1.8,
  topper: 2.2, angel: 2.0, reindeer: 2.0, hohoho: 1.9, kick: 1.8,
};

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Shared measurements, or null if the upper body isn't clearly visible.
function measure(L) {
  if (!L) return null;
  const vis = i => (L[i].v ?? 1) > 0.4;
  const ls = L[11], rs = L[12];
  const s = dist(ls, rs);                     // shoulder width = our unit of size
  if (s < 15 || ![11, 12, 13, 14, 15, 16].every(vis)) return null;
  return {
    L, s, vis, ls, rs, nose: L[0], le: L[13], re: L[14], lw: L[15], rw: L[16],
    shY: (ls.y + rs.y) / 2, shX: (ls.x + rs.x) / 2,
    head: { x: L[0].x, y: L[0].y - 0.25 * s },
  };
}

const handsOnHead = m => dist(m.lw, m.head) < 0.75 * m.s && dist(m.rw, m.head) < 0.75 * m.s &&
  m.lw.y < m.shY - 0.15 * m.s && m.rw.y < m.shY - 0.15 * m.s;

function kneeUp(m) {
  if (![23, 24, 25, 26].every(m.vis)) return null;
  const lk = m.L[25], rk = m.L[26];
  if (lk.y < rk.y - 0.35 * m.s) return 'L';
  if (rk.y < lk.y - 0.35 * m.s) return 'R';
  return null;
}

function detectSkeleton(L) {
  const m = measure(L); if (!m) return null;
  const { s, nose, ls, rs, le, re, lw, rw, shY, shX } = m;

  // DAB: one arm straight up-and-out, the other elbow tucked at the face,
  // both hands pointing the same way.
  for (const [wa, sa, eb, wb] of [[lw, ls, re, rw], [rw, rs, le, lw]]) {
    if (wa.y < sa.y - 0.3 * s && Math.abs(wa.x - shX) > 1.3 * s &&
        dist(eb, nose) < 0.75 * s && Math.sign(wb.x - nose.x) === Math.sign(wa.x - nose.x)) return { id: 'dab' };
  }
  if (lw.y < nose.y - 0.55 * s && rw.y < nose.y - 0.55 * s) return { id: 'raise' };
  if (handsOnHead(m)) return { id: 'scratch' };
  // A raised knee wins over arm poses: people throw their arms out to balance.
  const side = kneeUp(m);
  if (side) return { id: 'flamingo', side };
  if (Math.abs(lw.y - shY) < 0.5 * s && Math.abs(rw.y - shY) < 0.5 * s &&
      Math.abs(le.y - shY) < 0.45 * s && Math.abs(re.y - shY) < 0.45 * s &&
      Math.abs(lw.x - rw.x) > 2.3 * s) return { id: 'tbone' };
  return null;
}

function detectElf(L) {
  const m = measure(L); if (!m) return null;
  const { s, nose, le, re, lw, rw, shY } = m;

  // TREE TOPPER: hands together high overhead (you're the tree, hands are the star)
  if (lw.y < nose.y - 0.5 * s && rw.y < nose.y - 0.5 * s && dist(lw, rw) < 0.7 * s) return { id: 'topper' };
  // SNOW ANGEL: arms up and out wide in a V
  if (lw.y < shY - 0.25 * s && rw.y < shY - 0.25 * s && Math.abs(lw.x - rw.x) > 2.0 * s &&
      le.y < shY + 0.1 * s && re.y < shY + 0.1 * s) return { id: 'angel' };
  // REINDEER: hands on head = antlers
  if (handsOnHead(m)) return { id: 'reindeer' };
  // HO HO HO: both hands on the belly
  const hip = { x: (L[23].x + L[24].x) / 2, y: (L[23].y + L[24].y) / 2 };
  const belly = { x: m.shX + (hip.x - m.shX) * 0.65, y: shY + (hip.y - shY) * 0.65 };
  if (dist(lw, belly) < 0.55 * s && dist(rw, belly) < 0.55 * s && Math.abs(lw.x - rw.x) < 1.0 * s) return { id: 'hohoho' };
  // JINGLE KICK: knee up
  const side = kneeUp(m);
  if (side) return { id: 'kick', side };
  return null;
}

export const THEMES = {
  skeleton: {
    id: 'skeleton', title: 'Skeleton<br>Showdown', sub: 'Two players. One webcam. Zero skin.',
    battle: 'Bone-Off', battleIcon: '💀', freeIcon: '🦴', demoIcon: '👻',
    colors: ['#5cff9d', '#c77dff'], poses: SKELETON_POSES, detect: detectSkeleton,
    timeout: 'TOO SLOW, BONEHEADS!', winTag: 'is the boniest!',
  },
  elves: {
    id: 'elves', title: 'Elf<br>Off!', sub: 'Two players. One webcam. Maximum jingle.',
    battle: 'Elf-Off', battleIcon: '🎄', freeIcon: '🎁', demoIcon: '⛄',
    colors: ['#5cff9d', '#ff5c7a'], poses: ELF_POSES, detect: detectElf,
    timeout: 'TOO SLOW, SNOWFLAKES!', winTag: 'is the jolliest elf!',
  },
};

export const POSE_BY_ID = Object.fromEntries([...SKELETON_POSES, ...ELF_POSES].map(p => [p.id, p]));

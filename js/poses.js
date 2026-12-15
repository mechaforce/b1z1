// Themes, their poses, and how poses are recognised from MediaPipe's 33 body
// landmarks (in screen pixels, mirrored like a selfie).
//
// Each pose has a `shape`: the body position that sets it off. Different
// themes reuse the same shapes with their own names and effects. The
// "shake" shape is special: it's recognised from hip motion over time
// (see ShakeDetector), not from a single frame.

const P = (id, shape, name, emoji, hint, shouts) => ({ id, shape, name, emoji, hint, shouts });
const SHAKE_HINT = 'Wiggle your hips side to side, fast!';

const SKELETON_POSES = [
  P('raise', 'raise', 'Raise the Dead', '🙌', 'Both arms up high', ['RAISE THE DEAD!', 'HEADS UP!', 'OUT OF MY SKULL!']),
  P('tbone', 'tbone', 'T-Bone', '✈️', 'Arms straight out to the sides', ['T-BONE!', 'RIB-TICKLING!', 'XYLO-BONE!']),
  P('scratch', 'scratch', 'Skull Scratcher', '🤯', 'Both hands on your head', ['NYEH HEH HEH!', 'CHATTERBOX!', 'NO BRAIN, NO PAIN!']),
  P('flamingo', 'kneeUp', 'Flamingo', '🦩', 'Lift one knee up high', ['FLAMINGO!', 'LEG DAY!', 'BONE VOYAGE!']),
  P('dab', 'dab', 'Dab', '😎', 'Face in one elbow, other arm up & out', ['BONE-AFIDE!', 'SKELE-DAB!', 'SPINE-TINGLING!']),
  P('boneshake', 'shake', 'Bone Shaker', '🍑', SHAKE_HINT, ['SHAKE YOUR BONES!', 'BONY BOOTY!', 'RATTLE IT!']),
];

const ELF_POSES = [
  P('topper', 'topper', 'Tree Topper', '⭐', 'Hands together high above your head', ['TREE-MENDOUS!', 'STAR POWER!', 'LIT!']),
  P('angel', 'angel', 'Snow Angel', '👼', 'Arms up and out in a big V', ['SNOW ANGEL!', 'HARK!', 'FLAKE-TASTIC!']),
  P('reindeer', 'scratch', 'Reindeer', '🦌', 'Hands on your head like antlers', ['DEER ME!', 'SLEIGH-HAY!', 'NOSE GLOW!']),
  P('hohoho', 'belly', 'Ho Ho Ho', '🎅', 'Both hands on your belly', ['HO HO HO!', 'JOLLY!', 'BELLY JELLY!']),
  P('kick', 'kneeUp', 'Jingle Kick', '🔔', 'Lift one knee up high', ['JINGLE KICK!', 'SLEIGH IT!', 'YULE ROCK!']),
  P('jiggle', 'shake', 'Jingle Jiggle', '🍑', SHAKE_HINT, ['JINGLE JIGGLE!', 'SLEIGH BOOTY!', 'HOLLY JOLLY HIPS!']),
];

const HERO_POSES = [
  P('power', 'hips', 'Power Pose', '🦸', 'Fists on your hips, elbows out', ['HERO TIME!', 'NEVER FEAR!', 'TA-DAAA!']),
  P('fly', 'oneUp', 'Up, Up & Away', '🚀', 'One fist straight up, other arm down', ['UP, UP & AWAY!', 'TAKE OFF!', 'WHOOSH!']),
  P('laser', 'eyes', 'Laser Eyes', '👀', 'Both hands around your eyes like goggles', ['ZAP ZAP!', 'PEW PEW!', 'LASER FOCUS!']),
  P('flex', 'flex', 'Mega Flex', '💪', 'Elbows out at your sides, fists up', ['MEGA FLEX!', 'SUPER STRONG!', 'GUN SHOW!']),
  P('punch', 'punch', 'Super Punch', '👊', 'Punch one arm straight out to the side', ['POW!', 'KA-BLAM!', 'BIFF!']),
  P('supershake', 'shake', 'Super Shake', '🍑', SHAKE_HINT, ['SUPER SHAKE!', 'BOOTY POWER!', 'WIGGLE STRENGTH!']),
];

const EASTER_POSES = [
  P('ears', 'scratch', 'Bunny Ears', '🐰', 'Both hands on your head like ears', ['BOING BOING!', 'ALL EARS!', 'HARE-RAISING!']),
  P('basket', 'basket', 'Egg Basket', '🧺', 'Hands together down low in front', ['EGG-CELLENT!', 'BASKET CASE!', 'EGGS-TRA!']),
  P('carrot', 'mouth', 'Carrot Crunch', '🥕', 'One hand at your mouth, other arm down', ['CRUNCH!', 'WHAT\'S UP?', 'NOM NOM!']),
  P('chick', 'wings', 'Chicken Wings', '🐣', 'Hands at your armpits, elbows out', ['PEEP PEEP!', 'CHICK-A-BOOM!', 'FLAP FLAP!']),
  P('egg', 'topper', 'Giant Egg', '🥚', 'Hands together high above your head', ['HATCHED!', 'CRACK-TASTIC!', 'EGG-SPLOSION!']),
  P('tailshake', 'shake', 'Cottontail Shake', '🍑', SHAKE_HINT, ['COTTONTAIL!', 'HOPPY HIPS!', 'FLUFFY BOOTY!']),
];

const PADDY_POSES = [
  P('jig', 'kneeUp', 'Irish Jig', '👞', 'Lift one knee up high', ['JIG IT!', 'CLICK CLACK!', 'FANCY FEET!']),
  P('rainbow', 'topper', 'Rainbow', '🌈', 'Hands together high above your head', ['RAINBOW!', 'POT O\' GOLD!', 'OVER THE TOP!']),
  P('shamrock', 'angel', 'Shamrock Shower', '☘️', 'Arms up and out in a big V', ['LUCKY YOU!', 'CLOVER-LOAD!', 'TOP LUCK!']),
  P('coins', 'oneUp', 'Coin Toss', '🪙', 'One arm straight up, other arm down', ['GOLD RUSH!', 'CHA-CHING!', 'MONEY RAIN!']),
  P('hattip', 'hatTip', 'Hat Tip', '🎩', 'One hand on top of your head, other arm down', ['TOP O\' THE MORNIN\'!', 'HATS OFF!', 'HOW DO YE DO!']),
  P('luckywiggle', 'shake', 'Lucky Wiggle', '🍑', SHAKE_HINT, ['LUCKY BOOTY!', 'WIGGLE O\' LUCK!', 'SHAKE YER SHAMROCK!']),
];

export const FX_DURATION = {
  raise: 1.6, tbone: 1.6, scratch: 1.8, flamingo: 2.0, dab: 1.8, boneshake: 2.0,
  topper: 2.2, angel: 2.0, reindeer: 2.0, hohoho: 1.9, kick: 1.8, jiggle: 2.0,
  power: 2.0, fly: 2.0, laser: 1.6, flex: 1.8, punch: 1.2, supershake: 2.0,
  ears: 1.8, basket: 2.0, carrot: 2.0, chick: 2.0, egg: 2.4, tailshake: 2.0,
  jig: 2.0, rainbow: 2.6, shamrock: 2.0, coins: 1.8, hattip: 2.0, luckywiggle: 2.0,
};

// ---------------------------------------------------------- detection -----
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Shared measurements, or null if the upper body isn't clearly visible.
function measure(L) {
  if (!L) return null;
  const vis = i => (L[i].v ?? 1) > 0.4;
  const ls = L[11], rs = L[12];
  const s = dist(ls, rs);                     // shoulder width = our unit of size
  if (s < 15 || ![11, 12, 13, 14, 15, 16].every(vis)) return null;
  const shY = (ls.y + rs.y) / 2, shX = (ls.x + rs.x) / 2;
  return {
    L, s, vis, ls, rs, nose: L[0], le: L[13], re: L[14], lw: L[15], rw: L[16], lh: L[23], rh: L[24],
    shY, shX, hipY: (L[23].y + L[24].y) / 2,
    head: { x: L[0].x, y: L[0].y - 0.25 * s },
    // [wrist, shoulder, elbow, hip, otherWrist] for each side
    sides: [[L[15], ls, L[13], L[23], L[16]], [L[16], rs, L[14], L[24], L[15]]],
  };
}

const both = (m, f) => m.sides.every(sd => f(...sd));
const either = (m, f) => m.sides.some(sd => f(...sd));

const SHAPES = {
  // One arm straight up-and-out, the other elbow tucked at the face.
  dab: m => either(m, (wa, sa, ea, ha, wb) => {
    const eb = wb === m.lw ? m.le : m.re;
    return wa.y < sa.y - 0.3 * m.s && Math.abs(wa.x - m.shX) > 1.3 * m.s &&
      dist(eb, m.nose) < 0.75 * m.s && Math.sign(wb.x - m.nose.x) === Math.sign(wa.x - m.nose.x);
  }),
  topper: m => m.lw.y < m.nose.y - 0.5 * m.s && m.rw.y < m.nose.y - 0.5 * m.s && dist(m.lw, m.rw) < 0.7 * m.s,
  raise: m => m.lw.y < m.nose.y - 0.55 * m.s && m.rw.y < m.nose.y - 0.55 * m.s,
  oneUp: m => either(m, (wa, sa, ea, ha, wb) =>
    wa.y < m.nose.y - 0.5 * m.s && Math.abs(wa.x - sa.x) < 0.7 * m.s && wb.y > m.shY + 0.2 * m.s),
  angel: m => m.lw.y < m.shY - 0.25 * m.s && m.rw.y < m.shY - 0.25 * m.s && Math.abs(m.lw.x - m.rw.x) > 2.0 * m.s &&
    m.le.y < m.shY + 0.1 * m.s && m.re.y < m.shY + 0.1 * m.s,
  eyes: m => dist(m.lw, m.nose) < 0.5 * m.s && dist(m.rw, m.nose) < 0.5 * m.s,
  scratch: m => both(m, w => dist(w, m.head) < 0.75 * m.s && w.y < m.shY - 0.15 * m.s),
  hatTip: m => either(m, (wa, sa, ea, ha, wb) =>
    dist(wa, m.head) < 0.6 * m.s && wa.y < m.shY - 0.15 * m.s && wb.y > m.shY + 0.2 * m.s),
  mouth: m => either(m, (wa, sa, ea, ha, wb) =>
    dist(wa, { x: m.nose.x, y: m.nose.y + 0.12 * m.s }) < 0.4 * m.s && wb.y > m.shY + 0.2 * m.s),
  flex: m => both(m, (w, sh, el) =>
    Math.abs(el.y - m.shY) < 0.4 * m.s && Math.abs(el.x - m.shX) > 0.75 * m.s &&
    w.y < el.y - 0.3 * m.s && Math.abs(w.x - el.x) < 0.5 * m.s),
  wings: m => both(m, (w, sh, el) =>
    dist(w, sh) < 0.5 * m.s && Math.abs(el.x - m.shX) > Math.abs(sh.x - m.shX) + 0.25 * m.s && el.y > m.shY - 0.2 * m.s),
  hips: m => both(m, (w, sh, el, hp) =>
    dist(w, hp) < 0.45 * m.s && Math.abs(el.x - m.shX) > Math.abs(sh.x - m.shX) + 0.15 * m.s),
  kneeUp: m => {
    if (![23, 24, 25, 26].every(m.vis)) return false;
    const lk = m.L[25], rk = m.L[26];
    if (lk.y < rk.y - 0.35 * m.s) return 'L';
    if (rk.y < lk.y - 0.35 * m.s) return 'R';
    return false;
  },
  tbone: m => Math.abs(m.lw.y - m.shY) < 0.5 * m.s && Math.abs(m.rw.y - m.shY) < 0.5 * m.s &&
    Math.abs(m.le.y - m.shY) < 0.45 * m.s && Math.abs(m.re.y - m.shY) < 0.45 * m.s &&
    Math.abs(m.lw.x - m.rw.x) > 2.3 * m.s,
  punch: m => either(m, (wa, sa, ea, ha, wb) =>
    Math.abs(wa.y - sa.y) < 0.45 * m.s && Math.abs(wa.x - sa.x) > 1.0 * m.s && Math.abs(ea.y - sa.y) < 0.4 * m.s &&
    wb.y > m.shY + 0.1 * m.s && Math.abs(wb.x - m.shX) < 1.0 * m.s),
  belly: m => {
    const belly = { x: m.shX, y: m.shY + (m.hipY - m.shY) * 0.65 };
    return dist(m.lw, belly) < 0.55 * m.s && dist(m.rw, belly) < 0.55 * m.s && Math.abs(m.lw.x - m.rw.x) < 1.0 * m.s;
  },
  basket: m => dist(m.lw, m.rw) < 0.55 * m.s && Math.abs(m.lw.y - m.hipY) < 0.45 * m.s && Math.abs(m.rw.y - m.hipY) < 0.45 * m.s &&
    Math.abs((m.lw.x + m.rw.x) / 2 - m.shX) < 0.5 * m.s,
};

// When several shapes match, the first in this list wins. (A raised knee
// beats arm poses, because people throw their arms out to balance.)
const PRIORITY = ['dab', 'topper', 'raise', 'oneUp', 'angel', 'eyes', 'scratch', 'hatTip', 'mouth',
  'flex', 'wings', 'hips', 'kneeUp', 'tbone', 'punch', 'belly', 'basket'];

function makeDetector(poses) {
  const byShape = Object.fromEntries(poses.map(p => [p.shape, p.id]));
  const order = PRIORITY.filter(sh => byShape[sh]);
  return L => {
    const m = measure(L);
    if (!m) return null;
    for (const sh of order) {
      const r = SHAPES[sh](m);
      if (r) return typeof r === 'string' ? { id: byShape[sh], side: r } : { id: byShape[sh] };
    }
    return null;
  };
}

/**
 * Booty-shake detector: watches where the hips are relative to the
 * shoulders over the last ~1.2 s and fires when they swing side to side
 * several times. Moving your whole body sideways doesn't count, because the
 * shoulders move too.
 */
export class ShakeDetector {
  constructor() { this.hist = []; }
  reset() { this.hist = []; }
  update(L, now) {
    if (!L) { this.hist = []; return false; }
    const s = dist(L[11], L[12]);
    if (s < 15) return false;
    const v = ((L[23].x + L[24].x) - (L[11].x + L[12].x)) / 2 / s;
    this.hist.push({ t: now, v });
    while (this.hist.length && now - this.hist[0].t > 1.2) this.hist.shift();
    if (this.hist.length < 8 || now - this.hist[0].t < 0.8) return false;
    // Count swings: direction changes bigger than a small threshold.
    let swings = 0, dir = 0, ext = this.hist[0].v, lo = Infinity, hi = -Infinity;
    for (const { v: x } of this.hist) {
      lo = Math.min(lo, x); hi = Math.max(hi, x);
      if (dir >= 0 && x < ext - 0.06) { if (dir > 0) swings++; dir = -1; ext = x; }
      else if (dir <= 0 && x > ext + 0.06) { if (dir < 0) swings++; dir = 1; ext = x; }
      else if ((dir > 0 && x > ext) || (dir < 0 && x < ext)) ext = x;
    }
    return swings >= 3 && hi - lo > 0.18;
  }
}

const T = (o) => ({ ...o, detect: makeDetector(o.poses), shakeId: o.poses.find(p => p.shape === 'shake').id });

export const THEMES = {
  skeleton: T({
    id: 'skeleton', label: 'Skeletons', icon: '💀', title: 'Skeleton<br>Showdown', sub: 'Two players. One webcam. Zero skin.',
    battle: 'Bone-Off', battleIcon: '💀', freeIcon: '🦴', demoIcon: '👻',
    colors: ['#5cff9d', '#c77dff'], poses: SKELETON_POSES,
    timeout: 'TOO SLOW, BONEHEADS!', winTag: 'is the boniest!',
  }),
  elves: T({
    id: 'elves', label: 'Elves', tag: 'Christmas', icon: '🧝', title: 'Elf<br>Off!', sub: 'Two players. One webcam. Maximum jingle.',
    battle: 'Elf-Off', battleIcon: '🎄', freeIcon: '🎁', demoIcon: '⛄',
    colors: ['#5cff9d', '#ff5c7a'], poses: ELF_POSES,
    timeout: 'TOO SLOW, SNOWFLAKES!', winTag: 'is the jolliest elf!',
  }),
  hero: T({
    id: 'hero', label: 'Superheroes', icon: '🦸', title: 'Hero<br>Hustle', sub: 'Two players. One webcam. Super powers included.',
    battle: 'Hero Duel', battleIcon: '⚡', freeIcon: '🦸', demoIcon: '🏙️',
    colors: ['#4dfff0', '#d36bff'], poses: HERO_POSES,
    timeout: 'TOO SLOW, SIDEKICKS!', winTag: 'is the mightiest hero!',
  }),
  easter: T({
    id: 'easter', label: 'Bunnies', tag: 'Easter', icon: '🐰', title: 'Hop<br>Off!', sub: 'Two players. One webcam. Some bunny\'s gotta win.',
    battle: 'Hop-Off', battleIcon: '🐰', freeIcon: '🥚', demoIcon: '🐣',
    colors: ['#ff6fc3', '#36b6ff'], poses: EASTER_POSES,
    timeout: 'TOO SLOW, HONEY BUNNIES!', winTag: 'is the hoppiest bunny!',
  }),
  paddy: T({
    id: 'paddy', label: 'Leprechauns', tag: 'St. Patrick\'s', icon: '☘️', title: 'Jig<br>Off!', sub: 'Two players. One webcam. All the luck.',
    battle: 'Jig-Off', battleIcon: '☘️', freeIcon: '🌈', demoIcon: '🪙',
    colors: ['#5cff9d', '#ffd23f'], poses: PADDY_POSES,
    timeout: 'NO LUCK THIS ROUND!', winTag: 'is the luckiest leprechaun!',
  }),
};

export const POSE_BY_ID = Object.fromEntries(Object.values(THEMES).flatMap(t => t.poses).map(p => [p.id, p]));

// Fake "players" that strike the poses, so the game can be tried without a
// camera. They produce the same 33-landmark layout MediaPipe does. Poses are
// built by body *shape* (see poses.js), in shoulder-width units with the hips
// at (0,0), screen-left arm first.

// [elbow, wrist] of the screen-left arm; the right arm mirrors it unless given.
const ARMS = {
  neutral: [[-0.62, -0.6], [-0.68, -0.05]],
  raise:   [[-0.75, -1.8], [-0.85, -2.4]],
  tbone:   [[-1.05, -1.15], [-1.6, -1.15]],
  scratch: [[-0.95, -1.65], [-0.25, -1.92]],
  kneeUp:  [[-0.95, -0.9], [-1.3, -0.7]],
  topper:  [[-0.55, -1.85], [-0.08, -2.4]],
  angel:   [[-1.0, -1.55], [-1.5, -2.0]],
  belly:   [[-0.75, -0.75], [-0.2, -0.45]],
  hips:    [[-0.95, -0.65], [-0.42, -0.05]],
  eyes:    [[-0.75, -0.9], [-0.15, -1.6]],
  flex:    [[-1.05, -1.15], [-1.0, -1.75]],
  wings:   [[-1.0, -0.95], [-0.55, -1.05]],
  basket:  [[-0.55, -0.55], [-0.12, -0.05]],
  shake:   [[-0.7, -0.1], [-0.38, 0.62]],
};
// Shapes where the two arms do different things: [left arm, right arm].
const ASYM = {
  dab:    [[[-1.1, -1.55], [-1.7, -1.95]], [[-0.05, -1.42], [-0.55, -1.9]]],
  oneUp:  [[[-0.55, -1.85], [-0.55, -2.5]], [[0.62, -0.6], [0.68, -0.05]]],
  punch:  [[[-1.05, -1.15], [-1.65, -1.15]], [[0.55, -0.55], [0.25, -0.85]]],
  mouth:  [[[-0.6, -0.85], [-0.1, -1.4]], [[0.62, -0.6], [0.68, -0.05]]],
  hatTip: [[[-0.8, -1.7], [-0.15, -1.95]], [[0.62, -0.6], [0.68, -0.05]]],
};

function setArm(P, side, el, wr) {
  const I = side === 'L' ? [13, 15, 17, 19, 21] : [14, 16, 18, 20, 22];
  P[I[0]] = el; P[I[1]] = wr;
  const dx = wr[0] - el[0], dy = wr[1] - el[1], l = Math.hypot(dx, dy) || 1;
  const ux = dx / l, uy = dy / l, nx = -uy, ny = ux;
  P[I[2]] = [wr[0] + ux * 0.18 + nx * 0.06, wr[1] + uy * 0.18 + ny * 0.06];
  P[I[3]] = [wr[0] + ux * 0.2 - nx * 0.06, wr[1] + uy * 0.2 - ny * 0.06];
  P[I[4]] = [wr[0] + ux * 0.1 - nx * 0.12, wr[1] + uy * 0.1 - ny * 0.12];
}

export function buildPose(shape) {
  const P = new Array(33);
  P[0] = [0, -1.6];
  P[1] = [-0.06, -1.66]; P[2] = [-0.1, -1.66]; P[3] = [-0.14, -1.66];
  P[4] = [0.06, -1.66];  P[5] = [0.1, -1.66];  P[6] = [0.14, -1.66];
  P[7] = [-0.22, -1.6];  P[8] = [0.22, -1.6];
  P[9] = [-0.06, -1.48]; P[10] = [0.06, -1.48];
  P[11] = [-0.5, -1.15]; P[12] = [0.5, -1.15];
  P[23] = [-0.28, 0];    P[24] = [0.28, 0];
  P[25] = [-0.3, 0.85];  P[26] = [0.3, 0.85];
  P[27] = [-0.32, 1.7];  P[28] = [0.32, 1.7];
  P[29] = [-0.34, 1.78]; P[30] = [0.34, 1.78];
  P[31] = [-0.42, 1.86]; P[32] = [0.42, 1.86];
  if (ASYM[shape]) {
    const [l, r] = ASYM[shape];
    setArm(P, 'L', l[0], l[1]); setArm(P, 'R', r[0], r[1]);
  } else {
    const [el, wr] = ARMS[shape] || ARMS.neutral;
    setArm(P, 'L', el, wr);
    setArm(P, 'R', [-el[0], el[1]], [-wr[0], wr[1]]);
  }
  if (shape === 'kneeUp') {
    P[25] = [-0.4, 0.3]; P[27] = [-0.15, 0.95]; P[29] = [-0.17, 1.02]; P[31] = [-0.02, 1.0];
  }
  if (shape === 'shake') {          // knees bent, hands on knees
    for (const i of [11, 12, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) P[i] = [P[i][0], P[i][1] + 0.12];
    P[25] = [-0.4, 0.68]; P[26] = [0.4, 0.68];
  }
  return P;
}

const ease = t => 1 - Math.pow(1 - t, 3);

export class DemoBot {
  constructor(i) {
    this.i = i;
    this.cur = buildPose('neutral');
    this.from = this.cur; this.to = this.cur;
    this.seg = { shape: 'neutral', start: 0, dur: 0.8 + i * 0.9 };
  }

  /** @param poses the theme's poses; @param target pose id being called, or null */
  landmarks(now, W, H, target, poses) {
    if (now - this.seg.start > this.seg.dur) {
      this.from = this.cur;
      let shape, dur;
      if (this.seg.shape === 'neutral') {
        const p = target && Math.random() < 0.4 ? poses.find(q => q.id === target) : poses[Math.floor(Math.random() * poses.length)];
        shape = p.shape;
        dur = shape === 'shake' ? 2.4 : 1.3;
      } else {
        shape = 'neutral'; dur = 0.7 + Math.random() * 1.3;
      }
      this.seg = { shape, start: now, dur };
      this.to = buildPose(shape);
    }
    const k = ease(Math.min(1, (now - this.seg.start) / 0.3));
    this.cur = this.from.map((a, j) => [a[0] + (this.to[j][0] - a[0]) * k, a[1] + (this.to[j][1] - a[1]) * k]);
    // Booty shake: swing the hips (and a bit of the knees) side to side.
    const wig = this.seg.shape === 'shake' ? Math.sin(now * 14) * 0.3 * k : 0;
    const s = H * 0.16;
    const cx = W * (this.i ? 0.7 : 0.3) + Math.sin(now * 0.7 + this.i * 2) * W * 0.03;
    const cy = H * 0.56 + Math.sin(now * 4 + this.i) * s * 0.03;
    return this.cur.map(([x, y], j) => {
      const w = j === 23 || j === 24 ? wig : j === 25 || j === 26 ? wig * 0.5 : 0;
      return { x: cx + (x + w) * s, y: cy + y * s, v: 1 };
    });
  }
}

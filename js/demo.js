// Fake "players" that strike the poses, so the game can be tried without a
// camera. They produce the same 33-landmark layout MediaPipe does.


// Arm positions for the player's LEFT arm (screen-left), in shoulder-width
// units with the hips at (0,0). The right arm mirrors it.
const ARMS = {
  neutral:  [[-0.62, -0.6],  [-0.68, -0.05]],
  raise:    [[-0.75, -1.8],  [-0.85, -2.4]],
  tbone:    [[-1.05, -1.15], [-1.6, -1.15]],
  scratch:  [[-0.95, -1.65], [-0.22, -1.9]],
  flamingo: [[-0.95, -0.9],  [-1.3, -0.7]],
  topper:   [[-0.55, -1.85], [-0.08, -2.4]],
  angel:    [[-1.0, -1.55],  [-1.5, -2.0]],
  reindeer: [[-0.95, -1.65], [-0.3, -1.95]],
  hohoho:   [[-0.75, -0.75], [-0.2, -0.45]],
};
ARMS.kick = ARMS.flamingo;

function setArm(P, side, el, wr) {
  const I = side === 'L' ? [13, 15, 17, 19, 21] : [14, 16, 18, 20, 22];
  P[I[0]] = el; P[I[1]] = wr;
  const dx = wr[0] - el[0], dy = wr[1] - el[1], l = Math.hypot(dx, dy) || 1;
  const ux = dx / l, uy = dy / l, nx = -uy, ny = ux;
  P[I[2]] = [wr[0] + ux * 0.18 + nx * 0.06, wr[1] + uy * 0.18 + ny * 0.06];
  P[I[3]] = [wr[0] + ux * 0.2 - nx * 0.06, wr[1] + uy * 0.2 - ny * 0.06];
  P[I[4]] = [wr[0] + ux * 0.1 - nx * 0.12, wr[1] + uy * 0.1 - ny * 0.12];
}

export function buildPose(name) {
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
  if (name === 'dab') {
    setArm(P, 'L', [-1.1, -1.55], [-1.7, -1.95]);
    setArm(P, 'R', [-0.05, -1.42], [-0.55, -1.9]);
  } else {
    const [el, wr] = ARMS[name] || ARMS.neutral;
    setArm(P, 'L', el, wr);
    setArm(P, 'R', [-el[0], el[1]], [-wr[0], wr[1]]);
  }
  if (name === 'flamingo' || name === 'kick') {
    P[25] = [-0.4, 0.3]; P[27] = [-0.15, 0.95]; P[29] = [-0.17, 1.02]; P[31] = [-0.02, 1.0];
  }
  return P;
}

const ease = t => 1 - Math.pow(1 - t, 3);

export class DemoBot {
  constructor(i) {
    this.i = i;
    this.cur = buildPose('neutral');
    this.from = this.cur; this.to = this.cur;
    this.seg = { name: 'neutral', start: 0, dur: 0.8 + i * 0.9 };
  }

  landmarks(now, W, H, target, ids) {
    if (now - this.seg.start > this.seg.dur) {
      this.from = this.cur;
      let name, dur;
      if (this.seg.name === 'neutral') {
        name = target && Math.random() < 0.4 ? target : ids[Math.floor(Math.random() * ids.length)];
        dur = 1.3;
      } else {
        name = 'neutral'; dur = 0.7 + Math.random() * 1.3;
      }
      this.seg = { name, start: now, dur };
      this.to = buildPose(name);
    }
    const k = ease(Math.min(1, (now - this.seg.start) / 0.3));
    this.cur = this.from.map((a, j) => [a[0] + (this.to[j][0] - a[0]) * k, a[1] + (this.to[j][1] - a[1]) * k]);
    const s = H * 0.16;
    const cx = W * (this.i ? 0.7 : 0.3) + Math.sin(now * 0.7 + this.i * 2) * W * 0.03;
    const cy = H * 0.56 + Math.sin(now * 4 + this.i) * s * 0.03;
    return this.cur.map(([x, y]) => ({ x: cx + x * s, y: cy + y * s, v: 1 }));
  }
}

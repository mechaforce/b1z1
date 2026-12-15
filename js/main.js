import { THEMES, POSE_BY_ID } from './poses.js';
import { drawSkeleton, anchors } from './skeleton.js';
import { drawElf, ELF_PALETTES } from './elf.js';
import { FX, drawFlake } from './effects.js';
import * as sfx from './audio.js';
import { DemoBot, buildPose } from './demo.js';

const MP_VERSION = '1.4.0';
const MP_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}`;
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task';

const WIN_SCORE = 5;
const ROUND_TIME = 10;     // seconds to strike the called pose
const HOLD_TIME = 0.35;    // seconds a pose must be held to count
const COOLDOWN = 1.2;      // seconds before the same pose can fire again
const PIXEL_BUDGET = 4.2e6; // max canvas backing pixels, keeps big/4K screens smooth

const $ = id => document.getElementById(id);
const canvas = $('stage'), ctx = canvas.getContext('2d'), video = $('video');
const layer = document.createElement('canvas'), lctx = layer.getContext('2d');
const glow = document.createElement('canvas'), gctx = glow.getContext('2d');
const GLOW_SCALE = 0.25;   // the glow is blurred at quarter size: looks the same, far cheaper
let W = 0, H = 0, dpr = 1;

const fx = new FX();
const bots = [new DemoBot(0), new DemoBot(1)];
const players = [0, 1].map(i => ({
  i, label: `P${i + 1}`, name: `PLAYER ${i + 1}`, color: '#fff',
  L: null, lastSeen: -9, pose: null, poseSince: 0, fired: false, side: 'L',
  cooldown: {}, fx: {}, score: 0,
}));

const game = { mode: 'menu', source: 'camera', phase: 'idle', phaseStart: 0, target: null, lastTarget: null, count: 0, winner: null, lastWinFx: 0 };
let theme = THEMES.skeleton;
let landmarker = null, lastVideoTime = -1, detections = [], hideVideo = false;

// ---------------------------------------------------------------- layout --
function resize() {
  W = window.innerWidth; H = window.innerHeight;
  dpr = Math.max(0.6, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(PIXEL_BUDGET / (W * H))));
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

// A little stick figure showing the pose, drawn from the same body shape the
// demo players use (so it's exactly what the pose detector is looking for).
function poseIcon(id) {
  const P = buildPose(id);
  const pt = i => `${P[i][0].toFixed(2)},${P[i][1].toFixed(2)}`;
  const midPt = (a, b) => `${((P[a][0] + P[b][0]) / 2).toFixed(2)},${((P[a][1] + P[b][1]) / 2).toFixed(2)}`;
  const lines = [[11, 13, 15], [12, 14, 16], [23, 25, 27, 31], [24, 26, 28, 32], [11, 12], [23, 24]]
    .map(ch => `<polyline points="${ch.map(pt).join(' ')}"/>`).join('');
  return `<svg class="fig" viewBox="-2 -2.75 4 4.8" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="0.16" stroke-linecap="round" stroke-linejoin="round">${lines}<polyline points="${midPt(11, 12)} ${midPt(23, 24)}"/></g><circle cx="${P[0][0]}" cy="${P[0][1] - 0.05}" r="0.3" fill="currentColor"/></svg>`;
}

function card(p) {
  return `<div class="card" data-pose="${p.id}">${poseIcon(p.id)}<div class="txt"><div class="nm"><span class="emo">${p.emoji}</span> ${p.name}</div><div class="ht">${p.hint}</div></div></div>`;
}

function applyTheme(id) {
  theme = THEMES[id] || THEMES.skeleton;
  try { localStorage.setItem('theme', theme.id); } catch { /* private mode */ }
  document.body.classList.toggle('elves', theme.id === 'elves');
  document.title = theme.id === 'elves' ? 'Elf Off! 🎄' : 'Skeleton Showdown 💀';
  $('title').innerHTML = theme.title;
  if (game.mode === 'menu' && !game.winner) $('menuSub').textContent = theme.sub;
  document.querySelectorAll('.theme').forEach(b => b.classList.toggle('on', b.dataset.theme === theme.id));
  document.querySelector('[data-mode="boneoff"]').innerHTML = `${theme.battleIcon} ${theme.battle} <small>first to ${WIN_SCORE} wins</small>`;
  document.querySelector('[data-mode="free"]').innerHTML = `${theme.freeIcon} Free Play <small>just goof around</small>`;
  document.querySelector('[data-mode="demo"]').innerHTML = `${theme.demoIcon} Watch Demo <small>no camera needed</small>`;
  $('legend').innerHTML = theme.poses.map(card).join('');
  $('poseList').innerHTML = theme.poses.map(card).join('');
  players.forEach(p => { p.color = theme.colors[p.i]; p.fx = {}; });
}

function flashCard(id, playerIdx) {
  const el = document.querySelector(`#legend .card[data-pose="${id}"]`);
  if (!el) return;
  const cls = `f${playerIdx + 1}`;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 700);
}

// ----------------------------------------------------------- full screen --
async function enterFullscreen() {
  const el = document.documentElement;
  if (document.fullscreenElement || !el.requestFullscreen) return;
  try { await el.requestFullscreen({ navigationUI: 'hide' }); } catch { /* not allowed here (e.g. iPhone) */ }
}
function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else enterFullscreen();
}
document.addEventListener('fullscreenchange', () => {
  $('btnFull').textContent = document.fullscreenElement ? '🗗 Exit full screen' : '⛶ Full screen';
});

// Keep the screen from sleeping while people are dancing, not touching it.
let wakeLock = null;
async function keepAwake() {
  try { if (!wakeLock && navigator.wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } }
  catch { /* unsupported or denied */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && game.mode !== 'menu') keepAwake(); });

// Hide the cursor and buttons when the mouse sits still.
let idleTimer = 0;
function poke() {
  document.body.classList.remove('idle');
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { if (game.mode !== 'menu') document.body.classList.add('idle'); }, 2500);
}
['mousemove', 'mousedown', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, poke, { passive: true }));

// --------------------------------------------------------------- camera ---
async function startCamera() {
  const status = $('status');
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser has no camera access (it needs https or localhost).');
  status.textContent = '📷 Asking for the camera…';
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }, audio: false,
  });
  video.srcObject = stream;
  await video.play();
  if (!landmarker) {
    status.textContent = '⏳ Loading the body tracker (first load can take a few seconds)…';
    const { PoseLandmarker, FilesetResolver } = await import(`${MP_BASE}/vision_bundle.mjs`);
    const files = await FilesetResolver.forVisionTasks(`${MP_BASE}/wasm`);
    const opts = delegate => ({
      baseOptions: { modelAssetPath: MODEL, delegate },
      runningMode: 'VIDEO', numPoses: 2,
      minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5,
    });
    try { landmarker = await PoseLandmarker.createFromOptions(files, opts('GPU')); }
    catch (e) { console.warn('GPU delegate failed, using CPU', e); landmarker = await PoseLandmarker.createFromOptions(files, opts('CPU')); }
  }
  status.textContent = '';
}

// Where the (mirrored) video sits on screen. It fills the screen ("cover")
// unless that would crop off more than ~20%, e.g. on an ultrawide or a
// portrait screen, where cropping would cut off heads and feet; then it fits.
function videoRect() {
  const vw = video.videoWidth || 1280, vh = video.videoHeight || 720;
  const cover = Math.max(W / vw, H / vh), fit = Math.min(W / vw, H / vh);
  const k = cover / fit > 1.2 ? fit : cover, dw = vw * k, dh = vh * k;
  return { ox: (W - dw) / 2, oy: (H - dh) / 2, dw, dh };
}
function toScreen(lms) {
  const r = videoRect();
  return lms.map(p => ({ x: r.ox + (1 - p.x) * r.dw, y: r.oy + p.y * r.dh, v: p.visibility ?? 1 }));
}

// ---------------------------------------------------------- tracking -----
function centerX(L) { return (L[11].x + L[12].x + L[23].x + L[24].x) / 4; }

function smooth(prev, cur, fresh) {
  if (!prev || !fresh) return cur;
  const s = Math.hypot(cur[11].x - cur[12].x, cur[11].y - cur[12].y);
  if (Math.abs(centerX(prev) - centerX(cur)) > s * 1.5) return cur;
  return cur.map((c, j) => ({ x: prev[j].x + (c.x - prev[j].x) * 0.6, y: prev[j].y + (c.y - prev[j].y) * 0.6, v: c.v }));
}

function assignPlayers(sets, now) {
  const items = sets.map(L => ({ L, x: centerX(L) })).sort((a, b) => a.x - b.x);
  const slots = [null, null];
  if (items.length >= 2) { slots[0] = items[0]; slots[1] = items[items.length - 1]; }
  else if (items.length === 1) slots[items[0].x < W / 2 ? 0 : 1] = items[0];
  players.forEach((p, i) => {
    const it = slots[i];
    if (it) { p.L = smooth(p.L, it.L, now - p.lastSeen < 0.3); p.lastSeen = now; }
    else if (now - p.lastSeen > 0.4) { p.L = null; p.pose = null; }
  });
}

function updatePose(p, now) {
  if (!p.L || now - p.lastSeen > 0.05) return;
  const det = theme.detect(p.L);
  const id = det ? det.id : null;
  if (id !== p.pose) { p.pose = id; p.poseSince = now; p.fired = false; p.pendingSide = det?.side; }
  if (id && !p.fired && now - p.poseSince > HOLD_TIME && now - (p.cooldown[id] ?? -99) > COOLDOWN) {
    p.fired = true;
    trigger(p, id, now, p.pendingSide);
  }
}

// ---------------------------------------------------------- effects ------
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

// What each pose does besides its body animation: sound + particles.
const EFFECTS = {
  // Skeletons
  raise: (p, A) => { sfx.spookyWoo(); fx.bones(A.head.x, A.head.y, 14, { dir: -Math.PI / 2, spread: 1.4, speed: 1100, size: A.s * 0.35 }); },
  tbone: (p, A) => { sfx.xylophone(); fx.notes(A.chest.x, A.chest.y, 10, p.color, A.s * 0.3); },
  scratch: (p, A) => { sfx.chatter(); fx.bones(A.head.x, A.head.y, 6, { spread: 2.5, speed: 500, size: A.s * 0.2 }); },
  flamingo: (p, A) => {
    sfx.boing(); sfx.crash(0.3);
    const k = p.side === 'L' ? A.kneeL : A.kneeR;
    fx.bones(k.x, k.y, 10, { speed: 800, size: A.s * 0.3 });
  },
  dab: (p, A) => { sfx.spookyHorn(); fx.ghosts(A.chest.x, A.chest.y, 5, A.s * 0.6); },
  // Elves
  topper: (p, A) => { sfx.magicChime(); fx.sparkles(A.head.x, A.head.y - A.s * 1.1, 26, '#ffd23f', 700, A.s * 0.25); },
  angel: (p, A) => { sfx.choir(); fx.flakes(A.chest.x, A.chest.y, 30, 900, A.s * 0.3); },
  reindeer: (p, A) => { sfx.boop(); fx.sparkles(A.head.x, A.head.y, 16, '#ff4040', 500, A.s * 0.2); },
  hohoho: (p, A) => { sfx.hohoho(); fx.gifts(A.chest.x, A.chest.y, 5, { speed: 900, size: A.s * 0.35 }); },
  kick: (p, A) => {
    sfx.jingleTune();
    const k = p.side === 'L' ? A.kneeL : A.kneeR;
    fx.gifts(k.x, k.y, 8, { speed: 1000, size: A.s * 0.32 });
    fx.sparkles(k.x, k.y, 12, '#ffd23f', 500, A.s * 0.2);
  },
};

function trigger(p, id, now, side) {
  p.cooldown[id] = now;
  p.fx[id] = now;
  if (side) p.side = side;
  flashCard(id, p.i);
  if (!p.L) return;
  const A = anchors(p.L), s = A.s;
  const size = Math.max(34, Math.min(80, s * 0.5));
  // Above the head if there's room, otherwise beside it (toward the middle).
  let shoutX = A.head.x, shoutY = A.head.y - s * 1.6;
  if (shoutY < H * 0.22) { shoutX += (A.head.x < W / 2 ? 1 : -1) * s * 2.2; shoutY = Math.max(H * 0.22, A.head.y); }
  shoutX = Math.min(W * 0.82, Math.max(W * 0.18, shoutX));
  fx.text(shoutX, shoutY, pick(POSE_BY_ID[id].shouts), { color: p.color, size });
  EFFECTS[id]?.(p, A);
  if (game.mode === 'boneoff' && game.phase === 'round' && id === game.target) scorePoint(p, now);
}

// ------------------------------------------------------------- game -------
function setPhase(phase, now) { game.phase = phase; game.phaseStart = now; renderBanner(); }

function renderScores() {
  players.forEach(p => { $(`s${p.i + 1}`).textContent = p.score; });
}

function renderBanner() {
  const b = $('banner');
  document.querySelectorAll('#legend .card').forEach(c => c.classList.toggle('target', game.mode === 'boneoff' && game.phase === 'round' && c.dataset.pose === game.target));
  if (game.mode === 'free') { b.innerHTML = '<div class="target"><div class="do">FREE PLAY</div><div class="name">Strike a pose!</div></div>'; return; }
  if (game.phase === 'round') {
    const t = POSE_BY_ID[game.target];
    b.innerHTML = `<div class="target"><div class="do">FIRST TO DO…</div><div class="name">${t.emoji} ${t.name}</div><div class="hint">${t.hint}</div><div class="bar"><i id="timer"></i></div></div>`;
  } else if (game.phase === 'countdown') {
    b.innerHTML = '<div class="big" id="count"></div>';
  } else if (game.phase === 'win') {
    const w = players[game.winner];
    b.innerHTML = `<div class="big" style="color:${w.color}">${w.name} WINS!</div>`;
  } else b.innerHTML = '';
}

function startMode(mode, now) {
  game.mode = mode; game.winner = null; game.target = null; game.lastTarget = null;
  players.forEach(p => { p.score = 0; p.fx = {}; p.cooldown = {}; });
  renderScores();
  $('menu').classList.add('hidden');
  ['hud', 'legend', 'controls'].forEach(id => $(id).classList.remove('hidden'));
  for (const id of ['score1', 'score2']) $(id).style.visibility = mode === 'boneoff' ? 'visible' : 'hidden';
  if (mode === 'boneoff') { setPhase('countdown', now); game.count = 4; }
  else setPhase('free', now);
  keepAwake();
  poke();
}

function nextRound(now) {
  const options = theme.poses.map(p => p.id).filter(id => id !== game.lastTarget);
  game.target = game.lastTarget = pick(options);
  sfx.beep(true);
  setPhase('round', now);
}

function scorePoint(p, now) {
  p.score++;
  renderScores();
  const el = $(`score${p.i + 1}`);
  el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  sfx.point();
  if (p.score >= WIN_SCORE) {
    game.winner = p.i;
    if (theme.id === 'elves') sfx.elfFanfare(); else sfx.fanfare();
    fx.text(W / 2, H * 0.4, `${p.name} WINS!`, { color: p.color, size: Math.min(140, W * 0.09), life: 3 });
    setPhase('win', now);
  } else {
    fx.text(W / 2, H * 0.3, `+1 ${p.name}`, { color: p.color, size: Math.min(96, W * 0.06) });
    setPhase('between', now);
  }
}

function updateGame(now) {
  if (game.mode !== 'boneoff') return;
  const el = now - game.phaseStart;
  if (game.phase === 'countdown') {
    const n = 3 - Math.floor(el);
    if (n !== game.count) {
      game.count = n;
      const c = $('count');
      if (n > 0) { if (c) c.textContent = n; sfx.beep(); }
    }
    if (el >= 3) nextRound(now);
  } else if (game.phase === 'round') {
    const bar = $('timer');
    if (bar) bar.style.width = `${Math.max(0, 100 * (1 - el / ROUND_TIME))}%`;
    if (el > ROUND_TIME) {
      sfx.sadTrombone();
      fx.text(W / 2, H * 0.3, theme.timeout, { color: '#ffd166', size: Math.min(96, W * 0.06), life: 2 });
      setPhase('between', now);
    }
  } else if (game.phase === 'between') {
    if (el > 1.8) nextRound(now);
  } else if (game.phase === 'win') {
    const w = players[game.winner];
    if (now - game.lastWinFx > 0.6 && el < 5) {
      game.lastWinFx = now;
      if (theme.id === 'elves') fx.gifts(Math.random() * W, -20, 3, { dir: Math.PI / 2, spread: 1, speed: 300, size: 44 });
      else fx.bones(Math.random() * W, -20, 4, { dir: Math.PI / 2, spread: 1, speed: 300, size: 36 });
      const id = pick(theme.poses).id;
      w.fx[id] = now; w.side = pick(['L', 'R']);
    }
    if (el > 6.5) showMenu(`${w.name} ${theme.winTag} Play again?`);
  }
}

function showMenu(msg) {
  game.mode = 'menu';
  $('menuSub').textContent = msg || theme.sub;
  $('menu').classList.remove('hidden');
  ['hud', 'legend', 'controls'].forEach(id => $(id).classList.add('hidden'));
  document.body.classList.remove('idle');
}

// --------------------------------------------------------- drawing --------
const rnd = Math.random;
const fog = Array.from({ length: 6 }, (_, i) => ({ x: rnd(), y: 0.6 + rnd() * 0.4, r: 0.25 + rnd() * 0.2, sp: 0.01 + rnd() * 0.02, ph: i }));
const stars = Array.from({ length: 90 }, () => ({ x: rnd(), y: rnd() * 0.7, r: 0.5 + rnd() * 1.6, ph: rnd() * 7 }));
const snow = Array.from({ length: 170 }, () => ({ x: rnd(), y: rnd(), r: 1 + rnd() * 3.2, sp: 0.03 + rnd() * 0.07, ph: rnd() * 7, big: rnd() < 0.08 }));
const BULBS = ['#ff3b3b', '#ffd23f', '#3bc6ff', '#7dff6a', '#ff7af0'];

function drawMoon(color, craters) {
  const mx = W * 0.85, my = H * 0.16, mr = Math.min(W, H) * 0.07;
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 60;
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.fillStyle = craters;
  ctx.beginPath(); ctx.arc(mx - mr * 0.3, my - mr * 0.2, mr * 0.18, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + mr * 0.25, my + mr * 0.3, mr * 0.12, 0, 7); ctx.fill();
}

function drawBackground(now) {
  const elves = theme.id === 'elves';
  const showVideo = game.mode !== 'menu' && game.source === 'camera' && !hideVideo && video.readyState >= 2;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (elves) { g.addColorStop(0, '#0b1d44'); g.addColorStop(1, '#040a1a'); }
  else { g.addColorStop(0, '#120526'); g.addColorStop(1, '#05020a'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  if (showVideo) {
    const r = videoRect();
    ctx.save();
    ctx.translate(W, 0); ctx.scale(-1, 1);
    ctx.drawImage(video, r.ox, r.oy, r.dw, r.dh);
    ctx.restore();
    ctx.fillStyle = elves ? 'rgba(4, 16, 48, 0.5)' : 'rgba(18, 4, 38, 0.6)';
    ctx.fillRect(0, 0, W, H);
  } else if (elves) {
    ctx.fillStyle = '#fff';
    for (const s of stars) { ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(now * 1.5 + s.ph)); ctx.fillRect(s.x * W, s.y * H, s.r, s.r); }
    ctx.globalAlpha = 1;
    drawMoon('#f3f7ff', 'rgba(170,185,220,.4)');
    // Snowy hills
    ctx.fillStyle = '#dfeaf7';
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += W / 40) ctx.lineTo(x, H * 0.86 + Math.sin(x / W * 7) * H * 0.025 + Math.sin(x / W * 17) * H * 0.01);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  } else {
    drawMoon('#fff3c4', 'rgba(200,180,120,.35)');
  }

  if (elves) {
    // Falling snow over everything (video too)
    ctx.fillStyle = '#fff';
    for (const f of snow) {
      const y = ((f.y + now * f.sp) % 1.05) * H - 10, x = (f.x + Math.sin(now * 0.8 + f.ph) * 0.01) * W;
      if (f.big) drawFlake(ctx, x, y, f.r * 5, now * 0.5 + f.ph);
      else { ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(x, y, f.r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    }
    // String of Christmas lights along the top
    const sag = H * 0.035, n = Math.max(4, Math.round(W / 300)), seg = W / n;
    ctx.strokeStyle = '#123d1c'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < n; i++) { ctx.moveTo(i * seg, 4); ctx.quadraticCurveTo(i * seg + seg / 2, sag * 2 + 4, (i + 1) * seg, 4); }
    ctx.stroke();
    let k = 0;
    for (let i = 0; i < n; i++) for (let j = 1; j < 6; j++) {
      const t = j / 6, x = i * seg + seg * t, y = 4 + 2 * (1 - t) * t * sag * 2;
      const on = (Math.floor(now * 2) + k) % 4 !== 0, c = BULBS[k % 5];
      ctx.save();
      if (on) { ctx.shadowColor = c; ctx.shadowBlur = 14; }
      ctx.fillStyle = on ? c : '#333';
      ctx.beginPath(); ctx.ellipse(x, y + 9, 5, 8, 0, 0, 7); ctx.fill();
      ctx.restore();
      k++;
    }
  } else {
    for (const f of fog) {
      const x = (((f.x + now * f.sp) % 1.4) - 0.2) * W, y = f.y * H, r = f.r * Math.max(W, H);
      const fg = ctx.createRadialGradient(x, y, 0, x, y, r);
      fg.addColorStop(0, 'rgba(150, 120, 200, 0.10)'); fg.addColorStop(1, 'rgba(150, 120, 200, 0)');
      ctx.fillStyle = fg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  ctx.drawImage(vignette(elves), 0, 0, W, H);
}

// The dark edges never change, so draw them once (small; it's a soft gradient) and reuse.
const vig = document.createElement('canvas');
let vigKey = '';
function vignette(elves) {
  const key = `${W}x${H}:${elves}`;
  if (key !== vigKey) {
    vigKey = key;
    const k = 0.25, w = Math.ceil(W * k), h = Math.ceil(H * k), c = vig.getContext('2d');
    vig.width = w; vig.height = h;
    const v = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, elves ? 'rgba(0,0,10,0.55)' : 'rgba(0,0,0,0.7)');
    c.fillStyle = v; c.fillRect(0, 0, w, h);
  }
  return vig;
}

// Draw a character onto a scratch layer cropped to its bounding box, then
// stamp it onto the screen over one cheap coloured glow. Blurring every bone
// separately was the biggest cost at full screen.
function drawCharacter(p, now) {
  const P = p.L, s = Math.hypot(P[11].x - P[12].x, P[11].y - P[12].y);
  if (s < 12) return;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const q of P) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
  x0 = Math.max(0, x0 - s * 2); x1 = Math.min(W, x1 + s * 2);
  y0 = Math.max(0, y0 - s * 3.6); y1 = Math.min(H, y1 + s * 0.8);
  if (x1 - x0 < 2 || y1 - y0 < 2) return;
  const w = x1 - x0, h = y1 - y0, pw = Math.ceil(w * dpr), ph = Math.ceil(h * dpr);
  if (layer.width < pw || layer.height < ph) { layer.width = Math.max(layer.width, pw); layer.height = Math.max(layer.height, ph); }
  lctx.setTransform(1, 0, 0, 1, 0, 0);
  lctx.clearRect(0, 0, pw + 2, ph + 2);
  lctx.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);
  const opts = { color: p.color, now, fx: p.fx, side: p.side, label: p.label, palette: ELF_PALETTES[p.i], seed: p.i * 2 };
  if (theme.id === 'elves') drawElf(lctx, P, opts); else drawSkeleton(lctx, P, opts);
  // Glow: a blurred, coloured silhouette made at quarter size and scaled up
  // behind the crisp drawing. (The shadow is cast from an image drawn far
  // off-canvas, so only the shadow lands.)
  const pad = 2, gw = Math.ceil(w * GLOW_SCALE) + pad * 2, gh = Math.ceil(h * GLOW_SCALE) + pad * 2;
  if (glow.width < gw || glow.height < gh) { glow.width = Math.max(glow.width, gw); glow.height = Math.max(glow.height, gh); }
  gctx.setTransform(1, 0, 0, 1, 0, 0);
  gctx.clearRect(0, 0, gw + 1, gh + 1);
  gctx.shadowColor = p.color; gctx.shadowBlur = Math.max(2, s * 0.3 * GLOW_SCALE); gctx.shadowOffsetX = 10000;
  gctx.drawImage(layer, 0, 0, pw, ph, pad - 10000, pad, w * GLOW_SCALE, h * GLOW_SCALE);
  const k = 1 / GLOW_SCALE;
  ctx.drawImage(glow, 0, 0, gw, gh, x0 - pad * k, y0 - pad * k, gw * k, gh * k);
  ctx.drawImage(layer, 0, 0, pw, ph, x0, y0, w, h);
}

// ------------------------------------------------------------ loop --------
let last = performance.now();
function frame(ts) {
  const now = ts / 1000, dt = Math.min(0.05, (ts - last) / 1000);
  last = ts;

  if (game.mode !== 'menu') {
    let sets = [];
    if (game.source === 'demo') {
      const target = game.mode === 'boneoff' && game.phase === 'round' ? game.target : null;
      const ids = theme.poses.map(p => p.id);
      sets = bots.map(b => b.landmarks(now, W, H, target, ids));
    } else if (landmarker && video.readyState >= 2) {
      if (video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        try { detections = landmarker.detectForVideo(video, ts).landmarks.map(toScreen); }
        catch (e) { console.error(e); }
      }
      sets = detections;
    }
    assignPlayers(sets, now);
    players.forEach(p => updatePose(p, now));
    updateGame(now);
    players.forEach(p => $(`score${p.i + 1}`).classList.toggle('away', !p.L));
  }

  fx.update(dt, H);
  drawBackground(now);
  if (game.mode !== 'menu') for (const p of players) if (p.L) drawCharacter(p, now);
  fx.draw(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ------------------------------------------------------------ UI ----------
async function begin(mode) {
  sfx.initAudio();
  enterFullscreen();             // must happen right on the click
  if (mode === 'demo') { game.source = 'demo'; startMode('boneoff', performance.now() / 1000); return; }
  game.source = 'camera';
  try {
    if (!video.srcObject || !landmarker) await startCamera();
    startMode(mode, performance.now() / 1000);
  } catch (e) {
    console.error(e);
    $('status').textContent = `⚠️ ${e.name === 'NotAllowedError' ? 'Camera permission was blocked. Allow it in your browser and try again.' : (e.message || e)} Or try the Demo!`;
  }
}

document.querySelectorAll('#menu [data-mode]').forEach(btn => btn.addEventListener('click', () => begin(btn.dataset.mode)));
document.querySelectorAll('.theme').forEach(btn => btn.addEventListener('click', () => { game.winner = null; applyTheme(btn.dataset.theme); }));
$('btnMenu').addEventListener('click', () => showMenu());
$('btnFull').addEventListener('click', toggleFullscreen);
const toggleMute = () => { $('btnMute').textContent = sfx.toggleMute() ? '🔇 Sound off' : '🔊 Sound on'; };
$('btnMute').addEventListener('click', toggleMute);
const toggleVideo = () => {
  hideVideo = !hideVideo;
  $('btnVideo').textContent = hideVideo ? '📷 Show me' : '🙈 Hide me';
};
$('btnVideo').addEventListener('click', toggleVideo);
window.addEventListener('keydown', e => {
  if (e.target.closest?.('input, textarea')) return;
  const k = e.key.toLowerCase();
  if (k === 'f') toggleFullscreen();
  else if (k === 'm') toggleMute();
  else if (k === 'h') toggleVideo();
  else if (k === 'escape' && !document.fullscreenElement && game.mode !== 'menu') showMenu();
});

// ?theme=elves picks the theme; ?demo=free or ?demo=boneoff jumps straight into demo mode.
const params = new URLSearchParams(location.search);
let saved = null;
try { saved = localStorage.getItem('theme'); } catch { /* private mode */ }
applyTheme(params.get('theme') || saved || 'skeleton');
const q = params.get('demo');
if (q) { game.source = 'demo'; startMode(q === 'free' ? 'free' : 'boneoff', performance.now() / 1000); }

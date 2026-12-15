import { POSES, POSE_BY_ID, detectPose } from './poses.js';
import { drawSkeleton, anchors } from './skeleton.js';
import { FX } from './effects.js';
import * as sfx from './audio.js';
import { DemoBot } from './demo.js';

const MP_VERSION = '1.4.0';
const MP_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}`;
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task';

const WIN_SCORE = 5;
const ROUND_TIME = 10;     // seconds to strike the called pose
const HOLD_TIME = 0.35;    // seconds a pose must be held to count
const COOLDOWN = 1.2;      // seconds before the same pose can fire again

const $ = id => document.getElementById(id);
const canvas = $('stage'), ctx = canvas.getContext('2d'), video = $('video');
let W = 0, H = 0;

const fx = new FX();
const bots = [new DemoBot(0), new DemoBot(1)];
const players = [0, 1].map(i => ({
  i, label: `P${i + 1}`, name: `PLAYER ${i + 1}`,
  color: i ? '#c77dff' : '#5cff9d',
  L: null, lastSeen: -9, pose: null, poseSince: 0, fired: false, side: 'L',
  cooldown: {}, fx: {}, score: 0,
}));

const game = { mode: 'menu', source: 'camera', phase: 'idle', phaseStart: 0, target: null, lastTarget: null, count: 0, winner: null, lastWinFx: 0 };
let landmarker = null, lastVideoTime = -1, detections = [], hideVideo = false;

// ---------------------------------------------------------------- layout --
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function card(p) {
  return `<div class="card" data-pose="${p.id}"><div class="emo">${p.emoji}</div><div class="nm">${p.name}</div><div class="ht">${p.hint}</div></div>`;
}
$('legend').innerHTML = POSES.map(card).join('');
$('poseList').innerHTML = POSES.map(card).join('');

function flashCard(id, playerIdx) {
  const el = document.querySelector(`#legend .card[data-pose="${id}"]`);
  if (!el) return;
  const cls = `f${playerIdx + 1}`;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 700);
}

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
    status.textContent = '🦴 Summoning the bone tracker (first load can take a few seconds)…';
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

// Convert MediaPipe's normalised coordinates to mirrored screen pixels,
// matching how the video is drawn ("cover" fit, selfie mirror).
function videoRect() {
  const vw = video.videoWidth || 1280, vh = video.videoHeight || 720;
  const k = Math.max(W / vw, H / vh), dw = vw * k, dh = vh * k;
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
  const det = detectPose(p.L);
  const id = det ? det.id : null;
  if (id !== p.pose) { p.pose = id; p.poseSince = now; p.fired = false; p.pendingSide = det?.side; }
  if (id && !p.fired && now - p.poseSince > HOLD_TIME && now - (p.cooldown[id] ?? -99) > COOLDOWN) {
    p.fired = true;
    trigger(p, id, now, p.pendingSide);
  }
}

// ---------------------------------------------------------- effects ------
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

function trigger(p, id, now, side) {
  p.cooldown[id] = now;
  p.fx[id] = now;
  if (side) p.side = side;
  flashCard(id, p.i);
  if (!p.L) return;
  const A = anchors(p.L), s = A.s;
  const size = Math.max(34, Math.min(72, s * 0.5));
  const shoutY = Math.max(H * 0.24, A.head.y - s * 1.6);
  const shoutX = Math.min(W * 0.82, Math.max(W * 0.18, A.head.x));
  fx.text(shoutX, shoutY, pick(POSE_BY_ID[id].shouts), { color: p.color, size });
  switch (id) {
    case 'raise':
      sfx.spookyWoo();
      fx.bones(A.head.x, A.head.y, 14, { dir: -Math.PI / 2, spread: 1.4, speed: 1100, size: s * 0.35 });
      break;
    case 'tbone':
      sfx.xylophone();
      fx.notes(A.chest.x, A.chest.y, 10, p.color, s * 0.3);
      break;
    case 'scratch':
      sfx.chatter();
      fx.bones(A.head.x, A.head.y, 6, { spread: 2.5, speed: 500, size: s * 0.2 });
      break;
    case 'flamingo': {
      sfx.boing(); sfx.crash(0.3);
      const k = p.side === 'L' ? A.kneeL : A.kneeR;
      fx.bones(k.x, k.y, 10, { speed: 800, size: s * 0.3 });
      break;
    }
    case 'dab':
      sfx.spookyHorn();
      fx.ghosts(A.chest.x, A.chest.y, 5, s * 0.6);
      break;
  }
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
  game.mode = mode; game.winner = null; game.target = null;
  players.forEach(p => { p.score = 0; p.fx = {}; p.cooldown = {}; });
  renderScores();
  $('menu').classList.add('hidden');
  ['hud', 'legend', 'controls'].forEach(id => $(id).classList.remove('hidden'));
  for (const id of ['score1', 'score2']) $(id).style.visibility = mode === 'boneoff' ? 'visible' : 'hidden';
  if (mode === 'boneoff') { setPhase('countdown', now); game.count = 4; }
  else setPhase('free', now);
}

function nextRound(now) {
  const options = POSES.map(p => p.id).filter(id => id !== game.lastTarget);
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
    sfx.fanfare();
    fx.text(W / 2, H * 0.4, `${p.name} WINS!`, { color: p.color, size: Math.min(110, W * 0.09), life: 3 });
    setPhase('win', now);
  } else {
    fx.text(W / 2, H * 0.3, `+1 ${p.name}`, { color: p.color, size: 64 });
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
      fx.text(W / 2, H * 0.3, 'TOO SLOW, BONEHEADS!', { color: '#ffd166', size: Math.min(72, W * 0.06), life: 2 });
      setPhase('between', now);
    }
  } else if (game.phase === 'between') {
    if (el > 1.8) nextRound(now);
  } else if (game.phase === 'win') {
    const w = players[game.winner];
    if (now - game.lastWinFx > 0.6 && el < 5) {
      game.lastWinFx = now;
      fx.bones(Math.random() * W, -20, 4, { dir: Math.PI / 2, spread: 1, speed: 300, size: 36 });
      const id = pick(POSES).id;
      w.fx[id] = now; if (id === 'flamingo') w.side = pick(['L', 'R']);
    }
    if (el > 6.5) showMenu(`${w.name} is the boniest! Play again?`);
  }
}

function showMenu(msg) {
  game.mode = 'menu';
  $('menuSub').textContent = msg || 'Two players. One webcam. Zero skin.';
  $('menu').classList.remove('hidden');
  ['hud', 'legend', 'controls'].forEach(id => $(id).classList.add('hidden'));
}

// --------------------------------------------------------- drawing --------
const fog = Array.from({ length: 6 }, (_, i) => ({ x: Math.random(), y: 0.6 + Math.random() * 0.4, r: 0.25 + Math.random() * 0.2, sp: 0.01 + Math.random() * 0.02, ph: i }));

function drawBackground(now) {
  const showVideo = game.source === 'camera' && !hideVideo && video.readyState >= 2;
  if (showVideo) {
    const r = videoRect();
    ctx.save();
    ctx.translate(W, 0); ctx.scale(-1, 1);
    ctx.drawImage(video, r.ox, r.oy, r.dw, r.dh);
    ctx.restore();
    ctx.fillStyle = 'rgba(18, 4, 38, 0.6)';
    ctx.fillRect(0, 0, W, H);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#120526'); g.addColorStop(1, '#05020a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Moon
    const mx = W * 0.85, my = H * 0.16, mr = Math.min(W, H) * 0.07;
    ctx.save(); ctx.shadowColor = '#fff7d6'; ctx.shadowBlur = 60;
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = 'rgba(200,180,120,.35)';
    ctx.beginPath(); ctx.arc(mx - mr * 0.3, my - mr * 0.2, mr * 0.18, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + mr * 0.25, my + mr * 0.3, mr * 0.12, 0, 7); ctx.fill();
  }
  // Drifting fog
  for (const f of fog) {
    const x = (((f.x + now * f.sp) % 1.4) - 0.2) * W, y = f.y * H, r = f.r * Math.max(W, H);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(150, 120, 200, 0.10)'); g.addColorStop(1, 'rgba(150, 120, 200, 0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Vignette
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.7)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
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
      sets = bots.map(b => b.landmarks(now, W, H, target));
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
  if (game.mode !== 'menu') {
    for (const p of players) if (p.L) drawSkeleton(ctx, p.L, { color: p.color, now, fx: p.fx, side: p.side, label: p.label });
  }
  fx.draw(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ------------------------------------------------------------ UI ----------
async function begin(mode) {
  sfx.initAudio();
  const now = performance.now() / 1000;
  if (mode === 'demo') { game.source = 'demo'; startMode('boneoff', now); return; }
  game.source = 'camera';
  try {
    if (!video.srcObject || !landmarker) await startCamera();
    startMode(mode, performance.now() / 1000);
  } catch (e) {
    console.error(e);
    $('status').textContent = `💀 ${e.name === 'NotAllowedError' ? 'Camera permission was blocked. Allow it in your browser and try again.' : (e.message || e)} — or try the Demo!`;
  }
}

document.querySelectorAll('#menu [data-mode]').forEach(btn => btn.addEventListener('click', () => begin(btn.dataset.mode)));
$('btnMenu').addEventListener('click', () => showMenu());
$('btnMute').addEventListener('click', e => { e.currentTarget.textContent = sfx.toggleMute() ? '🔇' : '🔊'; });
$('btnVideo').addEventListener('click', e => {
  hideVideo = !hideVideo;
  e.currentTarget.textContent = hideVideo ? '📷 Show me' : '👻 Hide me';
});

// ?demo=free or ?demo=boneoff starts straight into demo mode (handy for previews)
const q = new URLSearchParams(location.search).get('demo');
if (q) { game.source = 'demo'; startMode(q === 'free' ? 'free' : 'boneoff', performance.now() / 1000); }

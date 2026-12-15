// All sounds are synthesised live with the Web Audio API: no sound files.

let ac = null, master = null, muted = false, noiseBuf = null;
const VOL = 0.7;

export function initAudio() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain();
    master.gain.value = muted ? 0 : VOL;
    const comp = ac.createDynamicsCompressor();
    master.connect(comp);
    comp.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : VOL;
  return muted;
}

function env(g, s, a, d, v) {
  g.gain.setValueAtTime(0.0001, s);
  g.gain.exponentialRampToValueAtTime(v, s + a);
  g.gain.exponentialRampToValueAtTime(0.0001, s + d);
}

function osc({ type = 'sine', f = 440, to = null, t = 0, d = 0.2, v = 0.3, a = 0.005, vib = 0, vibRate = 6, lp = 0 }) {
  if (!ac) return;
  const s = ac.currentTime + t;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, s);
  if (to) o.frequency.exponentialRampToValueAtTime(to, s + d);
  env(g, s, Math.min(a, d * 0.5), d, v);
  if (vib) {
    const l = ac.createOscillator(), lg = ac.createGain();
    l.frequency.value = vibRate; lg.gain.value = vib;
    l.connect(lg); lg.connect(o.frequency);
    l.start(s); l.stop(s + d + 0.05);
  }
  let node = o;
  if (lp) {
    const fl = ac.createBiquadFilter();
    fl.type = 'lowpass'; fl.frequency.value = lp;
    o.connect(fl); node = fl;
  }
  node.connect(g); g.connect(master);
  o.start(s); o.stop(s + d + 0.05);
}

function noise({ t = 0, d = 0.1, v = 0.3, f = 2000, to = 0, q = 1, type = 'bandpass' }) {
  if (!ac) return;
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  }
  const s = ac.currentTime + t;
  const src = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = noiseBuf;
  fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, s);
  if (to) fl.frequency.exponentialRampToValueAtTime(to, s + d);
  env(g, s, 0.005, d, v);
  src.connect(fl); fl.connect(g); g.connect(master);
  src.start(s, Math.random() * 0.5); src.stop(s + d + 0.05);
}

// --- Building blocks --------------------------------------------------------
export function clack(t = 0, pitch = 1) {
  osc({ type: 'triangle', f: 950 * pitch, to: 620 * pitch, t, d: 0.07, v: 0.35 });
  noise({ t, d: 0.04, v: 0.25, f: 3200 * pitch, q: 5 });
}

// --- One sound per pose -----------------------------------------------------
export function spookyWoo() {            // Raise the Dead
  osc({ f: 220, to: 700, d: 0.6, v: 0.22, a: 0.08, vib: 14, vibRate: 7 });
  osc({ f: 700, to: 300, t: 0.6, d: 0.8, v: 0.22, vib: 18, vibRate: 6 });
  osc({ type: 'triangle', f: 222, to: 705, d: 0.6, v: 0.08, a: 0.08, vib: 10 });
  osc({ type: 'triangle', f: 705, to: 302, t: 0.6, d: 0.8, v: 0.08, vib: 12 });
  clack(0, 1.2); clack(0.08, 0.9); noise({ t: 0.05, d: 0.25, v: 0.12, f: 1400, q: 0.8 });
}

export function xylophone() {            // T-Bone: play the ribs
  const notes = [523, 587, 659, 784, 880, 1047, 880, 1047, 1319];
  notes.forEach((f, i) => {
    const t = i * 0.075 + (i === notes.length - 1 ? 0.06 : 0);
    osc({ f, t, d: i === notes.length - 1 ? 0.7 : 0.3, v: 0.25 });
    osc({ f: f * 4, t, d: 0.08, v: 0.05 });
    noise({ t, d: 0.02, v: 0.08, f: 4000, q: 3 });
  });
}

export function chatter() {              // Skull Scratcher: teeth + cackle
  for (let i = 0; i < 16; i++) clack(i * 0.055, 1.25 + Math.random() * 0.35);
  [0, 0.2, 0.4].forEach((t, k) => {
    osc({ type: 'sawtooth', f: 340 - k * 25, to: 240 - k * 20, t: 0.95 + t, d: 0.15, v: 0.14, lp: 1800 });
    osc({ type: 'square', f: 170 - k * 12, t: 0.95 + t, d: 0.13, v: 0.05, lp: 900 });
  });
}

export function boing() {                // Flamingo
  osc({ f: 120, to: 620, d: 0.55, v: 0.3, vib: 45, vibRate: 16 });
  osc({ type: 'triangle', f: 240, to: 900, d: 0.4, v: 0.08, vib: 60, vibRate: 16 });
}

export function crash(t0 = 0) {          // bones clattering everywhere
  for (let i = 0; i < 12; i++) clack(t0 + Math.random() * 0.45, 0.6 + Math.random() * 1.1);
}

export function spookyHorn() {           // Dab
  const bursts = [[0, 0.14], [0.2, 0.14], [0.4, 0.65]];
  for (const [t, d] of bursts) {
    for (const f of [392, 466, 587]) {
      osc({ type: 'sawtooth', f, t, d, v: 0.07, a: 0.01, lp: 2600 });
      osc({ type: 'sawtooth', f: f * 1.006, t, d, v: 0.05, a: 0.01, lp: 2600 });
    }
  }
  noise({ t: 0, d: 0.5, v: 0.12, f: 900, q: 0.5, type: 'lowpass' });
}

// --- Game sounds ------------------------------------------------------------
export function beep(high = false) { osc({ f: high ? 990 : 660, d: high ? 0.35 : 0.15, v: 0.25 }); }

export function point() {
  osc({ f: 1047, d: 0.25, v: 0.22 });
  osc({ f: 1568, t: 0.09, d: 0.45, v: 0.22 });
}

export function sadTrombone() {
  [392, 370, 349, 330].forEach((f, i) =>
    osc({ type: 'sawtooth', f, t: i * 0.32, d: i === 3 ? 0.9 : 0.3, v: 0.13, lp: 1100, vib: i === 3 ? 8 : 0, vibRate: 5 }));
}

export function fanfare() {
  const seq = [[294, 0], [440, 0.15], [587, 0.3], [698, 0.45], [880, 0.6], [1175, 0.8]];
  seq.forEach(([f, t]) => { osc({ f, t, d: 0.35, v: 0.22 }); osc({ f: f * 4, t, d: 0.08, v: 0.04 }); });
  for (const f of [294, 349, 440, 587]) osc({ type: 'square', f, t: 1.0, d: 1.4, v: 0.05, a: 0.05, lp: 1800 });
  crash(1.0);
}

// --- Christmas sounds (elf theme) -------------------------------------------
function bell(t, v = 0.1) {
  for (const f of [2600, 3950, 5300]) osc({ f: f * (0.97 + Math.random() * 0.06), t, d: 0.22, v: v / 2 });
  noise({ t, d: 0.05, v, f: 7500, q: 2 });
}

export function sleighBells(t0 = 0, dur = 1, step = 0.11) {
  for (let t = 0; t < dur; t += step) bell(t0 + t + Math.random() * 0.02, 0.08 + Math.random() * 0.05);
}

// A bell-like note: a sine plus a quiet inharmonic partial.
function chime(f, t, d = 0.5, v = 0.2) {
  osc({ f, t, d, v });
  osc({ f: f * 2.76, t, d: d * 0.4, v: v * 0.25 });
  osc({ f: f * 5.4, t, d: d * 0.2, v: v * 0.1 });
}

export function magicChime() {            // Tree Topper
  [1047, 1175, 1319, 1568, 1760, 2093, 2349, 2637].forEach((f, i) => chime(f, i * 0.05, 0.6, 0.12));
  chime(2093, 0.5, 1.2, 0.18); chime(2637, 0.5, 1.2, 0.12);
  sleighBells(0.4, 0.6, 0.07);
}

export function choir() {                 // Snow Angel
  for (const f of [523, 659, 784, 1047]) {
    osc({ type: 'triangle', f, d: 1.8, v: 0.07, a: 0.35, vib: 4, vibRate: 5, lp: 2500 });
    osc({ f: f / 2, d: 1.8, v: 0.05, a: 0.35, vib: 3, vibRate: 5 });
  }
  [1568, 2093, 2637].forEach((f, i) => chime(f, 0.2 + i * 0.25, 0.8, 0.08));
}

export function hohoho() {                // Ho Ho Ho
  [0, 0.3, 0.6].forEach((t, i) => {
    const f = 150 - i * 12;
    osc({ type: 'sawtooth', f, to: f * 0.75, t, d: 0.25, v: 0.2, a: 0.02, lp: 650 });
    osc({ f, to: f * 0.75, t, d: 0.25, v: 0.22, a: 0.02 });
  });
  sleighBells(0.95, 0.7, 0.1);
}

export function boop() {                  // Reindeer: nose boop + galloping bells
  osc({ f: 500, to: 1300, d: 0.16, v: 0.3 });
  osc({ f: 1300, to: 650, t: 0.16, d: 0.2, v: 0.25 });
  for (let i = 0; i < 4; i++) for (const o2 of [0, 0.09, 0.18]) bell(0.4 + i * 0.32 + o2, 0.1);
}

// First line of "Jingle Bells" (1857, public domain) on bells.
export function jingleTune(t0 = 0) {      // Jingle Kick
  const E = 1319, G = 1568, C = 1047, D = 1175, q = 0.15;
  const tune = [[E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 3]];
  let t = t0;
  for (const [f, len] of tune) { chime(f, t, Math.max(0.3, len * q * 1.5), 0.17); t += len * q; }
  sleighBells(t0, t - t0, q);
}

export function elfFanfare() {
  jingleTune(0);
  for (const f of [523, 659, 784]) osc({ type: 'triangle', f, t: 2.0, d: 1.4, v: 0.07, a: 0.05, lp: 2500 });
  sleighBells(2.0, 1.2, 0.07);
}

// --- Booty shake (every theme) ----------------------------------------------
// A funky bass line + clap, with a theme-flavoured topping.
export function booty(theme) {
  const bass = [[82, 0], [82, 0.18], [98, 0.36], [110, 0.54], [82, 0.72], [123, 0.9], [110, 1.08]];
  for (const [f, t] of bass) {
    osc({ type: 'sawtooth', f, t, d: 0.16, v: 0.2, lp: 500 });
    osc({ f: f / 2, t, d: 0.16, v: 0.2 });
  }
  for (const t of [0.18, 0.54, 0.9]) noise({ t, d: 0.08, v: 0.3, f: 1800, q: 0.7 });
  osc({ f: 500, to: 1100, t: 0.05, d: 0.25, v: 0.12, vib: 30, vibRate: 12 });   // slide whistle "wheee"
  osc({ f: 1100, to: 450, t: 0.32, d: 0.3, v: 0.12, vib: 30, vibRate: 12 });
  if (theme === 'skeleton') crash(0.2);
  else if (theme === 'elves') sleighBells(0, 1.2, 0.09);
  else if (theme === 'hero') for (const f of [523, 659, 784]) osc({ type: 'sawtooth', f, t: 0.9, d: 0.35, v: 0.06, lp: 2400 });
  else if (theme === 'easter') { boing(); }
  else if (theme === 'paddy') [1175, 1319, 1480, 1319, 1175].forEach((f, i) => fiddle(f, 0.6 + i * 0.09, 0.12));
}

// --- Superhero ---------------------------------------------------------------
function brass(f, t, d, v = 0.07) {
  osc({ type: 'sawtooth', f, t, d, v, a: 0.03, lp: 2200 });
  osc({ type: 'sawtooth', f: f * 1.005, t, d, v: v * 0.7, a: 0.03, lp: 2200 });
}
export function heroFanfare() {           // Power Pose
  [[392, 0, 0.18], [523, 0.2, 0.18], [659, 0.4, 0.18], [784, 0.6, 0.9]].forEach(([f, t, d]) => brass(f, t, d));
  for (const f of [523, 659, 784]) brass(f, 0.6, 0.9, 0.04);
  noise({ t: 0.6, d: 0.5, v: 0.15, f: 6000, q: 0.5, type: 'highpass' });
}
export function whoosh() {                // Up, Up & Away
  noise({ d: 1.0, v: 0.35, f: 300, to: 3000, q: 1.2 });
  osc({ f: 200, to: 900, d: 0.9, v: 0.12 });
}
export function laser() {                 // Laser Eyes
  for (let i = 0; i < 4; i++) {
    osc({ type: 'square', f: 2400, to: 300, t: i * 0.14, d: 0.13, v: 0.08 });
    osc({ type: 'sawtooth', f: 1800, to: 200, t: i * 0.14, d: 0.13, v: 0.06, lp: 4000 });
  }
}
export function powerUp() {               // Mega Flex
  [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => osc({ type: 'square', f, t: i * 0.06, d: 0.12, v: 0.08, lp: 3000 }));
  osc({ f: 1047, t: 0.42, d: 0.6, v: 0.15, vib: 20, vibRate: 8 });
}
export function punch() {                 // Super Punch
  osc({ f: 150, to: 40, d: 0.3, v: 0.5 });
  noise({ d: 0.15, v: 0.5, f: 1200, q: 0.6, type: 'lowpass' });
  noise({ t: 0.02, d: 0.25, v: 0.2, f: 3000, q: 0.8 });
}

// --- Easter ------------------------------------------------------------------
export function crunch() {                // Carrot Crunch
  for (let i = 0; i < 5; i++) noise({ t: i * 0.22 + Math.random() * 0.03, d: 0.08, v: 0.35, f: 2500 + Math.random() * 1500, q: 2 });
}
export function peep() {                  // Chicken Wings
  for (let i = 0; i < 6; i++) {
    const f = 2600 + Math.random() * 600;
    osc({ f, to: f * 1.25, t: i * 0.16 + Math.random() * 0.05, d: 0.09, v: 0.12 });
  }
}
export function eggCrack() {              // Giant Egg
  for (let i = 0; i < 3; i++) noise({ t: 0.5 + i * 0.25, d: 0.06, v: 0.4, f: 3500, q: 3 });
  noise({ t: 1.3, d: 0.25, v: 0.4, f: 2000, q: 1 });
  [784, 988, 1175, 1568].forEach((f, i) => chime(f, 1.35 + i * 0.08, 0.5, 0.12));
}
export function popPop() {                // Egg Basket
  for (let i = 0; i < 6; i++) osc({ f: 300, to: 900 + i * 80, t: i * 0.09, d: 0.08, v: 0.2 });
  [1047, 1319, 1568].forEach((f, i) => chime(f, 0.6 + i * 0.08, 0.4, 0.1));
}

// --- St. Patrick's -----------------------------------------------------------
function fiddle(f, t, d, v = 0.1) {
  osc({ type: 'sawtooth', f, t, d, v, a: 0.02, lp: 3200, vib: f * 0.008, vibRate: 6 });
  osc({ type: 'triangle', f: f * 2, t, d, v: v * 0.25, a: 0.02 });
}
export function jigTune() {               // Irish Jig: a short, original jig in D
  const D = 587, E = 659, Fs = 740, G = 784, A = 880, B = 988, d2 = 1175, q = 0.12;
  const tune = [A, Fs, D, A, Fs, D, B, G, E, B, G, E, A, Fs, D, E, Fs, G, A, d2, A, D];
  tune.forEach((f, i) => fiddle(f, i * q, q * (i === tune.length - 1 ? 3 : 1.1)));
  for (let i = 0; i < 8; i++) clack(i * q * 3, 1.4);
}
export function harp() {                  // Rainbow
  [587, 659, 740, 880, 988, 1175, 1319, 1480, 1760, 1976].forEach((f, i) => {
    osc({ type: 'triangle', f, t: i * 0.06, d: 1.0, v: 0.1 });
    osc({ f: f * 2, t: i * 0.06, d: 0.4, v: 0.03 });
  });
}
export function coinJingle() {            // Coin Toss
  for (let i = 0; i < 14; i++) {
    const t = Math.random() * 0.9, f = 2000 + Math.random() * 1800;
    osc({ f, t, d: 0.18, v: 0.09 }); osc({ f: f * 1.5, t, d: 0.1, v: 0.04 });
  }
}
export function luckySparkle() {          // Shamrock Shower
  [1175, 1480, 1760, 2349].forEach((f, i) => chime(f, i * 0.07, 0.6, 0.12));
  for (let i = 0; i < 6; i++) chime(1760 + Math.random() * 1200, 0.35 + i * 0.08, 0.3, 0.05);
}
export function hatPop() {                // Hat Tip
  osc({ f: 300, to: 1400, d: 0.35, v: 0.2 });
  noise({ d: 0.05, v: 0.3, f: 1500, q: 2 });
  osc({ f: 1400, to: 500, t: 0.8, d: 0.4, v: 0.18 });
  coinJingle();
}

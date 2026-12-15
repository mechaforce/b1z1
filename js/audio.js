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

function noise({ t = 0, d = 0.1, v = 0.3, f = 2000, q = 1, type = 'bandpass' }) {
  if (!ac) return;
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  }
  const s = ac.currentTime + t;
  const src = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = noiseBuf;
  fl.type = type; fl.frequency.value = f; fl.Q.value = q;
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

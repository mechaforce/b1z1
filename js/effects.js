// Particles (flying bones, ghosts, music notes) and pop-up shout text.

import { drawMiniBone, INK } from './skeleton.js';

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const GIFT_COLORS = ['#d7263d', '#22a24a', '#2f6fdb', '#9b4dff', '#f4a300'];
const RIBBONS = ['#ffd23f', '#fbfbf7', '#ff7af0'];

export class FX {
  constructor() { this.parts = []; this.texts = []; }

  bones(x, y, n, { dir = -Math.PI / 2, spread = TAU, speed = 700, size = 30 } = {}) {
    for (let i = 0; i < n; i++) {
      const a = dir + rand(-spread / 2, spread / 2), v = speed * rand(0.5, 1.1);
      this.parts.push({ type: 'bone', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        rot: rand(0, TAU), vr: rand(-12, 12), size: size * rand(0.7, 1.2), age: 0, life: 2.4 });
    }
  }

  // Christmas stuff that bounces like the bones do
  gifts(x, y, n, { dir = -Math.PI / 2, spread = 2.2, speed = 900, size = 40 } = {}) {
    for (let i = 0; i < n; i++) {
      const a = dir + rand(-spread / 2, spread / 2), v = speed * rand(0.5, 1.1);
      this.parts.push({ type: Math.random() < 0.6 ? 'gift' : 'cane', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        rot: rand(0, TAU), vr: rand(-8, 8), size: size * rand(0.7, 1.2), age: 0, life: 2.6,
        color: pick(GIFT_COLORS), ribbon: pick(RIBBONS) });
    }
  }

  sparkles(x, y, n, color = '#ffd23f', speed = 500, size = 22) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = speed * rand(0.2, 1);
      this.parts.push({ type: 'sparkle', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: rand(0, TAU),
        size: size * rand(0.5, 1.2), color, age: 0, life: rand(0.8, 1.4), phase: 0 });
    }
  }

  flakes(x, y, n, speed = 600, size = 26) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = speed * rand(0.3, 1);
      this.parts.push({ type: 'flake', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: rand(0, TAU),
        vr: rand(-3, 3), size: size * rand(0.6, 1.3), age: 0, life: rand(1.8, 2.6), phase: rand(0, TAU) });
    }
  }

  ghosts(x, y, n, size = 60) {
    for (let i = 0; i < n; i++) {
      this.parts.push({ type: 'ghost', x: x + rand(-20, 20), y, vx: rand(-160, 160), vy: rand(-260, -140),
        phase: rand(0, TAU), size: size * rand(0.7, 1.2), age: 0, life: rand(2, 2.8) });
    }
  }

  notes(x, y, n, color, size = 34) {
    for (let i = 0; i < n; i++) {
      this.parts.push({ type: 'note', x: x + rand(-40, 40), y, vx: rand(-90, 90), vy: rand(-220, -120),
        ch: Math.random() < 0.5 ? '♪' : '♫', color, phase: rand(0, TAU), size: size * rand(0.8, 1.3), age: 0, life: 1.8 });
    }
  }

  text(x, y, str, { color = '#fff', size = 54, life = 1.6 } = {}) {
    this.texts.push({ x, y, str, color, size, age: 0, life, tilt: rand(-0.12, 0.12) });
  }

  update(dt, H) {
    for (const p of this.parts) {
      p.age += dt;
      if (p.type === 'bone' || p.type === 'gift' || p.type === 'cane') {
        p.vy += 1500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        if (p.y > H - 10 && p.vy > 0) { p.y = H - 10; p.vy *= -0.45; p.vx *= 0.7; p.vr *= 0.6; }
      } else if (p.type === 'sparkle' || p.type === 'flake') {
        const drag = Math.pow(0.15, dt);
        p.vx *= drag; p.vy = p.vy * drag + (p.type === 'flake' ? 60 : 0) * dt;
        p.x += (p.vx + (p.type === 'flake' ? Math.sin(p.age * 3 + p.phase) * 30 : 0)) * dt; p.y += p.vy * dt;
        p.rot += (p.vr || 4) * dt;
      } else {
        p.x += (p.vx + Math.sin(p.age * 5 + p.phase) * 80) * dt; p.y += p.vy * dt; p.vx *= 0.98;
      }
    }
    this.parts = this.parts.filter(p => p.age < p.life);
    for (const t of this.texts) { t.age += dt; t.y -= 30 * dt; }
    this.texts = this.texts.filter(t => t.age < t.life);
    if (this.parts.length > 400) this.parts.splice(0, this.parts.length - 400);
  }

  draw(ctx) {
    for (const p of this.parts) {
      const fade = Math.min(1, (p.life - p.age) / 0.5);
      ctx.save();
      ctx.globalAlpha = fade;
      if (p.type === 'bone') drawMiniBone(ctx, p.x, p.y, p.size, p.rot);
      else if (p.type === 'ghost') drawGhost(ctx, p.x, p.y, p.size, p.age, fade);
      else if (p.type === 'gift') drawGift(ctx, p);
      else if (p.type === 'cane') drawCane(ctx, p);
      else if (p.type === 'sparkle') drawSparkle(ctx, p);
      else if (p.type === 'flake') drawFlake(ctx, p.x, p.y, p.size, p.rot);
      else {
        ctx.font = `${p.size}px sans-serif`; ctx.textAlign = 'center';
        ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(p.ch, p.x, p.y);
        ctx.fillStyle = p.color; ctx.fillText(p.ch, p.x, p.y);
      }
      ctx.restore();
    }
    for (const t of this.texts) {
      const k = t.age < 0.18 ? (t.age / 0.18) * 1.25 : 1.25 - Math.min(0.25, (t.age - 0.18) * 2);
      const a = Math.min(1, (t.life - t.age) / 0.4);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(t.x, t.y); ctx.rotate(t.tilt); ctx.scale(k, k);
      ctx.font = `${t.size}px Creepster, Impact, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = t.size * 0.18; ctx.strokeStyle = INK; ctx.strokeText(t.str, 0, 0);
      ctx.shadowColor = t.color; ctx.shadowBlur = 20;
      ctx.fillStyle = t.color; ctx.fillText(t.str, 0, 0);
      ctx.restore();
    }
  }
}

function drawGhost(ctx, x, y, s, age, fade) {
  ctx.globalAlpha = 0.8 * fade;
  ctx.fillStyle = '#eef6ff';
  ctx.shadowColor = '#bfe3ff'; ctx.shadowBlur = 20;
  ctx.beginPath();
  ctx.arc(x, y, s * 0.5, Math.PI, 0);
  ctx.lineTo(x + s * 0.5, y + s * 0.6);
  const waves = 4;
  for (let i = 0; i < waves; i++) {
    const x0 = x + s * 0.5 - (i + 0.5) * (s / waves);
    const wob = Math.sin(age * 10 + i) * s * 0.06;
    ctx.quadraticCurveTo(x0, y + s * 0.38 + wob, x0 - s / waves / 2, y + s * 0.6);
  }
  ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.ellipse(x - s * 0.16, y - s * 0.05, s * 0.07, s * 0.11, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + s * 0.16, y - s * 0.05, s * 0.07, s * 0.11, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x, y + s * 0.18, s * 0.08, s * 0.1 + Math.sin(age * 8) * s * 0.03, 0, 0, TAU); ctx.fill();
}

function drawGift(ctx, p) {
  const s = p.size;
  ctx.translate(p.x, p.y); ctx.rotate(p.rot);
  ctx.fillStyle = p.color; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.rect(-s / 2, -s / 2, s, s); ctx.fill(); ctx.stroke();
  ctx.fillStyle = p.ribbon;
  ctx.fillRect(-s * 0.09, -s / 2, s * 0.18, s); ctx.fillRect(-s / 2, -s * 0.09, s, s * 0.18);
  ctx.beginPath(); ctx.ellipse(-s * 0.16, -s * 0.6, s * 0.16, s * 0.1, 0.5, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(s * 0.16, -s * 0.6, s * 0.16, s * 0.1, -0.5, 0, TAU); ctx.fill(); ctx.stroke();
}

function drawCane(ctx, p) {
  const s = p.size;
  ctx.translate(p.x, p.y); ctx.rotate(p.rot);
  const path = () => { ctx.beginPath(); ctx.moveTo(0, s * 0.6); ctx.lineTo(0, -s * 0.25); ctx.arc(s * 0.2, -s * 0.25, s * 0.2, Math.PI, 0); };
  ctx.lineCap = 'round';
  path(); ctx.strokeStyle = INK; ctx.lineWidth = s * 0.2 + 5; ctx.stroke();
  path(); ctx.strokeStyle = '#fff'; ctx.lineWidth = s * 0.2; ctx.stroke();
  ctx.setLineDash([s * 0.12, s * 0.12]); ctx.lineCap = 'butt';
  path(); ctx.strokeStyle = '#d7263d'; ctx.stroke();
  ctx.setLineDash([]);
}

function drawSparkle(ctx, p) {
  const s = p.size * (1 - p.age / p.life * 0.5);
  ctx.translate(p.x, p.y); ctx.rotate(p.rot);
  ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 12;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, r = i % 2 ? s * 0.18 : s * 0.5;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill();
}

export function drawFlake(ctx, x, y, s, rot) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.strokeStyle = '#eaf6ff'; ctx.lineWidth = Math.max(1.5, s * 0.08); ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, cx = Math.cos(a), sy = Math.sin(a);
    ctx.moveTo(0, 0); ctx.lineTo(cx * s * 0.5, sy * s * 0.5);
    const bx = cx * s * 0.3, by = sy * s * 0.3;
    for (const k of [-1, 1]) {
      const b = a + k * 0.7;
      ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(b) * s * 0.15, by + Math.sin(b) * s * 0.15);
    }
  }
  ctx.stroke();
  ctx.restore();
}

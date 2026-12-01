// Particles and floating score text for LANTERNFALL.
// One pre-allocated pool, zero allocation during play: bursts reuse
// dead slots, so a long run never stutters on garbage collection.

const MAX_PARTICLES = 240;
const MAX_TEXTS = 24;

export class ParticlePool {
  constructor() {
    this.parts = [];
    for (let i = 0; i < MAX_PARTICLES; i += 1) {
      this.parts.push({ alive: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 2, color: '#fff' });
    }
    this.texts = [];
    for (let i = 0; i < MAX_TEXTS; i += 1) {
      this.texts.push({ alive: false, x: 0, y: 0, life: 0, max: 1, text: '', color: '#fff', size: 18 });
    }
    this.shake = 0; // trauma: squared falloff, decays cleanly
  }

  reset() {
    for (const p of this.parts) p.alive = false;
    for (const t of this.texts) t.alive = false;
    this.shake = 0;
  }

  // A catch burst: gold sparks flying out from the lantern rim.
  // `rng` is the seeded stream in screenshot presets so the burst
  // replays; live play uses Math.random (looks only, never state).
  burst(x, y, color, n = 14, speed = 260, rng = Math.random) {
    let placed = 0;
    for (const p of this.parts) {
      if (placed >= n) break;
      if (p.alive) continue;
      const a = rng() * Math.PI * 2;
      const v = speed * (0.4 + rng() * 0.8);
      p.alive = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * v;
      p.vy = Math.sin(a) * v - 60;
      p.max = 0.45 + rng() * 0.35;
      p.life = p.max;
      p.size = 2 + rng() * 3.5;
      p.color = color;
      placed += 1;
    }
  }

  // A floating "+10" that rises and fades above the catch.
  floatText(x, y, text, color, size = 20) {
    for (const t of this.texts) {
      if (t.alive) continue;
      t.alive = true;
      t.x = x;
      t.y = y;
      t.max = 0.9;
      t.life = t.max;
      t.text = text;
      t.color = color;
      t.size = size;
      return;
    }
  }

  addShake(amount) {
    this.shake = Math.min(1, this.shake + amount);
  }

  // Squared trauma: small shakes stay subtle, big hits jump.
  shakeOffset() {
    const s = this.shake * this.shake * 10;
    return {
      x: (Math.random() * 2 - 1) * s,
      y: (Math.random() * 2 - 1) * s,
    };
  }

  update(dt) {
    for (const p of this.parts) {
      if (!p.alive) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.alive = false;
        continue;
      }
      p.vy += 520 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (const t of this.texts) {
      if (!t.alive) continue;
      t.life -= dt;
      if (t.life <= 0) {
        t.alive = false;
        continue;
      }
      t.y -= 44 * dt;
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.2);
  }

  draw(ctx) {
    for (const p of this.parts) {
      if (!p.alive) continue;
      const a = p.life / p.max;
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      if (!t.alive) continue;
      const a = Math.min(1, (t.life / t.max) * 1.6);
      ctx.globalAlpha = a;
      ctx.font = `bold ${t.size}px system-ui, sans-serif`;
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
}

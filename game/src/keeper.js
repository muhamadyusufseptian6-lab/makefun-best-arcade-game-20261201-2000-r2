// The Keeper — the lantern the player moves along the valley floor.
// Arrow keys / A-D drive it; the mouse steers it; both answer in the
// same frame the input lands. The lantern is the catch window: anything
// bright that crosses its rim is caught.

import { KEEPER_SPEED, KEEPER_WIDTH, WORLD } from './config.js';

export class Keeper {
  constructor() {
    this.x = WORLD.width / 2;
    this.targetX = this.x; // mouse steering target; null when keys drive
    this.mouseX = null;
    this.width = KEEPER_WIDTH;
    this.height = 54;
    this.invuln = 0; // seconds of ember-proof shimmer after a burn
    this.flicker = 0; // flame wobble phase
    this.moving = 0; // -1, 0, +1: which way the lantern leans this frame
  }

  reset() {
    this.x = WORLD.width / 2;
    this.targetX = this.x;
    this.mouseX = null;
    this.invuln = 0;
    this.flicker = 0;
    this.moving = 0;
  }

  // Steer toward the nearest falling shard. Used by the title-screen
  // attract mode and by the deterministic screenshot presets.
  autopilot(fallers) {
    // Dodge first: an ember diving at the lantern outranks any shard.
    for (const f of fallers) {
      if (f.kind !== 'ember') continue;
      if (f.y > 200 && f.y < WORLD.keeperY && Math.abs(f.x - this.x) < 120) {
        this.targetX = this.x + (f.x >= this.x ? -170 : 170);
        this.targetX = Math.max(70, Math.min(WORLD.width - 70, this.targetX));
        return;
      }
    }
    let best = null;
    let bestY = -Infinity;
    for (const f of fallers) {
      if (f.kind === 'ember') continue;
      if (f.y > bestY && f.y < WORLD.keeperY) {
        best = f;
        bestY = f.y;
      }
    }
    if (best) this.targetX = best.x;
  }

  update(dt, input) {
    this.flicker += dt * 9;
    if (this.invuln > 0) this.invuln -= dt;
    const half = this.width / 2;
    const minX = half + 8;
    const maxX = WORLD.width - half - 8;

    let dir = 0;
    if (input.left) dir -= 1;
    if (input.right) dir += 1;

    if (dir !== 0) {
      // Keys drive directly; the mouse target follows so the two agree.
      this.x += dir * KEEPER_SPEED * dt;
      this.targetX = this.x;
      this.mouseX = null;
      this.moving = dir;
    } else if (this.mouseX !== null) {
      // Mouse steers: glide toward the pointer, fast enough to feel instant.
      this.targetX = this.mouseX;
      const dx = this.targetX - this.x;
      const step = KEEPER_SPEED * 1.15 * dt;
      this.x += Math.abs(dx) <= step ? dx : Math.sign(dx) * step;
      this.moving = Math.abs(dx) > 2 ? Math.sign(dx) : 0;
    } else {
      this.moving = 0;
    }
    this.x = Math.max(minX, Math.min(maxX, this.x));
  }

  // True when a falling thing at (x, y) with radius r crosses the rim.
  catches(x, y, r) {
    const rimTop = WORLD.keeperY - 6;
    const rimBottom = WORLD.keeperY + this.height;
    return (
      y + r >= rimTop &&
      y - r <= rimBottom &&
      Math.abs(x - this.x) <= this.width / 2 + r * 0.4
    );
  }

  draw(ctx, lightFrac, time) {
    const cx = this.x;
    const cy = WORLD.keeperY;
    const lean = this.moving * 4;
    const glowR = 130 + lightFrac * 190 + Math.sin(this.flicker) * 6;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((lean * Math.PI) / 180);

    // Lantern light: a warm pool that shrinks as LIGHT drains.
    const glow = ctx.createRadialGradient(0, 10, 8, 0, 10, glowR);
    glow.addColorStop(0, 'rgba(255, 214, 106, 0.55)');
    glow.addColorStop(0.5, 'rgba(255, 170, 60, 0.18)');
    glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 10, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Brass rim and handle.
    ctx.strokeStyle = '#8a6a2f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -26, 16, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#c9a24a';
    ctx.fillRect(-this.width / 2, -8, this.width, 10);

    // Glass body with the flame inside.
    const flameH = 26 + Math.sin(this.flicker * 1.7) * 3 + lightFrac * 6;
    ctx.fillStyle = 'rgba(255, 233, 168, 0.92)';
    ctx.beginPath();
    ctx.moveTo(-this.width / 2 + 8, 2);
    ctx.lineTo(-this.width / 2 + 16, this.height - 6);
    ctx.lineTo(this.width / 2 - 16, this.height - 6);
    ctx.lineTo(this.width / 2 - 8, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffb02e';
    ctx.beginPath();
    ctx.ellipse(0, this.height - 12 - flameH / 2, 9, flameH / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(0, this.height - 12 - flameH / 3, 4.5, flameH / 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Base.
    ctx.fillStyle = '#8a6a2f';
    ctx.fillRect(-this.width / 2 + 10, this.height - 8, this.width - 20, 8);

    // Invulnerability shimmer after a burn.
    if (this.invuln > 0 && Math.floor(time * 12) % 2 === 0) {
      ctx.strokeStyle = 'rgba(127, 231, 210, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 22, 62, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

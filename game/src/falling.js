// Falling light — shards, sunshards and embers — and the four spawn
// patterns that teach the player to read the sky: rain, drift, burst,
// and the ember wall with its one safe gap.

import {
  EMBER_WALL_GAP,
  FALL_BASE_SPEED,
  FALL_PER_WAVE,
  SPAWN_BASE_INTERVAL,
  SPAWN_MIN_INTERVAL,
  SPAWN_PER_WAVE,
  SUN_EDGE,
  WORLD,
} from './config.js';
import { chance, pick, range } from './rng.js';

export const PATTERNS = ['rain', 'drift', 'burst', 'ember-wall'];

// Which pattern a wave leans on. Wave 1 is pure rain so the rule is
// learned in ten seconds; the wall only arrives once the player can move.
export function patternForWave(wave, rng) {
  if (wave <= 1) return 'rain';
  if (wave === 2) return rng() < 0.5 ? 'rain' : 'drift';
  return PATTERNS[(wave - 1) % PATTERNS.length];
}

export class Faller {
  constructor(kind, x, y, vy, vx = 0, rng = null) {
    this.kind = kind; // 'shard' | 'sun' | 'ember'
    this.x = x;
    this.y = y;
    this.vy = vy;
    this.vx = vx;
    this.r = kind === 'sun' ? 17 : kind === 'ember' ? 13 : 11;
    // Spin and wobble come from the seeded stream when one is given, so
    // a screenshot seed replays byte for byte; live play passes its own.
    const roll = rng ?? Math.random;
    this.spin = 0;
    this.spinSpeed = range(roll, -2.4, 2.4);
    this.phase = range(roll, 0, Math.PI * 2);
    this.wobble = kind === 'ember' ? range(roll, 30, 70) : 0;
  }
}

export class Spawner {
  constructor(rng) {
    this.rng = rng;
    this.timer = 0.4;
    this.surgeTimer = 7; // a named pattern surge every few seconds
    this.wind = 0; // sideways push during drift; the sky tells you
    this.windTarget = 0;
    this.pattern = 'rain';
  }

  reset() {
    this.timer = 0.4;
    this.surgeTimer = 7;
    this.wind = 0;
    this.windTarget = 0;
    this.pattern = 'rain';
  }

  fallSpeed(wave) {
    return FALL_BASE_SPEED + (wave - 1) * FALL_PER_WAVE;
  }

  spawnInterval(wave) {
    return Math.max(
      SPAWN_MIN_INTERVAL,
      SPAWN_BASE_INTERVAL - (wave - 1) * SPAWN_PER_WAVE,
    );
  }

  // One shard at a random x, falling straight.
  spawnShard(fallers, wave, x = null) {
    const px = x ?? range(this.rng, 30, WORLD.width - 30);
    fallers.push(
      new Faller('shard', px, -16, this.fallSpeed(wave) * range(this.rng, 0.9, 1.15), 0, this.rng),
    );
  }

  // A sunshard only ever spawns at a far edge: 50 points, but you have
  // to abandon the middle of the valley to reach it.
  spawnSun(fallers, wave) {
    const left = this.rng() < 0.5;
    const px = left
      ? range(this.rng, 24, WORLD.width * SUN_EDGE)
      : range(this.rng, WORLD.width * (1 - SUN_EDGE), WORLD.width - 24);
    fallers.push(
      new Faller('sun', px, -20, this.fallSpeed(wave) * 0.85, 0, this.rng),
    );
  }

  // An ember: fast, wobbling, red. Dodge it — or catch it on purpose
  // for +25 and -5s LIGHT.
  spawnEmber(fallers, wave, x = null) {
    const px = x ?? range(this.rng, 30, WORLD.width - 30);
    fallers.push(
      new Faller(
        'ember',
        px,
        -16,
        this.fallSpeed(wave) * range(this.rng, 1.15, 1.35),
        range(this.rng, -30, 30),
        this.rng,
      ),
    );
  }

  // A full pattern surge: a readable shape, not random noise.
  surge(fallers, wave) {
    const speed = this.fallSpeed(wave);
    if (this.pattern === 'rain') {
      for (let i = 0; i < 4 + Math.min(wave, 4); i += 1) {
        this.spawnShard(fallers, wave, 60 + (i * (WORLD.width - 120)) / (3 + Math.min(wave, 4)));
      }
    } else if (this.pattern === 'drift') {
      this.windTarget = pick(this.rng, [-70, -45, 45, 70]);
      for (let i = 0; i < 5; i += 1) {
        const f = new Faller(
          'shard',
          range(this.rng, 80, WORLD.width - 80),
          -16 - i * 46,
          speed * 1.05,
          this.windTarget * 0.7,
          this.rng,
        );
        fallers.push(f);
      }
    } else if (this.pattern === 'burst') {
      const cx = range(this.rng, 220, WORLD.width - 220);
      for (let i = 0; i < 6 + Math.min(wave, 3); i += 1) {
        const a = (i / 6) * Math.PI * 2;
        fallers.push(
          new Faller(
            'shard',
            cx + Math.cos(a) * 70,
            -20 + Math.sin(a) * 30,
            speed * range(this.rng, 0.95, 1.1),
            Math.cos(a) * 26,
            this.rng,
          ),
        );
      }
      if (chance(this.rng, 0.6)) this.spawnSun(fallers, wave);
    } else if (this.pattern === 'ember-wall') {
      // A wall of embers across the whole sky with exactly one gap:
      // the gap is where the shards fall, so the player threads it.
      const gapX = range(this.rng, 180, WORLD.width - 180);
      for (let x = 40; x < WORLD.width - 20; x += 74) {
        if (Math.abs(x - gapX) < EMBER_WALL_GAP / 2) continue;
        this.spawnEmber(fallers, wave, x);
      }
      this.spawnShard(fallers, wave, gapX - 40);
      this.spawnShard(fallers, wave, gapX + 40);
      if (chance(this.rng, 0.5)) this.spawnSun(fallers, wave);
    }
  }

  update(dt, wave, fallers) {
    // Wind eases toward its target so drift reads before it bites.
    this.wind += (this.windTarget - this.wind) * Math.min(1, dt * 1.5);
    if (Math.abs(this.windTarget) > 1 && Math.abs(this.wind - this.windTarget) < 4) {
      this.windTarget = 0; // the gust passes
    }

    this.surgeTimer -= dt;
    if (this.surgeTimer <= 0) {
      this.pattern = patternForWave(wave, this.rng);
      this.surge(fallers, wave);
      this.surgeTimer = range(this.rng, 6, 9);
    }

    this.timer -= dt;
    if (this.timer <= 0) {
      const roll = this.rng();
      if (roll < 0.12) this.spawnSun(fallers, wave);
      else if (roll < 0.3) this.spawnEmber(fallers, wave);
      else this.spawnShard(fallers, wave);
      this.timer = this.spawnInterval(wave) * range(this.rng, 0.75, 1.25);
    }

    // Move everything; wind pushes shards sideways.
    for (const f of fallers) {
      f.spin += f.spinSpeed * dt;
      f.phase += dt * 3;
      f.y += f.vy * dt;
      f.x += (f.vx + (f.kind === 'shard' ? this.wind : 0)) * dt;
      if (f.kind === 'ember') f.x += Math.sin(f.phase) * f.wobble * dt;
      if (f.x < 12) f.x = 12;
      if (f.x > WORLD.width - 12) f.x = WORLD.width - 12;
    }
  }
}

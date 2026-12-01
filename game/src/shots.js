// Deterministic screenshot presets for LANTERNFALL.
// `?shot=cover&seed=7` (or play / over) drops the game straight into a
// dense mid-action moment with the seeded stream, so the same seed
// replays the same frame on any machine. The cover is mid-action with
// the full HUD — never a title screen.

import { WORLD } from './config.js';
import { Faller } from './falling.js';
import { makeRng, range } from './rng.js';

export const SHOT_NAMES = ['cover', 'play', 'over'];

// Build a mid-action frame: score on the board, combo hot, wave up,
// LIGHT half-burned, a burst and an ember wall crossing the sky, gold
// sparks mid-burst above the lantern.
export function applyShotPreset(kind, state) {
  const { keeper, fallers, particles, score, spawner } = state;
  const rng = makeRng(state.seed);
  fallers.length = 0;
  particles.reset();
  spawner.reset();

  if (kind === 'cover') {
    score.score = 1240;
    score.streak = 10;
    score.comboMult = 6;
    score.catches = 32;
    score.wave = 3;
    score.flames = 3;
    score.light = 47;
    score.best = 1240;
    keeper.x = WORLD.width * 0.46;
    keeper.targetX = keeper.x;
    // A burst cluster mid-sky, a sunshard at the far right edge, and an
    // ember wall with its gap right above the lantern.
    const cx = WORLD.width * 0.42;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      fallers.push(new Faller('shard', cx + Math.cos(a) * 80, 190 + Math.sin(a) * 40, 210, Math.cos(a) * 24, rng));
    }
    fallers.push(new Faller('sun', WORLD.width - 96, 150, 150, 0, rng));
    fallers.push(new Faller('shard', 300, 330, 230, 0, rng));
    fallers.push(new Faller('shard', 760, 300, 240, 0, rng));
    fallers.push(new Faller('shard', 980, 380, 220, 0, rng));
    fallers.push(new Faller('shard', 180, 470, 235, 0, rng));
    fallers.push(new Faller('shard', 1120, 470, 225, 0, rng));
    for (let x = 60; x < WORLD.width - 20; x += 74) {
      if (Math.abs(x - keeper.x) < 75) continue;
      fallers.push(new Faller('ember', x, 120, 260, 0, rng));
    }
    fallers.push(new Faller('ember', keeper.x + 190, 260, 300, 0, rng));
    particles.burst(keeper.x, WORLD.keeperY - 10, '#ffd76a', 18, 300, rng);
    particles.floatText(keeper.x, WORLD.keeperY - 70, '+60', '#ffd76a', 26);
    particles.floatText(keeper.x - 150, 300, 'COMBO ×6', '#7fe7d2', 22);
  } else if (kind === 'play') {
    score.score = 2860;
    score.streak = 14;
    score.comboMult = 8;
    score.catches = 76;
    score.wave = 6;
    score.flames = 2;
    score.light = 31;
    score.best = 2860;
    keeper.x = WORLD.width * 0.82;
    keeper.targetX = keeper.x;
    spawner.wind = 60;
    spawner.windTarget = 60;
    // Drift pattern: a diagonal river of shards crossing the sky.
    for (let i = 0; i < 9; i += 1) {
      fallers.push(new Faller('shard', range(rng, 120, WORLD.width - 120), 60 + i * 52, 250, 42, rng));
    }
    fallers.push(new Faller('sun', 70, 210, 160, 0, rng));
    fallers.push(new Faller('ember', 420, 180, 320, 0, rng));
    fallers.push(new Faller('ember', 1020, 320, 330, 0, rng));
    particles.burst(keeper.x, WORLD.keeperY - 10, '#fff6d8', 16, 320, rng);
    particles.floatText(keeper.x, WORLD.keeperY - 70, '+400', '#fff6d8', 28);
    particles.floatText(keeper.x - 220, 240, 'SUNSHARD +50 ×8', '#fff6d8', 20);
  } else if (kind === 'over') {
    score.score = 2840;
    score.streak = 0;
    score.comboMult = 1;
    score.bestCombo = 8;
    score.catches = 91;
    score.wave = 6;
    score.flames = 0;
    score.light = 0;
    score.best = 2840;
    score.over = true;
    score.overReason = 'THE LIGHT IS GONE';
    keeper.x = WORLD.width * 0.5;
    keeper.targetX = keeper.x;
    fallers.push(new Faller('shard', 300, 420, 0, 0, rng));
    fallers.push(new Faller('ember', 900, 300, 0, 0, rng));
  }
}

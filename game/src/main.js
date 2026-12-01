// LANTERNFALL — boot, fixed-step loop, input and the state machine.
// One job: own the frame. Everything the game does lives in the
// modules this file wires together.

import { WORLD } from './config.js';
import { SoundBank } from './audio.js';
import { Faller, Spawner } from './falling.js';
import { Hud } from './hud.js';
import { Keeper } from './keeper.js';
import { ParticlePool } from './particles.js';
import { drawWorld } from './render.js';
import { makeRng } from './rng.js';
import { Scoreboard } from './scoring.js';
import { applyShotPreset } from './shots.js';

const STEP = 1 / 60; // fixed simulation step: the game is deterministic

const params = new URLSearchParams(location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '7', 10);
const seed = Number.isSafeInteger(seedParam) ? seedParam : 7;
const shot = params.get('shot'); // cover | play | over — screenshot mode

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = WORLD.width * dpr;
  canvas.height = WORLD.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const sounds = new SoundBank();
const hud = new Hud();
const state = {
  seed,
  keeper: new Keeper(),
  fallers: [],
  particles: new ParticlePool(),
  score: new Scoreboard(),
  spawner: new Spawner(makeRng(seed)),
  rng: makeRng(seed * 31 + 5),
  mode: 'title', // title | playing | paused | over
  time: 0,
  autopilot: false,
  snuffCooldown: 0, // seconds until SPACE can snuff another ember
  input: { left: false, right: false },
};

function startRun() {
  state.keeper.reset();
  state.fallers.length = 0;
  state.particles.reset();
  state.score.reset();
  state.spawner.reset();
  state.spawner.rng = makeRng(seed);
  state.mode = 'playing';
  state.autopilot = false;
  hud.hideOverlays();
  hud.banner('CATCH THE FALLING LIGHT', 1800);
  sounds.ensure();
  sounds.click();
}

// One fixed step of simulation. No wall clock inside: the same inputs
// always produce the same state.
function step(dt) {
  const { keeper, fallers, particles, score, spawner } = state;
  state.time += dt;
  if (state.snuffCooldown > 0) state.snuffCooldown -= dt;

  if (state.mode === 'title' || state.autopilot) keeper.autopilot(fallers);
  keeper.update(dt, state.input);

  if (state.mode !== 'playing') {
    // Behind the title screen the sky still falls (attract mode).
    if (state.mode === 'title') spawner.update(dt, 1, fallers);
    particles.update(dt);
    return;
  }

  spawner.update(dt, score.wave, fallers);
  score.tick(dt);

  // Collisions: shards and suns in the lantern rim; embers are never
  // caught by the rim — they burn on body contact (checked below).
  for (let i = fallers.length - 1; i >= 0; i -= 1) {
    const f = fallers[i];
    if ((f.kind === 'shard' || f.kind === 'sun') && keeper.catches(f.x, f.y, f.r)) {
      if (f.kind === 'shard') {
        const gained = score.catchShard();
        particles.burst(f.x, f.y, '#ffd76a', 12, 240);
        particles.floatText(f.x, f.y - 14, `+${gained}`, '#ffd76a', 18);
        sounds.catchShard(score.comboMult);
      } else {
        const gained = score.catchSun();
        particles.burst(f.x, f.y, '#fff6d8', 22, 340);
        particles.floatText(f.x, f.y - 14, `+${gained}`, '#fff6d8', 24);
        sounds.catchSun();
      }
      fallers.splice(i, 1);
      continue;
    }
    if (f.y - f.r > WORLD.groundY) {
      if (f.kind === 'shard' || f.kind === 'sun') {
        score.missShard();
        sounds.missShard();
        particles.floatText(f.x, WORLD.groundY - 24, 'MISS', '#9a8fc0', 16);
      }
      fallers.splice(i, 1);
    }
  }

  // An ember that reaches the keeper's body burns a flame.
  for (let i = fallers.length - 1; i >= 0; i -= 1) {
    const f = fallers[i];
    if (f.kind !== 'ember') continue;
    const dx = Math.abs(f.x - keeper.x);
    const dy = f.y - WORLD.keeperY;
    if (dx < keeper.width / 2 + 6 && dy > -10 && dy < 60 && keeper.invuln <= 0) {
      score.burnFlame();
      keeper.invuln = 1.4;
      particles.addShake(0.8);
      particles.burst(keeper.x, WORLD.keeperY, '#ff4d3d', 26, 380);
      sounds.burnFlame();
      hud.banner(score.flames > 0 ? 'A FLAME BURNS OUT' : '', 1200);
      fallers.splice(i, 1);
    }
  }

  if (score.waveJustRose) {
    score.waveJustRose = false;
    hud.banner(`WAVE ${score.wave} — THE SKY QUICKENS`, 1800);
    sounds.waveRise();
  }

  if (score.over) {
    state.mode = 'over';
    score.finishRun();
    sounds.gameOver();
    hud.showGameOver(score);
  }
  particles.update(dt);
}

// The danger catch, on purpose only: SPACE (or a click) snuffs the
// nearest ember within reach of the rim — +25 points, 5 seconds of
// LIGHT burned. Dodging is free; the points cost oil.
function snuffEmber() {
  if (state.mode !== 'playing' || state.snuffCooldown > 0) return;
  const { keeper, fallers, particles, score } = state;
  let best = -1;
  let bestD = 170;
  for (let i = 0; i < fallers.length; i += 1) {
    const f = fallers[i];
    if (f.kind !== 'ember') continue;
    const d = Math.hypot(f.x - keeper.x, f.y - WORLD.keeperY);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  if (best < 0) return;
  const f = fallers[best];
  state.snuffCooldown = 0.45;
  score.catchDanger();
  particles.burst(f.x, f.y, '#ff4d3d', 20, 300);
  particles.floatText(f.x, f.y - 14, '+25  −5s', '#ff8a7a', 20);
  particles.addShake(0.45);
  sounds.catchDanger();
  fallers.splice(best, 1);
}

function render() {
  const off = state.particles.shakeOffset();
  ctx.save();
  ctx.translate(off.x, off.y);
  drawWorld(ctx, state, state.time);
  ctx.restore();
  hud.update(state.score, state.time);
}

let last = performance.now();
let acc = 0;
function loop(now) {
  const frame = Math.min(now - last, 250);
  last = now;
  acc += frame / 1000;
  let guard = 0;
  while (acc >= STEP && guard < 5 && !state.frozen) {
    step(STEP);
    acc -= STEP;
    guard += 1;
  }
  if (guard === 5) acc = 0; // never spiral after a background tab wakes
  render();
  requestAnimationFrame(loop);
}

// ---- input: keyboard and mouse, both answering in the same frame ----
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') state.input.left = true;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.input.right = true;
  if (e.key === ' ') {
    e.preventDefault();
    sounds.ensure();
    if (state.mode === 'title' || state.mode === 'over') startRun();
    else if (state.mode === 'playing') snuffEmber();
  }
  if (e.key === 'r' || e.key === 'R') {
    if (state.mode === 'playing' || state.mode === 'over' || state.mode === 'paused') startRun();
  }
  if (e.key === 'p' || e.key === 'P') {
    if (state.mode === 'playing') {
      state.mode = 'paused';
      hud.banner('PAUSED — P TO RESUME', 60000);
    } else if (state.mode === 'paused') {
      state.mode = 'playing';
      hud.banner('', 1);
    }
  }
  if (e.key === 'h' || e.key === 'H') {
    hud.toggleHelp(!document.getElementById('overlay-help').classList.contains('show'));
  }
  if (e.key === 'm' || e.key === 'M') {
    const muted = sounds.toggleMute();
    hud.banner(muted ? 'SOUND OFF' : 'SOUND ON', 900);
  }
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') state.input.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.input.right = false;
});
canvas.addEventListener('pointermove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const scale = WORLD.width / rect.width;
  state.keeper.mouseX = (e.clientX - rect.left) * scale;
});
canvas.addEventListener('pointerdown', () => {
  sounds.ensure();
  if (state.mode === 'title' || state.mode === 'over') startRun();
  else if (state.mode === 'playing') snuffEmber();
});
document.getElementById('btn-start').addEventListener('click', startRun);
document.getElementById('btn-help').addEventListener('click', () => {
  hud.toggleHelp(true);
});
document.getElementById('btn-restart').addEventListener('click', startRun);
document.getElementById('btn-close-help').addEventListener('click', () => {
  hud.toggleHelp(false);
});

// ---- boot ----
// A read-only handle for play-testing (local CDP checks read the live
// state through it; the game never reads it back).
window.__lanternfall = state;
if (shot) {
  // Screenshot mode: straight into a dense mid-action frame, autopilot
  // steering the keeper, so the cover is a game being played. CSS
  // transitions and animations are off so the frame is byte-stable.
  document.body.classList.add('shot');
  applyShotPreset(shot, state);
  state.mode = shot === 'over' ? 'over' : 'playing';
  state.autopilot = shot !== 'over';
  hud.hideOverlays();
  if (shot === 'over') hud.showGameOver(state.score);
  if (shot === 'cover') hud.banner('WAVE 3 — THE SKY QUICKENS', 60000);
  if (shot === 'play') hud.banner('WAVE 6 — EMBER DRIFT', 60000);
  // Pre-roll exactly 30 fixed steps (0.5s of game time) synchronously,
  // then freeze: the frame no longer depends on frame pacing, so the
  // same seed replays the same pixels on any machine.
  for (let i = 0; i < 30; i += 1) step(STEP);
  state.frozen = true;
} else {
  hud.showTitle();
}
requestAnimationFrame(loop);

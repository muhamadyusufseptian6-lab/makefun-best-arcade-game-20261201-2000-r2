// Canvas drawing for LANTERNFALL — the valley, the sky, the falling
// light and the keeper. One job: turn the state into a picture the
// judge can read at a glance. High contrast, bold shapes, the nearest
// threat always the brightest thing on screen.

import { PALETTE, WORLD } from './config.js';
import { makeRng } from './rng.js';

// Stars are fixed from a seed so the sky never shimmers between runs:
// the same seed replays the same sky on any machine.
const STARS = [];
{
  const rng = makeRng(1337);
  for (let i = 0; i < 110; i += 1) {
    STARS.push({
      x: rng() * WORLD.width,
      y: rng() * WORLD.height * 0.62,
      r: 0.6 + rng() * 1.6,
      tw: rng() * Math.PI * 2,
    });
  }
}

function drawStar4(ctx, x, y, r, rot, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.quadraticCurveTo(0, 0, 0, r);
  ctx.quadraticCurveTo(0, 0, -r, 0);
  ctx.quadraticCurveTo(0, 0, 0, -r);
  ctx.fill();
  ctx.restore();
}

function drawSun(ctx, x, y, r, rot, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const pulse = 1 + Math.sin(time * 5) * 0.08;
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.4 * pulse);
  glow.addColorStop(0, 'rgba(255, 246, 216, 0.9)');
  glow.addColorStop(1, 'rgba(255, 246, 216, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.4 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.sunWhite;
  for (let i = 0; i < 8; i += 1) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.5);
    ctx.lineTo(r * 0.28, 0);
    ctx.lineTo(0, r * 1.5);
    ctx.lineTo(-r * 0.28, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEmber(ctx, x, y, r, time, phase) {
  ctx.save();
  ctx.translate(x, y);
  const flick = 1 + Math.sin(time * 11 + phase) * 0.12;
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.2);
  glow.addColorStop(0, 'rgba(255, 77, 61, 0.85)');
  glow.addColorStop(1, 'rgba(255, 77, 61, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.ember;
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.4 * flick);
  ctx.quadraticCurveTo(r * 0.9, -r * 0.2, r * 0.7, r * 0.7);
  ctx.quadraticCurveTo(0, r * 1.1, -r * 0.7, r * 0.7);
  ctx.quadraticCurveTo(-r * 0.9, -r * 0.2, 0, -r * 1.4 * flick);
  ctx.fill();
  ctx.fillStyle = '#ffd23d';
  ctx.beginPath();
  ctx.arc(0, r * 0.2, r * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The whole frame: sky, hills, ground, falling light, keeper, effects.
export function drawWorld(ctx, state, time) {
  const { keeper, fallers, particles, score, spawner } = state;
  const lightFrac = score.lightFrac;

  // Sky darkens as LIGHT drains — the deadline is a world cue, not
  // just a number in the HUD.
  const dark = 1 - lightFrac * 0.55;
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  sky.addColorStop(0, shade(PALETTE.skyTop, dark));
  sky.addColorStop(0.55, shade(PALETTE.skyMid, dark));
  sky.addColorStop(1, shade(PALETTE.skyLow, dark));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  // Stars, twinkling slowly; they fade as the lantern dies.
  for (const s of STARS) {
    const a = (0.35 + 0.4 * Math.abs(Math.sin(time * 0.7 + s.tw))) * (0.4 + lightFrac * 0.6);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#dfe6ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Moon: the thing the lantern is keeping at bay. Kept low on the
  // right so it never sits behind the LIGHT bar.
  ctx.save();
  ctx.globalAlpha = 0.5 + lightFrac * 0.4;
  ctx.fillStyle = '#e8ecff';
  ctx.beginPath();
  ctx.arc(1150, 208, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = shade(PALETTE.skyTop, dark);
  ctx.beginPath();
  ctx.arc(1161, 201, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Distant hills, two layers for depth.
  ctx.fillStyle = '#241d3d';
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundY);
  for (let x = 0; x <= WORLD.width; x += 80) {
    ctx.lineTo(x, WORLD.groundY - 46 - Math.sin(x * 0.006) * 26);
  }
  ctx.lineTo(WORLD.width, WORLD.groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1b1530';
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundY);
  for (let x = 0; x <= WORLD.width; x += 60) {
    ctx.lineTo(x, WORLD.groundY - 18 - Math.sin(x * 0.011 + 2) * 14);
  }
  ctx.lineTo(WORLD.width, WORLD.groundY);
  ctx.closePath();
  ctx.fill();

  // Wind streaks during drift: the sky tells you before it bites.
  if (Math.abs(spawner.wind) > 12) {
    ctx.strokeStyle = 'rgba(127, 231, 210, 0.35)';
    ctx.lineWidth = 2;
    const dir = Math.sign(spawner.wind);
    for (let i = 0; i < 7; i += 1) {
      const y = 120 + i * 62 + ((time * 60) % 62);
      const x0 = ((i * 173 + time * spawner.wind) % (WORLD.width + 200)) - 100;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + dir * 60, y);
      ctx.stroke();
    }
  }

  // Falling light: shards gold, suns white-hot, embers red-hot.
  for (const f of fallers) {
    if (f.kind === 'shard') {
      drawStar4(ctx, f.x, f.y, f.r + 4, f.spin, PALETTE.gold);
      drawStar4(ctx, f.x, f.y, f.r * 0.45, -f.spin, '#fff3c4');
    } else if (f.kind === 'sun') {
      drawSun(ctx, f.x, f.y, f.r, f.spin * 0.4, time);
    } else {
      drawEmber(ctx, f.x, f.y, f.r, time, f.phase);
    }
  }

  // Ground and its glowing catch line.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, WORLD.groundY, WORLD.width, WORLD.height - WORLD.groundY);
  ctx.strokeStyle = PALETTE.groundLine;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundY);
  ctx.lineTo(WORLD.width, WORLD.groundY);
  ctx.stroke();
  ctx.fillStyle = `rgba(255, 215, 106, ${0.25 + lightFrac * 0.35})`;
  ctx.fillRect(0, WORLD.groundY - 2, WORLD.width, 2);

  keeper.draw(ctx, lightFrac, time);
  particles.draw(ctx);

  // A red vignette pulses while an ember is about to reach the keeper.
  let nearestEmber = Infinity;
  for (const f of fallers) {
    if (f.kind === 'ember' && Math.abs(f.x - keeper.x) < 130) {
      nearestEmber = Math.min(nearestEmber, WORLD.keeperY - f.y);
    }
  }
  if (nearestEmber < 260) {
    const a = (1 - nearestEmber / 260) * 0.28 * (0.6 + 0.4 * Math.sin(time * 9));
    const vg = ctx.createRadialGradient(
      WORLD.width / 2, WORLD.height / 2, WORLD.height * 0.32,
      WORLD.width / 2, WORLD.height / 2, WORLD.height * 0.75,
    );
    vg.addColorStop(0, 'rgba(255, 40, 20, 0)');
    vg.addColorStop(1, `rgba(255, 40, 20, ${a})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  }
}

// Darken a hex colour by factor f (0..1 keeps it, 1 is black).
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f);
  const g = Math.round(((n >> 8) & 255) * f);
  const b = Math.round((n & 255) * f);
  return `rgb(${r},${g},${b})`;
}

// The scoreboard — score, combo, wave, flames and LIGHT in one place.
// Every rule the player can see is a method here, with its number next
// to it, so the HUD and the game can never disagree about the score.

import {
  CATCHES_PER_WAVE,
  COMBO_MAX,
  COMBO_STEP,
  DANGER_POINTS,
  FLAMES_START,
  LIGHT_DANGER_COST,
  LIGHT_PER_SHARD,
  LIGHT_PER_SUN,
  LIGHT_START,
  SHARD_POINTS,
  SUN_POINTS,
} from './config.js';

export class Scoreboard {
  constructor() {
    this.reset();
    this.best = 0;
  }

  reset() {
    this.score = 0;
    this.streak = 0; // catches in a row without a miss
    this.comboMult = 1; // 1..8, paid on every catch
    this.bestCombo = 1; // highest multiplier this run reached
    this.catches = 0;
    this.wave = 1;
    this.flames = FLAMES_START;
    this.light = LIGHT_START;
    this.over = false;
    this.overReason = '';
    this.waveJustRose = false;
  }

  get lightFrac() {
    return Math.max(0, Math.min(1, this.light / LIGHT_START));
  }

  // Combo: +1 multiplier every COMBO_STEP catches in a row, capped at x8.
  recomputeCombo() {
    this.comboMult = Math.min(COMBO_MAX, 1 + Math.floor(this.streak / COMBO_STEP));
    this.bestCombo = Math.max(this.bestCombo, this.comboMult);
  }

  // A shard in the lantern: points times combo, a second of LIGHT back.
  catchShard() {
    this.streak += 1;
    this.catches += 1;
    this.recomputeCombo();
    const gained = SHARD_POINTS * this.comboMult;
    this.score += gained;
    this.light = Math.min(LIGHT_START, this.light + LIGHT_PER_SHARD);
    this.checkWave();
    return gained;
  }

  // A sunshard from a far edge: 50 times combo, three seconds of LIGHT.
  catchSun() {
    this.streak += 1;
    this.catches += 1;
    this.recomputeCombo();
    const gained = SUN_POINTS * this.comboMult;
    this.score += gained;
    this.light = Math.min(LIGHT_START, this.light + LIGHT_PER_SUN);
    this.checkWave();
    return gained;
  }

  // A danger catch: +25 flat, but it burns 5 seconds of LIGHT.
  // The risk is the price; the points are the pay.
  catchDanger() {
    this.catches += 1;
    this.score += DANGER_POINTS;
    this.light = Math.max(0, this.light - LIGHT_DANGER_COST);
    this.checkWave();
    return DANGER_POINTS;
  }

  // A shard dies on the ground: the streak — and the multiplier — is gone.
  missShard() {
    this.streak = 0;
    this.comboMult = 1;
  }

  // An ember touches the keeper: one flame burns out. No flames left
  // and the lantern shatters.
  burnFlame() {
    this.flames -= 1;
    this.streak = 0;
    this.comboMult = 1;
    if (this.flames <= 0) {
      this.over = true;
      this.overReason = 'THE LANTERN SHATTERED';
    }
  }

  checkWave() {
    if (this.catches > 0 && this.catches % CATCHES_PER_WAVE === 0) {
      this.wave += 1;
      this.waveJustRose = true;
    }
  }

  // LIGHT drains one second per second. At zero the night takes the
  // valley: the run ends even with flames to spare.
  tick(dt) {
    if (this.over) return;
    this.light -= dt;
    if (this.light <= 0) {
      this.light = 0;
      this.over = true;
      this.overReason = 'THE LIGHT IS GONE';
    }
  }

  finishRun() {
    if (this.score > this.best) this.best = this.score;
  }
}

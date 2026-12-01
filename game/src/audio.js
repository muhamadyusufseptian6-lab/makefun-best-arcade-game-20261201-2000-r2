// Synthesised sound for LANTERNFALL — Web Audio oscillators only.
// No audio files, no network: every effect is built at run time, and the
// context is created on the first gesture because browsers block autoplay.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  // Create (or resume) the context. Safe to call before any gesture:
  // it simply does nothing until the browser allows sound.
  ensure() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.22;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.22;
    return this.muted;
  }

  // One oscillator blip: frequency slides from `from` to `to` over `dur`.
  blip(from, to, dur, type = 'sine', gain = 1) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
      amp.gain.setValueAtTime(0.9 * gain, t0);
      amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(amp);
      amp.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Sound is garnish; a failure here must never break the game.
    }
  }

  // A short burst of filtered noise (impacts, shatters, wall warnings).
  noise(dur, gain = 1) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const amp = this.ctx.createGain();
      amp.gain.setValueAtTime(0.5 * gain, t0);
      amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(amp);
      amp.connect(this.master);
      src.start(t0);
    } catch {
      // Sound is garnish; a failure here must never break the game.
    }
  }

  // A shard lands in the lantern: pitch climbs with the combo.
  catchShard(comboMult) {
    const base = 520 + Math.min(comboMult, 8) * 60;
    this.blip(base, base * 1.6, 0.12, 'sine', 0.9);
  }

  // A sunshard: a bright two-note chime.
  catchSun() {
    this.blip(880, 1320, 0.18, 'triangle', 1);
    setTimeout(() => this.blip(1320, 1760, 0.22, 'triangle', 0.8), 70);
  }

  // A danger catch: a low snarl under the reward.
  catchDanger() {
    this.blip(220, 90, 0.25, 'sawtooth', 0.7);
    this.noise(0.12, 0.5);
  }

  // An ember burns the keeper: a thud and a hiss.
  burnFlame() {
    this.noise(0.3, 1);
    this.blip(160, 50, 0.35, 'sawtooth', 0.9);
  }

  // A shard dies on the ground: a dull tick, combo lost.
  missShard() {
    this.blip(300, 180, 0.08, 'square', 0.35);
  }

  // A wave rises: a rising fourth.
  waveRise() {
    this.blip(392, 523, 0.22, 'triangle', 0.8);
    setTimeout(() => this.blip(523, 659, 0.26, 'triangle', 0.8), 120);
  }

  // The run ends: the lantern sighs out.
  gameOver() {
    this.blip(440, 110, 0.9, 'sine', 0.9);
    this.noise(0.5, 0.4);
  }

  click() {
    this.blip(700, 900, 0.06, 'sine', 0.5);
  }
}

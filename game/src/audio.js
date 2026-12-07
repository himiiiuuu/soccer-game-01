// Senja Strikers — audio.js
// One job: every sound the game makes, synthesized live with WebAudio.
// No audio files ship with the game; each effect is built from oscillators
// and filtered noise, so the game stays silent files-wise and offline.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.cheerGain = null;
  }

  // Browsers only let audio start after a gesture; call this from the
  // first click or keypress and every effect after it just works.
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  // A short filtered-noise thump for a kick, pass or ball bounce.
  thump(strength = 1) {
    if (!this.ctx || this.muted) return;
    const t = this.now();
    const dur = 0.09;
    const buffer = this.noiseBuffer(dur);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900 * strength + 200, t);
    filter.frequency.exponentialRampToValueAtTime(120, t + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.5 * strength, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t);
    src.stop(t + dur);
  }

  // A referee whistle: two quick peeps, or one long blast for full time.
  whistle(blasts = 2) {
    if (!this.ctx || this.muted) return;
    const t0 = this.now();
    for (let i = 0; i < blasts; i++) {
      const t = t0 + i * 0.28;
      const dur = i === blasts - 1 ? 0.55 : 0.18;
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(2350, t);
      osc.frequency.setValueAtTime(2150, t + dur * 0.5);
      const tremolo = this.ctx.createOscillator();
      tremolo.frequency.value = 38;
      const tremGain = this.ctx.createGain();
      tremGain.gain.value = 0.04;
      tremolo.connect(tremGain).connect(osc.frequency);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
      gain.gain.setValueAtTime(0.12, t + dur - 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
      tremolo.start(t);
      tremolo.stop(t + dur + 0.02);
    }
  }

  // The crowd: a swell of filtered noise that rises and falls away.
  cheer(seconds = 2.5) {
    if (!this.ctx || this.muted) return;
    const t = this.now();
    const buffer = this.noiseBuffer(seconds);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 700;
    filter.Q.value = 0.6;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.22, t + 0.25);
    gain.gain.setValueAtTime(0.22, t + seconds * 0.55);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t);
    src.stop(t + seconds + 0.05);
  }

  // A low goal horn: two detuned saws sliding down together.
  horn() {
    if (!this.ctx || this.muted) return;
    const t = this.now();
    const dur = 0.9;
    for (const detune of [-6, 6]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(174, t);
      osc.frequency.exponentialRampToValueAtTime(130, t + dur);
      osc.detune.value = detune;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.14, t + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(filter).connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }
  }

  noiseBuffer(seconds) {
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }
}

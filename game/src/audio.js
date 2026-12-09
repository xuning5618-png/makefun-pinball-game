// All sound is synthesised with WebAudio: no files, no network.
// Short oscillator blips with a quick decay, tuned like a night market:
// wooden clacks, lantern chimes and a soft gong for the big scores.

export class AlleyAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  // Browsers only start audio after a gesture; call this on any input.
  wake() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.45;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, seconds, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + seconds);
    env.gain.setValueAtTime(gain, t0);
    env.gain.exponentialRampToValueAtTime(0.0008, t0 + seconds);
    osc.connect(env).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  noise(seconds, { gain = 0.12, delay = 0, lowpass = 2400 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const env = this.ctx.createGain();
    env.gain.value = gain;
    src.connect(filter).connect(env).connect(this.master);
    src.start(t0);
  }

  flipper() { this.noise(0.05, { gain: 0.10, lowpass: 1600 }); }
  bumper(step = 0) { this.tone(660 + step * 90, 0.16, { type: 'triangle', gain: 0.22 }); }
  lane() { this.tone(880, 0.18, { type: 'sine', gain: 0.18 }); this.tone(1320, 0.22, { gain: 0.10, delay: 0.05 }); }
  target() { this.tone(392, 0.12, { type: 'square', gain: 0.08 }); }
  sling() { this.tone(220, 0.10, { type: 'sawtooth', gain: 0.07, slideTo: 140 }); }
  spinner() { this.tone(1560, 0.05, { gain: 0.05 }); }
  launch() { this.noise(0.22, { gain: 0.14, lowpass: 900 }); this.tone(180, 0.25, { type: 'triangle', gain: 0.14, slideTo: 420 }); }
  ramp() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.2, { type: 'triangle', gain: 0.16, delay: i * 0.07 }));
  }
  saucer() { this.tone(1046, 0.3, { gain: 0.16 }); this.tone(784, 0.34, { gain: 0.12, delay: 0.09 }); }
  drain() { this.tone(320, 0.5, { type: 'triangle', gain: 0.16, slideTo: 90 }); }
  save() { this.tone(784, 0.2, { gain: 0.16 }); this.tone(1175, 0.3, { gain: 0.14, delay: 0.1 }); }
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.34, { type: 'triangle', gain: 0.15, delay: i * 0.16 }));
  }
  fanfare() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.3, { type: 'triangle', gain: 0.15, delay: i * 0.09 }));
  }
}

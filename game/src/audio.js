// 灯笼巷弹珠 · 音效：全部用 WebAudio 现場合成，不加载任何音频文件。

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }
  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.35;
        this.master.connect(this.ctx.destination);
      } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
  /** 一段短促的正弦/三角波音。freq 频率，dur 秒，type 波形，vol 音量，slide 滑音目标频率。 */
  blip(freq, dur = 0.08, type = 'sine', vol = 0.5, slide = 0) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  bumper() { this.blip(880, 0.09, 'square', 0.30, 1320); }
  sling() { this.blip(220, 0.07, 'square', 0.28, 330); }
  flipper() { this.blip(300, 0.05, 'triangle', 0.22, 520); }
  rollover() { this.blip(660, 0.12, 'sine', 0.4, 990); }
  laneComplete() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.blip(f, 0.14, 'sine', 0.4), i * 70));
  }
  target() { this.blip(440, 0.08, 'square', 0.32, 440); }
  bank() { [392, 523, 659].forEach((f, i) => setTimeout(() => this.blip(f, 0.12, 'triangle', 0.4), i * 60)); }
  ramp() { this.blip(500, 0.22, 'sine', 0.4, 1500); }
  spinner() { this.blip(1200, 0.04, 'sine', 0.18, 900); }
  launch() { this.blip(180, 0.25, 'sawtooth', 0.3, 720); }
  drain() { [330, 262, 196].forEach((f, i) => setTimeout(() => this.blip(f, 0.16, 'triangle', 0.35), i * 110)); }
  festival() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => this.blip(f, 0.16, 'sine', 0.42), i * 80));
  }
  gameOver() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.blip(f, 0.22, 'triangle', 0.35), i * 160)); }
  skill() { [1046, 1318, 1568].forEach((f, i) => setTimeout(() => this.blip(f, 0.12, 'sine', 0.4), i * 60)); }
}

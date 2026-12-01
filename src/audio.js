// Everything you hear is synthesised with WebAudio: short SFX plus a sparse
// pentatonic music bed. No audio files, no external assets.

export class Audio {
  constructor(store) {
    this.store = store;
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.muted = !!store.muted;
    this.musicOn = false;
    this.timer = null;
    this.beat = 0;
    this.lastSfx = new Map();
  }

  ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.85;
    this.master.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.5;
    this.musicGain.connect(this.master);
    return this.ctx;
  }

  unlock() {
    const ctx = this.ensure();
    if (ctx && ctx.state === "suspended") ctx.resume();
  }

  setMuted(muted) {
    this.muted = muted;
    this.store.muted = muted;
    this.store.save();
    if (this.master) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.05);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  tone({ freq, to, type = "sine", dur = 0.15, gain = 0.1, delay = 0, attack = 0.005, bus = null }) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(bus || this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise({ dur = 0.14, gain = 0.08, freq = 1400, q = 1, type = "bandpass", delay = 0, sweepTo = 0, bus = null }) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t0);
    filter.Q.value = q;
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(bus || this.master);
    src.start(t0);
  }

  sfx(name) {
    if (!this.ctx) this.ensure();
    if (!this.ctx) return;

    // Rate limit identical sounds so a big volley doesn't turn into noise.
    const now = this.ctx.currentTime;
    const throttle = { bow: 0.045, kill: 0.035, slash: 0.06 };
    if (throttle[name]) {
      const prev = this.lastSfx.get(name) || 0;
      if (now - prev < throttle[name]) return;
      this.lastSfx.set(name, now);
    }

    switch (name) {
      case "bow":
        this.noise({ dur: 0.06, gain: 0.05, freq: 2600, q: 2 });
        this.tone({ freq: 620, to: 320, type: "triangle", dur: 0.11, gain: 0.05 });
        break;
      case "kill":
        this.tone({ freq: 720, to: 1180, type: "sine", dur: 0.1, gain: 0.05 });
        this.noise({ dur: 0.08, gain: 0.035, freq: 3200, q: 1.4 });
        break;
      case "hurt":
        this.tone({ freq: 190, to: 70, type: "square", dur: 0.28, gain: 0.11 });
        this.noise({ dur: 0.22, gain: 0.07, freq: 700, q: 0.8 });
        break;
      case "leak":
        this.tone({ freq: 240, to: 96, type: "square", dur: 0.22, gain: 0.06 });
        this.noise({ dur: 0.18, gain: 0.05, freq: 460, q: 1.1 });
        break;
      case "chest":
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
          this.tone({ freq: f, type: "triangle", dur: 0.34, gain: 0.05, delay: i * 0.07 })
        );
        break;
      case "pick":
        this.tone({ freq: 660, to: 990, type: "triangle", dur: 0.16, gain: 0.07 });
        break;
      case "warn":
        this.tone({ freq: 150, to: 90, type: "sawtooth", dur: 0.5, gain: 0.07 });
        this.tone({ freq: 226, to: 136, type: "sawtooth", dur: 0.5, gain: 0.04, delay: 0.06 });
        break;
      case "boss":
        this.tone({ freq: 70, to: 150, type: "sawtooth", dur: 0.8, gain: 0.09 });
        this.noise({ dur: 0.7, gain: 0.05, freq: 300, q: 0.7, sweepTo: 900 });
        break;
      case "bossdown":
        this.noise({ dur: 0.9, gain: 0.16, freq: 900, q: 0.6, sweepTo: 90 });
        this.tone({ freq: 240, to: 60, type: "triangle", dur: 0.9, gain: 0.1 });
        [1046, 1318, 1568].forEach((f, i) =>
          this.tone({ freq: f, type: "sine", dur: 0.4, gain: 0.05, delay: 0.18 + i * 0.08 })
        );
        break;
      case "shot":
        this.tone({ freq: 300, to: 180, type: "square", dur: 0.12, gain: 0.04 });
        break;
      case "slash":
        this.noise({ dur: 0.06, gain: 0.04, freq: 4200, q: 2.5 });
        break;
      case "shield":
        this.tone({ freq: 520, to: 880, type: "sine", dur: 0.28, gain: 0.07 });
        break;
      case "breath":
        this.noise({ dur: 0.45, gain: 0.05, freq: 500, q: 0.9, sweepTo: 1800 });
        break;
      case "boom":
        this.noise({ dur: 0.24, gain: 0.07, freq: 420, q: 0.7, sweepTo: 90 });
        break;
      case "lose":
        [392, 329.63, 261.63, 196].forEach((f, i) =>
          this.tone({ freq: f, type: "triangle", dur: 0.6, gain: 0.06, delay: i * 0.16 })
        );
        break;
      case "start":
        [329.63, 440, 587.33].forEach((f, i) =>
          this.tone({ freq: f, type: "triangle", dur: 0.4, gain: 0.05, delay: i * 0.08 })
        );
        break;
      default:
        this.tone({ freq: 520, type: "sine", dur: 0.1, gain: 0.05 });
    }
  }

  startMusic() {
    const ctx = this.ensure();
    if (!ctx) return;
    if (this.musicOn) return;
    this.musicOn = true;
    this.beat = 0;
    this.timer = setInterval(() => this.musicStep(), 300);
  }

  stopMusic() {
    this.musicOn = false;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  musicStep() {
    if (!this.musicOn || !this.ctx) return;
    const step = this.beat % 32;
    const pad = this.musicGain;

    // Pentatonic melody: A minor pentatonic, sparse and calm.
    const melody = [440, 523.25, 587.33, 523.25, 392, 440, 523.25, 659.25];
    const idx = [0, 2, 1, 3, 2, 4, 3, 5, 4, 6, 5, 7, 4, 2, 1, 0][step % 16];
    if (step % 2 === 0) {
      const f = melody[idx % melody.length];
      this.tone({
        freq: f,
        type: "triangle",
        dur: 0.55,
        gain: 0.035,
        attack: 0.02,
        bus: pad,
      });
      this.tone({ freq: f * 2, type: "sine", dur: 0.35, gain: 0.012, delay: 0.02, bus: pad });
    }

    if (step % 8 === 0) {
      this.tone({ freq: 110, type: "sine", dur: 1.4, gain: 0.05, attack: 0.08, bus: pad });
      this.tone({ freq: 164.81, type: "sine", dur: 1.2, gain: 0.028, attack: 0.12, bus: pad });
    }

    if (step === 0) {
      this.noise({ dur: 0.6, gain: 0.012, freq: 6000, q: 0.8, bus: pad });
    }

    this.beat += 1;
  }
}

export type Sfx =
  | "jump"
  | "double"
  | "brick"
  | "star"
  | "stomp"
  | "hurt"
  | "throw"
  | "hit"
  | "power"
  | "checkpoint"
  | "win"
  | "spring"
  | "splash"
  | "crumble"
  | "thunder"
  | "explode"
  | "heart"
  | "click"
  | "shoot"
  | "land"
  | "bossHit";

interface Track {
  bpm: number;
  lead: OscillatorType;
  mel: number[];
  bass: number[];
  drums: boolean;
}

// MIDI notes, 0 = rest. Each step is an eighth note.
const TRACKS: Track[] = [
  {
    // 0: home - cheerful
    bpm: 124,
    lead: "square",
    mel: [72, 0, 76, 0, 79, 0, 76, 0, 77, 0, 81, 0, 79, 0, 76, 0, 74, 0, 77, 0, 81, 0, 79, 77, 76, 0, 74, 0, 72, 0, 0, 0],
    bass: [48, 0, 0, 0, 55, 0, 0, 0, 53, 0, 0, 0, 48, 0, 0, 0, 50, 0, 0, 0, 55, 0, 0, 0, 48, 0, 55, 0, 48, 0, 0, 0],
    drums: false,
  },
  {
    // 1: toys - bouncy
    bpm: 140,
    lead: "square",
    mel: [67, 69, 71, 74, 0, 74, 71, 0, 72, 71, 69, 67, 0, 64, 67, 0, 69, 71, 72, 76, 0, 76, 74, 0, 72, 71, 69, 71, 67, 0, 0, 0],
    bass: [43, 0, 50, 0, 43, 0, 50, 0, 48, 0, 55, 0, 48, 0, 55, 0, 45, 0, 52, 0, 45, 0, 52, 0, 50, 0, 50, 0, 43, 0, 0, 0],
    drums: true,
  },
  {
    // 2: river ride - driving
    bpm: 152,
    lead: "sawtooth",
    mel: [69, 0, 72, 76, 0, 76, 74, 72, 71, 0, 74, 77, 0, 77, 76, 74, 72, 0, 76, 79, 0, 79, 77, 76, 74, 72, 71, 72, 69, 0, 0, 0],
    bass: [45, 45, 57, 45, 45, 45, 57, 45, 43, 43, 55, 43, 43, 43, 55, 43, 41, 41, 53, 41, 41, 41, 53, 41, 40, 40, 52, 40, 45, 0, 45, 0],
    drums: true,
  },
  {
    // 3: jungle - pentatonic
    bpm: 128,
    lead: "triangle",
    mel: [74, 0, 76, 79, 81, 0, 79, 76, 74, 0, 72, 74, 76, 0, 0, 0, 79, 0, 81, 84, 81, 0, 79, 76, 74, 76, 79, 76, 74, 0, 0, 0],
    bass: [50, 0, 57, 0, 50, 0, 57, 0, 48, 0, 55, 0, 48, 0, 55, 0, 45, 0, 52, 0, 45, 0, 52, 0, 50, 0, 57, 0, 50, 0, 0, 0],
    drums: true,
  },
  {
    // 4: boss - tense
    bpm: 160,
    lead: "square",
    mel: [62, 0, 65, 0, 69, 0, 68, 0, 62, 0, 65, 0, 70, 0, 69, 0, 62, 65, 69, 72, 70, 69, 65, 62, 61, 0, 64, 0, 67, 0, 70, 69],
    bass: [38, 38, 50, 38, 38, 38, 50, 38, 38, 38, 50, 38, 34, 34, 46, 34, 36, 36, 48, 36, 36, 36, 48, 36, 37, 37, 49, 37, 37, 37, 49, 37],
    drums: true,
  },
  {
    // 5: title / menus - gentle
    bpm: 96,
    lead: "triangle",
    mel: [76, 0, 79, 0, 84, 0, 83, 79, 81, 0, 77, 0, 79, 0, 0, 0, 74, 0, 77, 0, 81, 0, 79, 76, 77, 0, 74, 0, 72, 0, 0, 0],
    bass: [48, 0, 55, 0, 52, 0, 55, 0, 53, 0, 57, 0, 48, 0, 55, 0, 50, 0, 57, 0, 53, 0, 57, 0, 55, 0, 50, 0, 48, 0, 0, 0],
    drums: false,
  },
  {
    // 6: victory / ending
    bpm: 112,
    lead: "square",
    mel: [72, 76, 79, 84, 0, 79, 84, 0, 81, 77, 81, 84, 0, 81, 84, 0, 79, 76, 79, 83, 0, 86, 84, 83, 84, 0, 79, 0, 84, 0, 0, 0],
    bass: [48, 0, 55, 0, 48, 0, 55, 0, 53, 0, 57, 0, 53, 0, 57, 0, 55, 0, 59, 0, 55, 0, 59, 0, 48, 0, 55, 0, 48, 0, 0, 0],
    drums: true,
  },
];

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private timer: number | null = null;
  private step = 0;
  private nextTime = 0;
  private track = -1;
  muted = false;

  /** Must be called from a user gesture at least once (browser autoplay rules). */
  unlock(): void {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AC: typeof AudioContext | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.7;
      this.master.connect(ctx.destination);
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = 0.2;
      this.musicBus.connect(this.master);
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = 0.45;
      this.sfxBus.connect(this.master);
      const len = ctx.sampleRate;
      this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setValueAtTime(m ? 0 : 0.7, this.ctx.currentTime);
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    opts: { slide?: number; at?: number; delay?: number; bus?: GainNode | null } = {},
  ): void {
    const c = this.ctx;
    const bus = opts.bus === undefined ? this.sfxBus : opts.bus;
    if (!c || !bus) return;
    const t = (opts.at ?? c.currentTime) + (opts.delay ?? 0);
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (opts.slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  private noise(dur: number, vol: number, freq: number, opts: { at?: number; delay?: number; bus?: GainNode | null; type?: BiquadFilterType } = {}): void {
    const c = this.ctx;
    const bus = opts.bus === undefined ? this.sfxBus : opts.bus;
    if (!c || !bus || !this.noiseBuf) return;
    const t = (opts.at ?? c.currentTime) + (opts.delay ?? 0);
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = opts.type ?? "lowpass";
    f.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(bus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  play(s: Sfx, pitch = 1): void {
    if (!this.ctx || this.muted) return;
    switch (s) {
      case "jump":
        this.tone(330 * pitch, 0.16, "square", 0.25, { slide: 660 * pitch });
        break;
      case "double":
        this.tone(500, 0.12, "square", 0.22, { slide: 1000 });
        this.tone(750, 0.12, "triangle", 0.18, { slide: 1300, delay: 0.05 });
        break;
      case "brick":
        this.tone(988 * pitch, 0.07, "square", 0.18);
        this.tone(1319 * pitch, 0.14, "square", 0.18, { delay: 0.06 });
        break;
      case "star":
        [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.18, "triangle", 0.28, { delay: i * 0.07 }));
        break;
      case "stomp":
        this.tone(220, 0.14, "square", 0.3, { slide: 80 });
        this.noise(0.08, 0.25, 1800);
        break;
      case "hurt":
        this.tone(440, 0.3, "sawtooth", 0.25, { slide: 110 });
        break;
      case "throw":
        this.tone(600, 0.08, "triangle", 0.2, { slide: 300 });
        this.noise(0.06, 0.12, 3000, { type: "highpass" });
        break;
      case "hit":
        this.noise(0.1, 0.3, 2200);
        this.tone(180, 0.08, "square", 0.2, { slide: 90 });
        break;
      case "bossHit":
        this.noise(0.15, 0.35, 1400);
        this.tone(140, 0.18, "sawtooth", 0.25, { slide: 60 });
        break;
      case "power":
        [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.14, "square", 0.2, { delay: i * 0.06 }));
        break;
      case "checkpoint":
        [659, 784, 1047].forEach((f, i) => this.tone(f, 0.25, "triangle", 0.3, { delay: i * 0.1 }));
        break;
      case "heart":
        this.tone(660, 0.12, "triangle", 0.3);
        this.tone(880, 0.2, "triangle", 0.3, { delay: 0.09 });
        break;
      case "win":
        [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.22, "square", 0.22, { delay: i * 0.11 }));
        break;
      case "spring":
        this.tone(200, 0.3, "triangle", 0.35, { slide: 900 });
        break;
      case "splash":
        this.noise(0.4, 0.35, 900);
        this.tone(300, 0.25, "sine", 0.2, { slide: 120 });
        break;
      case "crumble":
        this.noise(0.25, 0.25, 500);
        break;
      case "thunder":
        this.noise(0.9, 0.5, 300);
        this.noise(0.25, 0.3, 4000, { type: "highpass" });
        break;
      case "explode":
        this.noise(1.2, 0.5, 600);
        this.tone(120, 0.8, "sawtooth", 0.3, { slide: 30 });
        break;
      case "click":
        this.tone(880, 0.05, "square", 0.15);
        break;
      case "shoot":
        this.tone(900, 0.12, "square", 0.15, { slide: 300 });
        break;
      case "land":
        this.noise(0.05, 0.12, 700);
        break;
    }
  }

  playMusic(i: number): void {
    this.unlock();
    if (this.track === i && this.timer !== null) return;
    this.stopMusic();
    this.track = i;
    if (!this.ctx) return;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.06;
    this.timer = window.setInterval(() => this.schedule(), 40);
  }

  stopMusic(): void {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    this.track = -1;
  }

  private schedule(): void {
    const c = this.ctx;
    const tr = TRACKS[this.track];
    if (!c || !tr) return;
    const sd = 60 / tr.bpm / 2;
    // If the tab was hidden for a while, don't try to catch up on missed notes.
    if (this.nextTime < c.currentTime - 0.5) this.nextTime = c.currentTime + 0.05;
    while (this.nextTime < c.currentTime + 0.15) {
      const at = this.nextTime;
      const m = tr.mel[this.step % tr.mel.length];
      const b = tr.bass[this.step % tr.bass.length];
      if (!this.muted) {
        if (m) this.tone(midi(m), sd * 0.9, tr.lead, 0.13, { at, bus: this.musicBus });
        if (b) this.tone(midi(b), sd * 0.95, "triangle", 0.32, { at, bus: this.musicBus });
        if (tr.drums) {
          if (this.step % 4 === 0) this.tone(120, 0.12, "sine", 0.5, { at, slide: 45, bus: this.musicBus });
          if (this.step % 4 === 2) this.noise(0.08, 0.18, 2500, { at, bus: this.musicBus });
          if (this.step % 2 === 1) this.noise(0.03, 0.08, 7000, { at, bus: this.musicBus, type: "highpass" });
        }
      }
      this.nextTime += sd;
      this.step++;
    }
  }
}

export const sound = new Sound();

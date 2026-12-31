/** Every sound is made here from oscillators and noise. No recordings. */
type Wave = OscillatorType;
export class Sound {
  private ctx: AudioContext | null = null;
  private fx!: GainNode; private music!: GainNode; private hiss!: AudioBuffer;
  fxOn = true; musicOn = true;
  private next = 0; private bar = 0; private last = new Map<string, number>(); private step = 0; private stepAt = 0;
  table = "street";

  /** Browsers allow sound only after a press; the first one calls this. */
  wake(): void {
    if (this.ctx) { if (this.ctx.state === "suspended") void this.ctx.resume(); return; }
    try {
      const c = (this.ctx = new AudioContext()), squash = c.createDynamicsCompressor();
      squash.threshold.value = -16; squash.ratio.value = 5; squash.connect(c.destination);
      this.fx = c.createGain(); this.fx.connect(squash); this.music = c.createGain(); this.music.connect(squash);
      this.hiss = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = this.hiss.getChannelData(0); let s = 1; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; }
      this.levels(); this.next = c.currentTime + 0.3; window.setInterval(() => this.tune(), 120);
    } catch { this.ctx = null; }
  }
  levels(): void { if (!this.ctx) return; this.fx.gain.value = this.fxOn ? 0.5 : 0; this.music.gain.value = this.musicOn ? 0.17 : 0; }
  private note(f: number, len: number, o: { wave?: Wave; vol?: number; to?: number; at?: number; out?: GainNode; soft?: number } = {}): void {
    const c = this.ctx; if (!c) return;
    const t = (o.at ?? c.currentTime) + 0.001, osc = c.createOscillator(), g = c.createGain();
    osc.type = o.wave ?? "triangle"; osc.frequency.setValueAtTime(f, t); if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.vol ?? 0.4, t + (o.soft ?? 0.004)); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    osc.connect(g); g.connect(o.out ?? this.fx); osc.start(t); osc.stop(t + len + 0.02);
  }
  private puff(len: number, freq: number, vol: number, q = 1, at?: number, out?: GainNode): void {
    const c = this.ctx; if (!c) return;
    const t = (at ?? c.currentTime) + 0.001, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.hiss; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    s.connect(f); f.connect(g); g.connect(out ?? this.fx); s.start(t, Math.random() * 0.5, len + 0.02);
  }
  /** At most one of a kind every `gap` seconds, so a crowd of hits stays clear. */
  private due(key: string, gap: number): boolean { const c = this.ctx; if (!c || !this.fxOn) return false; const t = c.currentTime; if (t - (this.last.get(key) ?? -9) < gap) return false; this.last.set(key, t); return true; }

  hit(id: string, kind: string): void {
    if (!this.due("hit", 0.035)) return;
    // quick hits climb a five-note scale
    const now = this.ctx!.currentTime; this.step = now - this.stepAt < 0.9 ? Math.min(this.step + 1, 14) : 0; this.stepAt = now;
    const f = 262 * 2 ** ([0, 2, 4, 7, 9][this.step % 5]! / 12 + Math.floor(this.step / 5));
    this.puff(0.05, 1500, 0.22, 0.8); this.note(150, 0.09, { wave: "sine", to: 70, vol: 0.5 });
    const wave: Record<string, Wave> = { drink: "sine", snack: "triangle", toy: "square", garden: "sine", tool: "triangle", boi: "sine" };
    this.note(f, 0.26, { wave: wave[kind] ?? "triangle", vol: kind === "toy" ? 0.13 : 0.32 }); this.note(f * 2.01, 0.14, { wave: "sine", vol: 0.12 });
    if (id === "boi") { this.note(170, 0.22, { wave: "sine", to: 330, vol: 0.5 }); this.note(520, 0.12, { wave: "triangle", to: 380, vol: 0.18, at: now + 0.05 }); }
    if (id === "clock") for (let i = 0; i < 4; i++) this.note(1650, 0.05, { wave: "square", vol: 0.07, at: now + i * 0.055 });
    if (id === "mushroom") this.note(180, 0.24, { to: 620, wave: "sine", vol: 0.4 });
    if (id === "camera") { this.puff(0.05, 4200, 0.4, 2); this.puff(0.05, 3000, 0.35, 2, now + 0.09); }
    if (id === "domino") { this.note(900, 0.05, { wave: "square", vol: 0.12 }); this.note(520, 0.08, { wave: "square", vol: 0.12, at: now + 0.05 }); }
    if (id === "ketchup") this.puff(0.22, 700, 0.5, 3);
  }
  flip(): void { if (this.due("flip", 0.03)) { this.puff(0.035, 900, 0.34, 1.2); this.note(120, 0.05, { wave: "square", to: 70, vol: 0.16 }); } }
  sling(): void { if (this.due("sling", 0.05)) { this.note(420, 0.1, { wave: "sawtooth", to: 160, vol: 0.12 }); this.puff(0.04, 2200, 0.3); } }
  coin(): void { if (this.due("coin", 0.05)) { const t = this.ctx!.currentTime; this.note(988, 0.08, { wave: "square", vol: 0.12 }); this.note(1319, 0.3, { wave: "square", vol: 0.12, at: t + 0.07 }); } }
  letter(): void { if (this.due("letter", 0.05)) this.note(784, 0.3, { wave: "sine", vol: 0.35 }); }
  launch(power: number): void { if (this.due("launch", 0.1)) { this.puff(0.3, 500 + power * 900, 0.6, 0.7); this.note(110, 0.2, { wave: "sawtooth", to: 300 + power * 300, vol: 0.12 }); } }
  drain(): void { if (this.due("drain", 0.2)) { const t = this.ctx!.currentTime; [392, 330, 262, 196].forEach((f, i) => this.note(f, 0.22, { vol: 0.28, at: t + i * 0.11 })); } }
  fanfare(big = false): void { if (this.due("fanfare", 0.5)) { const t = this.ctx!.currentTime; (big ? [523, 659, 784, 1047, 784, 1047, 1319] : [523, 659, 784, 1047]).forEach((f, i) => { this.note(f, 0.35, { wave: "square", vol: 0.1, at: t + i * 0.1 }); this.note(f / 2, 0.35, { vol: 0.25, at: t + i * 0.1 }); }); } }
  lost(): void { if (this.due("lost", 0.5)) { const t = this.ctx!.currentTime; [330, 311, 294, 220].forEach((f, i) => this.note(f, i === 3 ? 0.9 : 0.3, { vol: 0.3, at: t + i * 0.24 })); } }
  place(): void { if (this.due("place", 0.04)) { this.note(196, 0.12, { wave: "sine", to: 120, vol: 0.6 }); this.puff(0.07, 600, 0.4); } }
  level(): void { if (this.due("level", 0.1)) { const t = this.ctx!.currentTime; [523, 784, 1047].forEach((f, i) => this.note(f, 0.25, { wave: "sine", vol: 0.35, at: t + i * 0.07 })); } }
  tick(): void { if (this.due("tick", 0.04)) this.note(620, 0.04, { wave: "sine", vol: 0.16 }); }
  click(): void { if (this.due("click", 0.04)) { this.puff(0.03, 1800, 0.3); this.note(440, 0.07, { vol: 0.25, to: 560 }); } }
  no(): void { if (this.due("no", 0.1)) { this.note(160, 0.12, { wave: "square", vol: 0.13 }); this.note(130, 0.16, { wave: "square", vol: 0.13, at: this.ctx!.currentTime + 0.1 }); } }
  whoosh(): void { if (this.due("whoosh", 0.1)) this.puff(0.5, 900, 0.35, 0.6); }

  /** A soft toy-piano tune: a walking bass, off-beat chords, and a melody that rests more than it plays. */
  private tune(): void {
    const c = this.ctx; if (!c) return;
    if (this.next < c.currentTime) this.next = c.currentTime + 0.1;
    while (this.next < c.currentTime + 0.4) {
      if (this.musicOn) this.playBar(this.next);
      this.next += this.beat * 4; this.bar++;
    }
  }
  private get beat(): number { return { street: 0.5, night: 0.6, circus: 0.42 }[this.table] ?? 0.5; }
  private playBar(t: number): void {
    const b = this.beat, song = { street: { key: 60, ch: [[0, 4, 7, 9], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]] }, night: { key: 57, ch: [[0, 3, 7, 10], [5, 8, 12, 15], [10, 14, 17, 20], [3, 7, 10, 14]] }, circus: { key: 62, ch: [[0, 4, 7, 12], [7, 11, 14, 17], [0, 4, 7, 12], [5, 9, 12, 14]] } }[this.table as "street"]!;
    const hz = (n: number): number => 440 * 2 ** ((song.key + n - 69) / 12), ch = song.ch[this.bar % 4]!, m = this.music, r = Math.random;
    for (const [at, n] of [[0, ch[0]!], [2, ch[2]! - 12]] as const) this.note(hz(n - 24 + (at ? 12 : 12)), b * 1.6, { wave: "triangle", vol: 0.6, at: t + at * b, out: m, soft: 0.01 });
    for (const at of [1, 3]) for (const n of ch.slice(1)) this.note(hz(n), b * 0.5, { wave: "sine", vol: 0.16, at: t + at * b, out: m, soft: 0.008 });
    if (this.bar % 8 !== 7) { const line = [0, 1, 1.5, 2.5, 3].filter(() => r() < 0.5); for (const at of line) { const n = ch[Math.floor(r() * 4)]! + 12; this.note(hz(n), b * 1.5, { wave: "sine", vol: 0.4, at: t + at * b, out: m }); this.note(hz(n) * 3, b * 0.3, { wave: "sine", vol: 0.07, at: t + at * b, out: m }); } }
    for (const at of [0.5, 1.5, 2.5, 3.5]) this.puff(0.03, 6500, 0.14, 1, t + at * b, m);
  }
}

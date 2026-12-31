/**
 * One run of the game: the table and its parts, the rounds, the shop and the money. Nothing here draws or listens;
 * it reports what happened as a list of events, which the screen and the sound read and the bot ignores.
 */
import { DT, fixedSolids, flipper, Physics } from "../sim/physics.ts";
import type { Ball, Hit } from "../sim/physics.ts";
import * as T from "../sim/table.ts";
import { BOSSES, PARTS, part, STICKERS, TABLES, topLevel } from "./content.ts";
import type { PartDef, Rarity } from "./content.ts";

export const ROUNDS = 12;
export const BALLS = 3;
export const BALL_SECONDS = 60;
const SAVE_SECONDS = 9;
export const TRAY = 6;
export const MOST_BALLS = 6;
/** The points each round asks for. Set from `npm run balance`. */
export const GOALS = [1500, 3000, 5000, 9000, 16000, 26000, 45000, 80000, 130000, 210000, 330000, 500000];
export const goalFor = (round: number): number => (round <= ROUNDS ? GOALS[round - 1]! : Math.round((GOALS[ROUNDS - 1]! * 1.6 ** (round - ROUNDS)) / 1000) * 1000);

export interface Placed { uid: number; id: string; x: number; y: number; rot: number; level: number; /** Points a hit has gained for the whole run. */ grown: number; count: number; round: number; ball: number; state: number; earned: number; dir: number; hitAt: number; }
export interface Spare { id: string; level: number; grown: number; paid: number; }
export interface Offer { id: string; price: number; sold: boolean; }
export type Phase = "shop" | "play" | "sticker" | "won" | "lost";
export type Ev =
  | { t: "pay"; uid: number; x: number; y: number; points: number; big: number; kind: string }
  | { t: "say"; x: number; y: number; text: string; kind: "mult" | "coin" | "time" | "note" }
  | { t: "hit"; uid: number; id: string; x: number; y: number; speed: number }
  | { t: "sling"; side: number; x: number; y: number } | { t: "letter"; i: number } | { t: "banner"; key: string }
  | { t: "slap"; from: number; to: number } | { t: "rocket"; from: number; to: number } | { t: "bird"; uid: number; x: number; y: number }
  | { t: "ball"; x: number; y: number } | { t: "launch"; power: number } | { t: "flip" } | { t: "drain"; x: number } | { t: "goal" } | { t: "lost" } | { t: "grow"; uid: number } | { t: "pour"; uid: number };
export interface Payout { key: string; money: number; }

const WEIGHT: Record<Rarity, (round: number) => number> = { common: () => 10, uncommon: (r) => 3 + r * 0.9, rare: (r) => (r < 2 ? 0 : 1 + r * 0.5), legendary: (r) => (r < 5 ? 0 : 0.25 + r * 0.08) };

export class Run {
  table: string;
  round = 1;
  money = 6;
  phase: Phase = "shop";
  parts: Placed[] = [];
  tray: Spare[] = [];
  stickers: string[] = [];
  offers: Offer[] = [];
  picks: string[] = [];
  reroll = 1;
  bosses: string[] = [];
  score = 0;
  mult = 1;
  ballsLeft = BALLS;
  timer = BALL_SECONDS;
  letters = [false, false, false];
  payouts: Payout[] = [];
  totalScore = 0;
  best = "";
  seed: number;
  // for this ball and this round
  events: Ev[] = [];
  sim = new Physics();
  testing = false;
  boiHits = 0; boiPrize = 0; marked = 0; boiAt = -9;
  sodaAdd = 0; party = 0; candles = new Set<number>();
  hits = 0; ballHits = 0; charged = 0; chargedBy = 0;
  lastPaid = { uid: 0, points: 0 };
  clockAdd = 0; saves = 0; launched = false; sinceLaunch = 0; launches = 0; dead = 0; asleep = 0; clock = 0; endless = false;
  private uids = 0;

  constructor(table = "street", seed = Date.now() >>> 0) {
    this.table = table; this.seed = seed || 1;
    const pool = BOSSES.filter((b) => b.id !== "vacuum").map((b) => b.id);
    for (let i = 0; i < 3; i++) this.bosses.push(pool.splice(Math.floor(this.rand() * pool.length), 1)[0]!);
    this.bosses.push("vacuum");
    this.tray = [0, 1, 2].map(() => ({ id: "soda", level: 1, grown: 0, paid: 0 }));
    this.stock(); this.build();
  }
  rand(): number {
    let t = (this.seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // ---------- what is true now ----------
  get goal(): number { return goalFor(this.round); }
  bossAt(round: number): string | null { return round % 3 ? null : this.bosses[(round / 3 - 1) % 4]!; }
  get boss(): string | null { return this.bossAt(this.round); }
  has(id: string): boolean { return this.stickers.includes(id); }
  private sn(id: string, k: string): number { return STICKERS.find((s) => s.id === id)!.n[k]!; }
  get tableDef() { return TABLES.find((t) => t.id === this.table)!; }
  get balls(): number { return BALLS + (this.has("spare") ? 1 : 0); }
  get live(): boolean { return this.phase === "play" || this.testing; }
  find(uid: number): Placed | undefined { return this.parts.find((p) => p.uid === uid); }
  price(d: PartDef): number { return Math.max(1, d.price - (this.has("coupon") ? 1 : 0)); }
  inRing(a: Placed, ring: number): Placed[] { return this.parts.filter((p) => p !== a && Math.hypot(p.x - a.x, p.y - a.y) <= ring); }

  // ---------- the table ----------
  static bar(p: { id: string; x: number; y: number; rot: number }): [number, number, number, number] | null {
    const d = part(p.id);
    if (!d.bar) return null;
    const a = (p.rot / (d.turns ?? 1)) * Math.PI, c = Math.cos(a) * d.bar, s = Math.sin(a) * d.bar;
    return [p.x - c, p.y - s, p.x + c, p.y + s];
  }
  /** Why a part cannot stand here, or null when it can. */
  fits(id: string, x: number, y: number, rot: number, skip = 0): boolean {
    const gap = 1.4, me = this.discs({ id, x, y, rot }), pad = id === "ketchup";
    for (const [mx, my, r] of me) {
      if (my - r < T.BUILD.top - 0.4 || my + r > T.BUILD.bottom + 0.6 || mx - r < 0 || mx + r > T.LANE_X) return false;
      // against a wall a part stands flush or leaves room for a ball
      for (const side of [mx - r, T.LANE_X - 0.2 - (mx + r)]) if (!pad && side > 0.35 && side < gap) return false;
      if (Math.hypot(mx - T.BOI.x, my - T.BOI.y) < r + T.BOI.r + gap) return false;
      for (const q of this.parts) if (q.uid !== skip) {
        const g = pad || q.id === "ketchup" ? 0.2 : gap;
        for (const [qx, qy, qr] of this.discs(q)) if (Math.hypot(mx - qx, my - qy) < r + qr + g) return false;
      }
    }
    return true;
  }
  discs(p: { id: string; x: number; y: number; rot: number }): [number, number, number][] {
    const d = part(p.id), b = Run.bar(p);
    if (p.id === "sushi") return [-1.6, 0, 1.6].map((dx) => [p.x + dx, p.y, d.r]);
    if (p.id === "flipper") { const s = p.rot % 2 ? -1 : 1; return [0, 1.5, 3].map((k) => [p.x + s * k, p.y + k * 0.4, 0.9]); }
    if (!b) return [[p.x, p.y, d.r]];
    return [0, 0.5, 1].map((t) => [b[0] + (b[2] - b[0]) * t, b[1] + (b[3] - b[1]) * t, 0.7]);
  }
  /** The nearest open spot to (x, y), so a drop that is nearly right is right. */
  snap(id: string, x: number, y: number, rot: number, skip = 0): { x: number; y: number } | null {
    x = Math.round(x * 4) / 4; y = Math.round(y * 4) / 4;
    for (let ring = 0; ring <= 6; ring++) for (let k = 0; k < (ring ? ring * 8 : 1); k++) {
      const a = (k / (ring * 8 || 1)) * Math.PI * 2, nx = x + Math.cos(a) * ring * 0.3, ny = y + Math.sin(a) * ring * 0.3;
      if (this.fits(id, nx, ny, rot, skip)) return { x: nx, y: ny };
    }
    return null;
  }
  /** The placed part of the same kind under the pointer that a copy would raise. */
  mergeAt(id: string, x: number, y: number, skip = 0): Placed | null {
    const p = this.parts.find((q) => q.id === id && q.uid !== skip && Math.hypot(q.x - x, q.y - y) < part(id).r + 0.5);
    return p ?? null;
  }
  put(s: Spare, x: number, y: number, rot = 0): Placed {
    const p: Placed = { uid: ++this.uids, id: s.id, x, y, rot, level: s.level, grown: s.grown, count: 0, round: 0, ball: 0, state: 0, earned: 0, dir: 1, hitAt: -9 };
    this.parts.push(p); this.build();
    return p;
  }
  raise(p: Placed, by: Spare): boolean {
    const top = topLevel(part(p.id));
    if (p.level >= top) return false;
    p.level = Math.min(top, p.level + by.level); p.grown += by.grown;
    return true;
  }
  lift(p: Placed): Spare {
    this.parts = this.parts.filter((q) => q !== p); this.build();
    return { id: p.id, level: p.level, grown: p.grown, paid: part(p.id).price };
  }
  sellPrice(s: { id: string; level: number }): number { return Math.floor((part(s.id).price * s.level) / 2); }

  /** Puts the rails, the parts and the flippers into the physics. */
  build(): void {
    const s = this.sim;
    s.solids = fixedSolids(); s.pads = T.LETTER_LANES.map((l, i) => ({ x: l.x, y: l.y, r: 1.2, tag: `lane${i}` }));
    s.solids.push({ ax: T.BOI.x, ay: T.BOI.y, bx: T.BOI.x, by: T.BOI.y, r: T.BOI.r, e: 0.6, kick: 23, tag: "boi" });
    const len = T.FLIPPER.len * (this.has("long") ? 1 + this.sn("long", "more") / 100 : 1), swap = this.live && this.phase === "play" && this.boss === "swap" ? -1 : 1;
    const old = s.flippers;
    s.flippers = [flipper(T.PIVOT_L, (-1 * swap) as -1 | 1, len, 1, "L"), flipper(T.PIVOT_R, (1 * swap) as -1 | 1, len, -1, "R")];
    for (const p of this.parts) {
      const d = part(p.id), tag = `p${p.uid}`, b = Run.bar(p);
      if (p.id === "ketchup") { s.pads.push({ x: p.x, y: p.y, r: d.r * 0.75, tag }); continue; }
      if (p.id === "flipper") { const side = p.rot % 2 ? -1 : 1; s.flippers.push(flipper([p.x, p.y], side === 1 ? -1 : 1, 3.6, side, tag)); continue; }
      if (b) s.solids.push({ ax: b[0], ay: b[1], bx: b[2], by: b[3], r: p.id === "domino" ? 0.5 : 0.45, e: 0.8, kick: p.id === "eraser" ? 17 : 13, tag });
      else s.solids.push({ ax: p.x, ay: p.y, bx: p.x, by: p.y, r: d.r, e: 0.6, kick: p.id === "mushroom" ? 38 : p.id === "lamp" ? 11 : 24, tag });
    }
    s.flippers.forEach((f, i) => { const o = old[i]; if (o && o.x === f.x && o.y === f.y) { f.a = o.a; f.on = o.on; } });
    s.gravity = T.GRAVITY * (this.phase === "play" && this.boss === "rain" ? 1.35 : 1);
    s.bounce = this.phase === "play" && this.boss === "jam" ? 0.5 : 1;
    s.wind = 0;
  }

  // ---------- the shop ----------
  stock(): void {
    const taken = new Set<string>();
    this.offers = Array.from({ length: 4 }, () => {
      const pool = PARTS.filter((p) => !taken.has(p.id)), w = pool.map((p) => WEIGHT[p.rarity](this.round) * (this.parts.some((q) => q.id === p.id && q.level < topLevel(p)) ? 1.8 : 1));
      let k = this.rand() * w.reduce((a, b) => a + b, 0), i = 0;
      while (i < pool.length - 1 && (k -= w[i]!) > 0) i++;
      const d = pool[i]!; taken.add(d.id);
      return { id: d.id, price: d.price, sold: false };
    });
  }
  offerPrice(o: Offer): number { return this.price(part(o.id)); }
  buy(o: Offer): Spare | null {
    const cost = this.offerPrice(o);
    if (o.sold || cost > this.money) return null;
    this.money -= cost; o.sold = true;
    return { id: o.id, level: 1, grown: 0, paid: cost };
  }
  restock(): boolean {
    if (this.money < this.reroll) return false;
    this.money -= this.reroll; this.reroll++; this.stock();
    return true;
  }

  // ---------- playing ----------
  startRound(): void {
    this.stopTest(); this.phase = "play"; this.score = 0; this.ballsLeft = this.balls; this.letters = [false, false, false];
    this.hits = 0; this.boiHits = 0; this.boiPrize = 0; this.launches = 0; this.asleep = 0; this.payouts = [];
    if (this.boss === "cat") { let top = -1; for (const p of this.parts) if (p.earned > top && p.id !== "lamp" && p.id !== "flipper") { top = p.earned; this.asleep = p.uid; } }
    for (const p of this.parts) { p.round = 0; p.earned = 0; p.state = 0; if (p.id !== "plant" && p.id !== "can") p.count = 0; }
    this.build(); this.nextBall();
  }
  /** Puts a ball on the plunger. */
  nextBall(): void {
    this.sim.balls = []; this.sim.drained = []; this.sim.hits = [];
    this.sodaAdd = 0; this.party = 0; this.candles.clear(); this.ballHits = 0; this.charged = 0; this.lastPaid = { uid: 0, points: 0 }; this.clockAdd = 0; this.marked = 0;
    this.launched = false; this.sinceLaunch = 0; this.saves = 1; this.dead = 0;
    this.timer = BALL_SECONDS + (this.has("day") ? this.sn("day", "secs") : 0);
    this.mult = 1 + (this.has("head") ? this.bonus(this.sn("head", "mult")) : 0) + (this.has("crowd") ? this.bonus(this.sn("crowd", "mult") * this.parts.length) : 0);
    for (const p of this.parts) { p.ball = 0; if (p.id === "domino") p.state = 0; }
    this.sim.add(T.PLUNGER.x, T.PLUNGER.y, 0, 0, true);
  }
  private bonus(m: number): number { return this.phase === "play" && this.boss === "dark" ? m / 2 : m; }
  startTest(): void { this.testing = true; this.score = 0; this.hits = 0; this.boiHits = 0; this.boiPrize = 0; this.letters = [false, false, false]; this.build(); this.nextBall(); }
  stopTest(): void { if (!this.testing) return; this.testing = false; this.sim.balls = []; this.score = 0; this.mult = 1; for (const p of this.parts) { p.state = 0; p.ball = 0; } this.build(); }

  waiting(): Ball | null { return this.sim.balls.find((b) => b.inLane && b.y > T.PLUNGER.y - 1.2 && Math.abs(b.vy) < 1.5) ?? null; }
  launch(power: number): boolean {
    const b = this.waiting();
    if (!b) return false;
    b.y = T.PLUNGER.y; b.vy = -(46.5 + 16 * Math.max(0, Math.min(1, power)) + this.rand() * 1.2);
    this.events.push({ t: "launch", power });
    if (!this.launched) {
      this.launched = true; this.launches++;
      if (this.has("twin") && this.launches === 1) this.later.push({ at: this.clock + 0.35, f: () => { const c = this.sim.add(T.PLUNGER.x, T.PLUNGER.y, 0, -(47 + this.rand() * 14), true); c.age = 0; } });
    }
    return true;
  }
  later: { at: number; f: () => void }[] = [];
  press(key: -1 | 1, on: boolean): void {
    for (const f of this.sim.flippers) if (f.key === key && f.on !== on) { f.on = on && this.dead === 0; if (f.on) this.events.push({ t: "flip" }); }
    // a flipper press also moves the lit letters along
    if (on && this.live) this.letters = key === -1 ? [this.letters[1]!, this.letters[2]!, this.letters[0]!] : [this.letters[2]!, this.letters[0]!, this.letters[1]!];
  }

  /** Runs the table for `dt` seconds. */
  advance(dt: number): void {
    if (!this.live) return;
    for (let n = Math.round(dt / DT); n > 0 && this.live; n--) {
      this.sim.step(); this.clock += DT;
      if (this.sim.hits.length) { const hits = this.sim.hits; this.sim.hits = []; for (const h of hits) if (this.live) this.onHit(h); }
      if (this.sim.drained.length) { const d = this.sim.drained; this.sim.drained = []; for (const b of d) if (this.live && this.sim.balls.includes(b)) this.onDrain(b); }
      if (this.later.length) { const due = this.later.filter((l) => l.at <= this.clock); if (due.length) { this.later = this.later.filter((l) => l.at > this.clock); for (const l of due) if (this.live) l.f(); } }
      if (this.phase === "play" && this.score >= this.goal) { this.win(); return; }
    }
    if (!this.live) return;
    if (this.launched) {
      this.sinceLaunch += dt;
      if (this.party > 0) this.party = Math.max(0, this.party - dt);
      if (this.dead === 0) { this.timer -= dt; if (this.timer <= 0) { this.timer = 0; this.dead = 0.001; this.events.push({ t: "banner", key: "timeUp" }); for (const f of this.sim.flippers) f.on = false; } }
      else { this.dead += dt; if (this.dead > 12) for (const b of [...this.sim.balls]) this.onDrain(b); }
    }
    for (const p of this.parts) if (p.id === "sushi") this.drive(p, dt);
    this.sim.wind = this.phase === "play" && this.boss === "vacuum" && this.clock % 6 < 2.4 ? -16 : 0;
    for (const b of this.sim.balls) {
      if (b.still > (this.sim.flippers.some((f) => f.on) ? 6 : 2.5)) { b.vx = (this.rand() - 0.5) * 26; b.vy = -14 - this.rand() * 12; b.still = 0; }
      if (b.inLane && b.age > 4 && this.launched && this.waiting() === b && this.sim.balls.length > 1) { b.vy = -(48 + this.rand() * 13); }
    }
  }
  private drive(p: Placed, dt: number): void {
    // the truck keeps to a short street either side of where it was put
    const s = this.sim.solids.find((q) => q.tag === `p${p.uid}`);
    if (!s) return;
    p.state = (p.state + dt * 1.1) % (Math.PI * 2);
    const x = p.x + Math.sin(p.state) * 1.6;
    s.vx = Math.cos(p.state) * 1.76; s.ax = s.bx = x; p.dir = Math.cos(p.state) >= 0 ? 1 : -1;
  }
  at(p: Placed): { x: number; y: number } { return p.id === "sushi" && this.live ? { x: p.x + Math.sin(p.state) * 1.6, y: p.y } : p; }

  // ---------- scoring ----------
  private onHit(h: Hit): void {
    if (h.tag === "slingL" || h.tag === "slingR") { this.events.push({ t: "sling", side: h.tag === "slingL" ? -1 : 1, x: h.x, y: h.y }); this.add(10 * this.mult, h.x, h.y, 0, "tool", 10); return; }
    if (h.tag.startsWith("lane")) {
      const i = Number(h.tag[4]);
      this.events.push({ t: "letter", i });
      if (this.letters[i]) return;
      this.letters[i] = true; this.add(50 * this.mult, T.LETTER_LANES[i]!.x, T.LETTER_LANES[i]!.y, 0, "tool", 50);
      if (this.letters.every(Boolean)) { this.letters = [false, false, false]; this.gain(0.5, T.MID, 4.6); this.events.push({ t: "banner", key: "letters" }); }
      return;
    }
    if (h.tag === "boi") { this.hitBoi(h); return; }
    const p = this.find(Number(h.tag.slice(1)));
    if (p) this.hit(p, h.speed, h.ball);
  }
  private gain(m: number, x: number, y: number): void {
    const v = this.bonus(m);
    this.mult = Math.round((this.mult + v) * 1000) / 1000;
    this.events.push({ t: "say", x, y, text: `+${Math.round(v * 100) / 100} MULT`, kind: "mult" });
  }
  private hitBoi(h: Hit): void {
    const n = this.tableDef.n, times = this.has("belly") ? this.sn("belly", "times") : 1;
    this.boiAt = this.clock;
    this.events.push({ t: "hit", uid: 0, id: "boi", x: h.x, y: h.y, speed: h.speed });
    this.count();
    this.add(n["points"]! * times * this.mult * this.allTimes(), T.BOI.x, T.BOI.y - 3, 0, "boi", n["points"]! * times);
    if (this.table === "street") this.gain(n["mult"]! * times, T.BOI.x, T.BOI.y - 5);
    if (this.table === "night") { const pool = this.parts.filter((p) => p.id !== "lamp" && p.id !== "flipper" && p.uid !== this.marked); if (pool.length) this.marked = pool[Math.floor(this.rand() * pool.length)]!.uid; }
    if (this.table === "circus") for (let i = 0; i < times; i++) if (++this.boiHits % n["need"]! === 0) { this.boiPrize += n["jackpot"]!; this.add(this.boiPrize * this.mult * this.allTimes(), T.BOI.x, T.BOI.y - 5, 0, "boi", this.boiPrize); }
  }
  private count(): { early: boolean; tenth: boolean } { this.hits++; this.ballHits++; return { early: this.ballHits === 1, tenth: this.hits % 10 === 0 }; }
  private allTimes(): number { const c = this.party > 0 ? this.parts.find((p) => p.id === "cake") : undefined; return c ? part("cake").n["times"]![c.level - 1]! : 1; }
  /** Every point in the game is added here. */
  private add(points: number, x: number, y: number, uid: number, kind: string, base: number): void {
    const v = Math.round(points);
    if (v <= 0) return;
    this.score += v;
    if (!this.testing) this.totalScore += v;
    const p = uid ? this.find(uid) : undefined;
    if (p) p.earned += v;
    this.events.push({ t: "pay", uid, x, y, points: v, big: base, kind });
  }
  /** What a part's share of the points is multiplied by, before Mult. */
  boost(p: Placed): number {
    const d = part(p.id);
    let k = 1;
    for (const l of this.parts) if (l.id === "lamp" && Math.hypot(l.x - p.x, l.y - p.y) <= part("lamp").ring!) k += part("lamp").n["more"]![l.level - 1]! / 100;
    if (this.has(d.kind)) k += this.sn(d.kind, "more") / 100;
    if (this.has("rainbow") && ["drink", "snack", "toy", "garden"].every((x) => this.parts.some((q) => part(q.id).kind === x))) k += this.sn("rainbow", "more") / 100;
    return k;
  }

  /** One hit on a part. `echo` hits come from an octopus or a rocket and start no further ones. */
  hit(p: Placed, speed: number, ball: Ball | null, echo = false): void {
    const d = part(p.id), L = p.level - 1, n = (k: string): number => d.n[k]![L]!, pos = this.at(p), top = pos.y - 3.4;
    p.hitAt = this.clock;
    this.events.push({ t: "hit", uid: p.uid, id: p.id, x: pos.x, y: pos.y, speed });
    if (p.id === "ketchup" && ball) { const a = (p.rot / 16) * Math.PI * 2, v = 46; ball.x = p.x; ball.y = p.y; ball.vx = Math.cos(a) * v; ball.vy = Math.sin(a) * v; }
    if (p.id === "lamp") return;
    if (p.id === "tea" && ball && ball.held <= 0) {
      const a = -0.5 + (this.rand() - 0.5) * 0.4, out = d.r + T.BALL_R + 0.1;
      ball.x = p.x + Math.cos(a) * out; ball.y = p.y + Math.sin(a) * out; ball.vx = Math.cos(a) * 30; ball.vy = Math.sin(a) * 30; ball.held = 0.8;
      this.later.push({ at: this.clock + 0.8, f: () => this.events.push({ t: "pour", uid: p.uid }) });
    }
    if (this.asleep === p.uid && this.phase === "play") { this.events.push({ t: "say", x: pos.x, y: top, text: "ZZZ", kind: "note" }); return; }
    const { early, tenth } = this.count();
    p.count++; p.ball++; p.round++;
    let pts = 0, coins = 0;
    const need = d.n["need"] ? n("need") : 0, full = need > 0 && p.count % need === 0;
    switch (p.id) {
      case "soda": pts = n("points") + this.sodaAdd; this.sodaAdd = Math.max(this.sodaAdd, Math.min(n("cap"), this.sodaAdd + n("add"))); break;
      case "milk": pts = n("points") * this.parts.filter((q) => part(q.id).kind === "drink").length; break;
      case "boba": p.state = p.count % need; pts = full ? n("points") : 0; if (!full) this.events.push({ t: "say", x: pos.x, y: top, text: `${p.state}/${need}`, kind: "note" }); break;
      case "noodle": pts = n("points"); this.gain(n("mult"), pos.x, top - 1.4); break;
      case "toaster": pts = Math.round((n("low") + (n("high") - n("low")) * Math.max(0, Math.min(1, (speed - 8) / 40))) / 10) * 10; break;
      case "cake": {
        pts = 0;
        break;
      }
      case "piggy": pts = n("points"); if (p.state < n("cap") && this.boss !== "ants") { p.state++; coins = n("coins"); } break;
      case "jack": { const out = this.rand() < 0.25; p.state = out ? 1 : 0; pts = out ? n("jackpot") : n("points"); break; }
      case "domino": {
        const up = [0, 1, 2].filter((i) => !(p.state & (1 << i)));
        let i = up[Math.floor(this.rand() * up.length)]!;
        if (ball) { const b = Run.bar(p)!, t = ((ball.x - b[0]) * (b[2] - b[0]) + (ball.y - b[1]) * (b[3] - b[1])) / ((b[2] - b[0]) ** 2 + (b[3] - b[1]) ** 2), at = Math.max(0, Math.min(2, Math.floor(t * 3))); if (up.includes(at)) i = at; else i = up.sort((a, c) => Math.abs(a - at) - Math.abs(c - at))[0]!; }
        p.state |= 1 << i; pts = n("points");
        if (p.state === 7) { pts += n("set"); this.gain(n("mult"), pos.x, top - 1.4); p.state = 8 + 7; this.later.push({ at: this.clock + 0.5, f: () => { p.state = 0; } }); }
        else if (p.state > 8) { p.state = 15; pts = 0; }
        break;
      }
      case "gumball": pts = n("points"); if (full && this.sim.balls.length < MOST_BALLS) this.drop(pos.x, pos.y); break;
      case "camera": pts = this.lastPaid.points * n("times"); break;
      case "rocket": pts = n("points"); p.state = p.count % need; if (full && !echo) this.rocket(p, n("hits")); break;
      case "clock": { pts = n("points"); const add = Math.min(n("secs"), n("cap") - this.clockAdd); if (add > 0 && this.dead === 0) { this.clockAdd += add; this.timer += add; this.events.push({ t: "say", x: pos.x, y: top - 1.4, text: `+${add} s`, kind: "time" }); } break; }
      case "ferris": p.state++; if (p.ball <= n("cap")) { const k = this.boss === "dark" && this.phase === "play" ? 1 + (n("times") - 1) / 2 : n("times"); this.mult = Math.round(this.mult * k * 1000) / 1000; this.events.push({ t: "say", x: pos.x, y: top - 1.4, text: `×${Math.round(k * 100) / 100} MULT`, kind: "mult" }); } break;
      case "plant": pts = n("points"); if (full && !this.testing) { p.grown += n("add"); this.events.push({ t: "grow", uid: p.uid }); } break;
      case "hive": pts = n("points") * this.inRing(p, d.ring!).length; break;
      case "can": pts = n("points"); if (full && !this.testing) for (const q of this.inRing(p, d.ring!)) if (q.id !== "lamp" && q.id !== "flipper") { q.grown += n("add"); this.events.push({ t: "grow", uid: q.uid }); } break;
      default: pts = d.n["points"] ? n("points") : 0;
    }
    if (p.id !== "camera" && p.id !== "boba" && p.id !== "cake" && p.id !== "ferris") pts += p.grown;
    // the cake counts different parts, whichever part was hit
    const cake = this.parts.find((q) => q.id === "cake");
    if (cake && this.party === 0) {
      this.candles.add(p.uid); cake.state = Math.min(8, this.candles.size);
      if (this.candles.size >= part("cake").n["need"]![0]!) { this.party = part("cake").n["secs"]![cake.level - 1]!; this.candles.clear(); this.events.push({ t: "banner", key: "party" }); }
    }
    let k = this.boost(p) * this.allTimes();
    if (this.charged && this.chargedBy !== p.uid && pts > 0) { k *= this.charged; this.events.push({ t: "say", x: pos.x, y: top - 1.4, text: `×${this.charged}`, kind: "note" }); this.charged = 0; }
    if (p.id === "steamer") { this.charged = n("times"); this.chargedBy = p.uid; }
    if (this.marked === p.uid) { k *= this.tableDef.n["times"]!; this.marked = 0; }
    if (early && this.has("early")) k *= this.sn("early", "times");
    if (tenth && this.has("tenth")) k *= this.sn("tenth", "times");
    if (pts > 0) { this.add(pts * k * this.mult, pos.x, top, p.uid, d.kind, pts * k); if (p.id !== "camera") this.lastPaid = { uid: p.uid, points: pts }; }
    if (coins && !this.testing) { this.money += coins; this.events.push({ t: "say", x: pos.x, y: top - 1.4, text: `+$${coins}`, kind: "coin" }); }
    if (p.id === "octo" && !echo) {
      const near = this.parts.filter((q) => q !== p && !["lamp", "flipper", "ketchup"].includes(q.id)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, n("arms"));
      near.forEach((q, i) => { this.events.push({ t: "slap", from: p.uid, to: q.uid }); this.later.push({ at: this.clock + 0.12 + i * 0.07, f: () => { if (this.find(q.uid)) this.hit(q, 25, null, true); } }); });
    }
  }
  private drop(x: number, y: number): void {
    const b = this.sim.add(x + 2.9, y, 14, -12);
    this.events.push({ t: "ball", x: b.x, y: b.y }, { t: "banner", key: "extra" });
  }
  private rocket(p: Placed, hits: number): void {
    const pool = this.parts.filter((q) => q !== p && !["lamp", "flipper", "ketchup", "rocket"].includes(q.id));
    if (!pool.length) return;
    const to = pool[Math.floor(this.rand() * pool.length)]!;
    this.events.push({ t: "rocket", from: p.uid, to: to.uid });
    for (let i = 0; i < hits; i++) this.later.push({ at: this.clock + 0.7 + i * 0.09, f: () => { if (this.find(to.uid)) this.hit(to, 30, null, true); } });
  }

  // ---------- the end of a ball and of a round ----------
  private onDrain(b: Ball): void {
    const x = b.x;
    this.sim.remove(b);
    const bird = this.dead === 0 ? this.parts.find((p) => p.id === "bird" && p.state < part("bird").n["saves"]![p.level - 1]!) : undefined;
    if (this.sim.balls.length > 0) { this.events.push({ t: "drain", x }); return; }
    if (this.sinceLaunch < SAVE_SECONDS && this.saves > 0 && this.dead === 0) {
      this.saves--; this.events.push({ t: "banner", key: "saved" });
      const c = this.sim.add(T.PLUNGER.x, T.PLUNGER.y, 0, 0, true); c.held = 0.2;
      this.later.push({ at: this.clock + 0.5, f: () => { c.vy = -(48 + this.rand() * 13); } });
      return;
    }
    if (bird) {
      bird.state++;
      const to = this.at(bird);
      this.events.push({ t: "bird", uid: bird.uid, x: to.x, y: to.y });
      const c = this.sim.add(to.x, to.y + part("bird").r + T.BALL_R + 0.2, (this.rand() - 0.5) * 8, 3); c.held = 1.3;
      return;
    }
    this.events.push({ t: "drain", x });
    if (this.testing) { this.stopTest(); return; }
    this.ballsLeft--;
    if (this.ballsLeft > 0) { this.nextBall(); return; }
    this.phase = "lost"; this.events.push({ t: "lost" });
  }
  private win(): void {
    const unused = this.ballsLeft - 1;
    this.payouts = [{ key: "payWin", money: 4 }];
    if (this.boss) this.payouts.push({ key: "payBoss", money: 4 });
    if (unused > 0) this.payouts.push({ key: "payBalls", money: unused });
    if (this.has("savings")) { const m = Math.min(this.sn("savings", "cap"), Math.floor(this.money / this.sn("savings", "per"))); if (m) this.payouts.push({ key: "payInterest", money: m }); }
    if (this.boss === "ants") this.payouts.push({ key: "payAnts", money: -3 });
    this.money += this.payouts.reduce((a, p) => a + p.money, 0);
    this.later = []; this.sim.balls = [];
    this.phase = "won"; this.events.push({ t: "goal" });
  }
  /** After the win is shown: a sticker after a boss, otherwise the shop. */
  proceed(): void {
    const bossDone = this.boss !== null;
    if (this.phase === "won" && bossDone) {
      const pool = STICKERS.filter((s) => !this.stickers.includes(s.id));
      if (pool.length >= 3) { this.picks = [0, 1, 2].map(() => pool.splice(Math.floor(this.rand() * pool.length), 1)[0]!.id); this.phase = "sticker"; return; }
    }
    this.toShop();
  }
  stick(id: string): void { this.stickers.push(id); this.toShop(); }
  private toShop(): void { this.round++; this.reroll = 1; this.phase = "shop"; this.picks = []; this.score = 0; this.mult = 1; for (const p of this.parts) p.state = 0; this.stock(); this.build(); }

  // ---------- saving: a run is saved in the shop ----------
  save(): string {
    const { table, round, money, parts, tray, stickers, offers, reroll, bosses, totalScore, seed, endless } = this;
    return JSON.stringify({ v: 1, table, round, money, parts, tray, stickers, offers, reroll, bosses, totalScore, seed, endless, uids: this.uids });
  }
  static load(text: string): Run | null {
    try {
      const s = JSON.parse(text) as Record<string, unknown> & { v: number; parts: Placed[]; tray: Spare[]; offers: Offer[]; uids: number; table: string; seed: number };
      if (s.v !== 1 || !TABLES.some((t) => t.id === s.table)) return null;
      if ([...s.parts, ...s.tray, ...s.offers].some((p) => !PARTS.some((d) => d.id === p.id))) return null;
      const run = new Run(s.table, 1);
      const { v: _v, uids, ...rest } = s;
      Object.assign(run, rest); run.uids = uids; run.build();
      return run;
    } catch { return null; }
  }
}

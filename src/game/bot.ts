/** A player made of simple rules. It plays the table on the title screen and measures the balance. */
import * as T from "../sim/table.ts";
import { part, STICKERS } from "./content.ts";
import { Run } from "./run.ts";

export class Bot {
  run: Run; skill: number; wait = 0; private hold = new Map<number, number>(); private rand: () => number;
  constructor(run: Run, skill = 0.75, seed = 7) {
    this.run = run; this.skill = skill;
    let s = seed; this.rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  }
  /** Call once a frame, before the table advances. */
  play(dt: number): void {
    const run = this.run, b = run.waiting();
    if (b && !run.launched) { this.wait += dt; if (this.wait > 0.5) { this.wait = 0; run.launch(this.rand()); } }
    for (const key of [-1, 1] as const) {
      const left = (this.hold.get(key) ?? 0) - dt;
      this.hold.set(key, left);
      if (left > 0) continue;
      const f = run.sim.flippers.find((q) => q.key === key && (q.tag === "L" || q.tag === "R"));
      const near = f && run.dead === 0 && run.sim.balls.some((q) => { const along = (q.x - f.x) * f.side, up = q.y - (f.y + along * 0.54); return along > 1.4 && along < 4.8 && up > -2 && up < 0.6 && q.vy > -4; });
      if (near && f && !f.on) {
        if (this.rand() < this.skill * 0.5) { run.press(key, true); this.hold.set(key, 0.16); } else this.hold.set(key, 0.05);
      } else if (f?.on) { run.press(key, false); this.hold.set(key, 0.08); }
    }
  }
  /** Spends the money the way a fair player would: raise what is owned, else add what fits. */
  shop(): void {
    const run = this.run;
    const place = (s: ReturnType<Run["buy"]>): boolean => {
      if (!s) return false;
      const same = run.parts.find((p) => p.id === s.id && p.level < 3 && s.id !== "flipper");
      if (same && run.raise(same, s)) return true;
      const d = part(s.id);
      for (let i = 0; i < 80; i++) {
        const x = 2 + this.rand() * 27, y = 9 + this.rand() * 17, rot = Math.floor(this.rand() * (d.turns ?? 1)), at = run.snap(s.id, x, y, s.id === "ketchup" ? 11 + Math.floor(this.rand() * 3) : rot);
        if (at) { run.put(s, at.x, at.y, s.id === "ketchup" ? 12 : rot); return true; }
      }
      return false;
    };
    run.tray = run.tray.filter((s) => !place(s));
    for (let guard = 0; guard < 12; guard++) {
      const can = run.offers.filter((o) => !o.sold && run.offerPrice(o) <= run.money && (run.parts.length < 17 || run.parts.some((p) => p.id === o.id && p.level < 3)));
      const o = can.sort((a, b) => part(b.id).price - part(a.id).price)[this.rand() < 0.65 ? 0 : can.length - 1];
      if (o) { place(run.buy(o)); continue; }
      if (run.money >= run.reroll + 5 && run.restock()) continue;
      break;
    }
  }
}
export interface RoundLog { round: number; score: number; goal: number; won: boolean; ballSecs: number; parts: number; money: number; by: Record<string, number>; }
/** Plays a run with no goal to stop it, and returns what each round scored. */
export function measure(table: string, seed: number, skill: number, rounds: number, real = false): RoundLog[] {
  const run = new Run(table, seed), bot = new Bot(run, skill, seed + 5), out: RoundLog[] = [];
  const goalOf = Object.getOwnPropertyDescriptor(Run.prototype, "goal")!.get!;
  if (!real) Object.defineProperty(run, "goal", { get: () => Infinity });
  while (out.length < rounds) {
    if (run.phase === "sticker") { run.stick(run.picks[0]!); continue; }
    bot.shop(); run.startRound();
    let t = 0;
    while (run.phase === "play" && t < 420) { bot.play(1 / 60); run.advance(1 / 60); run.events.length = 0; t += 1 / 60; }
    const by: Record<string, number> = {};
    for (const p of run.parts) by[p.id] = (by[p.id] ?? 0) + p.earned;
    const goal = goalOf.call(run) as number, won = real ? run.phase === "won" : run.score >= goal;
    out.push({ round: run.round, score: run.score, goal, won, ballSecs: t / run.balls, parts: run.parts.length, money: run.money, by });
    if (!real) { run.phase = "won"; run.money += 4 + (run.boss ? 4 : 0) + 1; } else if (!won) break;
    run.proceed();
  }
  return out;
}
void STICKERS; void T;

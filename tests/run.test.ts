import { describe, expect, it } from "vitest";
import { Bot, measure } from "../src/game/bot.ts";
import { PARTS, part, STICKERS } from "../src/game/content.ts";
import { GOALS, goalFor, ROUNDS, Run } from "../src/game/run.ts";
import type { Placed } from "../src/game/run.ts";
import * as T from "../src/sim/table.ts";

const spare = (id: string, level = 1) => ({ id, level, grown: 0, paid: 0 });
const put = (r: Run, id: string, x: number, y: number, level = 1): Placed => { const at = r.snap(id, x, y, 0); expect(at, id).not.toBeNull(); return r.put(spare(id, level), at!.x, at!.y); };
/** A run in play with the ball parked, so that only the hits a test makes are scored. */
const parked = (table = "street"): Run => { const r = new Run(table, 5); r.round = 10; r.bosses = ["cat", "ants", "jam", "vacuum"]; return r; };
const go = (r: Run): void => { r.startRound(); r.launched = true; };

describe("building", () => {
  it("raises a part's level with a copy, up to level 3", () => {
    const r = new Run("street", 1), p = put(r, "soda", 5, 12);
    expect(r.raise(p, spare("soda"))).toBe(true); expect(r.raise(p, spare("soda"))).toBe(true); expect(p.level).toBe(3);
    expect(r.raise(p, spare("soda"))).toBe(false);
  });
  it("keeps parts apart, off Big Boi and inside the table", () => {
    const r = new Run("street", 2), bot = new Bot(r, 1, 3); r.money = 400;
    for (let i = 0; i < 6; i++) { bot.shop(); r.restock(); }
    expect(r.parts.length).toBeGreaterThan(8);
    for (const p of r.parts) { expect(r.fits(p.id, p.x, p.y, p.rot, p.uid), p.id).toBe(true); expect(Math.hypot(p.x - T.BOI.x, p.y - T.BOI.y)).toBeGreaterThan(T.BOI.r); }
  });
  it("sells for half the price, and never lets money go below zero in the shop", () => {
    const r = new Run("street", 3); expect(r.sellPrice(spare("octo"))).toBe(4); expect(r.sellPrice(spare("soda", 3))).toBe(4);
    r.money = 1; for (const o of r.offers) r.buy(o); expect(r.money).toBeGreaterThanOrEqual(0);
  });
  it("offers four different parts", () => { for (let s = 1; s < 60; s++) { const r = new Run("street", s); expect(new Set(r.offers.map((o) => o.id)).size).toBe(4); } });
});

describe("scoring does what the cards say", () => {
  const hit = (r: Run, p: Placed): number => { const a = r.score; r.hit(p, 30, null); return r.score - a; };
  it("soda climbs by its step and stops at its cap", () => { const r = parked(), p = put(r, "soda", 5, 12); go(r); expect(hit(r, p)).toBe(100); expect(hit(r, p)).toBe(110); for (let i = 0; i < 40; i++) hit(r, p); expect(hit(r, p)).toBe(300); });
  it("milk counts Drink parts", () => { const r = parked(), p = put(r, "milk", 5, 12); put(r, "tea", 26, 12); go(r); expect(hit(r, p)).toBe(120); });
  it("boba pays on the eighth pearl", () => { const r = parked(), p = put(r, "boba", 5, 12); go(r); for (let i = 0; i < 7; i++) expect(hit(r, p)).toBe(0); expect(hit(r, p)).toBe(2000); });
  it("steamer triples the next different part", () => { const r = parked(), a = put(r, "steamer", 5, 12), b = put(r, "mushroom", 26, 12); go(r); hit(r, a); expect(hit(r, a)).toBe(80); expect(hit(r, b)).toBe(390); expect(hit(r, b)).toBe(130); });
  it("camera copies the last other part", () => { const r = parked(), a = put(r, "camera", 5, 12), b = put(r, "mushroom", 26, 12); go(r); hit(r, b); expect(hit(r, a)).toBe(130); expect(hit(r, a)).toBe(130); });
  it("lamp adds half inside its circle", () => { const r = parked(), a = put(r, "mushroom", 5, 12); put(r, "lamp", 9.5, 12); go(r); expect(hit(r, a)).toBe(195); });
  it("cake needs seven different parts, then triples", () => {
    const r = parked(); r.money = 0; const spots: [string, number, number][] = [["cake", 4, 11], ["soda", 26, 11], ["milk", 4, 17], ["tea", 26, 17], ["jack", 4, 23], ["piggy", 26, 23], ["mushroom", 15.5, 23]];
    const ps = spots.map(([id, x, y]) => put(r, id, x, y)); go(r); for (const p of ps.slice(0, 6)) hit(r, p); expect(r.party).toBe(0); hit(r, ps[6]!); expect(r.party).toBe(15); expect(hit(r, ps[6]!)).toBe(390);
  });
  it("cat stops the best part from paying", () => { const r = parked(); r.round = 3; const p = put(r, "mushroom", 5, 12); p.earned = 50; r.startRound(); r.launched = true; expect(hit(r, p)).toBe(0); });
  it("the lights-out boss halves Mult bonuses", () => { const r = parked(); r.round = 3; r.bosses[0] = "dark"; const p = put(r, "noodle", 5, 12); go(r); hit(r, p); expect(r.mult).toBeCloseTo(1.05); });
  it("each sticker can be used without breaking a round", () => { for (const s of STICKERS) { const r = parked(); r.stickers = [s.id]; const p = put(r, "mushroom", 5, 12); go(r); expect(hit(r, p), s.id).toBeGreaterThan(0); expect(r.balls).toBe(s.id === "spare" ? 4 : 3); } });
});

describe("a run", () => {
  it("has a goal for every round, each above the last", () => { expect(GOALS.length).toBe(ROUNDS); for (let i = 1; i < 20; i++) expect(goalFor(i + 1)).toBeGreaterThan(goalFor(i)); });
  it("saves and loads in the shop, and plays on the same way", () => {
    const a = new Run("night", 77), bot = new Bot(a, 0.8, 2); a.money = 30; bot.shop(); const b = Run.load(a.save())!;
    expect(b.save()).toBe(a.save()); expect(b.parts.length).toBe(a.parts.length); expect(Run.load("{broken")).toBeNull(); expect(Run.load("{}")).toBeNull();
    const play = (r: Run): number => { const p = new Bot(r, 0.8, 9); r.startRound(); for (let i = 0; i < 1200 && r.phase === "play"; i++) { p.play(1 / 60); r.advance(1 / 60); } return r.score; };
    expect(play(a)).toBe(play(b));
  });
  it("gives a sticker after a boss, and ends after three lost balls", () => {
    const r = new Run("street", 4); r.round = 3; r.startRound(); r.score = 1e9; r.advance(1 / 60); expect(r.phase).toBe("won"); r.proceed(); expect(r.phase).toBe("sticker"); expect(r.picks.length).toBe(3); r.stick(r.picks[0]!); expect([r.phase, r.round]).toEqual(["shop", 4]);
    r.startRound(); for (let i = 0; i < 3; i++) { r.launch(0.5); r.sinceLaunch = 99; r.sim.balls[0]!.inLane = false; r.sim.balls[0]!.y = 60; r.advance(1 / 60); } expect(r.phase).toBe("lost");
  });
  it("a test ball changes nothing that lasts", () => {
    const r = new Run("street", 6), p = put(r, "plant", 5, 12); put(r, "piggy", 26, 12); const m = r.money; r.startTest(); for (let i = 0; i < 20; i++) for (const q of r.parts) r.hit(q, 30, null); r.stopTest();
    expect([r.money, p.grown, r.totalScore, r.phase]).toEqual([m, 0, 0, "shop"]);
  });
});

describe("the ball", () => {
  it("never leaves the table or gets stuck, with every part in turn on every table", () => {
    PARTS.forEach((d, i) => {
      const r = new Run(["street", "night", "circus"][i % 3], 100 + i), bot = new Bot(r, 0.8, i + 1); r.round = 12 - (i % 3);
      for (const [x, y] of [[4, 11], [26, 12], [6, 20], [24, 21]] as const) { const at = r.snap(d.id, x, y, i % (part(d.id).turns ?? 1)); if (at) r.put(spare(d.id), at.x, at.y, i % (part(d.id).turns ?? 1)); }
      Object.defineProperty(r, "goal", { get: () => Infinity }); r.startRound(); let t = 0;
      while (r.phase === "play" && t < 45) { bot.play(1 / 60); r.advance(1 / 60); r.events.length = 0; t += 1 / 60; for (const b of r.sim.balls) { expect(Number.isFinite(b.x + b.y), d.id).toBe(true); expect(b.x > -1 && b.x < T.W + 1 && b.y > -1 && b.y < 46, `${d.id} at ${b.x.toFixed(1)}, ${b.y.toFixed(1)}`).toBe(true); expect(b.still, d.id).toBeLessThan(7); } }
    });
  }, 60000);
  it("a launch reaches the playfield from the softest pull to the hardest", () => { for (let k = 0; k <= 10; k++) { const r = new Run("street", 9 + k); r.startRound(); r.launch(k / 10); let into = false; for (let i = 0; i < 300; i++) { r.advance(1 / 60); if (r.sim.balls.some((b) => !b.inLane && b.x < T.LANE_X - 1)) into = true; } expect(into, `pull ${k / 10}`).toBe(true); } });
  it("the same seed plays the same game", () => { const a = measure("street", 5, 0.8, 3), b = measure("street", 5, 0.8, 3); expect(a).toEqual(b); }, 60000);
});

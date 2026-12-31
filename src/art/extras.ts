/** Stickers, bosses, the steel ball and the small pieces of the screen. */
import * as A from "./parts-a.ts";
import * as B from "./parts-b.ts";
import { arc, arcPts, C, INK, join, line, oval, poly, rect, rnd, round, smooth } from "./ink.ts";
import type { P, Pen, Shape } from "./ink.ts";
import { BOI, pupils } from "./boi.ts";
import { KIND } from "./skirt.ts";

// ---------- the ball ----------
export function steelBall(p: Pen, r: number): void {
  p.draw(oval(0, 0, r), { fill: "#dfe7ec", sh: r * 0.5, shade: "rgba(74,72,120,.55)", w: r * 0.24 });
  p.fill(oval(r * 0.25, r * 0.5, r * 0.42, r * 0.16), "rgba(255,255,255,.55)").fill(oval(-r * 0.32, -r * 0.36, r * 0.3, r * 0.22), "#fff");
}

// ---------- stickers ----------
const mini = (p: Pen, f: A.Draw, k: number, y = 26, step = 0): void => { p.at(0, y, () => f(p, { lit: false, step }), 0, k); };
const PIC: Record<string, (p: Pen) => void> = {
  drink: (p) => mini(p, A.soda, 0.62), snack: (p) => mini(p, A.noodle, 0.62), toy: (p) => mini(p, B.jack, 0.5, 30, 1), garden: (p) => mini(p, B.plant, 0.6, 28, 1),
  rainbow: (p) => { (["drink", "snack", "toy", "garden"] as const).forEach((k, i) => p.draw(poly([[0, 0], ...arcPts(0, 0, 31, 31, (i * Math.PI) / 2, ((i + 1) * Math.PI) / 2)]), { fill: KIND[k].main, w: 2.4 })); p.star(0, 0, 14, C.white, 2.2); },
  early: (p) => { p.ink(line([-26, 20], [26, 20]), 5).ink(line([-26, 20], [26, 20]), 2.4, C.wood); B.bluebird(p, 0, 6, 1.75); p.ink(smooth([[27, 2], [33, 8], [27, 14], [34, 20]], false), 5).ink(smooth([[27, 2], [33, 8], [27, 14], [34, 20]], false), 2.6, C.pink); },
  tenth: (p) => { p.at(0, 0, () => { p.draw(rect(-32, -21, 64, 42, 5), { fill: C.cream, sh: 4, w: 2.4 }).draw(rect(-32, -21, 64, 10, 3), { fill: C.red, w: 1.8 }); for (let i = 0; i < 10; i++) p.draw(oval(-24 + (i % 5) * 12, -2 + Math.floor(i / 5) * 13, 4.6), { fill: i < 9 ? C.white : C.yellow, w: 1.5 }); for (let i = 0; i < 9; i++) p.star(-24 + (i % 5) * 12, -2 + Math.floor(i / 5) * 13, 4, C.red, 0); }, -0.12); },
  spare: (p) => { p.at(-5, 4, () => steelBall(p, 24)); p.draw(oval(20, -17, 14), { fill: C.red, w: 2.4 }).text("+1", 20, -16, 14, C.white); },
  head: (p) => { p.at(0, 8, () => { p.draw(poly([[-9, 14], [9, 14], [0, 32]]), { fill: C.orange, w: 2 }).draw(poly([[-12, 2], [-24, 18], [-10, 16]]), { fill: C.red, w: 2.2 }).draw(poly([[12, 2], [24, 18], [10, 16]]), { fill: C.red, w: 2.2 }).draw(smooth([[0, -40], [14, -18], [12, 15], [-12, 15], [-14, -18]]), { fill: C.white, sh: 5, w: 2.6 }).draw(smooth([[0, -40], [10, -25], [0, -21], [-10, -25]]), { fill: C.red, w: 1.8 }).draw(oval(0, -7, 7), { fill: C.sky, w: 2 }); }, 0.4); },
  crowd: (p) => { p.mochi(-17, 0, 1.25, { hat: C.red }).mochi(17, 0, 1.25, { hat: C.blue }).mochi(0, 20, 1.6, { ears: true }).mochi(-21, 22, 1.15, { hat: C.green }).mochi(21, 22, 1.15, { hat: C.yellow }); },
  long: (p) => { p.at(-22, 14, () => { flipperShape(p, 52, 11, 7, -0.62); }); p.ink(line([-14, 24], [30, 24]), 3, C.red).ink(poly([[22, 18], [30, 24], [22, 30]], false), 3, C.red); },
  day: (p) => { p.draw(oval(0, 0, 30), { fill: C.navy, w: 2.4 }).draw(smooth([[4, -21], [-14, -14], [-18, 4], [-6, 19], [12, 19], [-2, 10], [-6, -6]]), { fill: C.butter, w: 2 }); for (const [x, y] of [[14, -10], [20, 6], [8, 2]] as const) p.star(x, y, 4.5, C.butter, 1.2); },
  savings: (p) => { p.at(0, 0, () => { p.draw(rect(-22, -28, 44, 56, 4), { fill: C.pine, sh: 5, hi: 3, w: 2.6 }).ink(line([-14, -28], [-14, 28]), 2); p.draw(oval(4, 0, 13), { fill: C.gold, hi: 3, w: 2.2 }).text("$", 4, 1.5, 17, C.brown); }, 0.12); },
  coupon: (p) => { p.at(0, 0, () => { p.draw(round([[-34, -17], [34, -17], [30, 0], [34, 17], [-34, 17], [-30, 0]], 3), { fill: C.yellow, sh: 4, w: 2.6 }); for (let i = 0; i < 6; i++) p.ink(line([12, -14 + i * 5.4], [12, -11.5 + i * 5.4]), 1.8); p.text("-$1", -10, 1.5, 18, C.red); }, -0.2); },
  twin: (p) => { p.at(-13, 7, () => steelBall(p, 17)); p.at(14, -7, () => steelBall(p, 17)); for (const [x, y] of [[-32, 25], [-22, 30], [-4, 24]] as const) p.ink(line([x, y], [x - 5, y + 7]), 2.6, C.orange); },
  belly: (p) => { p.at(0, 28, () => { BOI["street"]!(p, { hit: true, blink: false }); }, 0, 0.52); },
};
export function stickerArt(p: Pen, id: string, back = "#ffd9c2"): void {
  p.fill(oval(3, 4, 46), "rgba(60,20,50,.28)").draw(oval(0, 0, 46), { fill: C.white, w: 2.2 }).draw(oval(0, 0, 40), { fill: back, w: 1.6 });
  p.within(oval(0, 0, 40), () => PIC[id]!(p));
}

export function flipperShape(p: Pen, len: number, r0: number, r1: number, a: number): void {
  p.at(0, 0, () => {
    const s = (g: number): Shape => join(arcPts(0, 0, r0 + g, r0 + g, Math.PI / 2, Math.PI * 1.5), arcPts(len, 0, r1 + g, r1 + g, -Math.PI / 2, Math.PI / 2));
    p.draw(s(3), { fill: C.red, w: 2.6 }).draw(s(-1.2), { fill: C.white, sh: 3, w: 1.6 }).draw(oval(0, 0, r0 * 0.45), { fill: C.yellow, w: 1.6 });
  }, a);
}

// ---------- bosses ----------
export function sleepingCat(p: Pen): void {
  p.ink(smooth([[30, 2], [46, 0], [46, -14], [36, -14]], false), 13).ink(smooth([[30, 2], [46, 0], [46, -14], [36, -14]], false), 8, "#6d6a7c");
  p.draw(smooth([[-38, 4], [-38, -16], [-20, -30], [10, -32], [34, -18], [38, 4], [0, 10]]), { fill: "#6d6a7c", sh: 9, hi: 4, w: 2.8 });
  for (const x of [4, 14, 24]) p.ink(smooth([[x, -31], [x + 4, -24], [x + 1, -17]], false), 3.4, "#4a4658");
  for (const s of [-1, 1]) p.draw(poly([[-20 + s * 8, -30], [-20 + s * 18, -43], [-20 + s * 19, -24]]), { fill: "#6d6a7c", w: 2.5 });
  p.draw(smooth([[-42, -10], [-40, -25], [-20, -34], [0, -25], [2, -10], [-20, 1]]), { fill: "#7d7a8c", hi: 3, w: 2.6 }).ink(arc(-30, -14, 5, 3, 0.1, 3), 2.4).ink(arc(-10, -14, 5, 3, 0.1, 3), 2.4).draw(poly([[-23, -10], [-17, -10], [-20, -6.5]]), { fill: C.pink, w: 1.3 });
  p.draw(oval(-26, 5, 9, 5), { fill: C.white, w: 2 }).draw(oval(-8, 6, 9, 5), { fill: C.white, w: 2 });
}
export function ant(p: Pen, coin = true): void {
  for (const x of [-5, 1, 7]) p.ink(poly([[x, 0], [x - 2, 5], [x - 4, 8]], false), 1.8).ink(poly([[x, 0], [x + 3, 5], [x + 2, 8]], false), 1.8);
  p.draw(oval(-9, -1, 7, 5.5), { fill: "#8d3f35", hi: 1.5, w: 1.9 }).draw(oval(1, -1, 5, 4), { fill: "#8d3f35", w: 1.8 }).draw(oval(10, -3, 5.5, 5), { fill: "#8d3f35", w: 1.9 }).fill(oval(12, -4, 1.4), C.white).ink(poly([[12, -8], [15, -13], [19, -13]], false), 1.6);
  if (coin) p.draw(oval(0, -13, 8, 7), { fill: C.gold, hi: 2, w: 1.9 }).text("$", 0, -12, 9, C.brown);
}
export function vacuum(p: Pen): void {
  p.ink(smooth([[-50, -40], [-20, -66], [20, -50], [16, -18]], false), 17).ink(smooth([[-50, -40], [-20, -66], [20, -50], [16, -18]], false), 11, C.steel);
  const s = smooth([[-50, -40], [-20, -66], [20, -50], [16, -18]], false).pts; for (let i = 2; i < s.length; i += 2) p.ink(arc(s[i]![0], s[i]![1], 5, 5, 0.4, 2.2), 1.5);
  p.draw(poly([[0, -26], [32, -26], [44, 16], [-14, 16]]), { fill: C.red, sh: 8, hi: 4, w: 3 }).draw(rect(-20, 14, 70, 14, 5), { fill: C.dark, w: 2.8 });
  p.draw(oval(8, -8, 6), { fill: C.white, w: 2 }).draw(oval(25, -8, 6), { fill: C.white, w: 2 }).fill(oval(6, -7, 2.6), INK).fill(oval(23, -7, 2.6), INK).ink(poly([[1, -17], [13, -13]], false), 3).ink(poly([[32, -17], [20, -13]], false), 3);
}
const BOSS: Record<string, (p: Pen) => void> = {
  cat: (p) => { p.at(0, 18, () => sleepingCat(p), 0, 0.95); p.text("z", 22, -28, 20, C.navy, { rot: 0.2 }).text("Z", 36, -40, 26, C.navy, { rot: 0.2 }); },
  ants: (p) => { p.at(-22, -8, () => ant(p), -0.1, 1.15); p.at(22, -14, () => ant(p), 0.1, 1.15); p.at(-2, 26, () => ant(p), 0, 1.35); },
  rain: (p) => { p.draw(join(arcPts(0, 4, 42, 38, Math.PI, Math.PI * 2), Array.from({ length: 9 }, (_, i): P => [42 - i * 10.5, i % 2 ? -4 : 4])), { fill: C.yellow, sh: 9, hi: 4, w: 2.8 }).ink(smooth([[0, 2], [0, 28], [6, 36], [14, 30]], false), 7).ink(smooth([[0, 2], [0, 28], [6, 36], [14, 30]], false), 3.4, C.brown); for (const [x, y] of [[-38, 22], [-20, 32], [30, 18], [40, 34], [-32, -36], [38, -34]] as const) p.draw(smooth([[x, y - 9], [x + 5, y], [x, y + 5], [x - 5, y]]), { fill: C.sky, hi: 1.5, w: 1.8 }); },
  swap: (p) => { for (const [a, b, c] of [[-26, 26, C.red], [26, -26, C.blue]] as const) p.ink(smooth([[a, 34], [a * 0.8, 8], [b * 0.8, -6], [b, -20]], false), 11).ink(smooth([[a, 34], [a * 0.8, 8], [b * 0.8, -6], [b, -20]], false), 6, c); p.draw(oval(-26, -26, 15), { fill: C.blue, hi: 3, w: 2.8 }).draw(oval(26, -26, 15), { fill: C.red, hi: 3, w: 2.8 }).text("L", -26, -25, 17, C.white).text("R", 26, -25, 17, C.white); },
  dark: (p) => { p.draw(smooth([[-13, 14], [-28, -8], [-22, -34], [0, -44], [22, -34], [28, -8], [13, 14]]), { fill: "#9fa7c4", sh: 8, hi: 5, w: 2.8 }).ink(poly([[-8, 12], [-10, -10], [-3, -2], [2, -14], [7, -2], [10, -10], [8, 12]], false), 2.6).ink(poly([[14, -40], [6, -28], [16, -20], [8, -10]], false), 2.4); p.draw(rect(-14, 13, 28, 20, 3), { fill: C.steel, sh: 5, w: 2.6 }).ink(line([-13, 20], [13, 18]), 1.8).ink(line([-13, 27], [13, 25]), 1.8); p.at(0, 2, () => p.fill(oval(-9, 0, 2.4), INK).fill(oval(9, 0, 2.4), INK)); },
  jam: (p) => { p.draw(smooth([[-46, 34], [-30, 22], [0, 26], [34, 20], [48, 34], [20, 42], [-24, 42]]), { fill: C.rose, hi: 3, w: 2.4 }).draw(rect(-26, -22, 52, 52, 9), { fill: "#c23a5c", sh: 9, hi: 6, w: 2.8 }).draw(rect(-30, -38, 60, 18, 4), { fill: C.white, w: 2.6 }); p.within(rect(-30, -38, 60, 18, 4), () => { for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) if ((i + k) % 2) p.fill(rect(-30 + i * 10, -38 + k * 9, 10, 9), C.red); }); p.draw(rect(-19, -8, 38, 24, 3), { fill: C.cream, w: 2 }).text("JAM", 0, 5, 14, C.red); },
  vacuum: (p) => p.at(4, 14, () => vacuum(p), 0, 0.92),
};
export const bossArt = (p: Pen, id: string): void => BOSS[id]!(p);
export function boiFace(p: Pen, table: string): void { BOI[table]!(p, { hit: false, blink: false }); pupils(p, table, 0, 0.3); }

// ---------- pieces of the screen ----------
/** A chunky arcade button. The words are drawn by the screen. */
export function button(p: Pen, w: number, h: number, color: string, dark: string, down: boolean): void {
  const lip = down ? 3 : 9;
  p.fill(rect(4, 14, w, h - 2, 16), "rgba(60,20,50,.28)").draw(rect(0, 9, w, h - 9, 15), { fill: dark, w: 3.2 }).draw(rect(0, 9 - lip, w, h - 11, 15), { fill: color, hi: 4, w: 3 });
  p.ink(line([16, 18 - lip], [w * 0.4, 18 - lip]), 4, "rgba(255,255,255,.55)");
}
/** A paper card with a pin. */
export function card(p: Pen, w: number, h: number, color: string, o: { pin?: string; tilt?: number } = {}): void {
  p.fill(rect(4, 6, w, h, 8), "rgba(60,20,50,.25)").draw(rect(0, 0, w, h, 8), { fill: color, w: 2.6 });
  if (o.pin) p.draw(oval(w - 16, 13, 6.5), { fill: o.pin, hi: 2, w: 2 });
}
export function tag(p: Pen, w: number, color: string): void { p.draw(round([[0, 15], [12, 0], [w, 0], [w, 30], [12, 30]], 4), { fill: color, hi: 2.5, w: 2.4 }).draw(oval(12, 15, 3.4), { fill: C.white, w: 1.6 }); }
/** The wooden board on the left. */
export function board(p: Pen, w: number, h: number, wood: string, dark: string): void {
  p.fill(rect(10, 12, w, h, 14), "rgba(60,20,50,.25)");
  for (const x of [w * 0.2, w * 0.8]) p.ink(line([x, 4], [x, -40]), 7).ink(line([x, 4], [x, -40]), 3.4, C.wood);
  p.draw(rect(0, 0, w, h, 14), { fill: dark, w: 3.4 }).draw(rect(9, 9, w - 18, h - 18, 8), { fill: wood, w: 2.4 });
  const r = rnd(9);
  p.within(rect(9, 9, w - 18, h - 18, 8), () => { for (let i = 0; i < h / 9; i++) p.fill(oval(12 + r() * (w - 24), 12 + r() * (h - 24), 2 + r() * 2.5), i % 2 ? "rgba(90,40,30,.2)" : "rgba(255,240,210,.3)"); });
  for (const [x, y] of [[4.5, 4.5], [w - 4.5, 4.5], [4.5, h - 4.5], [w - 4.5, h - 4.5]] as const) p.draw(oval(x, y, 4), { fill: C.gold, w: 1.5 });
}
/** The shop on the right: a market stall with a striped awning and shelves. */
export function stall(p: Pen, w: number, h: number, shelves: number[], a: string, b: string, flat = false): void {
  p.fill(rect(10, 20, w, h - 10, 12), "rgba(60,20,50,.25)");
  p.draw(rect(6, 26, w - 12, h - 26, 6), { fill: C.brown, w: 3.4 }).draw(rect(18, 40, w - 36, h - 58, 3), { fill: "#f3d3a0", w: 2.4 });
  p.within(rect(18, 40, w - 36, h - 58, 3), () => { for (let i = 0; i < w / 34; i++) p.ink(line([18 + i * 34, 40], [18 + i * 34, h]), 1.4, "rgba(156,98,60,.35)"); });
  for (const y of shelves) p.fill(rect(18, y + 8, w - 36, 8), "rgba(90,40,30,.22)").draw(rect(12, y, w - 24, 11, 2), { fill: C.wood, hi: 2.5, w: 2.4 });
  if (!flat) p.awning(6, 2, w - 12, 62, 11, a, b, { flare: 10 });
  p.vine([[14, 62], [8, 130], [18, 190], [10, 260]], 3).vine([[w - 14, 62], [w - 8, 110], [w - 16, 170]], 6);
}
export function shutter(p: Pen, w: number, h: number, color: string): void {
  p.draw(rect(0, 0, w, h, 3), { fill: color, w: 2.6 }); for (let y = 12; y < h; y += 14) p.ink(line([3, y], [w - 3, y]), 1.6, "rgba(58,34,40,.35)");
}
export function plungerKnob(p: Pen): void {
  p.draw(rect(-5, -46, 10, 50, 2), { fill: C.steel, sh: 3, w: 2.4 });
  for (let i = 0; i < 5; i++) p.ink(line([-9, -40 + i * 7], [9, -44 + i * 7]), 3.6).ink(line([-9, -40 + i * 7], [9, -44 + i * 7]), 1.6, C.white);
  p.draw(oval(0, 8, 17, 13), { fill: C.red, sh: 5, hi: 4, w: 2.8 });
}

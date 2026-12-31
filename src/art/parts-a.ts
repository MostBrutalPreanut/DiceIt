/** Drink and snack parts. Each one is drawn standing on its skirt: (0, 0) is the middle of the skirt's top. */
import { arc, arcPts, band, C, INK, join, line, oval, Pen, poly, rect, rnd, round, smooth, wall } from "./ink.ts";
import type { P } from "./ink.ts";

export type Draw = (p: Pen, o: Look) => void;
export interface Look {
  /** The part was just hit: windows and lamps are on. */
  lit: boolean;
  /** A picture that changes with the part's state: pearls in the tower, a jack that is out, candles lit. */
  step: number;
}
export const glass = (o: Look): string => (o.lit ? "#ffe27a" : C.glass);

export const soda: Draw = (p, o) => {
  p.pot(-29, 11, 0.8, "bush").draw(wall(0, -66, 9, 27), { fill: C.red, sh: 9, hi: 5 });
  p.draw(band(0, -58, -39, 27), { fill: C.white, w: 1.6 });
  p.draw(oval(0, -66, 27, 9.5), { fill: C.steel, sh: 5 }).draw(oval(0, -66, 21, 7), { fill: "#e6edef", w: 1.6 });
  p.draw(oval(2, -65, 7, 3), { fill: "#8b7f8c", w: 1.3 }).draw(oval(-7, -67, 6, 2.6), { fill: C.steel, w: 1.4 });
  p.draw(poly([[7, -69], [15, -98], [31, -103], [32, -97], [20, -93], [13, -67]]), { fill: C.white, sh: 2, w: 1.9 }).draw(poly([[15, -98], [21, -100], [23, -94], [20, -93], [14, -94]]), { fill: C.red, w: 1 });
  p.text("POP!", -1, -39, 15, C.red, { rot: -0.05 });
  p.window(-20, -24, 12, 12, { fill: glass(o) }).door(3, -13, 13, 28, C.navy);
  p.awning(-1, -23, 23, 10, 5, C.white, C.yellow, { bow: 2 });
  p.ivy(-23, -29, 5, 7, 2).mochi(-10, 18, 0.75);
};

export const milk: Draw = (p, o) => {
  // the carton: two walls and a gable
  p.draw(poly([[-27, -48], [6, -42], [6, 17], [-27, 8]]), { fill: C.white, sh: 4, shade: "rgba(90,120,190,.2)" });
  p.draw(poly([[6, -42], [28, -50], [28, 6], [6, 17]]), { fill: "#bcdcf2", w: 2.2 });
  p.draw(poly([[-27, -48], [-19, -72], [13, -68], [6, -42]]), { fill: C.blue, hi: 3 }).draw(poly([[6, -42], [13, -68], [28, -50]]), { fill: "#2f6bab", w: 2 });
  p.draw(poly([[-19, -72], [13, -68], [13, -80], [-19, -84]]), { fill: C.sky, hi: 2 }).ink(line([-14, -77], [9, -74]), 1);
  p.draw(smooth([[-27, -16], [-20, -24], [-12, -15], [-4, -22], [6, -13], [6, 17], [-10, 13], [-27, 8]]), { fill: C.sky, w: 1.5 });
  p.text("MILK", -10, -37, 13, C.blue, { rot: 0.17 });
  p.counter(-23, -13, 22, 13, [C.white, C.pink, C.yellow], { top: C.wood, seed: 3 }).awning(-25, -23, 27, 8, 5, C.white, C.blue, { flare: 2 });
  p.window(12, -31, 10, 13, { fill: glass(o) }).door(11, -11, 11, 21, C.coral);
  p.ivy(24, -50, 6, 7, 4).ivy(-26, 4, 4, 5, 8);
  p.mochi(-15, 19, 0.75, { ears: true }).pot(27, 13, 0.75, "flower", C.blue);
};

export const tea: Draw = (p, o) => {
  p.ink(arc(-28, -28, 15, 17, 1.2, 5.1), 11).ink(arc(-28, -28, 15, 17, 1.2, 5.1), 6.5, C.teal);
  p.draw(smooth([[22, -10], [36, -20], [40, -42], [50, -48], [47, -36], [44, -16], [27, 4]]), { fill: C.teal, sh: 5, hi: 2 });
  p.draw(smooth([[-31, -20], [-24, -45], [0, -52], [24, -45], [31, -20], [25, 5], [0, 13], [-25, 5]]), { fill: C.teal, sh: 10, hi: 5 });
  p.within(smooth([[-31, -20], [-24, -45], [0, -52], [24, -45], [31, -20], [25, 5], [0, 13], [-25, 5]]), () => {
    p.draw(band(0, -10, -4, 32, 0.3), { fill: C.cream, w: 1.3 });
    for (let i = -2; i <= 2; i++) p.fill(oval(i * 12, -34 + Math.abs(i) * -1.2, 2.6), C.cream);
  });
  p.draw(oval(0, -50, 19, 6), { fill: C.cream, w: 2 }).draw(join(arcPts(0, -51, 17, 12, Math.PI, Math.PI * 2)), { fill: C.teal, sh: 5, hi: 3 }).draw(oval(0, -66, 4.5), { fill: C.coral, hi: 1.5, w: 1.8 });
  p.door(-8, -19, 16, 29, C.brown, { arch: true }).window(-24, -20, 10, 11, { fill: glass(o) }).window(14, -20, 10, 11, { fill: glass(o) });
  p.draw(rect(-15, -31, 30, 10, 3), { fill: C.cream, w: 1.7 }).text("TEA", 0, -25.5, 8.5, C.dark);
  p.lantern(-13, -10, C.red, 0.7).lantern(13, -10, C.red, 0.7).ivy(-20, 5, 5, 6, 3).pot(20, 14, 0.75, "flower", C.yellow);
};

export const boba: Draw = (p, o) => {
  const cup = join(arcPts(0, -72, 27, 6, Math.PI, 0).map(([x, y]): P => [x, -144 - y]), arcPts(0, 8, 21, 7.5, 0, Math.PI));
  p.fill(cup, "#f6e4cd");
  p.within(cup, () => {
    p.fill(rect(-40, -62, 80, 100), "#e8b98a").fill(rect(-40, -62, 80, 8), "#f7dcb8");
    for (let i = 0; i < o.step; i++) {
      const row = Math.floor(i / 4);
      p.draw(oval(-15 + (i % 4) * 10 + (row % 2) * 2, 4 - row * 9 + Math.abs(1.5 - (i % 4)) * -1.4, 4.8), { fill: "#4a2530", hi: 1.4, w: 1 });
    }
  });
  p.draw(cup, { sh: 8, hi: 5 });
  p.draw(rect(-19, -50, 38, 17, 8), { fill: C.pink, w: 1.8 }).text("BOBA", 0, -41.5, 11, C.white, { outline: C.dark, ow: 3 });
  p.draw(poly([[3, -78], [8, -112], [17, -111], [11, -76]]), { fill: C.pink, sh: 3, w: 2 });
  p.draw(join(arcPts(0, -76, 29, 8, 0, Math.PI), arcPts(0, -80, 29, 19, Math.PI, Math.PI * 2)), { fill: "rgba(220,244,248,.9)", hi: 4, sh: 6 }).draw(band(0, -79, -73, 30, 0.28), { fill: C.white, w: 1.8 });
  p.ink(line([5, -80], [7, -96]), 1.2).window(-17, -25, 11, 11, { fill: glass(o), sill: C.wood }).door(3, -16, 12, 26, C.lilac).awning(0, -24, 19, 7, 4, C.white, C.pink, { flare: 2 });
  p.ivy(20, -30, 6, 6, 7).mochi(-14, 17, 0.75, { color: "#ffd9e2" });
};

export const noodle: Draw = (p, o) => {
  const cup = join(arcPts(0, -52, 32, 9, Math.PI, 0).map(([x, y]): P => [x, -104 - y]), arcPts(0, 6, 23, 8, 0, Math.PI));
  p.draw(cup, { fill: C.white, sh: 9, hi: 4 });
  p.within(cup, () => {
    p.draw(band(0, -47, -39, 33, 0.28), { fill: C.red, w: 1.4 }).draw(band(0, -4, 4, 26, 0.32), { fill: C.red, w: 1.4 });
    for (let i = -4; i <= 4; i++) p.ink(poly([[i * 8 - 3, -36 + 8 - Math.abs(i)], [i * 8 + 3, -36 + 8 - Math.abs(i)], [i * 8 + 3, -31 + 8 - Math.abs(i)]], false), 1.3, C.red);
  });
  p.draw(oval(0, -52, 32, 10), { fill: C.white, w: 2.2 }).draw(oval(0, -52, 27, 7.5), { fill: "#d98a3a", w: 1.5 });
  for (let i = 0; i < 6; i++) p.ink(arc(-15 + i * 6, -51, 6, 4, 3.3, 6.2), 3.4).ink(arc(-15 + i * 6, -51, 6, 4, 3.3, 6.2), 1.9, C.butter);
  p.draw(oval(-13, -55, 7, 4.5), { fill: C.white, w: 1.5 }).draw(oval(-13, -55, 3.4, 2.2), { fill: C.orange, w: 1 }).draw(oval(11, -55, 6.5, 4), { fill: C.white, w: 1.4 }).ink(arc(11, -55, 3, 2, 0, 5), 1.4, C.rose);
  p.at(6, -54, () => { p.draw(rect(-2, -44, 4, 46, 1), { fill: C.wood, w: 1.6 }); }, 0.5).at(0, -54, () => { p.draw(rect(-2, -44, 4, 46, 1), { fill: C.brown, w: 1.6 }); }, 0.34);
  p.counter(-18, -22, 21, 15, [C.red, C.yellow, C.green, C.white], { seed: 9 }).door(7, -17, 12, 27, C.pine, { arch: true });
  for (let i = 0; i < 4; i++) p.draw(poly([[-19 + i * 5.7, -24], [-13.6 + i * 5.7, -24], [-13.6 + i * 5.7, -15], [-19 + i * 5.7, -15]]), { fill: i % 2 ? C.white : C.red, w: 1.3 });
  p.lantern(24, -17, C.red, 0.85).mochi(-11, 17, 0.75, { hat: C.red }).pot(22, 14, 0.7, "bush", C.blue);
};

export const toaster: Draw = (p, o) => {
  for (const [x, up] of [[-13, 0], [7, 7]] as const) {
    const y = -58 - up - (o.lit ? 11 : 0);
    p.draw(smooth([[x - 11, y + 26], [x - 12, y], [x - 9, y - 9], [x, y - 7], [x + 9, y - 10], [x + 13, y], [x + 11, y + 26]]), { fill: "#e9b264", sh: 4 }).draw(smooth([[x - 8, y + 24], [x - 8, y], [x, y - 3], [x + 8, y - 1], [x + 8, y + 24]]), { fill: "#fbdc9c", w: 1.2 });
    p.window(x - 4, y + 4, 8, 8, { fill: glass(o), frame: C.brown });
  }
  p.draw(round([[-33, -42], [27, -42], [34, -34], [34, 10], [-33, 10]], 11), { fill: "#8ed0c6", sh: 9, hi: 5 }).draw(rect(-26, -43, 49, 7, 3), { fill: C.dark, w: 1.8 });
  p.draw(rect(-34, 5, 69, 8, 3), { fill: C.dark, w: 2 }).draw(rect(31, -27, 9, 6, 2), { fill: C.red, w: 1.9 });
  p.door(-10, -18, 15, 25, C.red).window(-27, -19, 12, 12, { fill: glass(o), sill: C.cream }).draw(oval(18, -8, 7.5), { fill: C.white, w: 1.9 }).ink(line([18, -8], [22, -12]), 2, C.red);
  p.awning(-13, -26, 21, 8, 5, C.white, C.red, { flare: 2 }).text("TOAST", 17, -26, 7, C.dark);
  p.vine([[-32, -38], [-31, -28], [-33, -16]], 5).mochi(-19, 18, 0.75).pot(26, 16, 0.7, "cactus");
};

export const steamer: Draw = (p, o) => {
  for (let k = 0; k < 3; k++) {
    const y = 6 - k * 20;
    p.draw(wall(0, y - 17, y, 30, 0.33), { fill: k % 2 ? "#e7bd74" : "#dba75c", sh: 9, hi: 4 });
    p.draw(band(0, y - 16, y - 12, 30.5, 0.33), { fill: C.brown, w: 1.3 });
    p.within(wall(0, y - 17, y, 30, 0.33), () => { for (let i = -6; i <= 6; i++) p.ink(line([i * 5, y - 14], [i * 5, y + 11]), 0.8, "rgba(107,64,48,.6)"); });
  }
  p.draw(oval(0, -51, 30, 10), { fill: "#e7bd74", w: 2.2 }).draw(oval(0, -51, 25, 7.6), { fill: "#fbe8c4", w: 1.4 });
  for (const [x, y, k] of [[-13, -56, 1], [13, -56, 1], [0, -52, 1.1], [0, -67, 1]] as const) {
    p.at(x, y, () => {
      p.draw(smooth([[-11, 2], [-11, -6], [-4, -13], [0, -16], [4, -13], [11, -6], [11, 2], [0, 5]]), { fill: C.white, sh: 4, shade: "rgba(150,90,130,.22)", w: 1.9 });
      for (const i of [-1, 0, 1]) p.ink(line([i * 1.5, -14], [i * 5, -7]), 1);
    }, 0, k);
  }
  p.door(-8, -16, 15, 27, C.red, { arch: true }).window(-25, -33, 11, 9, { fill: glass(o), frame: C.brown }).window(13, -33, 11, 9, { fill: glass(o), frame: C.brown }).window(13, -11, 11, 10, { fill: glass(o), frame: C.brown });
  p.awning(-12, -24, 23, 8, 5, C.green, C.white, { bow: 2, flare: 3 }).lantern(-20, -8, C.red, 0.9);
  p.mochi(17, 18, 0.75, { ears: true }).pot(-24, 14, 0.75);
};

export const octo: Draw = (p, o) => {
  p.draw(poly([[-29, -34], [29, -34], [29, 12], [-29, 12]]), { fill: "#e3a65b", sh: 6 }).draw(rect(-32, 7, 64, 8, 1), { fill: C.brown, w: 2 });
  p.counter(-23, -21, 46, 23, [C.brown, C.orange, C.red, C.cream], { seed: 12, top: C.wood });
  p.mochi(-6, 2, 1, { hat: C.navy }).draw(rect(-26, 2, 52, 6, 1), { fill: C.wood, w: 1.8 });
  for (let i = 0; i < 4; i++) p.draw(oval(6 + i * 5, 0, 2.8), { fill: C.brown, hi: 1, w: 1.2 });
  p.draw(poly([[-37, -28], [-27, -42], [27, -42], [37, -28]]), { fill: C.navy, sh: 5, hi: 2 });
  for (let i = -3; i <= 3; i++) p.ink(line([i * 8, -42], [i * 10.5, -28]), 1.1);
  for (let i = 0; i < 6; i++) p.draw(rect(-27 + i * 9, -28, 9, 10), { fill: i % 2 ? C.white : C.red, w: 1.4 });
  // the octopus on the roof
  for (const s of [-1, 1]) for (const [a, b, c] of [[13, 27, -36], [18, 38, -46]] as const) {
    const t = smooth([[s * 8, -46], [s * a, -39], [s * b, c], [s * (b + 3), c - 9], [s * (b - 3), c - 10]], false);
    p.ink(t, 9.5).ink(t, 5.6, C.red);
  }
  p.draw(smooth([[-20, -45], [-22, -62], [-13, -78], [0, -82], [13, -78], [22, -62], [20, -45], [0, -39]]), { fill: C.red, sh: 8, hi: 5 });
  p.draw(oval(-7, -56, o.lit ? 5 : 4), { fill: C.white, w: 1.4 }).draw(oval(7, -56, o.lit ? 5 : 4), { fill: C.white, w: 1.4 }).fill(oval(-6, -56, 2), INK).fill(oval(6, -56, 2), INK);
  p.draw(oval(0, -48, 4, o.lit ? 4 : 2.8), { fill: "#ffb199", w: 1.5 }).draw(band(0, -72, -67, 19, 0.24), { fill: C.white, w: 1.5 }).draw(oval(0, -66, 2.8), { fill: C.red, w: 1 });
  p.lantern(-33, -14, C.yellow, 0.9).lantern(33, -14, C.yellow, 0.9);
};

export const sushi: Draw = (p, o) => {
  // a maki roll lying on wheels
  const r = 25;
  p.draw(oval(-20, 9, 8), { fill: C.dark, w: 2 }).draw(oval(20, 9, 8), { fill: C.dark, w: 2 });
  p.draw(join(arcPts(-22, -18, 9, r, Math.PI / 2, Math.PI * 1.5), arcPts(22, -18, 9, r, -Math.PI / 2, Math.PI / 2)), { fill: C.pine, sh: 9, hi: 5, light: "rgba(190,240,180,.4)" });
  p.draw(oval(24, -18, 10, r), { fill: C.white, w: 2.2 }).draw(oval(24.5, -18, 5.5, 14), { fill: C.coral, w: 1.6 }).draw(oval(25, -18, 2.8, 7), { fill: C.green, w: 1.2 });
  p.counter(-24, -27, 34, 18, [C.coral, C.white, C.yellow, C.green], { seed: 21 }).awning(-26, -35, 38, 9, 6, C.white, C.coral, { flare: 3 });
  p.mochi(-8, -9, 0.85, { hat: C.red }).draw(rect(-27, -10, 40, 5, 1), { fill: C.wood, w: 1.7 });
  for (const x of [-20, 20]) p.draw(oval(x, 10, 7.5), { fill: C.dark, w: 2 }).draw(oval(x, 10, 3.2), { fill: C.steel, w: 1.3 });
  p.draw(rect(31, -3, 7, 6, 2), { fill: o.lit ? C.yellow : C.butter, w: 1.6 });
  // a slice of salmon on rice on the roof
  p.draw(rect(-19, -54, 30, 12, 6), { fill: C.white, sh: 3, w: 2 }).draw(smooth([[-22, -52], [-18, -61], [0, -64], [14, -59], [15, -52], [0, -55]]), { fill: C.orange, hi: 2, w: 2 });
  for (const i of [-1, 0, 1]) p.ink(line([i * 8 - 5, -61], [i * 8 - 1, -55]), 1.6, C.cream);
};

export const cake: Draw = (p, o) => {
  const cherry = rnd(4);
  p.draw(oval(0, 9, 35, 13), { fill: C.white, sh: 5 });
  for (const [y, r, h, c] of [[5, 30, 24, C.pink], [-22, 22, 20, C.cream], [-45, 14, 15, C.pink]] as const) {
    p.draw(wall(0, y - h, y, r, 0.33), { fill: c, sh: r * 0.3, hi: 4 });
    p.draw(join(arcPts(0, y - h, r, r * 0.33, Math.PI, 0).map(([x, yy]): P => [x, yy]), Array.from({ length: 13 }, (_, i): P => { const a = (i / 12) * Math.PI; return [Math.cos(a) * r, y - h + Math.sin(a) * r * 0.33 + (i % 2 ? 9 : 3)]; })), { fill: C.white, w: 1.8 });
    p.draw(oval(0, y - h, r, r * 0.33), { fill: C.white, w: 1.9 });
    for (let i = 0; i < r / 3; i++) p.fill(oval((cherry() - 0.5) * r * 1.5, y - h + 12 + cherry() * 5, 1.2), [C.red, C.blue, C.yellow, C.green][i % 4]!);
  }
  p.door(-7, -13, 14, 26, C.brown, { arch: true }).window(-24, -10, 10, 10, { fill: glass(o), frame: C.white }).window(14, -10, 10, 10, { fill: glass(o), frame: C.white }).window(-5, -36, 10, 9, { fill: glass(o), frame: C.white });
  const spots: P[] = [[-25, -21], [25, -21], [-17, -15], [17, -15], [-17, -43], [17, -43], [-7, -60], [7, -60]];
  spots.forEach(([x, y], i) => {
    p.draw(rect(x - 1.8, y - 11, 3.6, 12, 1), { fill: [C.sky, C.yellow, C.mint, C.lilac][i % 4]!, w: 1.3 });
    if (i < o.step) p.fill(oval(x, y - 16, 6.5, 7.5), "rgba(255,214,90,.45)").draw(smooth([[x - 2.6, y - 13], [x, y - 21], [x + 2.6, y - 13], [x, y - 11]]), { fill: C.orange, w: 1.2 });
  });
  p.star(0, -74, 11, C.yellow, 2).mochi(-21, 17, 0.75, { hat: C.blue }).mochi(21, 17, 0.75, { hat: C.red });
};

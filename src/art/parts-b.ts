/** Toy, garden and workshop parts. (0, 0) is the middle of the skirt's top. */
import { glass } from "./parts-a.ts";
import type { Draw } from "./parts-a.ts";
import { arc, arcPts, band, C, INK, join, line, move, oval, poly, rect, round, smooth, wall } from "./ink.ts";
import type { P } from "./ink.ts";

export const piggy: Draw = (p, o) => {
  for (const x of [-17, 15]) p.draw(rect(x - 5, 0, 11, 13, 3), { fill: "#e98aa2", w: 2 });
  p.ink(smooth([[29, -26], [37, -31], [33, -37], [38, -42]], false), 5).ink(smooth([[29, -26], [37, -31], [33, -37], [38, -42]], false), 2.4, C.pink);
  p.draw(smooth([[-30, -22], [-24, -45], [0, -54], [24, -46], [32, -24], [25, -1], [0, 8], [-24, 0]]), { fill: C.pink, sh: 11, hi: 6 });
  for (const s of [-1, 1]) p.draw(poly([[-10 + s * 12, -43], [-10 + s * 17, -61], [-10 + s * 5, -49]]), { fill: "#e98aa2", w: 2 });
  p.draw(rect(-2, -53, 20, 5, 2), { fill: C.dark, w: 1.6 });
  if (o.lit) p.draw(oval(8, -62, 9), { fill: C.gold, hi: 2, w: 2 }).text("$", 8, -61, 11, C.brown);
  p.fill(oval(-20, -32, 2.6), INK).fill(oval(-3, -32, 2.6), INK).draw(oval(-12, -23, 9, 6.5), { fill: "#e98aa2", w: 2 }).fill(oval(-15, -23, 1.7, 2.4), INK).fill(oval(-9, -23, 1.7, 2.4), INK);
  p.door(7, -18, 14, 25, C.gold, { arch: true }).draw(rect(3, -33, 24, 11, 2), { fill: C.cream, w: 1.8 }).text("BANK", 15, -27, 7.5, C.dark);
  p.ivy(27, -8, 5, 5, 6).mochi(-4, 17, 0.72, { hat: C.gold });
};

export const jack: Draw = (p, o) => {
  if (o.step) {
    for (let i = 0; i < 5; i++) p.ink(arc(0, -42 - i * 8, 12, 4.5, 0, 6.28), 4.6).ink(arc(0, -42 - i * 8, 12, 4.5, 0, 6.28), 2.2, C.steel);
    p.draw(oval(0, -90, 17, 16), { fill: C.cream, sh: 5 });
    for (const s of [-1, 1]) p.draw(smooth([[s * 13, -101], [s * 22, -103], [s * 25, -92], [s * 19, -84], [s * 13, -88]]), { fill: C.orange, sh: 3, w: 2 }).fill(oval(s * 6, -93, 2, 3), INK).fill(oval(s * 9.5, -86, 3, 2), C.pink);
    p.draw(oval(0, -88, 4.2), { fill: C.red, hi: 1.5, w: 1.6 }).ink(arc(0, -85, 7, 5, 0.3, 2.84), 2);
    p.draw(poly([[-11, -103], [11, -103], [3, -122]]), { fill: C.lilac, w: 2 }).draw(oval(3, -123, 3.6), { fill: C.yellow, w: 1.5 }).draw(smooth([[-15, -74], [-8, -79], [0, -75], [8, -79], [15, -74], [8, -70], [0, -73], [-8, -70]]), { fill: C.teal, w: 1.7 });
    p.draw(poly([[-29, -38], [6, -32], [14, -56], [-20, -62]]), { fill: C.yellow, w: 2.2, sh: 3 });
  }
  p.draw(poly([[-29, -38], [6, -32], [6, 17], [-29, 9]]), { fill: C.lilac, sh: 4 }).draw(poly([[6, -32], [29, -39], [29, 7], [6, 17]]), { fill: "#7c60b4", w: 2.3 });
  if (!o.step) p.draw(poly([[-29, -38], [-6, -45], [29, -39], [6, -32]]), { fill: C.yellow, w: 2.2 }).star(0, -39, 7, C.red, 1.4);
  else p.fill(poly([[-25, -38], [-5, -43], [25, -39], [6, -34]]), "rgba(58,34,40,.0)");
  p.star(-12, -13, 13, C.yellow, 1.8).door(-18, -12, 12, 23, C.red, { arch: true });
  p.window(12, -23, 11, 12, { fill: glass(o) }).ink(line([29, -12], [38, -14], [38, -25]), 5).ink(line([29, -12], [38, -14], [38, -25]), 2.4, C.steel).draw(oval(38, -27, 4.4), { fill: C.red, hi: 1.4, w: 1.8 });
  p.draw(rect(-28, 4, 8, 8), { fill: C.teal, w: 1.5 }).ivy(27, 5, 5, 5, 9).mochi(-2, 21, 0.7);
};

export const gumball: Draw = (p, o) => {
  p.draw(poly([[-19, -28], [19, -28], [26, 6], [-26, 6]]), { fill: C.red, sh: 7, hi: 4 }).draw(wall(0, 3, 10, 29, 0.33), { fill: "#c23a3c", w: 2.2, sh: 7 });
  p.draw(oval(0, -58, 31), { fill: "#e3f4f3", w: 2.4 });
  p.within(oval(0, -58, 31), () => {
    const cols = [C.red, C.yellow, C.blue, C.green, C.pink, C.orange, C.white];
    for (let row = 0; row < 4; row++) for (let i = -4; i <= 4; i++) p.draw(oval(i * 11.5 + (row % 2) * 5.7, -30 - row * 9.5, 6.2), { fill: cols[(i * 3 + row * 5 + 30) % 7]!, hi: 1.8, w: 1.2 });
  });
  p.draw(oval(0, -58, 31), { sh: 8, shade: "rgba(94,30,70,.14)", w: 2.4 }).ink(arc(0, -58, 24, 24, 3.5, 4.4), 4.5, C.white);
  p.draw(wall(0, -90, -87, 12, 0.35), { fill: C.red, w: 2, hi: 2 }).draw(oval(0, -96, 4.6), { fill: C.gold, w: 1.7 }).draw(wall(0, -31, -28, 21, 0.3), { fill: C.gold, w: 2 });
  p.door(-8, -17, 16, 27, C.navy, { arch: true }).draw(oval(-17, -12, 5), { fill: C.steel, w: 1.6 }).ink(line([-20, -12], [-14, -12]), 1.8).window(12, -16, 9, 9, { fill: glass(o) });
  p.mochi(20, 18, 0.72).pot(-24, 16, 0.7, "flower");
};

export const camera: Draw = (p, o) => {
  if (o.lit) p.fill(oval(-20, -62, 26), "rgba(255,246,190,.75)").star(-20, -62, 20, C.white, 1.2);
  p.draw(rect(-31, -65, 21, 17, 3), { fill: C.dark, w: 2 }).draw(rect(-28, -62, 15, 9, 2), { fill: o.lit ? C.white : C.butter, w: 1.4 });
  p.draw(rect(12, -57, 13, 9, 2), { fill: C.red, w: 1.9 }).draw(round([[-34, -50], [34, -50], [34, 11], [-34, 11]], 8), { fill: C.yellow, sh: 8, hi: 5 });
  p.draw(rect(-34, -36, 68, 27), { fill: C.dark, w: 1.6 });
  p.draw(oval(3, -23, 22), { fill: C.steel, sh: 6, hi: 4 }).draw(oval(3, -23, 15), { fill: C.navy, w: 1.8 }).draw(oval(3, -23, 8), { fill: "#1f2f55", w: 1.4 }).fill(oval(-3, -29, 4.5, 3.5), "rgba(255,255,255,.75)");
  p.draw(poly([[-33, -30], [-19, -30], [-19, 9], [-33, 9]]), { fill: C.rose, w: 1.9 });
  for (let i = 0; i < 3; i++) p.ink(line([-30 + i * 4, -28], [-30 + i * 4, 8]), 1.1, "#b14566");
  p.draw(rect(-35, -42, 19, 10, 2), { fill: C.white, w: 1.7 }).text("PHOTO", -25.5, -36.5, 5.6, C.dark).window(22, 1, 8, 6, { fill: glass(o), cross: false });
  for (let i = 0; i < 3; i++) p.draw(rect(14 + i * 1.5, 12 + i * 2, 13, 9, 1), { fill: C.white, w: 1.3 });
  p.fill(rect(19, 18, 8, 4), C.sky).ivy(31, -48, 6, 6, 3).mochi(-9, 19, 0.75, { ears: true });
};

export const rocket: Draw = (p, o) => {
  p.draw(poly([[-30, -14], [30, -14], [26, 11], [-26, 11]]), { fill: C.wood, sh: 6 });
  for (let i = 0; i < 6; i++) p.ink(line([-29 + i * 11, -14], [-25 + i * 10, 11]), 1.1);
  const rock = (x: number, y: number, k: number, a: string, b: string, rot: number): void => {
    p.at(x, y, () => {
      p.ink(line([0, 0], [0, 26]), 3.6).ink(line([0, 0], [0, 26]), 1.7, C.wood).draw(rect(-7, -30, 14, 32, 1), { fill: a, sh: 4, hi: 2.5 });
      p.draw(rect(-7, -22, 14, 6), { fill: b, w: 1.4 }).draw(rect(-7, -10, 14, 6), { fill: b, w: 1.4 }).draw(poly([[-11, -29], [11, -29], [0, -47]]), { fill: b, sh: 4, w: 2.2 });
    }, rot, k);
  };
  if (o.step !== 9) rock(0, -33, 1.1, C.blue, C.yellow, 0);
  rock(-19, -22, 0.86, C.green, C.white, -0.26);
  rock(19, -22, 0.86, C.pink, C.white, 0.26);
  p.draw(rect(-32, -18, 64, 9, 2), { fill: C.red, sh: 3, w: 2.2 }).text("BOOM", 0, -13.2, 8, C.white);
  p.counter(-20, -7, 24, 11, [C.red, C.blue, C.yellow], { seed: 31 }).door(9, -7, 11, 17, C.pine).mochi(-21, 18, 0.75, { hat: C.blue });
  for (let i = 0; i < 4; i++) p.fill(oval(24 + (i % 2) * 5, 12 + i * 2, 2), i < o.step ? C.orange : "rgba(58,34,40,.35)");
};

export const clock: Draw = (p, o) => {
  const k = o.lit ? 3 : 0;
  for (const s of [-1, 1]) p.draw(rect(s * 17 - 4, -2, 8, 14, 2), { fill: C.brown, w: 2 }).draw(join(arcPts(s * 17 + k, -60, 13, 12, Math.PI - 0.4 + s * 0.4, Math.PI * 2 + s * 0.4 + 0.4)), { fill: C.gold, sh: 4, hi: 3 });
  p.ink(line([0, -57], [0, -70]), 5).ink(line([0, -57], [0, -70]), 2.4, C.steel).draw(oval(k * 2, -71, 5), { fill: C.red, w: 1.8 });
  p.draw(oval(0, -28, 32), { fill: C.teal, sh: 9, hi: 5 }).draw(oval(0, -28, 24), { fill: C.paper, w: 2 });
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; p.ink(line([Math.cos(a) * 19, -28 + Math.sin(a) * 19], [Math.cos(a) * 22, -28 + Math.sin(a) * 22]), i % 3 ? 1.2 : 2.4); }
  p.ink(line([0, -28], [-8, -40]), 3.4).ink(line([0, -28], [12, -36]), 2.6).draw(oval(0, -28, 2.6), { fill: C.red, w: 1.2 });
  p.door(-7, -20, 14, 26, C.coral, { arch: true }).window(-19, -23, 8, 8, { fill: glass(o), frame: C.wood }).window(11, -23, 8, 8, { fill: glass(o), frame: C.wood });
  p.vine([[29, -44], [33, -28], [27, -10]], 8).pot(-27, 14, 0.75, "bush").mochi(12, 18, 0.72);
};

export const domino: Draw = (p, o) => {
  // three targets in a row; the bits of `step` say which are down
  const dots: P[][] = [[[0, -8], [-4, -26], [4, -20]], [[-4, -11], [4, -5], [0, -23]], [[-4, -10], [4, -6], [-4, -26], [4, -20]]];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 30;
    if (o.step & (1 << i)) { p.draw(rect(x - 12, -6, 24, 7, 2), { fill: "#4b3a55", w: 1.8 }); continue; }
    p.draw(rect(x - 9, -43, 24, 40, 4), { fill: "#d6c5ae", w: 2 }).draw(rect(x - 12, -40, 24, 41, 4), { fill: C.paper, sh: 3, hi: 2 });
    p.ink(line([x - 9, -19], [x + 9, -19]), 1.8);
    for (const [dx, dy] of dots[i]!) p.draw(oval(x + dx, dy - 4, 2.6), { fill: [C.red, C.blue, C.pine][i]!, w: 0.8 });
  }
};

export const ferris: Draw = (p, o) => {
  p.draw(poly([[-5, -52], [5, -52], [25, 9], [14, 9], [0, -36], [-14, 9], [-25, 9]]), { fill: C.lilac, sh: 4 });
  const cols = [C.red, C.yellow, C.green, C.blue, C.pink, C.orange, C.teal, C.white];
  const t = (o.step % 4) * (Math.PI / 16);
  p.ink(oval(0, -52, 33), 7).ink(oval(0, -52, 33), 3.6, C.rose);
  for (let i = 0; i < 8; i++) { const a = t + (i * Math.PI) / 4; p.ink(line([0, -52], [Math.cos(a) * 33, -52 + Math.sin(a) * 33]), 3.6).ink(line([0, -52], [Math.cos(a) * 33, -52 + Math.sin(a) * 33]), 1.5, C.white); }
  for (let i = 0; i < 8; i++) {
    const a = t + (i * Math.PI) / 4, x = Math.cos(a) * 33, y = -52 + Math.sin(a) * 33;
    p.draw(join(arcPts(x, y + 1, 8, 8, 0, Math.PI)), { fill: cols[i]!, w: 1.8, sh: 2.5 }).draw(poly([[x - 9, y - 4], [x + 9, y - 4], [x, y - 11]]), { fill: i % 2 ? C.white : C.butter, w: 1.5 });
  }
  p.star(0, -52, 11, o.lit ? C.white : C.yellow, 2);
  p.draw(rect(-15, -9, 22, 19, 2), { fill: C.cream, sh: 4, w: 2 }).awning(-17, -15, 26, 8, 6, C.red, C.white, { flare: 2 }).fill(rect(-10, -2, 12, 8), glass(o)).ink(rect(-10, -2, 12, 8), 1.4).mochi(16, 18, 0.75, { hat: C.yellow }).mochi(-22, 18, 0.75);
};

export const plant: Draw = (p, o) => {
  // step 0..4: how far it has grown
  const g = Math.min(4, o.step), top = -46 - g * 9;
  const stem = smooth([[0, -28], [-4 - g, (top - 28) / 2], [2, top]], false);
  p.ink(stem, 9).ink(stem, 5, C.green);
  for (let i = 0; i < 3 + g * 2; i++) { const s = i % 2 ? 1 : -1, y = -32 - i * 6.5; p.leaf(s * 2, y, s > 0 ? -0.35 : Math.PI + 0.35, 21 - i * 0.9, i % 3 ? C.leaf : C.green); }
  p.draw(smooth([[-15, top], [-13, top - 13], [0, top - 18], [13, top - 13], [15, top], [0, top + 9]]), { fill: g > 1 ? C.rose : C.green, sh: 5, hi: 3 });
  p.draw(poly([[-14, top - 1], [14, top - 1], [9, top + (o.lit ? 9 : 5)], [-9, top + (o.lit ? 9 : 5)]]), { fill: C.dark, w: 1.6 });
  for (let i = 0; i < 4; i++) p.draw(poly([[-12 + i * 6.3, top - 1], [-6.5 + i * 6.3, top - 1], [-9 + i * 6.3, top + 4]]), { fill: C.white, w: 0.8 });
  p.fill(oval(-5, top - 9, 1.9), INK).fill(oval(5, top - 9, 1.9), INK);
  p.draw(join(arcPts(0, -24, 27, 8, Math.PI, 0).map(([x, y]): P => [x, -48 - y]), arcPts(0, 7, 20, 7, 0, Math.PI)), { fill: C.coral, sh: 8, hi: 4 }).draw(wall(0, -31, -25, 29, 0.29), { fill: C.coral, hi: 3, sh: 7 });
  p.draw(oval(0, -31, 24, 6), { fill: C.bark, w: 1.6 }).ink(stem, 0).door(-7, -13, 14, 24, C.pine, { arch: true }).window(-20, -13, 8, 9, { fill: glass(o) }).window(11, -13, 8, 9, { fill: glass(o) });
  p.leaf(-10, -31, 3.5, 12, C.leaf).leaf(10, -31, -0.4, 12, C.green).mochi(21, 17, 0.72, { hat: C.green });
};

export const mushroom: Draw = (p, o) => {
  p.draw(smooth([[-15, -32], [-18, -8], [-22, 8], [0, 14], [22, 8], [18, -8], [15, -32]]), { fill: C.paper, sh: 8, hi: 3 });
  p.draw(oval(0, -34, 33, 9), { fill: "#f2d3b4", w: 2 });
  for (let i = -4; i <= 4; i++) p.ink(line([i * 4, -30], [i * 7, -35]), 1);
  const cap = smooth([[-39, -36], [-34, -56], [-18, -72], [0, -77], [18, -72], [34, -56], [39, -36], [20, -30], [0, -28], [-20, -30]]);
  p.draw(cap, { fill: C.red, sh: 11, hi: 6 }).within(cap, () => { for (const [x, y, r] of [[-20, -54, 7], [3, -63, 8], [23, -50, 6], [-2, -41, 6.5], [-34, -40, 5], [36, -38, 4]] as const) p.draw(oval(x, y, r, r * 0.8), { fill: C.white, w: 1.4 }); });
  p.ink(cap, 2.4).draw(rect(16, -86, 8, 17, 1), { fill: C.brown, w: 1.9 }).draw(rect(14, -88, 12, 5, 1), { fill: C.brown, w: 1.7 });
  p.door(-8, -15, 15, 26, C.blue, { arch: true }).window(-9, -28, 8, 8, { fill: glass(o), frame: C.wood }).window(10, -19, 7, 8, { fill: glass(o), frame: C.wood });
  p.ivy(-20, 6, 6, 6, 5).pot(22, 14, 0.75, "flower", C.yellow).mochi(-4, 21, 0.68);
};

export const hive: Draw = (p, o) => {
  for (let k = 4; k >= 0; k--) {
    const y = -62 + (4 - (4 - k)) * 0 + k * 15, r = [12, 20, 26, 29, 27][k]!;
    p.draw(round([[-r, y - 9], [r, y - 9], [r, y + 9], [-r, y + 9]], 9), { fill: k % 2 ? "#f2b23c" : C.yellow, sh: 8, hi: 3 });
  }
  p.ink(line([0, -71], [0, -80]), 4).ink(arc(0, -82, 5, 5, 0, 6.28), 2.4);
  p.draw(oval(0, -5, 10, 11), { fill: "#5b2f26", w: 2 }).draw(rect(-14, 6, 28, 5, 2), { fill: C.wood, w: 1.8 });
  p.window(-22, -21, 9, 9, { fill: glass(o), frame: C.brown }).window(13, -21, 9, 9, { fill: glass(o), frame: C.brown }).window(-5, -39, 10, 9, { fill: glass(o), frame: C.brown }).draw(rect(-16, -54, 32, 11, 3), { fill: C.cream, w: 1.8 }).text("HONEY", 0, -48.3, 7.4, C.brown);
  for (const [x, y, s] of [[-33, -48, 1], [33, -40, -1], [24, -73, -1]] as const) p.at(x, y, () => {
    p.draw(oval(1, -5, 4, 5.5), { fill: C.white, w: 1.2 }).draw(oval(-4, -4, 3.5, 5), { fill: C.white, w: 1.2 }).draw(oval(0, 0, 7.5, 5), { fill: C.yellow, w: 1.6 }).ink(line([-1, -4], [-1, 4]), 2.2).ink(line([3, -3], [3, 3]), 2).fill(oval(-4.5, -1, 1.2), INK);
  }, 0, s, 1);
  p.pot(-24, 15, 0.75, "flower").pot(24, 15, 0.75, "flower", C.blue);
};

export const can: Draw = (p, o) => {
  p.ink(arc(-24, -36, 17, 20, 1.5, 5.3), 8).ink(arc(-24, -36, 17, 20, 1.5, 5.3), 4, C.blue);
  p.draw(poly([[17, -15], [40, -49], [47, -45], [24, 3]]), { fill: C.blue, sh: 4 }).at(44, -48, () => { p.draw(oval(0, 0, 11, 5), { fill: C.sky, w: 2 }); for (let i = -2; i <= 2; i++) p.fill(oval(i * 3.6, (i % 2) * 1.5, 1), INK); }, 0.62);
  if (o.lit) for (let i = 0; i < 4; i++) p.draw(smooth([[50 + i * 2, -37 + i * 9], [53 + i * 2, -31 + i * 9], [50 + i * 2, -28 + i * 9], [47 + i * 2, -31 + i * 9]]), { fill: C.sky, w: 1.2 });
  p.draw(wall(0, -46, 8, 27, 0.33), { fill: C.blue, sh: 9, hi: 5 }).draw(oval(0, -46, 27, 9), { fill: C.sky, w: 2.2 });
  p.draw(join(arcPts(-4, -46, 23, 7.5, 0, Math.PI), arcPts(-4, -46, 23, 7.5, Math.PI, Math.PI * 2)), { fill: "#2c5d94", w: 1.5 });
  p.pot(-9, -42, 1, "flower", C.blue).pot(4, -41, 0.95, "bush", C.blue).draw(band(0, -40, -35, 27, 0.33), { fill: C.white, w: 1.5 });
  p.door(-9, -15, 15, 27, C.yellow, { arch: true }).window(-22, -20, 9, 10, { fill: glass(o) }).window(11, -20, 9, 10, { fill: glass(o) }).vine([[-25, -34], [-19, -28], [-24, -12], [-20, 4]], 4).mochi(18, 18, 0.72, { hat: C.yellow });
};

export const bird: Draw = (p, o) => {
  p.draw(rect(-5, -18, 10, 30, 1), { fill: C.brown, sh: 3 }).draw(poly([[-22, -58], [0, -80], [22, -58], [22, -16], [-22, -16]]), { fill: C.mint, sh: 7, hi: 4 });
  p.draw(poly([[-31, -53], [0, -87], [31, -53], [24, -49], [0, -75], [-24, -49]]), { fill: C.coral, sh: 3, hi: 2 });
  p.draw(oval(0, -48, 11), { fill: "#5b2f26", w: 2.2 }).draw(rect(-26, -18, 52, 6, 2), { fill: C.wood, w: 2 }).window(-17, -31, 8, 8, { fill: glass(o), frame: C.white }).window(9, -31, 8, 8, { fill: glass(o), frame: C.white });
  if (o.step === 0) bluebird(p, 0, -44, 0.95);
  p.draw(rect(-8, -34, 15, 14, 1), { fill: C.white, w: 1.6 }).text("SOS", 0, -26.5, 6.5, C.red).vine([[-4, 10], [5, 1], [-4, -8]], 2).pot(-20, 14, 0.75, "bush").pot(20, 14, 0.75, "flower");
};
export const bluebird = (p: Parameters<Draw>[0], x: number, y: number, k: number, wing = 0): void => {
  p.at(x, y, () => {
    p.draw(smooth([[-11, 0], [-8, -10], [2, -13], [11, -8], [12, 2], [4, 9], [-7, 8]]), { fill: C.blue, sh: 4, hi: 2.5, w: 1.9 }).draw(smooth([[-4, 7], [0, -1], [9, -1], [10, 4], [4, 9]]), { fill: C.white, w: 1.2 });
    p.draw(poly([[11, -6], [19, -3], [11, 0]]), { fill: C.orange, w: 1.5 }).fill(oval(6, -6, 1.8), INK).draw(smooth([[-4, -2], [-15, -4 + wing], [-14, 4 + wing], [-3, 4]]), { fill: "#2f6bab", w: 1.5 });
  }, 0, k);
};

export const lamp: Draw = (p, o) => {
  if (o.lit || o.step) p.fill(oval(0, -72, 34), "rgba(255,222,120,.35)").fill(oval(0, -72, 23), "rgba(255,232,150,.5)");
  p.draw(wall(0, 1, 6, 12, 0.4), { fill: C.pine, w: 2.2 }).draw(rect(-3.5, -58, 7, 61, 2), { fill: C.pine, sh: 2.5, w: 2.2 }).ink(line([-14, -48], [14, -48]), 4.5).draw(oval(-14, -48, 2.8), { fill: C.gold, w: 1.3 }).draw(oval(14, -48, 2.8), { fill: C.gold, w: 1.3 });
  p.draw(poly([[-10, -59], [10, -59], [15, -83], [-15, -83]]), { fill: "#fff2ad", sh: 4, w: 2.2 }).ink(line([0, -59], [0, -83]), 1.5).draw(poly([[-19, -82], [19, -82], [0, -97]]), { fill: C.pine, hi: 2, w: 2.2 }).draw(oval(0, -98, 3.2), { fill: C.gold, w: 1.5 });
  p.pot(-14, -34, 0.55, "flower").pot(14, -34, 0.55, "flower").vine([[2, 0], [-4, -14], [4, -26], [-3, -40]], 7);
};

/** Parts drawn in the ball's own direction. `rot` turns them; they lie nearly flat on the table. */
export const ketchup: Draw = (p, o) => {
  // pointing right
  p.draw(rect(-34, -13, 9, 26, 3), { fill: C.white, w: 2.2 }).draw(smooth([[-28, -15], [0, -17], [13, -13], [21, -6], [21, 6], [13, 13], [0, 17], [-28, 15]]), { fill: C.red, sh: 7, hi: 5 });
  p.draw(poly([[20, -8], [27, -6], [38, -2.5], [38, 2.5], [27, 6], [20, 8]]), { fill: C.white, w: 2.2 }).draw(rect(-20, -9, 25, 18, 3), { fill: C.cream, w: 1.8 });
  p.draw(oval(-8, 0, 5.5), { fill: C.red, w: 1.4 }).leaf(-8, -5, -0.5, 6, C.green);
  if (o.lit) p.draw(smooth([[39, -4], [52, -8], [58, 0], [52, 8], [39, 4]]), { fill: C.red, hi: 3, w: 2 });
};
export const eraser = (p: Parameters<Draw>[0], half: number, o: { lit: boolean }): void => {
  p.draw(rect(-half, -8, half * 2, 16, 7), { fill: o.lit ? "#ffc3cf" : C.pink, sh: 4, hi: 3 });
  p.draw(rect(-half * 0.42, -8.6, half * 0.84, 17.2, 1), { fill: C.blue, w: 2 }).draw(rect(-half * 0.42, -3, half * 0.84, 6), { fill: C.white, w: 1.2 });
};
void move;

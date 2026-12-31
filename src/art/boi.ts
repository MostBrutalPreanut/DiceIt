/** Big Boi, the giant bumper in the middle of each table. (0, 0) is the middle of his cushion. */
import { arc, arcPts, band, C, INK, join, line, oval, poly, smooth, wall } from "./ink.ts";
import type { P, Pen, Shape } from "./ink.ts";
import { SQUASH } from "./skirt.ts";

export interface Mood { hit: boolean; blink: boolean; }
/** Where his eyes sit, so the pupils can follow the ball. */
export const EYES: Record<string, { x: number; y: number; r: number }> = { street: { x: 19, y: -62, r: 7 }, night: { x: 27, y: -88, r: 10 }, circus: { x: 17, y: -64, r: 6 } };

export function cushion(p: Pen, table: string, lit: boolean): void {
  const [a, b, c] = { street: [C.red, "#a92f35", C.white], night: ["#6c56b8", "#43357f", "#ffd56b"], circus: [C.blue, "#2f5f9c", C.white] }[table] as [string, string, string];
  p.fill(oval(7, 8, 66, 66 * SQUASH), "rgba(60,20,50,.3)");
  p.draw(wall(0, -7, 0, 62, SQUASH), { fill: b, w: 3 }).draw(oval(0, -9, 62, 62 * SQUASH), { fill: a, hi: 4, w: 2.8 });
  for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; p.draw(oval(Math.cos(t) * 56, -9 + Math.sin(t) * 56 * SQUASH, 3.6), { fill: lit ? "#fffbe0" : i % 2 ? c : C.butter, w: 1.3 }); }
  p.draw(oval(0, -10, 49, 49 * SQUASH), { fill: lit ? "#fff6c9" : c === C.white ? "#ffe9c6" : "#8a76d0", w: 2 });
}

const cheeks = (p: Pen, x: number, y: number, c: string): void => { for (const s of [-1, 1]) p.fill(oval(s * x, y, 8, 5), c); };
const squeeze = (p: Pen, x: number, y: number, k: number): void => { for (const s of [-1, 1]) p.ink(poly([[s * (x + k), y - k], [s * (x - k), y], [s * (x + k), y + k]], false), 3.4); };
const shut = (p: Pen, x: number, y: number, k: number): void => { for (const s of [-1, 1]) p.ink(arc(s * x, y, k, k * 0.6, 0.2, 2.94), 3); };

export function hamster(p: Pen, m: Mood): void {
  for (const s of [-1, 1]) p.draw(smooth([[s * 24, -92], [s * 30, -108], [s * 43, -106], [s * 42, -88]]), { fill: C.orange, w: 2.6 }).fill(oval(s * 34, -97, 5, 6), C.pink);
  const body = smooth([[-60, -30], [-58, -58], [-42, -88], [0, -100], [42, -88], [58, -58], [60, -30], [48, -4], [0, 4], [-48, -4]]);
  p.draw(body, { fill: C.orange, sh: 16, hi: 7, w: 3.2 });
  p.within(body, () => {
    p.fill(smooth([[0, -90], [9, -74], [30, -70], [52, -52], [60, -20], [50, 14], [-50, 14], [-60, -20], [-52, -52], [-30, -70], [-9, -74]]), C.white);
    p.fill(smooth([[70, -60], [46, -40], [40, -14], [50, 8], [76, 8]]), "rgba(150,70,110,.17)");
    for (const x of [-9, 0, 9]) p.ink(line([x, -99], [x * 0.8, -90]), 3, "#b9622a");
  });
  p.ink(body, 3.2);
  cheeks(p, 38, -42, C.pink);
  if (m.hit) squeeze(p, 19, -62, 6); else if (m.blink) shut(p, 19, -62, 7);
  p.draw(oval(0, -53, 4.5, 3.4), { fill: C.rose, w: 1.8 });
  if (m.hit) p.draw(oval(0, -40, 7, 9), { fill: "#8d2f3f", w: 2.2 }).draw(poly([[-4, -48], [4, -48], [4, -41], [-4, -41]]), { fill: C.white, w: 1.3 });
  else { p.ink(smooth([[-10, -46], [-5, -42], [0, -48], [5, -42], [10, -46]], false), 2.4); p.draw(poly([[-4, -43], [4, -43], [3.6, -36], [-3.6, -36]]), { fill: C.white, w: 1.5 }).ink(line([0, -43], [0, -36]), 1); }
  // a sunflower seed in both paws
  p.draw(smooth([[0, -33], [9, -18], [6, -5], [-6, -5], [-9, -18]]), { fill: "#54404a", w: 2.2 }).ink(line([0, -28], [0, -8]), 1.6, C.cream).ink(line([-4, -23], [-4, -9]), 1.2, C.cream).ink(line([4, -23], [4, -9]), 1.2, C.cream);
  for (const s of [-1, 1]) p.draw(smooth([[s * 20, -22], [s * 7, -21], [s * 5, -14], [s * 9, -9], [s * 21, -10]]), { fill: C.white, w: 2.3 }).draw(oval(s * 27, 1, 11, 5.5), { fill: C.pink, w: 2.3 });
}

export function frog(p: Pen, m: Mood): void {
  const green = "#7fc35a";
  for (const s of [-1, 1]) p.draw(oval(s * 27, -86, 17, 17), { fill: green, sh: s > 0 ? 5 : 0, hi: s < 0 ? 4 : 0, w: 3 });
  const body = smooth([[-61, -30], [-59, -56], [-44, -78], [0, -84], [44, -78], [59, -56], [61, -30], [48, -3], [0, 4], [-48, -3]]);
  p.draw(body, { fill: green, sh: 15, hi: 7, w: 3.2 });
  p.within(body, () => {
    p.fill(smooth([[-40, -26], [0, -34], [40, -26], [52, 14], [-52, 14]]), "#f3f1bf");
    for (const [x, y, r] of [[-48, -62, 5], [-52, -48, 3.5], [47, -64, 4.5], [38, -72, 3]] as const) p.fill(oval(x, y, r, r * 0.8), "#4f9a48");
  });
  // the cook's headband
  p.draw(smooth([[-44, -74], [0, -82], [44, -74], [45, -65], [0, -73], [-45, -65]]), { fill: C.white, w: 2.2 }).draw(oval(0, -77, 5), { fill: C.red, w: 1.5 }).draw(smooth([[45, -72], [60, -80], [63, -72], [50, -67], [60, -60], [54, -56], [44, -65]]), { fill: C.white, w: 2 });
  p.ink(body, 3.2);
  for (const s of [-1, 1]) if (!m.hit && !m.blink) p.draw(oval(s * 27, -88, 11, 11.5), { fill: C.white, w: 2 });
  if (m.hit) squeeze(p, 27, -87, 6.5); else if (m.blink) shut(p, 27, -88, 8);
  cheeks(p, 43, -44, "#f7a08f");
  if (m.hit) p.draw(smooth([[-22, -52], [0, -56], [22, -52], [16, -34], [0, -29], [-16, -34]]), { fill: "#8d2f3f", w: 2.6 }).draw(smooth([[-10, -37], [0, -42], [10, -37], [0, -30]]), { fill: C.rose, w: 1.5 });
  else p.ink(smooth([[-34, -54], [-24, -46], [0, -43], [24, -46], [34, -54]], false), 3);
  for (const s of [-1, 1]) p.fill(oval(s * 5, -60, 1.7), INK).draw(smooth([[s * 34, -22], [s * 22, -20], [s * 14, -10], [s * 20, -4], [s * 36, -8]]), { fill: green, w: 2.4 }).draw(oval(s * 33, 1, 14, 6), { fill: green, w: 2.4 });
  // a bowl of dumplings on his belly
  p.draw(oval(-6, -20, 6), { fill: C.white, w: 1.6 }).draw(oval(6, -20, 6), { fill: C.white, w: 1.6 }).draw(oval(0, -23, 6), { fill: C.white, w: 1.6 }).draw(join([[-17, -17], [17, -17]], arcPts(0, -17, 17, 14, 0, Math.PI)), { fill: C.navy, sh: 5, w: 2.3 }).ink(line([-13, -11], [13, -11]), 1.6, C.white);
}

export function bear(p: Pen, m: Mood): void {
  const fur = "#fffaf0";
  for (const s of [-1, 1]) p.draw(oval(s * 36, -92, 13), { fill: fur, w: 3, sh: 3 }).fill(oval(s * 36, -91, 6.5), C.pink);
  const body = smooth([[-60, -30], [-58, -58], [-44, -86], [0, -98], [44, -86], [58, -58], [60, -30], [48, -4], [0, 4], [-48, -4]]);
  p.draw(body, { fill: fur, sh: 15, shade: "rgba(110,100,190,.22)", w: 3.2 });
  // the clown's ruff
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.08 + (i / 8) * 0.84); p.draw(oval(Math.cos(a) * 51, -36 + Math.sin(a) * 16, 11, 9.5), { fill: [C.red, C.yellow, C.teal][i % 3]!, sh: 3, w: 2 }); }
  p.draw(oval(0, -19, 5), { fill: C.red, hi: 1.5, w: 1.8 }).draw(oval(0, -5, 5), { fill: C.yellow, hi: 1.5, w: 1.8 });
  cheeks(p, 38, -50, C.pink);
  p.draw(oval(0, -50, 16, 12), { fill: C.cream, w: 2.2 });
  if (m.hit) squeeze(p, 18, -66, 6); else if (m.blink) shut(p, 17, -64, 7);
  if (m.hit) p.draw(oval(0, -43, 6, 7), { fill: "#8d2f3f", w: 2 }); else p.ink(smooth([[-8, -46], [-4, -43], [0, -47], [4, -43], [8, -46]], false), 2.3);
  p.draw(oval(0, -55, 8, 7), { fill: C.red, hi: 2.4, sh: 2.5, w: 2.2 });
  p.draw(poly([[-15, -93], [17, -96], [4, -128]]), { fill: C.lilac, sh: 5, hi: 3, w: 2.6 }).draw(oval(4, -129, 6), { fill: C.yellow, w: 2 });
  for (const [x, y] of [[-2, -102], [8, -103], [4, -114]] as const) p.fill(oval(x, y, 2.6), C.butter);
  for (const s of [-1, 1]) p.draw(oval(s * 34, 1, 14, 6), { fill: fur, w: 2.4 });
}
export const BOI: Record<string, (p: Pen, m: Mood) => void> = { street: hamster, night: frog, circus: bear };
export function pupils(p: Pen, table: string, dx: number, dy: number): void {
  const e = EYES[table]!, k = table === "night" ? 3.5 : 0;
  for (const s of [-1, 1]) {
    const x = s * e.x + dx * (k || 1.6), y = e.y + dy * (k || 1.6), r = table === "night" ? 6 : e.r;
    p.fill(oval(x, y, r, r * 1.1), INK).fill(oval(x - r * 0.3, y - r * 0.4, r * 0.36), C.white);
  }
}
void band; void (null as unknown as Shape | P);

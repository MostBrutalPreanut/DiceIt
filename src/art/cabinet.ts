/** The machine itself: cabinet, backglass, playfield, rails. Drawn once for each table and kept as a picture. */
import * as T from "../sim/table.ts";
import type { V } from "../sim/table.ts";
import { arc, arcPts, C, INK, join, line, oval, Pen, poly, rect, rnd, round, smooth } from "./ink.ts";
import type { P, Shape } from "./ink.ts";
import { setSquash, SQUASH } from "./skirt.ts";
import { BOI, cushion, pupils } from "./boi.ts";
import * as A from "./parts-a.ts";
import * as B from "./parts-b.ts";

/** Screen size of one table unit, across and down, on the stage. */
export const UX = 20;
/** The field is painted for this depth; a tall screen looks at the table from higher up and shows more of it. */
const UY0 = 15.6;
export let UY = UY0;
/** The cabinet's own box: the playfield starts at (FX, FY) inside it. APRON is the front, below the playfield. */
export const FX = 56, CAB_W = 792;
export let FY = 176, APRON = 57, CAB_H = 900;
/** Fits the machine to the screen: how deep the field looks, how tall the backglass and the front are. */
export function setShape(uy: number, fy: number, apron: number): void {
  UY = uy; FY = fy; APRON = apron; CAB_H = Math.round(fy + T.H * uy + 6 + apron + 6); setSquash(uy / UX); DISPLAY_BOX.h = 78 + fy - 176;
}
export const px = (x: number): number => x * UX;
export const py = (y: number): number => y * UY;
const pt = ([x, y]: V): P => [px(x), py(y)];

export interface Theme { desk: string; deskMark: string; cab: string; cabDark: string; cabLight: string; trim: string; rail: string; railDark: string; field: string; ink2: string; lampOff: string; lampOn: string; glow: string; sky: [string, string]; paper: string; }
export const THEME: Record<string, Theme> = {
  street: { desk: "#f6d584", deskMark: "#eec468", cab: "#e4574a", cabDark: "#ab3339", cabLight: "#f58570", trim: C.yellow, rail: "#fff3dc", railDark: "#c99a72", field: "#f9d9a6", ink2: "#d99f63", lampOff: "#e7a76b", lampOn: "#fff3a6", glow: "255,225,120", sky: ["#8fd6e8", "#fbe3b1"], paper: C.paper },
  night: { desk: "#4a4683", deskMark: "#565195", cab: "#2f8f8a", cabDark: "#1c5f68", cabLight: "#5bbcab", trim: C.orange, rail: "#f7c65b", railDark: "#a86a35", field: "#4b4a8c", ink2: "#6a67ad", lampOff: "#35346b", lampOn: "#ffd86b", glow: "255,190,90", sky: ["#2e2b63", "#b8568b"], paper: C.paper },
  circus: { desk: "#bfeadb", deskMark: "#a7ddca", cab: "#4d86c9", cabDark: "#2f5795", cabLight: "#7fb0e4", trim: C.red, rail: "#ffd45e", railDark: "#b97a2c", field: "#fdeccb", ink2: "#e6bd8c", lampOff: "#e2b184", lampOn: "#fff6a8", glow: "255,235,130", sky: ["#f58fa6", "#ffe3a8"], paper: C.paper },
};

// ---------- the playfield ----------
const thick = (p: Pen, s: Shape, w: number, color: string): void => { p.ink(s, w, color); };

function road(p: Pen, s: Shape, w: number, edge: string, fill: string, dash: string | null): void {
  p.c.save(); p.c.lineCap = "butt";
  const run = (k: number, color: string): void => { p.c.beginPath(); p.trace(s); p.c.lineWidth = k; p.c.strokeStyle = color; p.c.stroke(); };
  run(w + 8, edge); run(w, fill);
  if (dash) { p.c.setLineDash([14, 13]); run(3.5, dash); }
  p.c.restore();
}
function tufts(p: Pen, x: number, y: number, w: number, h: number, n: number, seed: number, color: string): void {
  const r = rnd(seed);
  for (let i = 0; i < n; i++) { const a = x + r() * w, b = y + r() * h; for (const d of [-3, 0, 3]) p.ink(line([a + d * 0.4, b], [a + d, b - 6 + Math.abs(d) * 0.6]), 1.4, color); }
}
/** Small round bushes in a row or clump, painted flat on the field's edge. */
function bush(p: Pen, x: number, y: number, k: number, a: string, b: string): void {
  p.at(x, y, () => {
    p.fill(oval(3, 3, 21, 14), "rgba(60,20,50,.22)");
    p.draw(smooth([[-20, 2], [-21, -9], [-12, -18], [0, -21], [12, -18], [21, -9], [19, 3], [8, 9], [-8, 9]]), { fill: a, sh: 6, hi: 3.5, w: 2.2 });
    for (const [u, v] of [[-8, -6], [5, -10], [9, 0], [-3, 2]] as const) p.ink(arc(u, v, 4, 3, 3.4, 5.9), 1.5, b);
  }, 0, k);
}
function flower(p: Pen, x: number, y: number, c: string, k = 1): void {
  for (let i = 0; i < 5; i++) p.draw(oval(x + Math.cos(i * 1.257) * 4 * k, y + Math.sin(i * 1.257) * 3.4 * k, 2.8 * k), { fill: c, w: 0.9 });
  p.fill(oval(x, y, 1.9 * k), C.yellow);
}
function arrowInsert(p: Pen, x: number, y: number, a: number, k: number, fill: string, edge: string): void {
  p.at(x, y, () => { p.draw(round([[0, -13], [12, 1], [5.5, 1], [5.5, 12], [-5.5, 12], [-5.5, 1], [-12, 1]], 2.5), { fill, w: 2, hi: 2, ink: edge }); }, a, k, k * 0.86);
}

function field(p: Pen, id: string): void {
  const SQUASH = UY0 / UX, py = (y: number): number => y * UY0;
  const t = THEME[id]!, r = rnd(id.length * 7), w = px(T.W), h = py(T.H) + 40, cx = px(T.BOI.x), cy = py(T.BOI.y);
  p.fill(rect(-20, -20, w + 40, h + 40), t.field);
  if (id === "street") {
    // brick paving
    for (let row = 0; row < h / 13; row++) for (let i = -1; i < w / 30; i++) {
      const x = i * 30 + (row % 2) * 15, y = row * 13, k = r();
      if (k < 0.2) p.fill(rect(x + 1.5, y + 1.5, 27, 10, 2), k < 0.1 ? "#f4cc92" : "#fce3b9");
    }
    for (let row = 1; row < h / 13; row++) p.ink(line([0, row * 13], [w, row * 13]), 1, "rgba(200,140,80,.38)");
    const grass = "#a9d17a", edge = "#79b057";
    for (const s of [
      smooth([[-20, -20], [250, -20], [180, 22], [92, 60], [54, 130], [30, 210], [-20, 260]]),
      smooth([[430, -20], [700, -20], [700, 150], [640, 150], [600, 74], [520, 30]]),
      smooth([[-20, 330], [34, 350], [50, 410], [36, 470], [52, 520], [30, 600], [-20, 620]]),
      smooth([[640, 330], [594, 350], [576, 404], [592, 470], [572, 520], [596, 600], [640, 620]]),
    ]) p.draw(s, { fill: grass, w: 3, ink: edge });
    tufts(p, 4, 30, 80, 110, 16, 3, edge); tufts(p, 2, 360, 34, 190, 12, 4, edge); tufts(p, 592, 360, 26, 190, 10, 5, edge);
    const tar = "#b7a3b6", kerb = "#fff4dc", dash = "#fff4dc";
    road(p, smooth([[196, 640], [212, 520], [250, 420], [cx, 340]], false), 58, kerb, tar, null);
    road(p, smooth([[430, 640], [412, 520], [372, 420], [cx, 340]], false), 58, kerb, tar, null);
    road(p, oval(cx, cy, 142, 142 * SQUASH), 54, kerb, tar, dash);
    road(p, smooth([[-30, 292], [70, 300], [cx - 138, 262]], false), 46, kerb, tar, dash);
    road(p, smooth([[650, 292], [560, 300], [cx + 138, 262]], false), 46, kerb, tar, dash);
    road(p, smooth([[206, 560], [230, 460], [262, 400]], false), 3, dash, dash, null); road(p, smooth([[418, 560], [394, 460], [360, 400]], false), 3, dash, dash, null);
    for (let i = 0; i < 5; i++) { p.fill(poly([[66 + i * 11, 274], [73 + i * 11, 274], [73 + i * 11, 322], [66 + i * 11, 322]]), kerb); p.fill(poly([[508 + i * 11, 274], [515 + i * 11, 274], [515 + i * 11, 322], [508 + i * 11, 322]]), kerb); }
    p.draw(oval(cx, cy, 110, 110 * SQUASH), { fill: grass, w: 2.6, ink: edge }); tufts(p, cx - 90, cy - 40, 180, 90, 18, 8, edge);
    p.draw(oval(500, 470, 17, 13), { fill: "#a08da2", w: 2.2 }); for (let i = -2; i <= 2; i++) p.ink(line([489 + 0, 470 + i * 4], [511, 470 + i * 4]), 1.5);
    // chalk drawings and a puddle
    p.ink(oval(560, 226, 14, 11), 2.2, "#fff9ea").ink(arc(560, 228, 7, 5, 0.3, 2.8), 2, "#fff9ea").fill(oval(555, 223, 1.8), "#fff9ea").fill(oval(565, 223, 1.8), "#fff9ea");
    p.draw(smooth([[90, 236], [112, 226], [136, 232], [140, 246], [116, 252], [94, 248]]), { fill: "#a7dbe6", hi: 3, w: 1.8, ink: "#6fb0c4" });
    for (const [x, y, c] of [[24, 70, C.white], [56, 44, C.pink], [16, 128, C.yellow], [20, 440, C.white], [16, 500, C.pink], [606, 430, C.yellow], [604, 520, C.white], [250, 200, C.white], [368, 176, C.pink], [236, 260, C.yellow], [390, 268, C.white]] as const) flower(p, x, y, c);
  }
  if (id === "night") {
    // cobbles after rain, neon in the puddles
    for (let row = 0; row < h / 17; row++) for (let i = -1; i < w / 24; i++) {
      const x = i * 24 + (row % 2) * 12 + (r() - 0.5) * 3, y = row * 17, k = r();
      p.draw(rect(x + 1, y + 1, 22, 15, 6), { fill: k < 0.14 ? "#5d5ba6" : k < 0.28 ? "#434182" : "#4d4b92", w: 1, ink: "#3c3a78" });
    }
    p.draw(oval(cx, cy, 172, 172 * SQUASH), { fill: "#6d4f9e", w: 3, ink: "#35346b" });
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, b = a + Math.PI / 24; p.fill(poly([[cx + Math.cos(a) * 116, cy + Math.sin(a) * 116 * SQUASH], [cx + Math.cos(a) * 166, cy + Math.sin(a) * 166 * SQUASH], [cx + Math.cos(b) * 166, cy + Math.sin(b) * 166 * SQUASH], [cx + Math.cos(b) * 116, cy + Math.sin(b) * 116 * SQUASH]]), "#8461b4"); }
    p.draw(oval(cx, cy, 112, 112 * SQUASH), { fill: "#3f3d7d", w: 2.6, ink: "#2c2a5c" });
    const river: P[] = [[-30, 330], [60, 344], [150, 420], [cx, 446], [470, 420], [560, 344], [660, 330]];
    road(p, smooth(river, false), 40, "#a98ad8", "#3e8fae", null); road(p, smooth(river.map(([x, y]): P => [x, y + 4]), false), 2.5, "#8fd6e8", "#8fd6e8", null);
    for (const x of [186, 436]) { p.draw(poly([[x - 28, 402], [x + 28, 398], [x + 28, 452], [x - 28, 456]]), { fill: C.brown, w: 2.4 }); for (let i = 0; i < 5; i++) p.ink(line([x - 27, 412 + i * 10], [x + 27, 408 + i * 10]), 1.4); p.ink(line([x - 28, 402], [x - 28, 456]), 5, C.red).ink(line([x + 28, 398], [x + 28, 452]), 5, C.red); }
    for (const [x, y, c, s] of [[110, 240, "#f58fa6", 1], [540, 236, "#ffd86b", 1.1], [90, 500, "#8fd6e8", 1.1], [548, 486, "#f58fa6", 1], [cx, 548, "#ffd86b", 0.9]] as const) { p.fill(oval(x, y, 34 * s, 17 * s), "rgba(255,255,255,.12)").ink(arc(x, y, 24 * s, 11 * s, 3.5, 5.6), 3, c).ink(arc(x, y + 2, 15 * s, 6 * s, 0.4, 2.4), 2.4, c); }
    // koi in the canal
    for (const [x, y, a] of [[84, 366, 0.7], [300, 446, 0.05], [530, 372, -0.7]] as const) p.at(x, y, () => { p.draw(smooth([[-12, 0], [-2, -6], [10, -3], [13, 0], [10, 3], [-2, 6]]), { fill: C.white, w: 1.5 }).fill(oval(2, -1, 4, 3), C.orange).draw(poly([[-11, 0], [-19, -6], [-17, 0], [-19, 6]]), { fill: C.orange, w: 1.3 }); }, a);
    const glowLamp = (x: number, y: number, c: string): void => { p.fill(oval(x, y, 34, 27), "rgba(255,190,90,.16)").fill(oval(x, y, 20, 16), "rgba(255,200,110,.24)").lantern(x, y, c, 1.35); };
    for (const [x, y, c] of [[34, 110, C.red], [78, 54, C.orange], [28, 220, C.orange], [592, 200, C.red], [596, 110, C.orange], [26, 440, C.red], [598, 440, C.orange]] as const) glowLamp(x, y, c);
  }
  if (id === "circus") {
    for (let i = 0; i < 28; i++) if (i % 2) { const a = (i / 28) * Math.PI * 2, b = ((i + 1) / 28) * Math.PI * 2; p.fill(poly([[cx, cy], [cx + Math.cos(a) * 900, cy + Math.sin(a) * 900], [cx + Math.cos(b) * 900, cy + Math.sin(b) * 900]]), "#fbdcae"); }
    p.draw(oval(cx, cy, 178, 178 * SQUASH), { fill: "#e96a5b", w: 3, ink: "#a8443f" });
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, b = a + Math.PI / 20; p.fill(poly([[cx + Math.cos(a) * 128, cy + Math.sin(a) * 128 * SQUASH], [cx + Math.cos(a) * 174, cy + Math.sin(a) * 174 * SQUASH], [cx + Math.cos(b) * 174, cy + Math.sin(b) * 174 * SQUASH], [cx + Math.cos(b) * 128, cy + Math.sin(b) * 128 * SQUASH]]), "#fff3dc"); }
    p.draw(oval(cx, cy, 124, 124 * SQUASH), { fill: "#f3cf8c", w: 2.8, ink: "#b8803f" }); tufts(p, cx - 90, cy - 50, 180, 110, 26, 5, "#d6a557");
    for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) p.draw(poly([[cx - 126 + i * 28 + 14, 440 + k * 24], [cx - 126 + i * 28 + 28, 452 + k * 24], [cx - 126 + i * 28 + 14, 464 + k * 24], [cx - 126 + i * 28, 452 + k * 24]]), { fill: (i + k) % 2 ? "#8ed0c6" : "#fff3dc", w: 1.3, ink: "#6faea4" });
    for (const s of [-1, 1]) {
      const pts: P[] = Array.from({ length: 7 }, (_, i): P => [cx + s * (300 - i * 16), 60 + i * i * 7 + i * 22]);
      p.ink(smooth(pts, false), 2.2);
      pts.slice(0, -1).forEach((q, i) => { const n = pts[i + 1]!, mx = (q[0] + n[0]) / 2, my = (q[1] + n[1]) / 2; p.draw(poly([[q[0], q[1] + 3], [n[0], n[1] - 3], [mx - s * 17, my + 9]]), { fill: [C.red, C.yellow, C.teal, C.lilac][i % 4]!, w: 1.7 }); });
    }
    for (const [x, y, c] of [[52, 330, C.lilac], [86, 296, C.teal], [560, 316, C.pink], [590, 284, C.yellow]] as const) { p.ink(smooth([[x, y + 18], [x + 5, y + 36], [x - 2, y + 54]], false), 1.6); p.draw(smooth([[x, y + 20], [x - 17, y], [x - 12, y - 18], [x, y - 23], [x + 12, y - 18], [x + 17, y]]), { fill: c, sh: 6, hi: 4, w: 2.2 }); }
    for (const [x, y, c] of [[70, 470, C.yellow], [556, 470, C.red], [40, 210, C.teal], [586, 176, C.lilac], [110, 540, C.pink], [520, 548, C.teal]] as const) p.star(x, y, 12, c, 2);
  }
  // inserts under the ball: arrows up from the flippers
  for (const [x, y, a] of [[232, 548, -0.18], [390, 548, 0.18], [246, 508, -0.18], [376, 508, 0.18]] as const) arrowInsert(p, x, y, a, 1.15, id === "night" ? "#ffb454" : C.coral, INK);
}

export function letterInserts(p: Pen, lit: boolean[], id: string): void {
  T.LETTER_LANES.forEach((l, i) => {
    const on = lit[i]!;
    if (on) p.fill(oval(px(l.x), py(l.y), 30, 24), `rgba(${THEME[id]!.glow},.6)`);
    p.draw(oval(px(l.x), py(l.y), 21, 17), { fill: on ? "#fff2a0" : "#c96a52", w: 2.4, hi: 3 }).text("BOI"[i]!, px(l.x), py(l.y) + 1.5, 21, on ? C.red : "#8b3c36");
  });
}
/** The ring of lamps round Big Boi. It fills as the score nears the goal. */
export const RING = 24;
export const ringLamp = (i: number): P => { const a = Math.PI / 2 + ((i + 0.5) / RING) * Math.PI * 2; return [px(T.BOI.x) + Math.cos(a) * 91, py(T.BOI.y) + Math.sin(a) * 91 * SQUASH]; };

// ---------- rails ----------
function tube(p: Pen, pts: V[], w: number, top: string, side: string, lift = 9): void {
  const s = line(...pts.map(pt)), up: Shape = { pts: s.pts.map(([x, y]) => [x, y - lift]), closed: false };
  const c = p.c;
  const run = (q: Shape, k: number, color: string): void => { c.beginPath(); p.trace(q); c.lineWidth = k; c.strokeStyle = color; c.stroke(); };
  c.save(); c.translate(6, 7); run(s, w + 3, "rgba(60,20,50,.22)"); c.restore();
  run(s, w + 5, INK); for (let k = 0; k <= lift; k += 2) run({ pts: s.pts.map(([x, y]) => [x, y - k]), closed: false }, k === 0 ? w + 5 : w + 5, INK);
  for (let k = 0; k <= lift; k += 2) run({ pts: s.pts.map(([x, y]) => [x, y - k]), closed: false }, w, side);
  run(up, w + 2.6, INK); run(up, w - 1.5, top);
  c.save(); c.translate(-w * 0.18, -w * 0.18); run(up, w * 0.22, "rgba(255,255,255,.75)"); c.restore();
}
function post(p: Pen, x: number, y: number, r: number, cap: string): void {
  p.fill(oval(x + 4, y + 4, r * 1.2, r), "rgba(60,20,50,.25)").draw(rect(x - r * 0.8, y - 15, r * 1.6, 15, 2), { fill: C.steel, sh: 3, w: 2 }).draw(oval(x, y - 15, r, r * 0.8), { fill: cap, hi: 2, w: 2 });
}
function sling(p: Pen, v: V[], id: string, side: number): void {
  const q = v.map(pt), mid: P = [(q[0]![0] + q[1]![0] + q[2]![0]) / 3, (q[0]![1] + q[1]![1] + q[2]![1]) / 3], lift = 13;
  const s = round(q, 7), up: Shape = { pts: s.pts.map(([x, y]) => [x, y - lift]), closed: true };
  p.c.save(); p.c.translate(7, 6); p.fill(s, "rgba(60,20,50,.25)"); p.c.restore();
  p.ink(s, 13).ink(s, 8, C.white);
  p.draw({ pts: up.pts.map(([x, y]) => [mid[0] + (x - mid[0]) * 0.94, mid[1] - lift + (y - mid[1] + lift) * 0.94 + 5]), closed: true }, { fill: "#5a2a3c", w: 2.4 });
  const top: Shape = { pts: up.pts.map(([x, y]) => [mid[0] + (x - mid[0]) * 0.94, mid[1] - lift + (y - mid[1] + lift) * 0.94]), closed: true };
  if (id === "street") {
    p.draw(top, { fill: C.red, hi: 3, w: 0 });
    p.within(top, () => { const a = q[1]!; p.ink(line([q[0]![0], q[0]![1] - lift], [a[0], a[1] - lift], [q[2]![0], q[2]![1] - lift]), 17, "#4f9a48").ink(line([q[0]![0], q[0]![1] - lift], [a[0], a[1] - lift], [q[2]![0], q[2]![1] - lift]), 10, "#d6eeb0"); });
    for (const [u, w] of [[10, -14], [16, 2], [25, 8], [11, -30]] as const) p.fill(oval(mid[0] - side * 4 + side * (u - 14), mid[1] - lift + w + 6, 2.1, 3.2), INK);
  } else if (id === "night") {
    p.draw(top, { fill: C.white, sh: 5, w: 0 }); p.within(top, () => p.fill(rect(q[1]![0] - 60, mid[1] - lift + 5, 120, 60), "#2c4a3e"));
    p.fill(oval(mid[0] - 4, mid[1] - 21, 1.8), INK).fill(oval(mid[0] + 5, mid[1] - 21, 1.8), INK);
  } else {
    p.draw(top, { fill: C.yellow, w: 0 }); p.within(top, () => { for (let i = -6; i < 8; i += 2) p.fill(poly([[mid[0] + i * 12, mid[1] - 90], [mid[0] + i * 12 + 12, mid[1] - 90], [mid[0] + i * 12 + 12, mid[1] + 60], [mid[0] + i * 12, mid[1] + 60]]), C.red); }); p.star(mid[0], mid[1] - lift, 10, C.white, 1.8);
  }
  p.ink(top, 2.6);
  for (const k of q) p.draw(oval(k[0] + (mid[0] - k[0]) * 0.2, k[1] - lift + (mid[1] - k[1]) * 0.2, 3), { fill: C.steel, w: 1.4 });
}

// ---------- the cabinet ----------
export const GLASS = { x: 18, y: 14, w: 756, h: 146 };
export const DISPLAY_BOX = { x: 206, y: 30, w: 380, h: 78 };
/** The lit picture behind the table. `ext` is how far it runs past the cabinet on each side. */
export function backglass(p: Pen, id: string, ext = 0): void {
  const t = THEME[id]!, up = FY - 176, g = { x: GLASS.x - ext, y: GLASS.y, w: GLASS.w + ext * 2, h: GLASS.h + up }, big = 0.88 + up / 260;
  p.draw(rect(g.x - 4, g.y + 6, g.w + 8, g.h + 12, 12), { fill: t.cabDark, w: 3.4 }).draw(rect(g.x - 4, g.y - 6, g.w + 8, g.h + 10, 12), { fill: t.cab, hi: 4, w: 3.2 });
  const s = rect(g.x + 9, g.y + 6, g.w - 18, g.h - 15, 6);
  p.draw(s, { fill: t.sky[0], w: 2.6 });
  p.within(s, () => {
    p.fill(oval(396, 190 + up, 520 + ext, 110 + up * 0.4), t.sky[1]);
    const r = rnd(12), left = -Math.ceil(ext / 30) * 30, n = 26 + Math.ceil(ext / 30) * 2;
    if (id === "night") { for (let i = 0; i < 40 + ext / 8; i++) p.fill(oval(g.x + 12 + r() * (g.w - 24), 22 + r() * (70 + up), 1.2 + r()), "#fff3c4"); }
    else if (id === "street") for (const [x, y, k] of [[90, 46, 1], [660, 40, 1.2], [180, 62, 0.8], [-160, 50, 1.3], [940, 60, 1.1], [-330, 70, 0.9], [1120, 44, 1]] as const) p.fill(smooth([[x - 30 * k, y + 8], [x - 20 * k, y - 6 * k], [x, y - 13 * k], [x + 18 * k, y - 6 * k], [x + 32 * k, y + 8]]), "rgba(255,255,255,.8)");
    else for (let i = 0; i < 24; i++) if (i % 2) { const a = Math.PI + (i / 24) * Math.PI, b = Math.PI + ((i + 1) / 24) * Math.PI, R = 700 + ext; p.fill(poly([[396, 170 + up], [396 + Math.cos(a) * R, 170 + up + Math.sin(a) * R], [396 + Math.cos(b) * R, 170 + up + Math.sin(b) * R]]), "rgba(255,255,255,.25)"); }
    // rows of houses behind
    const y0 = 160 + up;
    for (let i = 0; i < n; i++) { const x = left + 20 + i * 30, hh = 26 + r() * (34 + up * 0.5); p.draw(poly([[x, y0], [x, y0 - 2 - hh], [x + 14, y0 - 12 - hh], [x + 28, y0 - 2 - hh], [x + 28, y0]]), { fill: id === "night" ? ["#453d80", "#54468f", "#3b3673"][i % 3]! : ["#f3a98a", "#f7cf8e", "#e78f86"][i % 3]!, w: 1.4, ink: id === "night" ? "#2c2a5c" : "#a85d58" }); if (r() < 0.8) p.fill(rect(x + 10, y0 + 2 - hh, 7, 8), id === "night" ? "#ffd86b" : "#fff0c0"); }
    // the parts line up in front, with Big Boi among them
    const cast: [A.Draw, number][] = id === "street" ? [[A.soda, 50], [A.octo, 704], [A.toaster, 640], [B.gumball, 748]] : id === "night" ? [[A.noodle, 48], [A.steamer, 704], [A.tea, 640], [B.lamp, 748]] : [[B.jack, 46], [B.ferris, 704], [B.rocket, 640], [B.piggy, 750]];
    const more: A.Draw[] = id === "street" ? [A.milk, B.mushroom, A.cake, B.hive, B.clock, A.sushi] : id === "night" ? [A.boba, B.camera, A.octo, B.bird, A.sushi, B.rocket] : [B.gumball, A.cake, B.clock, B.camera, B.plant, B.jack];
    for (let i = 0; 54 + i * 78 < ext; i++) cast.push([more[i % 6]!, -34 - i * 78], [more[(i + 3) % 6]!, 826 + i * 78]);
    cast.forEach(([f, x], i) => p.at(x, y0 - 12 + (i % 2) * 5, () => f(p, { lit: true, step: 0 }), 0, i > 3 ? 0.88 : big));
    p.at(136, y0 - 9, () => { BOI[id]!(p, { hit: false, blink: false }); pupils(p, id, 0.6, 0.4); }, 0, big + 0.1);
  });
  p.ink(s, 2.8);
  // the score display
  const d = DISPLAY_BOX;
  p.draw(rect(d.x - 12, d.y - 8, d.w + 24, d.h + 40, 14), { fill: t.trim, hi: 3.5, sh: 5, w: 3 }).draw(rect(d.x, d.y, d.w, d.h, 8), { fill: "#3a1f33", w: 2.6 });
  for (let i = 0; i < 17; i++) p.draw(oval(d.x + 6 + (i * (d.w - 12)) / 16, d.y + d.h + 25, 2.6), { fill: C.butter, w: 1 });
}
/** The coin door and the front of the cabinet, below the glass. */
function front(p: Pen, id: string): void {
  const t = THEME[id]!, y = FY + py(T.H) + 6;
  if (APRON > 60) {
    p.draw(rect(30, y, 732, APRON + 20, 10), { fill: t.cab, hi: 4, w: 3.2 });
    p.within(rect(30, y, 732, APRON + 20, 10), () => { for (let i = -2; i < 16; i++) p.fill(poly([[i * 60, y + 66], [i * 60 + 30, y + 66], [i * 60 - 60, y + APRON + 30], [i * 60 - 90, y + APRON + 30]]), "rgba(255,255,255,.07)"); });
    p.ink(line([30, y + 63], [762, y + 63]), 3);
  } else p.draw(rect(30, y, 732, 57, 10), { fill: t.cab, sh: 7, hi: 4, w: 3.2 });
  p.draw(rect(268, y + 9, 212, 45, 6), { fill: C.steel, sh: 6, hi: 3, w: 2.6 });
  for (const [x, yy] of [[275, y + 16], [473, y + 16], [275, y + 47], [473, y + 47]] as const) p.draw(oval(x, yy, 2.4), { fill: "#8e98a5", w: 1.1 });
  for (const x of [300, 448]) p.draw(rect(x - 12, y + 16, 24, 31, 4), { fill: "#8e98a5", w: 2 }).draw(rect(x - 2.5, y + 21, 5, 17, 2), { fill: INK, w: 1 });
  // flipper buttons and pinstripes
  for (const x of [66, 196]) void x;
  p.text("BIG BOI", 148, y + 32, 27, C.white, { outline: INK, ow: 7, rot: -0.03 });
  for (let i = 0; i < 3; i++) p.star(520 + i * 38, y + 32, 13 - i * 2, i % 2 ? C.white : t.trim, 2);
}

/** The rest of the machine, for a screen wider than the table: its body runs out to both edges. */
export function paintBody(p: Pen, id: string, x0: number, x1: number, y1: number): void {
  const t = THEME[id]!;
  p.fill(rect(x0, -20, x1 - x0, y1 + 40), t.cab);
  p.within(rect(x0, FY - 20, x1 - x0, y1), () => {
    for (const s of [-1, 1]) {
      const e = s < 0 ? 30 : 762, far = s < 0 ? x0 : x1, at = (k: number, y: number): P => [e + (far - e) * k, y];
      for (const [k, color] of [[0, t.cabDark], [0.05, t.trim], [0.075, t.cab]] as const) p.fill(smooth([at(0.12 + k, FY - 60), at(0.7 + k, FY + 90), at(0.34 + k, FY + 330), at(0.8 + k, FY + 560), at(0.6 + k, y1 + 60), at(1.3, y1 + 60), at(1.3, FY - 60)]), color);
      const r = rnd(4 + s); for (let i = 0; i < 12; i++) p.star(e + (far - e) * (0.1 + r() * 0.85), FY + 30 + r() * (y1 - FY - 60), 6 + r() * 9, i % 3 ? t.cabLight : t.trim, 0);
    }
  });
}
export function paintCabinet(p: Pen, id: string, glass = true): void {
  const t = THEME[id]!, w = px(T.W), h = py(T.H);
  p.c.save(); p.c.translate(16, 16); p.fill(rect(30, FY - 14, 732, h + 82, 16), "rgba(60,20,50,.25)"); p.c.restore();
  p.draw(rect(30, FY - 24, 732, h + 60, 14), { fill: t.cabDark, w: 3.4 }).draw(rect(36, FY - 18, 720, h + 40, 10), { fill: t.cab, hi: 5, w: 0 });
  p.c.save(); p.c.translate(FX, FY);
  const well = poly([...T.OUTER.map(pt), pt([T.W, 42.4]), pt([T.LANE_X, 42.4]), pt([2 * T.MID - 7.6, 42.4]), pt([7.6, 42.4])]);
  // the corners above the arch are part of the cabinet, dressed in the table's colours
  p.within(rect(0, -8, w, h + 10), () => {
    p.fill(rect(-5, -10, w + 10, h + 20), t.cabDark);
    for (let i = 0; i < 9; i++) { p.star(16 + (i % 3) * 26, 14 + Math.floor(i / 3) * 24, 6, t.trim, 1.3); p.star(w - 16 - (i % 3) * 26, 14 + Math.floor(i / 3) * 24, 6, t.trim, 1.3); }
  });
  p.within(well, () => {
    const deep = UY / UY0; p.c.save(); p.c.scale(1, deep); field(p, id); p.c.restore();
    // shade under the top arch and beside the walls
    thick(p, line(...T.OUTER.map(pt)), 26, "rgba(70,24,50,.13)");
    // the plunger lane
    p.fill(rect(px(T.LANE_X), py(10), px(3), py(34)), t.cabDark); p.c.save(); p.c.scale(1, deep); for (let i = 0; i < 9; i++) p.draw(poly([[px(32.65) - 13, 560 - i * 44], [px(32.65), 546 - i * 44], [px(32.65) + 13, 560 - i * 44], [px(32.65) + 13, 568 - i * 44], [px(32.65), 554 - i * 44], [px(32.65) - 13, 568 - i * 44]]), { fill: i % 2 ? t.cabLight : t.trim, w: 1.5 }); p.c.restore();
    // the drain
    const mouth = poly([pt([7.6, 43.6]), pt([4.6, 41.1]), pt([10.6, 38.9]), pt([20.5, 38.9]), pt([26.5, 41.1]), pt([23.5, 43.6])]);
    p.draw(smooth([pt([8.2, 43.6]), pt([10.4, 40.6]), pt([T.MID, 39.4]), pt([20.7, 40.6]), pt([22.9, 43.6])]), { fill: "#3f2233", w: 3 }); void mouth;
  });
  // rails, wire guides, posts
  tube(p, T.OUTER, 13, t.rail, t.railDark); tube(p, [[T.LANE_X, 10.4], [T.LANE_X, 42]], 9, t.rail, t.railDark); tube(p, T.RIGHT_SLOPE, 9, t.rail, t.railDark, 6);
  tube(p, T.GUIDE_L, 6.5, "#f4f7f8", "#8f9aa8", 7); tube(p, T.GUIDE_R, 6.5, "#f4f7f8", "#8f9aa8", 7);
  sling(p, T.SLING_L, id, 1); sling(p, T.SLING_R, id, -1);
  for (const x of T.LANE_POSTS) { tube(p, [[x, T.LANE_TOP], [x, T.LANE_BOTTOM]], 8, C.red, "#a92f35", 8); post(p, px(x), py(T.LANE_BOTTOM) + 2, 7, C.yellow); }
  const b = id === "night" ? ["#4c9a72", "#2f6d55"] : id === "circus" ? ["#8ed0c6", "#4e9c92"] : ["#7fbd5c", "#4c8a45"];
  for (const [x, y, k] of [[8, 566, 1], [-2, 540, 0.8], [612, 566, 0.95], [6, 84, 1.05], [28, 52, 0.85], [54, 26, 0.9], [676, 88, 0.9], [650, 48, 0.8]] as const) bush(p, x, (y * UY) / UY0, k, b[0]!, b[1]!);
  p.c.restore();
  // screws, side buttons
  if (glass) for (const y of [FY + 60, FY + 330]) for (const x of [40, 752]) p.draw(oval(x, y, 4.4), { fill: C.steel, w: 1.6 }).ink(line([x - 2.5, y - 1.5], [x + 2.5, y + 1.5]), 1.4);
  if (glass) backglass(p, id);
  front(p, id);
}

/** The desk the machine stands on, with a few giant objects of the full-sized world. */
export function paintDesk(p: Pen, id: string, w: number, h: number): void {
  const t = THEME[id]!, r = rnd(5);
  p.fill(rect(-10, -10, w + 20, h + 20), t.desk);
  for (let y = 20; y < h; y += 58) for (let x = (Math.floor(y / 58) % 2) * 40; x < w + 40; x += 80) { const k = r(); if (id === "circus") p.fill(oval(x, y, 7), t.deskMark); else if (id === "night") p.star(x, y, 5 + k * 3, t.deskMark, 0); else p.ink(line([x - 9, y], [x + 9, y]), 4, t.deskMark).ink(line([x, y - 9], [x, y + 9]), 4, t.deskMark); }
}
void cushion; void arcPts; void join;

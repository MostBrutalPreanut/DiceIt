/**
 * The pen. Every picture in the game is drawn with it, in code: no image files and no image model.
 *
 * A shape is a list of points. Before it reaches the canvas every point is pushed a little by a noise field that
 * depends only on where the point is, so lines waver like a hand's while neighbouring shapes still meet.
 */
export type P = [number, number];
export interface Shape {
  pts: P[];
  closed: boolean;
}
export type Ctx = CanvasRenderingContext2D;

export const INK = "#3a2228";
export const DISPLAY = "Rammetto One";
export const BODY = "Grandstander";

export const C = {
  cream: "#fff0d4", paper: "#fdf6e6", red: "#e4483c", coral: "#f4735c", orange: "#f79a3b", yellow: "#fbc93d", butter: "#ffe08a",
  green: "#86bd58", leaf: "#5f9f4c", pine: "#3d7a50", teal: "#3fa99f", mint: "#a9dcc3", sky: "#8fd0e8", blue: "#4a8fd4", navy: "#36507f",
  lilac: "#a58ad4", pink: "#f8a3b8", rose: "#e86d8d", wood: "#d09552", brown: "#9c623c", bark: "#6b4030", dark: "#573238", glass: "#c5ebea",
  steel: "#c9d3d8", white: "#fffdf6", gold: "#f3b62f",
} as const;

// ---------- noise ----------
function hash(x: number, y: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
export function noise(x: number, y: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** A small seeded random stream for scattering leaves, stones and spots. */
export function rnd(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

// ---------- shapes ----------
const TAU = Math.PI * 2;
export function poly(pts: P[], closed = true): Shape {
  const out: P[] = [];
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const a = pts[i]!, b = pts[(i + 1) % pts.length]!;
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6));
    for (let k = 0; k < steps; k++) out.push([a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps]);
  }
  if (!closed) out.push(pts[pts.length - 1]!);
  return { pts: out, closed };
}
/** A polygon with rounded corners. */
export function round(pts: P[], r: number): Shape {
  const out: P[] = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i]!, a = pts[(i + n - 1) % n]!, b = pts[(i + 1) % n]!;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]) || 1, lb = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
    const ra = Math.min(r, la / 2), rb = Math.min(r, lb / 2);
    const s: P = [p[0] + ((a[0] - p[0]) * ra) / la, p[1] + ((a[1] - p[1]) * ra) / la];
    const e: P = [p[0] + ((b[0] - p[0]) * rb) / lb, p[1] + ((b[1] - p[1]) * rb) / lb];
    for (let k = 0; k <= 6; k++) {
      const t = k / 6, m = 1 - t;
      out.push([m * m * s[0] + 2 * m * t * p[0] + t * t * e[0], m * m * s[1] + 2 * m * t * p[1] + t * t * e[1]]);
    }
  }
  return poly(out);
}
export const rect = (x: number, y: number, w: number, h: number, r = 0): Shape =>
  r > 0 ? round([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], r) : poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
export function arcPts(cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = TAU): P[] {
  const n = Math.max(6, Math.ceil((Math.abs(a1 - a0) * Math.max(rx, ry)) / 3.2));
  return Array.from({ length: n + 1 }, (_, i): P => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });
}
export const oval = (cx: number, cy: number, rx: number, ry = rx): Shape => ({ pts: arcPts(cx, cy, rx, ry).slice(0, -1), closed: true });
export const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number): Shape => ({ pts: arcPts(cx, cy, rx, ry, a0, a1), closed: false });
/** A smooth curve through the points given (Catmull-Rom). */
export function smooth(pts: P[], closed = true): Shape {
  const n = pts.length, out: P[] = [];
  const at = (i: number): P => (closed ? pts[(i + n) % n]! : pts[Math.max(0, Math.min(n - 1, i))]!);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    const steps = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 4));
    for (let k = 0; k < steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t;
      const f = (j: 0 | 1): number => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  if (!closed) out.push(pts[n - 1]!);
  return { pts: out, closed };
}
export const join = (...parts: P[][]): Shape => poly(parts.flat());
export const line = (...pts: P[]): Shape => poly(pts, false);
export const move = (s: Shape, dx: number, dy: number, k = 1): Shape => ({ pts: s.pts.map(([x, y]) => [x * k + dx, y * k + dy]), closed: s.closed });

/** The wall of a can: straight sides, a curved foot, a curved shoulder. `q` is the squash of its circles. */
export const wall = (cx: number, top: number, foot: number, r: number, q = 0.34, r2 = r): Shape =>
  join(arcPts(cx, top, r2, r2 * q, Math.PI, 0).map(([x, y]): P => [x, 2 * top - y]), arcPts(cx, foot, r, r * q, 0, Math.PI));
/** A band round a can between two heights. */
export const band = (cx: number, y0: number, y1: number, r: number, q = 0.34, a0 = 0, a1 = Math.PI): Shape =>
  join(arcPts(cx, y0, r, r * q, a0, a1), arcPts(cx, y1, r, r * q, a1, a0));

// ---------- the pen ----------
export interface Style {
  fill?: string | null;
  /** Outline width; 0 draws none. */
  w?: number;
  ink?: string;
  /** How far the shadow comes in from the lower right. */
  sh?: number;
  shade?: string;
  /** How far the light comes in from the upper left. */
  hi?: number;
  light?: string;
}

export class Pen {
  c: Ctx;
  wob: number;
  seed: number;
  constructor(c: Ctx, seed = 1, wob = 0.75) {
    this.c = c; this.seed = seed; this.wob = wob;
    c.lineCap = "round"; c.lineJoin = "round";
  }
  private w(p: P): P {
    const s = this.seed * 17.3;
    return [p[0] + (noise(p[0] * 0.09 + s, p[1] * 0.09) - 0.5) * 2 * this.wob, p[1] + (noise(p[0] * 0.09, p[1] * 0.09 + s + 50) - 0.5) * 2 * this.wob];
  }
  trace(s: Shape, dx = 0, dy = 0): void {
    const c = this.c;
    s.pts.forEach((p, i) => {
      const q = this.w(p);
      if (i === 0) c.moveTo(q[0] + dx, q[1] + dy);
      else c.lineTo(q[0] + dx, q[1] + dy);
    });
    if (s.closed) c.closePath();
  }
  /** Fill only. */
  fill(s: Shape, color: string): this {
    this.c.fillStyle = color; this.c.beginPath(); this.trace(s); this.c.fill();
    return this;
  }
  /** A line whose weight swells and thins like a brush pen's. */
  ink(s: Shape, w = 2.2, color: string = INK): this {
    const c = this.c, pts = s.pts.map((p) => this.w(p));
    if (s.closed) pts.push(pts[0]!);
    c.strokeStyle = color;
    let run = 0;
    for (let i = 0; i < pts.length - 1; i += 3) {
      c.beginPath(); c.moveTo(pts[i]![0], pts[i]![1]);
      for (let k = i + 1; k <= Math.min(i + 3, pts.length - 1); k++) { c.lineTo(pts[k]![0], pts[k]![1]); }
      run += 0.55;
      c.lineWidth = w * (0.78 + 0.44 * noise(run, this.seed * 3.1));
      c.stroke();
    }
    return this;
  }
  /** Fill, cel shadow, light edge, outline. */
  draw(s: Shape, st: Style): this {
    const c = this.c;
    if (st.fill) this.fill(s, st.fill);
    if (st.sh || st.hi) {
      c.save(); c.beginPath(); this.trace(s); c.clip();
      if (st.sh) {
        c.fillStyle = st.shade ?? "rgba(94,30,70,.24)";
        c.beginPath(); c.rect(-2000, -2000, 4000, 4000); this.trace(s, -st.sh, -st.sh * 0.45); c.fill("evenodd");
      }
      if (st.hi) {
        c.fillStyle = st.light ?? "rgba(255,255,255,.42)";
        c.beginPath(); c.rect(-2000, -2000, 4000, 4000); this.trace(s, st.hi, st.hi * 0.7); c.fill("evenodd");
      }
      c.restore();
    }
    if (st.w !== 0) this.ink(s, st.w ?? 2.4, st.ink);
    return this;
  }
  /** Draw inside a shape. */
  within(s: Shape, f: () => void): this {
    this.c.save(); this.c.beginPath(); this.trace(s); this.c.clip(); f(); this.c.restore();
    return this;
  }
  at(x: number, y: number, f: () => void, rot = 0, sx = 1, sy = sx): this {
    const c = this.c;
    c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (sx !== 1 || sy !== 1) c.scale(sx, sy); f(); c.restore();
    return this;
  }
  text(t: string, x: number, y: number, size: number, color: string, o: { font?: string; outline?: string; ow?: number; align?: CanvasTextAlign; rot?: number; max?: number; weight?: number } = {}): this {
    const c = this.c;
    c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot);
    c.font = `${o.weight ?? (o.font === BODY ? 800 : 400)} ${size}px "${o.font ?? DISPLAY}"`;
    c.textAlign = o.align ?? "center"; c.textBaseline = "middle";
    if (o.max) { const w = c.measureText(t).width; if (w > o.max) c.scale(o.max / w, o.max / w); }
    if (o.outline) { c.strokeStyle = o.outline; c.lineWidth = o.ow ?? size * 0.26; c.strokeText(t, 0, 0); }
    c.fillStyle = color; c.fillText(t, 0, 0);
    c.restore();
    return this;
  }

  // ---------- the street's stock pieces ----------
  /** A striped cloth awning with a scalloped hem. (x, y) is its top left. */
  awning(x: number, y: number, w: number, h: number, n: number, a: string, b: string, o: { bow?: number; flare?: number } = {}): this {
    const bow = o.bow ?? 0, fl = o.flare ?? 4;
    const top = (t: number): P => [x + w * t, y + Math.sin(t * Math.PI) * bow];
    const bot = (t: number): P => [x - fl + (w + 2 * fl) * t, y + h + Math.sin(t * Math.PI) * bow];
    this.fill(poly([bot(0), bot(1), [bot(1)[0], bot(1)[1] + 7], [bot(0)[0], bot(0)[1] + 7]]), "rgba(70,20,40,.28)");
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, p = bot(t0), q = bot(t1), m = bot((t0 + t1) / 2), d = (q[0] - p[0]) / 2;
      const s = join([top(t0), top(t1)], arcPts(m[0], m[1], d, Math.min(d, 5), 0, Math.PI));
      this.draw(s, { fill: i % 2 ? b : a, w: 1.5 });
    }
    this.within(poly([top(0), top(1), bot(1), bot(0)]), () => { this.fill(rect(x + w * 0.72, y - 5, w, h + 20), "rgba(94,30,70,.16)"); });
    return this.ink(line(top(0), top(0.5), top(1)), 2.4);
  }
  window(x: number, y: number, w: number, h: number, o: { fill?: string; frame?: string; cross?: boolean; sill?: string; r?: number } = {}): this {
    const f = o.frame ?? C.cream;
    this.draw(rect(x - 2.5, y - 2.5, w + 5, h + 5, (o.r ?? 2) + 1), { fill: f, w: 1.8 });
    const g = rect(x, y, w, h, o.r ?? 1.5);
    this.draw(g, { fill: o.fill ?? C.glass, w: 1.3 });
    this.within(g, () => {
      this.fill(poly([[x + w * 0.1, y + h], [x + w * 0.5, y], [x + w * 0.72, y], [x + w * 0.32, y + h]]), "rgba(255,255,255,.55)");
      this.fill(rect(x, y, w, 3), "rgba(70,20,40,.25)");
    });
    if (o.cross !== false) this.ink(line([x + w / 2, y], [x + w / 2, y + h]), 1.5).ink(line([x, y + h / 2], [x + w, y + h / 2]), 1.5);
    if (o.sill) this.draw(rect(x - 5, y + h + 2, w + 10, 4, 1), { fill: o.sill, w: 1.5 });
    return this;
  }
  /** An arched or square door with a knob. */
  door(x: number, y: number, w: number, h: number, color: string, o: { arch?: boolean; glass?: boolean } = {}): this {
    const s = o.arch ? join(arcPts(x + w / 2, y + w / 2, w / 2, w / 2, Math.PI, TAU), [[x + w, y + h], [x, y + h]]) : rect(x, y, w, h, 1);
    this.draw(s, { fill: color, w: 1.9, sh: 2.5 });
    if (o.glass !== false) this.draw(rect(x + w * 0.24, y + h * 0.2, w * 0.52, h * 0.3, 1.5), { fill: C.butter, w: 1.2 });
    return this.draw(oval(x + w * 0.76, y + h * 0.64, 1.4), { fill: C.gold, w: 0.9 });
  }
  /** A dark opening with warm light, goods on shelves and a counter. */
  counter(x: number, y: number, w: number, h: number, goods: string[], o: { top?: string; seed?: number } = {}): this {
    const s = rect(x, y, w, h, 1.5), r = rnd(o.seed ?? 5);
    this.draw(s, { fill: "#7d4038", w: 2 });
    this.within(s, () => {
      this.fill(rect(x, y + h * 0.35, w, h), "#a85a41").fill(oval(x + w / 2, y + 2, w * 0.4, h * 0.5), "rgba(255,206,110,.55)");
      for (let k = 0; k < 2; k++) {
        const sy = y + h * (0.42 + k * 0.36);
        for (let i = 0; i * 6 < w - 5; i++) this.draw(r() < 0.5 ? oval(x + 4 + i * 6, sy - 2.6, 2.4) : rect(x + 2 + i * 6, sy - 5.5, 4.2, 5.5, 1), { fill: goods[Math.floor(r() * goods.length)]!, w: 0.9 });
        this.ink(line([x, sy + 0.8], [x + w, sy + 0.8]), 1.6);
      }
    });
    this.ink(s, 2);
    return this.draw(rect(x - 3, y + h - 1, w + 6, 4.5, 1), { fill: o.top ?? C.wood, w: 1.7 });
  }
  leaf(x: number, y: number, a: number, len: number, color: string): this {
    return this.at(x, y, () => {
      this.draw(smooth([[0, 0], [len * 0.45, -len * 0.34], [len, 0], [len * 0.45, len * 0.34]]), { fill: color, w: 1.2 });
      this.ink(line([1, 0], [len * 0.7, 0]), 0.8);
    }, a);
  }
  /** A clump of ivy. */
  ivy(x: number, y: number, n: number, spread: number, seed = 1, tones: string[] = [C.leaf, C.green, C.pine]): this {
    const r = rnd(seed + 11);
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, d = Math.sqrt(r()) * spread;
      this.leaf(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, r() * TAU, 6 + r() * 3.5, tones[Math.floor(r() * tones.length)]!);
    }
    return this;
  }
  /** A trail of ivy leaves along a line. */
  vine(pts: P[], seed = 1): this {
    const s = smooth(pts, false), r = rnd(seed + 3);
    this.ink(s, 1.6, C.pine);
    for (let i = 1; i < s.pts.length; i += 2) this.leaf(s.pts[i]![0], s.pts[i]![1], r() * TAU, 5 + r() * 3, r() < 0.5 ? C.leaf : C.green);
    return this;
  }
  pot(x: number, y: number, k = 1, kind: "bush" | "flower" | "cactus" = "bush", color: string = C.coral): this {
    return this.at(x, y, () => {
      if (kind === "bush") this.draw(smooth([[-7, -7], [-8, -14], [-3, -19], [3, -20], [8, -14], [7, -7]]), { fill: C.leaf, sh: 3, w: 1.6 });
      if (kind === "cactus") this.draw(rect(-4, -20, 8, 15, 4), { fill: C.green, sh: 2.5, w: 1.6 }).ink(line([0, -17], [0, -9]), 0.9);
      if (kind === "flower") {
        this.ink(line([0, -6], [0, -16]), 1.5, C.pine);
        for (let i = 0; i < 5; i++) this.draw(oval(Math.cos(i * 1.257) * 4, -18 + Math.sin(i * 1.257) * 4, 3), { fill: C.white, w: 1 });
        this.draw(oval(0, -18, 2.4), { fill: C.yellow, w: 1 });
      }
      this.draw(poly([[-6, -8], [6, -8], [4.5, 0], [-4.5, 0]]), { fill: color, sh: 2.5, w: 1.6 }).draw(rect(-7, -10, 14, 3.5, 1), { fill: color, w: 1.5 });
    }, 0, k);
  }
  /** A small round white townsperson. */
  mochi(x: number, y: number, k = 1, o: { look?: number; hat?: string; color?: string; ears?: boolean } = {}): this {
    return this.at(x, y, () => {
      if (o.ears) for (const s of [-1, 1]) this.draw(smooth([[s * 2, -9], [s * 3.5, -17], [s * 6, -16], [s * 5.5, -8]]), { fill: o.color ?? C.white, w: 1.4 });
      this.draw(smooth([[-8, -2], [-7, -9], [0, -12], [7, -9], [8, -2], [5, 0.5], [-5, 0.5]]), { fill: o.color ?? C.white, w: 1.7, sh: 2.6, shade: "rgba(150,90,130,.25)" });
      const l = o.look ?? 0;
      this.fill(oval(-2.6 + l, -6, 1.1, 1.5), INK).fill(oval(2.6 + l, -6, 1.1, 1.5), INK).fill(oval(-5 + l, -3.8, 1.5, 0.9), C.pink).fill(oval(5 + l, -3.8, 1.5, 0.9), C.pink);
      if (o.hat) this.draw(poly([[-5, -10], [5, -10], [0, -18]]), { fill: o.hat, w: 1.4 });
    }, 0, k);
  }
  lantern(x: number, y: number, color: string, k = 1): this {
    return this.at(x, y, () => {
      this.ink(line([0, -9], [0, -6]), 1.4).draw(oval(0, 0, 5, 6), { fill: color, sh: 2.5, hi: 1.5, w: 1.5 });
      this.ink(arc(0, 0, 2, 6, -1.6, 1.6), 0.8).draw(rect(-3, -7, 6, 2), { fill: C.dark, w: 0.8 }).draw(rect(-3, 5, 6, 2), { fill: C.dark, w: 0.8 });
    }, 0, k);
  }
  star(x: number, y: number, r: number, color: string, w = 1.5): this {
    return this.draw(round(Array.from({ length: 10 }, (_, i): P => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.5 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), r * 0.15), { fill: color, w });
  }
  hatch(s: Shape, gap = 5, color = "rgba(58,34,40,.35)", w = 0.9): this {
    return this.within(s, () => {
      const xs = s.pts.map((p) => p[0]), ys = s.pts.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      for (let k = x0 - (y1 - y0); k < x1; k += gap) this.ink(line([k, y1], [k + (y1 - y0), y0]), w, color);
    });
  }
}

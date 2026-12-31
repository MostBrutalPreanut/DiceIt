/** The stage: two stacked canvases scaled to the window, a cache of baked pictures, text, and places to press. */
import { BODY, C, DISPLAY, INK, Pen } from "../art/ink.ts";
import type { Ctx } from "../art/ink.ts";
import { setShape } from "../art/cabinet.ts";

export interface Sprite { cv: HTMLCanvasElement; w: number; h: number; ax: number; ay: number; }
export interface Zone { id: string; x: number; y: number; w: number; h: number; act?: () => void; drag?: () => void; }
export interface Layout { portrait: boolean; w: number; h: number; cab: { x: number; y: number; k: number }; /** The front of the machine, below the playfield. */ apron: { x: number; y: number; w: number; h: number }; }

export class View {
  bg = document.createElement("canvas"); fg = document.createElement("canvas");
  b: Ctx; c: Ctx; pen: Pen;
  /** Device pixels for one stage unit, and where the stage's corner sits. */
  S = 1; ox = 0; oy = 0; dpr = 1;
  lay: Layout = { portrait: false, w: 1600, h: 900, cab: { x: 404, y: 0, k: 1 }, apron: { x: 434, y: 837, w: 732, h: 63 } };
  zones: Zone[] = [];
  mouse = { x: -999, y: -999, down: false, touch: false };
  private cache = new Map<string, Sprite>();
  stale = true;

  constructor(root: HTMLElement) {
    for (const cv of [this.bg, this.fg]) { cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;touch-action:none"; root.append(cv); }
    this.b = this.bg.getContext("2d")!; this.c = this.fg.getContext("2d")!; this.pen = new Pen(this.c, 2, 0);
    this.resize(); addEventListener("resize", () => this.resize());
  }
  resize(): void {
    const w = Math.max(200, innerWidth), h = Math.max(200, innerHeight);
    this.dpr = Math.min(2, devicePixelRatio || 1);
    // a wide screen shows the whole machine with its body out to both edges; any other screen is filled by the table
    const a = w / h, portrait = a < 1.5;
    if (portrait) {
      const k = 900 / 716, tall = a < 716 / 1031, H = tall ? Math.min(2100, 900 / a) : 1296, W = tall ? 900 : H * a, more = H / k - 1031;
      const uy = 15.6 + Math.min(4.4, (more * 0.45) / 42), fy = Math.round(176 + Math.min(60, more * 0.13)), apron = Math.round(H / k - fy - 42 * uy - 6);
      setShape(uy, fy, apron); const cab = { x: W / 2 - 396 * k, y: 0, k }, top = (fy + 42 * uy + 6) * k;
      this.lay = { portrait, w: W, h: H, cab, apron: { x: (W - 900) / 2, y: top, w: 900, h: H - top } };
    } else { const W = Math.min(2000, 900 * a); setShape(15.6, 176, 57); this.lay = { portrait, w: W, h: 900, cab: { x: W / 2 - 396, y: 0, k: 1 }, apron: { x: W / 2 - 366, y: 837, w: 732, h: 63 } }; }
    this.S = Math.min((w * this.dpr) / this.lay.w, (h * this.dpr) / this.lay.h);
    for (const cv of [this.bg, this.fg]) { cv.width = Math.round(w * this.dpr); cv.height = Math.round(h * this.dpr); }
    this.ox = (this.fg.width - this.lay.w * this.S) / 2; this.oy = (this.fg.height - this.lay.h * this.S) / 2;
    this.cache.clear(); this.stale = true;
    for (const c of [this.b, this.c]) { c.lineCap = "round"; c.lineJoin = "round"; }
  }
  toStage(clientX: number, clientY: number): { x: number; y: number } { return { x: (clientX * this.dpr - this.ox) / this.S, y: (clientY * this.dpr - this.oy) / this.S }; }
  /** Everything drawn inside `draw` is k times as large, on a stage that is k times as small. */
  zoom = 1;
  scaled(k: number, draw: () => void): void {
    if (k === 1 || this.zoom !== 1) { draw(); return; }
    const lay = this.lay, m = { x: this.mouse.x, y: this.mouse.y }, from = this.zones.length;
    this.lay = { ...lay, w: lay.w / k, h: lay.h / k, cab: { x: lay.cab.x / k, y: lay.cab.y / k, k: lay.cab.k / k }, apron: { x: lay.apron.x / k, y: lay.apron.y / k, w: lay.apron.w / k, h: lay.apron.h / k } }; this.mouse.x /= k; this.mouse.y /= k; this.zoom = k; this.c.save(); this.c.scale(k, k);
    draw();
    this.c.restore(); this.zoom = 1; this.lay = lay; this.mouse.x = m.x; this.mouse.y = m.y;
    for (const z of this.zones.slice(from)) { z.x *= k; z.y *= k; z.w *= k; z.h *= k; }
  }
  begin(): void { const c = this.c; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.fg.width, this.fg.height); c.setTransform(this.S, 0, 0, this.S, this.ox, this.oy); this.zones = []; }

  /** A picture drawn once and kept. (ax, ay) is where its own (0, 0) sits inside the box. */
  sprite(key: string, w: number, h: number, ax: number, ay: number, draw: (p: Pen) => void, o: { k?: number; wob?: number; seed?: number } = {}): Sprite {
    if (this.zoom !== 1) key += `@${this.zoom.toFixed(3)}`;
    const old = this.cache.get(key);
    if (old) return old;
    const k = this.S * (o.k ?? 1) * Math.max(1, this.zoom), cv = document.createElement("canvas");
    cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k);
    const c = cv.getContext("2d")!; c.setTransform(k, 0, 0, k, ax * k, ay * k);
    draw(new Pen(c, o.seed ?? [...key].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 97, o.wob ?? 0.7));
    const s = { cv, w, h, ax, ay }; this.cache.set(key, s);
    return s;
  }
  blit(s: Sprite, x: number, y: number, o: { sx?: number; sy?: number; rot?: number; alpha?: number; to?: Ctx } = {}): void {
    const c = o.to ?? this.c;
    if (o.alpha !== undefined) c.globalAlpha = o.alpha;
    if (o.rot || o.sx !== undefined || o.sy !== undefined) {
      c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(o.sx ?? 1, o.sy ?? o.sx ?? 1); c.drawImage(s.cv, -s.ax, -s.ay, s.w, s.h); c.restore();
    } else c.drawImage(s.cv, x - s.ax, y - s.ay, s.w, s.h);
    if (o.alpha !== undefined) c.globalAlpha = 1;
  }

  // ---------- text ----------
  title(t: string, x: number, y: number, size: number, color: string = C.white, o: { outline?: string | null; ow?: number; align?: CanvasTextAlign; max?: number; rot?: number } = {}): void {
    this.pen.text(t, x, y, size, color, { font: DISPLAY, ...(o.outline === null ? {} : { outline: o.outline ?? INK, ow: o.ow ?? Math.max(3, size * 0.26) }), align: o.align ?? "center", ...(o.max ? { max: o.max } : {}), ...(o.rot ? { rot: o.rot } : {}) });
  }
  label(t: string, x: number, y: number, size: number, color: string = INK, align: CanvasTextAlign = "left", max = 0): void { this.pen.text(t, x, y, size, color, { font: BODY, align, ...(max ? { max } : {}) }); }
  private lines(t: string, w: number, size: number): string[][] {
    const c = this.c, out: string[][] = [[]]; let x = 0;
    for (const word of t.split(" ")) {
      c.font = `${/\d/.test(word) ? 800 : 600} ${size}px "${BODY}"`;
      const ww = c.measureText(`${word} `).width;
      if (x + ww - size * 0.25 > w && x > 0) { out.push([]); x = 0; }
      out[out.length - 1]!.push(word); x += ww;
    }
    return out;
  }
  /** A paragraph. Numbers stand out; the type shrinks a little if the box is too short. */
  para(t: string, x: number, y: number, w: number, h: number, size = 16, color: string = INK, o: { center?: boolean; middle?: boolean; min?: number; num?: string } = {}): number {
    let ls = this.lines(t, w, size);
    while (ls.length * size * 1.17 > h && size > (o.min ?? 12)) { size -= 0.5; ls = this.lines(t, w, size); }
    const c = this.c, lh = size * 1.17; c.textBaseline = "middle"; c.textAlign = "left";
    if (o.middle) y += Math.max(0, (h - ls.length * lh) / 2);
    ls.forEach((l, i) => {
      const parts = l.map((word) => { const num = /\d/.test(word); c.font = `${num || word === "Mult" || word === "Mult." ? 800 : 600} ${size}px "${BODY}"`; return { word, num, w: c.measureText(`${word} `).width }; });
      let at = o.center ? x + (w - parts.reduce((a, q) => a + q.w, 0) + size * 0.25) / 2 : x;
      for (const q of parts) { const m = /^Mult\b/.test(q.word); c.font = `${q.num || m ? 800 : 600} ${size}px "${BODY}"`; c.fillStyle = q.num ? o.num ?? "#c5342f" : m ? o.num ?? "#c5342f" : color; c.fillText(q.word, at, y + lh * (i + 0.5)); at += q.w; }
    });
    return ls.length * lh;
  }

  // ---------- places to press ----------
  zone(z: Zone): boolean { this.zones.push(z); return this.over(z); }
  over(z: { x: number; y: number; w: number; h: number }): boolean { const m = this.mouse; return m.x >= z.x && m.x <= z.x + z.w && m.y >= z.y && m.y <= z.y + z.h; }
  hot(): Zone | undefined { for (let i = this.zones.length - 1; i >= 0; i--) if (this.over(this.zones[i]!)) return this.zones[i]; return undefined; }
}

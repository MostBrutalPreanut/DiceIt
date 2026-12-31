/** The live table: parts, Big Boi, balls, flippers, sparks and numbers, drawn over the painted cabinet. */
import * as A from "../art/parts-a.ts";
import * as B from "../art/parts-b.ts";
import { BOI, cushion, pupils } from "../art/boi.ts";
import { FX, FY, letterInserts, px, py, RING, ringLamp, THEME, UX, UY } from "../art/cabinet.ts";
import { ant, flipperShape, plungerKnob, sleepingCat, steelBall, vacuum } from "../art/extras.ts";
import { arc, C, INK, line, oval, poly, rect, smooth } from "../art/ink.ts";
import type { P, Pen } from "../art/ink.ts";
import { KIND, skirt, SQUASH } from "../art/skirt.ts";
import { part } from "../game/content.ts";
import type { Ev, Placed, Run } from "../game/run.ts";
import * as T from "../sim/table.ts";
import type { Sprite, View } from "./view.ts";

const ART = { ...A, ...B } as unknown as Record<string, A.Draw>;
interface Spark { x: number; y: number; vx: number; vy: number; g: number; t: number; life: number; r: number; color: string; kind: "dot" | "star" | "bit" | "coin"; rot: number; }
interface Pop { x: number; y: number; t: number; value: number; text: string; color: string; size: number; uid: number; }

/** Which picture of a part to show. */
export function stepOf(p: { id: string; state: number; count: number; grown: number }, run?: Run): number {
  switch (p.id) {
    case "boba": return p.state; case "cake": return run && run.party > 0 ? 8 : p.state; case "jack": return p.state; case "domino": return p.state & 7;
    case "rocket": return p.state; case "ferris": return p.state % 4; case "plant": return Math.min(4, Math.floor(p.grown / 50)); case "bird": return p.state ? 1 : 0; default: return 0;
  }
}
export function partSprite(v: View, id: string, o: { lit?: boolean; step?: number; level?: number; rot?: number } = {}): Sprite {
  const lit = o.lit ?? false, step = o.step ?? 0, level = o.level ?? 1, rot = o.rot ?? 0, d = part(id);
  return v.sprite(`p/${id}/${lit ? 1 : 0}/${step}/${level}/${rot}`, 200, 210, 100, 150, (p) => {
    const R = d.r * UX, stars = (y: number): void => { for (let i = 0; i < level; i++) if (level > 1) p.star((i - (level - 1) / 2) * 17, y, 9, C.yellow, 1.8); };
    if (id === "eraser") {
      const a = (rot / 8) * Math.PI, dx = Math.cos(a) * d.bar! * UX, dy = Math.sin(a) * d.bar! * UY, len = Math.hypot(dx, dy) + 9, s = Math.atan2(dy, dx);
      p.at(5, 6, () => p.fill(rect(-len, -8, len * 2, 16, 8), "rgba(60,20,50,.28)"), s);
      for (let k = 0; k < 10; k += 2) p.at(0, -k, () => p.draw(rect(-len, -8, len * 2, 16, 7), { fill: "#b9516c", w: 2.4 }), s);
      p.at(0, -10, () => B.eraser(p, len, { lit }), s); stars(16); return;
    }
    if (id === "domino") {
      p.fill(rect(-50, -4, 108, 20, 8), "rgba(60,20,50,.28)").draw(rect(-54, -10, 108, 21, 9), { fill: KIND.toy.dark, w: 2.6 }).draw(rect(-54, -14, 108, 20, 9), { fill: lit ? "#fff6c9" : KIND.toy.main, hi: 3, w: 2.2 });
      p.at(0, -5, () => B.domino(p, { lit, step })); stars(16); return;
    }
    if (id === "ketchup") {
      const a = (rot / 16) * Math.PI * 2;
      p.fill(oval(4, 5, R, R * SQUASH), "rgba(60,20,50,.25)").draw(oval(0, 0, R, R * SQUASH), { fill: KIND.tool.main, hi: 3, w: 2.4 }).draw(oval(0, 0, R * 0.84, R * SQUASH * 0.84), { fill: lit ? "#fff6c9" : KIND.tool.pale, w: 1.6 });
      p.c.save(); p.c.translate(0, -3); p.c.scale(1, SQUASH); p.c.rotate(a); B.ketchup(p, { lit, step: 0 }); p.c.restore(); stars(R * SQUASH); return;
    }
    if (id === "flipper") { p.at(rot % 2 ? 34 : -34, -4, () => { p.fill(oval(3, 9, 15, 11), "rgba(60,20,50,.25)").draw(oval(0, 4, 15, 11), { fill: KIND.tool.dark, w: 2.2 }); flipperShape(p, 72, 14, 8, rot % 2 ? Math.PI - 0.42 : 0.42); }); return; }
    skirt(p, R, d.kind, lit);
    p.at(0, -9, () => ART[id]!(p, { lit, step }));
    stars(R * SQUASH - 6);
  });
}
export const silhouette = (v: View, id: string, rot: number, color: string): Sprite => v.sprite(`shade/${id}/${rot}/${color}`, 200, 210, 100, 150, (p) => {
  const s = partSprite(v, id, { rot }); p.c.drawImage(s.cv, -100, -150, 200, 210); p.c.globalCompositeOperation = "source-in"; p.c.fillStyle = color; p.c.fillRect(-100, -150, 200, 210);
});

export class Live {
  v: View; run: Run;
  sparks: Spark[] = []; pops: Pop[] = []; slaps: { a: number; b: number; t: number }[] = []; rockets: { a: P; b: P; t: number }[] = []; birds: { x: number; y: number; t: number }[] = [];
  banner: { text: string; t: number; color: string } | null = null;
  shown = 0; shake = 0; pull = 0; time = 0; slingAt = [-9, -9]; dark = document.createElement("canvas"); trails = new Map<number, P[]>(); lampFlash = 0; look = { x: 0, y: 0 };
  calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  constructor(v: View, run: Run) { this.v = v; this.run = run; }

  burst(x: number, y: number, n: number, colors: string[], o: { speed?: number; kind?: Spark["kind"]; up?: number; g?: number; life?: number; r?: number } = {}): void {
    if (this.calm) n = Math.ceil(n / 4);
    for (let i = 0; i < n && this.sparks.length < 170; i++) { const a = Math.random() * 6.28, s = (o.speed ?? 170) * (0.35 + Math.random() * 0.65); this.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.8 - (o.up ?? 60), g: o.g ?? 420, t: 0, life: (o.life ?? 0.55) * (0.7 + Math.random() * 0.6), r: (o.r ?? 5) * (0.6 + Math.random() * 0.7), color: colors[i % colors.length]!, kind: o.kind ?? "dot", rot: Math.random() * 6 }); }
  }
  say(text: string, color: string): void { this.banner = { text, t: 0, color }; }
  on(e: Ev): void {
    const at = (uid: number): P => { const p = this.run.find(uid), q = p ? this.run.at(p) : T.BOI; return [px(q.x), py(q.y)]; };
    if (e.t === "hit") { this.burst(px(e.x), py(e.y) - 12, 5, [C.white, C.butter], { kind: "star", speed: 200 }); this.lampFlash = 1; if (!this.calm) this.shake = Math.min(4, this.shake + (e.id === "boi" ? 2.5 : 1)); }
    if (e.t === "pay") {
      const old = this.pops.find((p) => p.uid === e.uid && p.value > 0 && p.t < 0.45);
      const size = (n: number): number => Math.min(46, 17 + Math.log10(Math.max(1, n / 40)) * 11);
      if (old && e.uid) { old.value += e.points; old.t = Math.min(old.t, 0.1); old.size = size(old.value); }
      else this.pops.push({ x: px(e.x), y: py(e.y) - 20, t: 0, value: e.points, text: "", color: e.points >= 5000 ? C.yellow : C.white, size: size(e.points), uid: e.uid });
      if (e.points >= 5000) this.burst(px(e.x), py(e.y), 14, [C.yellow, C.coral, C.white, C.mint], { kind: "bit", speed: 280, life: 0.8 });
    }
    if (e.t === "say") { this.pops.push({ x: px(e.x) + (Math.random() - 0.5) * 24, y: py(e.y) - 24, t: 0, value: 0, text: e.text, color: { mult: "#ff8d78", coin: C.yellow, time: C.sky, note: C.white }[e.kind], size: 19, uid: -1 }); if (e.kind === "coin") this.burst(px(e.x), py(e.y), 5, [C.gold], { kind: "coin", up: 190, r: 8 }); }
    if (e.t === "sling") { this.slingAt[e.side === -1 ? 0 : 1] = this.time; this.burst(px(e.x), py(e.y) - 8, 4, [C.white], { kind: "star" }); }
    if (e.t === "slap") this.slaps.push({ a: e.from, b: e.to, t: 0 });
    if (e.t === "rocket") this.rockets.push({ a: at(e.from), b: at(e.to), t: 0 });
    if (e.t === "bird") this.birds.push({ x: px(e.x), y: py(e.y), t: 0 });
    if (e.t === "grow") { const [x, y] = at(e.uid); this.burst(x, y - 50, 10, [C.green, C.leaf, C.butter], { up: 130, kind: "star" }); }
    if (e.t === "ball") this.burst(px(e.x), py(e.y), 14, [C.red, C.yellow, C.blue, C.green, C.pink], { speed: 260, r: 7 });
    if (e.t === "drain") this.burst(px(e.x), py(41), 10, ["#c9b7d8", C.white], { up: 160 });
    if (this.pops.length > 16) this.pops.splice(0, this.pops.length - 16);
  }
  tick(dt: number): void {
    this.time += dt; this.shake = Math.max(0, this.shake - dt * 22); this.lampFlash = Math.max(0, this.lampFlash - dt * 4);
    this.shown += (this.run.score - this.shown) * Math.min(1, dt * 11); if (Math.abs(this.run.score - this.shown) < 1) this.shown = this.run.score;
    for (const s of this.sparks) { s.t += dt; s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.rot += dt * 7; }
    this.sparks = this.sparks.filter((s) => s.t < s.life);
    for (const l of [this.pops, this.slaps, this.rockets, this.birds]) for (const x of l) x.t += dt;
    this.pops = this.pops.filter((p) => p.t < 0.95); this.slaps = this.slaps.filter((s) => s.t < 0.36); this.rockets = this.rockets.filter((r) => r.t < 0.72); this.birds = this.birds.filter((b) => b.t < 1.35);
    if (this.banner && (this.banner.t += dt) > 1.5) this.banner = null;
    const b = this.run.sim.balls[0], tx = b ? Math.max(-1, Math.min(1, (b.x - T.BOI.x) / 9)) : 0, ty = b ? Math.max(-1, Math.min(1, (b.y - T.BOI.y) / 12)) : 0.2;
    this.look.x += (tx - this.look.x) * Math.min(1, dt * 9); this.look.y += (ty - this.look.y) * Math.min(1, dt * 9);
  }
  ring(x: number, y: number, r: number, color: string): void {
    const c = this.v.c; c.save(); c.setLineDash([11, 9]); c.lineDashOffset = -this.time * 22; c.beginPath(); c.ellipse(px(x), py(y), r * UX, r * UY, 0, 0, 7); c.fillStyle = "rgba(255,255,255,.14)"; c.fill(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3.6; c.strokeStyle = color; c.stroke(); c.restore();
  }

  /** `focus` is a part to point out: its circle is drawn. The canvas is already in cabinet units. */
  draw(o: { focus?: Placed | null; still?: boolean } = {}): void {
    const v = this.v, p = v.pen, run = this.run, c = v.c, id = run.table, th = THEME[id]!;
    c.save(); c.translate(FX, FY);
    // lamps in the floor
    const lit = run.live ? Math.floor(Math.min(1, run.score / run.goal) * RING + 0.001) : 0;
    const on = v.sprite(`lamp1/${id}`, 40, 40, 20, 20, (q) => { q.fill(oval(0, 0, 15, 12), `rgba(${th.glow},.55)`).draw(oval(0, 0, 7.5, 6), { fill: th.lampOn, w: 1.7 }); }), off = v.sprite(`lamp0/${id}`, 40, 40, 20, 20, (q) => { q.draw(oval(0, 0, 6.5, 5.2), { fill: th.lampOff, w: 1.5 }); });
    for (let i = 0; i < RING; i++) { const [x, y] = ringLamp(i), blink = this.lampFlash > 0.5 && i % 2 === 0; v.blit(i < lit || blink || (o.still && Math.floor(this.time * 3 + i) % 6 === 0) ? on : off, x, y); }
    const key = run.letters.map(Number).join("");
    v.blit(v.sprite(`bol/${id}/${key}`, 360, 80, 0, 40, (q) => { q.c.translate(-px(T.LETTER_LANES[0]!.x) + 40, -py(4.6)); letterInserts(q, run.letters, id); }), px(T.LETTER_LANES[0]!.x) - 40, py(4.6));
    if (run.phase === "play" && run.boss === "jam") for (const q of run.parts) v.blit(v.sprite("jam", 160, 120, 80, 60, (k) => { k.draw(smooth([[-62, 6], [-50, -26], [-18, -44], [26, -40], [56, -22], [64, 10], [44, 38], [6, 48], [-36, 40]]), { fill: "#d8466c", hi: 5, w: 2.6 }); }), px(q.x), py(q.y));
    if (o.focus) { const d = part(o.focus.id); if (d.ring) { this.ring(o.focus.x, o.focus.y, d.ring, KIND[d.kind].main); for (const q of run.inRing(o.focus, d.ring)) { c.beginPath(); c.ellipse(px(q.x), py(q.y), part(q.id).r * UX + 7, part(q.id).r * UY + 6, 0, 0, 7); c.lineWidth = 5; c.strokeStyle = C.white; c.stroke(); } } }

    // everything that stands up, from the back of the table to the front
    const list: { y: number; f: () => void }[] = [];
    for (const q of run.parts) list.push({ y: q.id === "ketchup" ? -1 : q.y, f: () => this.part(q, o.focus === q) });
    list.push({ y: T.BOI.y, f: () => this.boi() });
    for (const f of run.sim.flippers) list.push({ y: f.y - 0.5, f: () => {
      const dx = Math.cos(f.a) * f.len * f.side * UX, dy = Math.sin(f.a) * f.len * UY, a = Math.atan2(dy, dx), len = Math.hypot(dx, dy), x = px(f.x), y = py(f.y);
      const k = f.tag.startsWith("p") ? 0.9 : 1, shape = (yy: number, fill: string, g: number): void => { c.save(); c.translate(x, y + yy); c.rotate(a); c.beginPath(); c.arc(0, 0, (f.r0 * UX * 0.94 + g) * k, Math.PI / 2, Math.PI * 1.5); c.arc(len, 0, (f.r1 * UX * 0.94 + g) * k, -Math.PI / 2, Math.PI / 2); c.closePath(); c.fillStyle = fill; c.fill(); c.restore(); };
      shape(5, "rgba(60,20,50,.28)", 4); shape(0, INK, 3); shape(-9, INK, 3); shape(-3, "#a92f35", 0); shape(-9, C.red, 0); shape(-10, C.white, -4.5);
      p.star(x, y - 10, 7, f.key === -1 ? C.yellow : C.yellow, 1.8);
    } });
    const ball = v.sprite("ball", 36, 36, 18, 18, (q) => steelBall(q, T.BALL_R * UX), { wob: 0.2 }), shadow = v.sprite("ballsh", 40, 40, 20, 20, (q) => { q.fill(oval(0, 0, 12, 9), "rgba(50,16,46,.36)"); });
    for (const b of run.sim.balls) {
      const tr = this.trails.get(b.id) ?? []; tr.push([px(b.x), py(b.y) - 10]); if (tr.length > 7) tr.shift(); this.trails.set(b.id, tr);
      if (b.held > 0 && b.y > T.PLUNGER.y + 1) continue;
      list.push({ y: b.y, f: () => {
        if (Math.hypot(b.vx, b.vy) > 14) tr.forEach(([x, y], i) => { c.globalAlpha = 0.07 + i * 0.045; c.fillStyle = C.white; c.beginPath(); c.arc(x, y, 3 + i * 1.2, 0, 7); c.fill(); }); c.globalAlpha = 1;
        v.blit(shadow, px(b.x) + 4, py(b.y) + 2); const lift = b.inLane ? this.pull * 26 * (run.waiting() === b ? 1 : 0) : 0; v.blit(ball, px(b.x), py(b.y) - 10 + lift);
      } });
    }
    if (this.trails.size > 40) this.trails.clear();
    list.sort((a, b) => a.y - b.y); for (const l of list) l.f();
    // a ball behind a tall part still shows its rim
    for (const b of run.sim.balls) { c.globalAlpha = 0.45; c.lineWidth = 2.4; c.strokeStyle = C.white; c.beginPath(); c.arc(px(b.x), py(b.y) - 10 + (b.inLane ? this.pull * 26 : 0), T.BALL_R * UX, 0, 7); c.stroke(); c.globalAlpha = 1; }
    this.weather();
    for (const s of this.slaps) this.arm(s);
    for (const r of this.rockets) { const k = r.t / 0.72, x = r.a[0] + (r.b[0] - r.a[0]) * k, y = r.a[1] - 70 + (r.b[1] - r.a[1] + 30) * k - Math.sin(k * Math.PI) * 130; p.at(x, y, () => { p.draw(poly([[-6, 12], [6, 12], [0, 26 + Math.random() * 10]]), { fill: C.orange, w: 1.6 }).draw(rect(-7, -14, 14, 28, 2), { fill: C.blue, w: 2 }).draw(poly([[-10, -13], [10, -13], [0, -30]]), { fill: C.yellow, w: 2 }); }, Math.cos(k * Math.PI) * 0.4 + (r.b[0] > r.a[0] ? 0.5 : -0.5) + (k > 0.5 ? (r.b[0] > r.a[0] ? 1.2 : -1.2) : 0)); if (Math.random() < 0.6) this.burst(x, y + 20, 1, [C.orange, C.yellow], { speed: 40, life: 0.4 }); }
    for (const b of this.birds) { const k = b.t / 1.35, sx = px(T.MID), sy = py(41), x = sx + (b.x - sx) * k, y = sy + (b.y - sy) * k - Math.sin(k * Math.PI) * 60 - 26; v.blit(ball, x, y + 24); B.bluebird(p, x, y, 1.25, Math.sin(b.t * 26) * 8); }
    for (const s of this.sparks) {
      const k = 1 - s.t / s.life;
      if (s.kind === "star") p.star(s.x, s.y, s.r * (0.5 + k * 0.7), s.color, 1.3);
      else if (s.kind === "coin") p.draw(oval(s.x, s.y, s.r * Math.abs(Math.cos(s.rot)) + 1, s.r), { fill: s.color, w: 1.6 });
      else if (s.kind === "bit") p.at(s.x, s.y, () => p.fill(rect(-s.r * 0.7, -s.r * 0.4, s.r * 1.4, s.r * 0.8), s.color), s.rot);
      else { c.fillStyle = INK; c.beginPath(); c.arc(s.x, s.y, s.r * k + 1.5, 0, 7); c.fill(); c.fillStyle = s.color; c.beginPath(); c.arc(s.x, s.y, s.r * k, 0, 7); c.fill(); }
    }
    for (const q of this.pops) { const grow = q.t < 0.12 ? 0.6 + (q.t / 0.12) * 0.55 : 1.15 - Math.min(0.15, (q.t - 0.12) * 2), fade = q.t > 0.75 ? 1 - (q.t - 0.75) / 0.2 : 1; c.globalAlpha = Math.max(0, fade); v.title(q.value ? `+${q.value.toLocaleString("en-US")}` : q.text, Math.max(60, Math.min(px(T.W) - 60, q.x)), Math.max(16, q.y - q.t * 34), q.size * grow, q.color); c.globalAlpha = 1; }
    if (this.banner) { const t = this.banner.t, k = t < 0.18 ? t / 0.18 : t > 1.25 ? Math.max(0, 1 - (t - 1.25) / 0.25) : 1, s = 0.4 + 0.6 * k + (t < 0.3 ? Math.sin((t / 0.3) * Math.PI) * 0.16 : 0); c.save(); c.globalAlpha = k; c.translate(px(T.MID), py(21)); c.rotate(-0.05); c.scale(s, s); p.draw(poly([[-330, -46], [330, -46], [300, 0], [330, 46], [-330, 46], [-300, 0]]), { fill: this.banner.color, hi: 5, sh: 6, w: 4 }); v.title(this.banner.text, 0, 3, 56, C.white, { max: 540 }); c.restore(); }
    // the plunger, in front of the cabinet
    c.restore();
    c.save(); c.translate(FX + px(32.75), FY + py(T.H) + 22 + this.pull * 26); v.blit(v.sprite("knob", 60, 90, 30, 60, plungerKnob), 0, 0); c.restore();
  }

  private part(q: Placed, focus: boolean): void {
    const v = this.v, run = this.run, at = run.at(q), t = run.clock - q.hitAt, hot = run.live && t < 0.13, squash = run.live && t < 0.42 ? Math.sin(t * 34) * Math.exp(-t * 9) * 0.17 : 0;
    if (q.id === "flipper") return;
    if (run.marked === q.uid) { v.c.save(); v.c.globalAlpha = 0.55 + Math.sin(this.time * 9) * 0.25; v.c.fillStyle = "#ffd86b"; v.c.beginPath(); v.c.ellipse(px(at.x), py(at.y), part(q.id).r * UX * 1.42, part(q.id).r * UY * 1.42, 0, 0, 7); v.c.fill(); v.c.restore(); }
    const s = partSprite(v, q.id, { lit: hot || run.marked === q.uid || (q.id === "cake" && run.party > 0), step: stepOf(q, run), level: q.level, rot: q.rot });
    v.blit(s, px(at.x), py(at.y), { sx: (1 - squash) * (q.id === "sushi" && q.dir < 0 ? -1 : 1), sy: 1 + squash * 1.3 });
    if (focus) { v.c.lineWidth = 4; v.c.strokeStyle = C.white; v.c.beginPath(); v.c.ellipse(px(at.x), py(at.y) - 3, part(q.id).r * UX + 6, part(q.id).r * UY + 5, 0, 0, 7); v.c.stroke(); }
    if (run.phase === "play" && run.asleep === q.uid) { const b = Math.sin(this.time * 2) * 0.02; v.blit(v.sprite("cat", 130, 80, 60, 60, (p) => sleepingCat(p)), px(at.x), py(at.y) - 40, { sx: 1 - b, sy: 1 + b * 2 }); for (let i = 0; i < 2; i++) { const k = (this.time * 0.6 + i * 0.5) % 1; v.c.globalAlpha = 1 - k; v.title("Z", px(at.x) + 18 + k * 22, py(at.y) - 84 - k * 34, 14 + k * 10, C.white); v.c.globalAlpha = 1; } }
  }
  private boi(): void {
    const v = this.v, run = this.run, id = run.table, t = run.clock - run.boiAt, hit = run.live && t < 0.3, x = px(T.BOI.x), y = py(T.BOI.y), sq = run.live && t < 0.6 ? Math.sin(t * 26) * Math.exp(-t * 6) * 0.15 : Math.sin(this.time * 2.2) * 0.012;
    v.blit(v.sprite(`cush/${id}/${hit ? 1 : 0}`, 160, 130, 80, 65, (p) => cushion(p, id, hit)), x, y);
    const blink = this.time % 4.2 < 0.13, mood = hit ? "h" : blink ? "b" : "n";
    v.blit(v.sprite(`boi/${id}/${mood}`, 160, 170, 80, 145, (p) => BOI[id]!(p, { hit, blink })), x, y - 6, { sx: 1 - sq, sy: 1 + sq });
    if (!hit && !blink) this.v.pen.at(x, y - 6, () => pupils(v.pen, id, this.look.x, this.look.y), 0, 1 - sq, 1 + sq);
  }
  private arm(s: { a: number; b: number; t: number }): void {
    const a = this.run.find(s.a), b = this.run.find(s.b); if (!a || !b) return;
    const k = Math.sin((s.t / 0.36) * Math.PI), q = this.run.at(b), x0 = px(a.x), y0 = py(a.y) - 50, x1 = x0 + (px(q.x) - x0) * k, y1 = y0 + (py(q.y) - 34 - y0) * k, m: P = [(x0 + x1) / 2 + (y1 - y0) * 0.2, (y0 + y1) / 2 - 44 * k], l = smooth([[x0, y0], m, [x1, y1]], false);
    this.v.pen.ink(l, 17).ink(l, 11, C.red); this.v.pen.draw(oval(x1, y1, 11, 10), { fill: C.red, hi: 3, w: 2.4 });
  }
  /** What a boss does to the table. */
  private weather(): void {
    const run = this.run, v = this.v, c = v.c, p = v.pen; if (run.phase !== "play" || !run.boss) return;
    const w = px(T.LANE_X), h = py(T.H);
    if (run.boss === "rain") { c.strokeStyle = "rgba(190,232,250,.85)"; c.lineWidth = 2.6; for (let i = 0; i < 26; i++) { const k = (this.time * 1.5 + i * 0.377) % 1, x = 24 + ((i * 97) % (w - 40)), y = 30 + ((i * 151) % (h - 90)); if (k < 0.5) { c.beginPath(); c.moveTo(x + 6, y - 90 + k * 180 - 24); c.lineTo(x, y - 90 + k * 180); c.stroke(); } else { c.globalAlpha = 1 - (k - 0.5) * 2; c.beginPath(); c.ellipse(x, y, (k - 0.5) * 36, (k - 0.5) * 24, 0, 0, 7); c.stroke(); c.globalAlpha = 1; } } }
    if (run.boss === "ants") { const s = v.sprite("ant", 50, 50, 25, 32, (q) => ant(q)); for (let i = 0; i < 9; i++) { const k = (this.time * 0.05 + i / 9) % 1; v.blit(s, k * w, py(27.6) + Math.sin(k * 14) * 12 + Math.abs(Math.sin(this.time * 12 + i)) * -3); } }
    if (run.boss === "swap") for (const [a, b, col] of [[T.PIVOT_L, T.PIVOT_R, C.blue], [T.PIVOT_R, T.PIVOT_L, C.red]] as const) { const l = smooth([[px(a[0]), py(a[1]) + 12], [px(a[0]) + (px(b[0]) - px(a[0])) * 0.3, py(a[1]) + 44], [px(b[0]) - (px(b[0]) - px(a[0])) * 0.3, py(a[1]) + 62], [px(b[0]), py(a[1]) + 88]], false); p.ink(l, 9).ink(l, 5, col); }
    if (run.boss === "vacuum") { const sucks = run.sim.wind !== 0; p.at(30 + (sucks ? Math.sin(this.time * 60) * 1.5 : 0), py(21), () => { v.blit(v.sprite("vac", 170, 130, 70, 80, (q) => vacuum(q)), 0, 0); }, 0, 1.05); if (sucks) { c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 3; for (let i = 0; i < 13; i++) { const k = (this.time * 2 + i * 0.29) % 1, y = 60 + ((i * 83) % 500), x = 70 + (1 - k) * (w - 120); c.globalAlpha = k * 0.8; c.beginPath(); c.moveTo(x, y + (330 - y) * k * 0.6); c.lineTo(x + 46, y + (330 - y) * (k - 0.08) * 0.6); c.stroke(); } c.globalAlpha = 1; } }
    if (run.boss === "dark") {
      const d = this.dark, k = 0.5; d.width = Math.ceil(px(T.W) * k); d.height = Math.ceil(h * k); const q = d.getContext("2d")!; q.scale(k, k); q.fillStyle = "rgba(24,14,56,.64)"; q.fillRect(0, 0, px(T.W), h); q.globalCompositeOperation = "destination-out";
      const hole = (x: number, y: number, r: number, a: number): void => { const g = q.createRadialGradient(x, y, r * 0.2, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, "rgba(0,0,0,0)"); q.fillStyle = g; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); };
      for (const b of run.sim.balls) hole(px(b.x), py(b.y) - 8, 125, 1); hole(px(T.MID), py(37), 120, 0.8); for (const a of run.parts) { const t = run.clock - a.hitAt; hole(px(a.x), py(a.y) - 26, t < 0.6 ? 100 : 46, t < 0.6 ? 1 - t : 0.35); }
      c.drawImage(d, 0, 0, px(T.W), h);
    }
  }
}
void arc; void line; void ({} as Pen);

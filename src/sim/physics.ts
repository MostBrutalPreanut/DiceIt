/**
 * Pinball physics, written for this game: balls against capsules, circles and turning flippers.
 * It runs at a fixed small step, with no clock and no random numbers of its own, so a run of the bot repeats exactly.
 */
import * as T from "./table.ts";
import type { V } from "./table.ts";

export const DT = 1 / 960;
const TOP_SPEED = 84;

export interface Ball { id: number; x: number; y: number; vx: number; vy: number; inLane: boolean; held: number; still: number; age: number; px: number; py: number; spin: number; }
/** A wall, or the side of a part. `kick` is the least speed a ball leaves it with. */
export interface Solid { ax: number; ay: number; bx: number; by: number; r: number; e: number; kick: number; tag: string; gate?: boolean; vx?: number; }
export interface Pad { x: number; y: number; r: number; tag: string; }
export interface Flipper { x: number; y: number; side: -1 | 1; len: number; r0: number; r1: number; rest: number; up: number; a: number; w: number; on: boolean; key: -1 | 1; tag: string; }
export interface Hit { ball: Ball; tag: string; speed: number; x: number; y: number; }

export class Physics {
  balls: Ball[] = [];
  solids: Solid[] = [];
  pads: Pad[] = [];
  flippers: Flipper[] = [];
  hits: Hit[] = [];
  drained: Ball[] = [];
  gravity = T.GRAVITY;
  bounce = 1;
  /** A steady sideways pull, used by a boss. */
  wind = 0;
  private ids = 0;
  private cool = new Map<string, number>();
  private inside = new Set<string>();
  time = 0;

  add(x: number, y: number, vx: number, vy: number, inLane = false): Ball {
    const ball: Ball = { id: ++this.ids, x, y, vx, vy, inLane, held: 0, still: 0, age: 0, px: x, py: y, spin: 0 };
    this.balls.push(ball);
    return ball;
  }
  remove(ball: Ball): void { this.balls = this.balls.filter((b) => b !== ball); }

  step(): void {
    this.time += DT;
    for (const f of this.flippers) {
      // `a` is measured from flat; a flipper on the right is the mirror image
      const goal = f.on ? f.up : f.rest, speed = f.on ? 23 : 13, d = goal - f.a, m = speed * DT;
      const n = Math.abs(d) <= m ? goal : f.a + Math.sign(d) * m;
      f.w = (n - f.a) / DT; f.a = n;
    }
    for (const b of this.balls) {
      b.age += DT;
      if (b.held > 0) { b.held -= DT; continue; }
      b.px = b.x; b.py = b.y;
      b.vy += this.gravity * DT;
      if (!b.inLane) b.vx += this.wind * DT;
      const v = Math.hypot(b.vx, b.vy);
      if (v > TOP_SPEED) { b.vx *= TOP_SPEED / v; b.vy *= TOP_SPEED / v; }
      b.x += b.vx * DT; b.y += b.vy * DT; b.spin += b.vx * DT;
      if (b.inLane && (b.y < 6.6 || b.x < T.LANE_X - 1)) b.inLane = false;
      for (const s of this.solids) this.solid(b, s);
      for (const f of this.flippers) this.flip(b, f);
      for (const p of this.pads) this.pad(b, p);
      b.still = v < 1.6 && !b.inLane ? b.still + DT : 0;
      if (b.y > T.DRAIN_Y && !b.inLane) this.drained.push(b);
    }
    this.pairs();
  }

  private pad(b: Ball, p: Pad): void {
    const key = `${b.id}/${p.tag}`, close = Math.hypot(b.x - p.x, b.y - p.y) < p.r;
    if (close && !this.inside.has(key)) { this.inside.add(key); this.hits.push({ ball: b, tag: p.tag, speed: Math.hypot(b.vx, b.vy), x: b.x, y: b.y }); }
    else if (!close) this.inside.delete(key);
  }

  private solid(b: Ball, s: Solid): void {
    if (s.gate && b.inLane) return;
    const dx = s.bx - s.ax, dy = s.by - s.ay, l2 = dx * dx + dy * dy;
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((b.x - s.ax) * dx + (b.y - s.ay) * dy) / l2));
    const nx = b.x - s.ax - dx * t, ny = b.y - s.ay - dy * t, R = s.r + T.BALL_R, d2 = nx * nx + ny * ny;
    if (d2 >= R * R || d2 === 0) return;
    const d = Math.sqrt(d2), ux = nx / d, uy = ny / d;
    b.x += ux * (R - d); b.y += uy * (R - d);
    const vn = (b.vx - (s.vx ?? 0)) * ux + b.vy * uy;
    if (vn >= 0) return;
    const e = s.e * Math.max(0, Math.min(1, (-vn - 4) / 6));
    let out = -vn * e;
    if (s.kick > 0) {
      const key = `${b.id}/${s.tag}`;
      if (this.time - (this.cool.get(key) ?? -9) > 0.09) {
        this.cool.set(key, this.time);
        this.hits.push({ ball: b, tag: s.tag, speed: -vn, x: b.x - ux * T.BALL_R, y: b.y - uy * T.BALL_R });
      }
      out = Math.max(out, s.kick * this.bounce);
    }
    b.vx += (out - vn) * ux; b.vy += (out - vn) * uy;
  }

  private flip(b: Ball, f: Flipper): void {
    const dx = Math.cos(f.a) * f.len * f.side, dy = Math.sin(f.a) * f.len;
    const rx = b.x - f.x, ry = b.y - f.y;
    const t = Math.max(0, Math.min(1, (rx * dx + ry * dy) / (f.len * f.len)));
    const nx = rx - dx * t, ny = ry - dy * t, R = f.r0 + (f.r1 - f.r0) * t + T.BALL_R, d = Math.hypot(nx, ny);
    if (d >= R || d === 0) return;
    const ux = nx / d, uy = ny / d;
    b.x += ux * (R - d); b.y += uy * (R - d);
    // the flipper's own speed where the ball touches it
    const w = f.w * f.side, sx = -w * dy * t, sy = w * dx * t;
    const vn = (b.vx - sx) * ux + (b.vy - sy) * uy;
    if (vn >= 0) return;
    const e = 0.35 * Math.max(0, Math.min(1, (-vn - 5) / 12));
    b.vx -= (1 + e) * vn * ux; b.vy -= (1 + e) * vn * uy;
  }

  private pairs(): void {
    for (let i = 0; i < this.balls.length; i++) for (let j = i + 1; j < this.balls.length; j++) {
      const a = this.balls[i]!, b = this.balls[j]!;
      if (a.inLane !== b.inLane || a.held > 0 || b.held > 0) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d >= 2 * T.BALL_R || d === 0) continue;
      const ux = dx / d, uy = dy / d, push = (2 * T.BALL_R - d) / 2;
      a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
      const v = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
      if (v < 0) { const k = v * 0.9; a.vx += k * ux; a.vy += k * uy; b.vx -= k * ux; b.vy -= k * uy; }
    }
  }
}

const chain = (pts: V[], r: number, e: number, more: Partial<Solid> = {}): Solid[] =>
  pts.slice(1).map((b, i) => ({ ax: pts[i]![0], ay: pts[i]![1], bx: b[0], by: b[1], r, e, kick: 0, tag: "", ...more }));

/** The rails, posts and slingshots every table has. */
export function fixedSolids(): Solid[] {
  const slings = [T.SLING_L, T.SLING_R].flatMap((s, i) => [
    ...chain([s[0]!, s[1]!, s[2]!], 0.3, 0.4),
    ...chain([s[2]!, s[0]!], 0.35, 0.5, { kick: 25, tag: i ? "slingR" : "slingL" }),
  ]);
  return [
    ...chain(T.OUTER, 0.05, 0.5), ...chain(T.LANE_WALL, 0.2, 0.4), ...chain(T.RIGHT_SLOPE, 0.05, 0.3), ...chain(T.GATE, 0.15, 0.3, { gate: true }),
    ...chain(T.GUIDE_L, 0.2, 0.3), ...chain(T.GUIDE_R, 0.2, 0.3), ...slings,
    ...T.LANE_POSTS.map((x): Solid => ({ ax: x, ay: T.LANE_TOP, bx: x, by: T.LANE_BOTTOM, r: 0.3, e: 0.6, kick: 0, tag: "" })),
  ];
}
export function flipper(at: V, key: -1 | 1, len = T.FLIPPER.len, side: -1 | 1 = key === -1 ? 1 : -1, tag = ""): Flipper {
  return { x: at[0], y: at[1], side, len, r0: T.FLIPPER.r0, r1: T.FLIPPER.r1, rest: T.FLIPPER.rest, up: T.FLIPPER.up, a: T.FLIPPER.rest, w: 0, on: false, key, tag };
}

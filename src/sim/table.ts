/** The fixed table, in table units. x runs right, y runs down to the drain. The art and the physics both read it. */
export type V = [number, number];

export const W = 34;
export const H = 42;
export const BALL_R = 0.62;
/** The wall between the playfield and the plunger lane. */
export const LANE_X = 31.3;
/** The middle of the playfield, without the lane. */
export const MID = 15.55;
export const CORNER = 9;
export const GRAVITY = 27;

export const BOI = { x: MID, y: 15.2, r: 3.1 };
/** Where parts may stand. */
export const BUILD = { top: 7.6, bottom: 27.2, left: 0.3, right: LANE_X - 0.2 };

const arcV = (cx: number, cy: number, r: number, a0: number, a1: number, n = 22): V[] =>
  Array.from({ length: n + 1 }, (_, i): V => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });

/** The outer rail: up the left wall, over the top, down the right side of the plunger lane. */
export const OUTER: V[] = [
  [7.6, 43.5], [0, 37.6], [0, 34], ...arcV(CORNER, CORNER, CORNER, Math.PI, Math.PI * 1.5), ...arcV(W - CORNER, CORNER, CORNER, Math.PI * 1.5, Math.PI * 2), [W, 40.6],
];
export const LANE_FLOOR = 40.4;
export const LANE_WALL: V[] = [[LANE_X, 10.4], [LANE_X, LANE_FLOOR + 0.2], [W, LANE_FLOOR + 0.2]];
/** The right-hand drain slope, under the right outlane. */
export const RIGHT_SLOPE: V[] = [[LANE_X, 37.6], [2 * MID - 7.6, 43.5]];
/** A one-way gate over the lane: a launched ball passes, a ball in play rolls off it. */
export const GATE: V[] = [[LANE_X, 10.2], [W, 7.9]];

const mirror = (v: V[]): V[] => v.map(([x, y]): V => [2 * MID - x, y]);
/** The wire guide between the outlane and the inlane, running down to the flipper. */
export const GUIDE_L: V[] = [[3.2, 28.6], [3.2, 31.8], [3.65, 32.5], [9.4, 35.85]];
export const GUIDE_R = mirror(GUIDE_L);
/** The slingshots: the long inner side kicks. */
export const SLING_L: V[] = [[6.0, 27.8], [6.0, 31.4], [9.9, 33.7]];
export const SLING_R = mirror(SLING_L);

/** Four posts make the three lettered lanes at the top. */
export const LANE_POSTS = [0, 1, 2, 3].map((i) => MID - 6 + i * 4);
export const LANE_TOP = 3.4;
export const LANE_BOTTOM = 5.6;
export const LETTER_LANES = [0, 1, 2].map((i) => ({ x: MID - 4 + i * 4, y: 4.6 }));

export const FLIPPER = { len: 4.35, r0: 0.72, r1: 0.42, rest: 0.5, up: -0.52 };
export const PIVOT_L: V = [MID - 5.35, 36.9];
export const PIVOT_R: V = [MID + 5.35, 36.9];
export const PLUNGER = { x: (LANE_X + W) / 2 + 0.1, y: LANE_FLOOR - BALL_R };
export const DRAIN_Y = 42.6;

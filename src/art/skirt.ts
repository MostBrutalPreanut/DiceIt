/** The bumper skirt every part stands on: a white drum, a rubber ring in the colour of the part's kind, and lamps. */
import { C, oval, wall } from "./ink.ts";
import type { Pen } from "./ink.ts";

export type Kind = "drink" | "snack" | "toy" | "garden" | "tool";
export const KIND: Record<Kind, { main: string; dark: string; pale: string }> = {
  drink: { main: "#3f94dc", dark: "#28609c", pale: "#cfe7f7" },
  snack: { main: "#f0573f", dark: "#ab3230", pale: "#ffd8c8" },
  toy: { main: "#fbbf2d", dark: "#c07d18", pale: "#fff0bd" },
  garden: { main: "#5fb155", dark: "#367a42", pale: "#d8efc4" },
  tool: { main: "#a68bd6", dark: "#6b53a0", pale: "#e8dcf6" },
};
/** How much the table's depth is squashed on screen. A round skirt of radius r is drawn r wide and SQUASH * r deep. */
export let SQUASH = 0.78;
export const setSquash = (k: number): void => { SQUASH = k; };

export function skirt(p: Pen, r: number, kind: Kind, lit: boolean): void {
  const k = KIND[kind];
  p.fill(oval(r * 0.12, r * 0.12, r * 1.06, r * SQUASH * 1.06), "rgba(70,24,50,.28)");
  p.draw(wall(0, -4, 0, r, SQUASH), { fill: k.dark, w: 2.6 });
  p.draw(oval(0, -6, r, r * SQUASH), { fill: k.main, hi: 3, w: 2.2 });
  p.draw(oval(0, -7, r * 0.84, r * SQUASH * 0.84), { fill: lit ? "#fff6c9" : k.pale, w: 1.7 });
  const n = Math.max(8, Math.round(r / 3.6));
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    p.draw(oval(Math.cos(a) * r * 0.92, -6.5 + Math.sin(a) * r * SQUASH * 0.92, 2.1), { fill: lit ? "#fffbe0" : C.butter, w: 0.9 });
  }
}

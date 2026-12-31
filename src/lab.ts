import { loadFonts } from "./art/fonts.ts";
import { Pen } from "./art/ink.ts";
import * as A from "./art/parts-a.ts";
import * as B from "./art/parts-b.ts";
import { skirt } from "./art/skirt.ts";
await loadFonts();
const cv = document.querySelector("canvas")!, k = 1.6;
const all = { ...A, ...B } as unknown as Record<string, A.Draw>;
const names = "soda milk tea boba noodle toaster steamer octo sushi cake piggy jack gumball camera rocket clock ferris plant mushroom hive can bird lamp".split(" ");
cv.width = 8 * 125 * k; cv.height = 4 * 150 * k;
const c = cv.getContext("2d")!; c.scale(k, k);
const kinds = ["drink", "drink", "drink", "drink", "snack", "snack", "snack", "snack", "snack", "snack", "toy", "toy", "toy", "toy", "toy", "toy", "toy", "garden", "garden", "garden", "garden", "garden", "tool"] as const;
names.forEach((n, i) => {
  c.save(); c.translate((i % 8) * 125 + 62, Math.floor(i / 8) * 150 + 118);
  const p = new Pen(c, i + 1), lit = location.hash === "#lit";
  const ground = n === "lamp" ? 20 : 40;
  skirt(p, ground, kinds[i]!, lit); c.translate(0, -9);
  all[n]!(p, { lit, step: { boba: 7, cake: 5, jack: 1, plant: 3 }[n] ?? 0 });
  c.restore();
});
c.save(); c.translate(7 * 125 + 62, 400); B.domino(new Pen(c, 3), { lit: false, step: 2 }); c.translate(0, 40); B.ketchup(new Pen(c, 4), { lit: true, step: 0 }); c.translate(0, 45); B.eraser(new Pen(c, 5), 45, { lit: false }); c.restore();
document.title = "ready";
if (location.search) {
  const { paintCabinet, paintDesk, CAB_W, CAB_H, FX, FY, px, py } = await import("./art/cabinet.ts");
  const { BOI, cushion, pupils } = await import("./art/boi.ts");
  const T = await import("./sim/table.ts");
  cv.width = CAB_W * 3 * 1; cv.height = CAB_H;
  for (const [i, id] of ["street", "night", "circus"].entries()) {
    c.setTransform(1, 0, 0, 1, i * CAB_W, 0); const p = new Pen(c, 3 + i);
    p.within({ pts: [[0, 0], [CAB_W, 0], [CAB_W, CAB_H], [0, CAB_H]], closed: true }, () => paintDesk(p, id, CAB_W, CAB_H));
    paintCabinet(p, id); c.translate(FX + px(T.BOI.x), FY + py(T.BOI.y)); cushion(p, id, false); c.translate(0, -6); BOI[id]!(p, { hit: false, blink: false }); pupils(p, id, 0, 0.5);
  }
}

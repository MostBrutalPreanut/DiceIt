/** The screens: title, table choice, the game, the part book. Everything is drawn; there are no page elements. */
import { backglass, paintBody, paintCabinet, paintDesk, CAB_H, CAB_W, GLASS, DISPLAY_BOX, FX, FY, px, py, THEME, UX, UY } from "./art/cabinet.ts";
import { bossArt, boiFace, button, card, shutter, stall, steelBall, stickerArt } from "./art/extras.ts";
import { cushion } from "./art/boi.ts";
import { loadFonts } from "./art/fonts.ts";
import { C, INK, line, oval, Pen, poly, rect } from "./art/ink.ts";
import type { P } from "./art/ink.ts";
import { KIND } from "./art/skirt.ts";
import type { Kind } from "./art/skirt.ts";
import { Sound } from "./audio.ts";
import { Bot } from "./game/bot.ts";
import { BOSSES, fillText, part, PARTS, partText, sticker, STICKERS, TABLES, topLevel, UI } from "./game/content.ts";
import type { Rarity } from "./game/content.ts";
import { ROUNDS, Run, TRAY } from "./game/run.ts";
import type { Offer, Placed, Spare } from "./game/run.ts";
import * as T from "./sim/table.ts";
import { Live, partSprite } from "./ui/live.ts";
import { View } from "./ui/view.ts";

type Screen = "title" | "choose" | "game" | "book";
interface Carry { from: "offer" | "tray" | "table"; s: Spare; offer?: Offer; slot?: number; orig?: Placed; rot: number; sx: number; sy: number; moved: boolean; sticky: boolean; }
interface Box { x: number; y: number; w: number; h: number; }

const SAVE = "big-boi.run", BEST = "big-boi.best", SOUND = "big-boi.sound";
const store = { get: (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string | null): void => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private window: the run is simply not kept */ } } };
const RARE: Record<Rarity, [string, string]> = { common: ["#fff3d9", "#7a5a4a"], uncommon: ["#bfe3a0", "#2f6b3a"], rare: ["#9fd0f5", "#235a92"], legendary: ["#ffcf4a", "#9a4a12"] };
const RED: [string, string] = ["#ee5344", "#a92f35"], GREEN: [string, string] = ["#74bd55", "#3f7d42"], BLUE: [string, string] = ["#4a9ade", "#2a6098"], GOLD: [string, string] = ["#fbc13a", "#b9741c"], GREY: [string, string] = ["#c9bfb6", "#8a7d76"];

await loadFonts();
const v = new View(document.getElementById("game")!), snd = new Sound(), c = v.c, p = v.pen;
let screen: Screen = "title", run = demo("street"), live = new Live(v, run), bot: Bot | null = new Bot(run, 0.8, 11);
let carry: Carry | null = null, picked: number = 0, pause = false, ask = false, toast = { text: "", t: 9 }, clock = 0, charge = -1, wonAt = 0, bookTab = 0, bookPick = "", choice = 0, back: Screen = "title", hint = { placed: false, bought: false, flips: 0 };
const best = (): Record<string, number> => { try { return JSON.parse(store.get(BEST) ?? "{}") as Record<string, number>; } catch { return {}; } };
{ const s = store.get(SOUND); if (s) { snd.fxOn = s[0] === "1"; snd.musicOn = s[1] === "1"; } }

/** The table on the title screen, played by the bot. */
function demo(table: string): Run {
  const r = new Run(table, 4242);
  r.tray = []; Object.defineProperty(r, "goal", { get: () => 250000 });
  const set: Record<string, [string, number, number, number][]> = {
    street: [["soda", 5.2, 12, 0], ["octo", 25.8, 12.4, 0], ["gumball", 6, 20.6, 0], ["cake", 25, 21, 0], ["tea", 15.5, 23.6, 0]],
    night: [["noodle", 5.2, 12, 0], ["steamer", 25.8, 12.4, 0], ["boba", 6, 20.6, 0], ["octo", 25, 21, 0], ["lamp", 15.5, 23, 0]],
    circus: [["jack", 5.2, 12, 0], ["ferris", 25.8, 12.4, 0], ["rocket", 6, 20.6, 0], ["piggy", 25, 21, 0], ["domino", 15.5, 23.6, 0]],
  };
  for (const [id, x, y, rot] of set[table]!) r.put({ id, level: 1, grown: 0, paid: 0 }, x, y, rot);
  r.startRound(); r.boss; return r;
}
function go(s: Screen): void { screen = s; v.stale = true; picked = 0; carry = null; pause = false; ask = false; tug = null; }
function start(table: string): void { run = new Run(table); live = new Live(v, run); bot = null; snd.table = table; hint = { placed: false, bought: false, flips: 0 }; shopOpen = false; shopK = 0; intro = false; introFor = 0; store.set(SAVE, run.save()); go("game"); snd.fanfare(); }
function toTitle(table = run.table): void { run = demo(table); live = new Live(v, run); bot = new Bot(run, 0.8, 11); go("title"); }
const say = (text: string): void => { toast = { text, t: 0 }; };
const save = (): void => { if (bot === null) store.set(SAVE, run.save()); };

// ---------- painted scenery ----------
const cabSprite = (id: string, k = 1, glass = true): ReturnType<View["sprite"]> => v.sprite(`cab/${id}/${k}/${glass}`, CAB_W, CAB_H + 10, 0, 0, (q) => paintCabinet(q, id, glass), { k, seed: 3 });
function cabAt(): { x: number; y: number; k: number } { const L = v.lay; return screen === "title" && !L.portrait ? { x: L.w - 806, y: 0, k: 1 } : L.cab; }
function paintBack(): void {
  const b = v.b, L = v.lay, id = run.table, at = cabAt(), desk = screen === "choose" || screen === "book" || (screen === "title" && !L.portrait);
  b.setTransform(1, 0, 0, 1, 0, 0);
  const w = v.bg.width / v.S, h = v.bg.height / v.S; b.setTransform(v.S, 0, 0, v.S, 0, 0); if (desk) paintDesk(new Pen(b, 4), id, w, h); else { b.fillStyle = THEME[id]!.cab; b.fillRect(0, 0, w, h); }
  if (screen === "choose" || screen === "book") return;
  b.setTransform(v.S * at.k, 0, 0, v.S * at.k, v.ox + at.x * v.S, v.oy + at.y * v.S);
  if (desk) { v.blit(cabSprite(id), 0, 0, { to: b }); return; }
  // the machine fills the screen: its body and its backglass run out to both edges
  const x0 = -(at.x + v.ox / v.S) / at.k, ext = Math.max(0, GLASS.x - 14 - x0), q = new Pen(b, 5);
  if (ext > 4) paintBody(q, id, x0, CAB_W - x0, CAB_H + 20);
  v.blit(cabSprite(id, at.k, false), 0, 0, { to: b }); backglass(q, id, ext > 4 ? ext : 0);
}

// ---------- widgets ----------
function press(id: string, x: number, y: number, w: number, h: number, text: string, col: [string, string], act: () => void, o: { size?: number; off?: boolean; sub?: string } = {}): void {
  const z = { id, x, y: y - 4, w, h: h + 6, act: () => { if (o.off) { snd.no(); return; } snd.click(); act(); } }, over = v.zone(z) && !carry, down = over && v.mouse.down, k = o.off ? GREY : col;
  v.blit(v.sprite(`btn/${w}/${h}/${k[0]}/${down ? 1 : 0}`, w + 24, h + 34, 10, 14, (q) => button(q, w, h, k[0], k[1], down)), x, y + (over && !down ? -2 : 0));
  const ty = y + (h - 2) / 2 + (down ? 5 : over ? -2 : 0), size = o.size ?? Math.min(30, h * 0.42);
  v.title(text, x + w / 2, ty - (o.sub ? 9 : 0), size, C.white, { max: w - 28 }); if (o.sub) v.label(o.sub, x + w / 2, ty + 16, 15, C.white, "center");
}
const paper = (x: number, y: number, w: number, h: number, color: string, pin?: string): void => v.blit(v.sprite(`paper/${w}/${h}/${color}/${pin ?? ""}`, w + 20, h + 26, 8, 12, (q) => card(q, w, h, color, pin ? { pin } : {})), x, y);
const coin = (x: number, y: number, r: number): void => v.blit(v.sprite(`coin/${r}`, r * 2 + 10, r * 2 + 10, r + 5, r + 5, (q) => { q.draw(oval(2, 3, r), { fill: "#b9741c", w: 2.4 }).draw(oval(0, 0, r), { fill: C.gold, hi: r * 0.2, w: 2.4 }).draw(oval(0, 0, r * 0.7), { fill: "#ffd45c", w: 1.4 }).text("$", 0, r * 0.08, r * 1.05, C.brown); }), x, y);
const chip = (x: number, y: number, kind: Kind, size = 12): number => { const t = kind.toUpperCase(), w = size * 0.86 * t.length + 14; v.blit(v.sprite(`chip/${kind}/${size}`, w + 6, size + 12, 3, 3, (q) => { q.draw(rect(0, 0, w, size + 5, 6), { fill: KIND[kind].main, w: 1.8 }); }), x, y); v.title(t, x + w / 2, y + (size + 5) / 2 + 0.8, size * 0.88, C.white, { ow: 2.6 }); return w; };
const stick = (id: string, x: number, y: number, k = 1, rot = 0): void => v.blit(v.sprite(`stk/${id}`, 110, 110, 52, 52, (q) => stickerArt(q, id, ["#ffd9c2", "#cfeadd", "#ffe9a8", "#d5dcf7"][id.length % 4]!), { k: 1.3 }), x, y, { sx: k, rot });
const face = (x: number, y: number, k: number): void => v.blit(v.sprite(`face/${run.table}`, 150, 160, 75, 140, (q) => boiFace(q, run.table)), x, y, { sx: k });
const boss = (id: string, x: number, y: number, k: number): void => v.blit(v.sprite(`boss/${id}`, 130, 130, 65, 65, (q) => bossArt(q, id)), x, y, { sx: k });
const icon = (id: string, x: number, y: number, k: number, level = 1): void => v.blit(partSprite(v, id, { level, step: id === "jack" ? 1 : id === "boba" ? 5 : 0, rot: id === "ketchup" ? 14 : 0 }), x, y, { sx: k });
const money = (n: number): string => (n < 0 ? `-$${-n}` : `$${n}`);
/** The size a part's picture needs so that all of them fill a shelf alike. */
const fit = (id: string): number => ({ jack: 0.72, boba: 0.82, soda: 0.88, ferris: 0.88, lamp: 0.95, eraser: 1.05, domino: 0.95, ketchup: 1.05, flipper: 1.05 })[id] ?? 0.92;

function bubble(x: number, y: number, w: number, text: string, tip: P): void {
  const h = 74, bob = Math.sin(clock * 4) * 3; y += bob;
  p.draw(poly([[x + w / 2 - 18, y + (tip[1] > y ? h - 6 : 6)], [x + w / 2 + 18, y + (tip[1] > y ? h - 6 : 6)], [tip[0], tip[1] + bob]]), { fill: C.white, w: 3 });
  v.blit(v.sprite(`bub/${w}`, w + 16, h + 16, 6, 6, (q) => { q.draw(rect(0, 0, w, h, 16), { fill: C.white, w: 3 }); }), x, y);
  v.para(text, x + 16, y + 9, w - 32, h - 18, 19, INK, { center: true, middle: true });
}

// ---------- the title ----------
const has0 = (): boolean => store.get(SAVE) !== null;
function drawTitle(): void {
  const L = v.lay, cx = L.portrait ? L.w / 2 : (L.w - 806) / 2 - 2, y0 = L.portrait ? 8 : has0() ? 44 : 66;
  const logo = v.sprite("logo", 800, 540, 400, 60, (q) => {
    const word = (t: string, x: number, y: number, s: number, col: string, rot: number): void => { for (let i = 16; i >= 0; i -= 2) q.text(t, x + i * 0.35, y + i, s, INK, { outline: INK, ow: 30, rot }); for (let i = 12; i >= 2; i -= 2) q.text(t, x + i * 0.3, y + i, s, "#a92f35", { rot }); q.text(t, x, y, s, col, { outline: INK, ow: 12, rot }).text(t, x, y, s, col, { rot }); };
    word("BIG", -120, 118, 178, "#ffcb3d", -0.05); word("BOI", 70, 292, 206, C.white, -0.05);
    q.at(222, 206, () => { boiFace(q, "street"); }, 0.06, 1.3);
    q.at(-292, 330, () => { q.c.drawImage(partSprite(v, "soda").cv, -100, -150, 200, 210); }, -0.08, 0.8);
    q.draw(poly([[-300, 392], [300, 372], [280, 402], [304, 432], [-296, 452], [-276, 422]]), { fill: C.teal, hi: 4, sh: 5, w: 4 }); q.text(UI.tagline, 2, 413, 27, C.white, { outline: INK, ow: 7, rot: -0.033, max: 520 });
  });
  v.blit(logo, cx, y0, { sx: 1 + Math.sin(clock * 2) * 0.006 });
  const has = has0(), bw = 400, bx = cx - bw / 2; let y = L.portrait ? (L.apron.y + 82 + L.h - (has ? 252 : 156)) / 2 : y0 + 500;
  const buttons: [string, string, [string, string], () => void][] = [];
  if (has) buttons.push(["resume", UI.resume, GREEN, () => { const r = Run.load(store.get(SAVE)!); if (r) { run = r; live = new Live(v, run); bot = null; snd.table = run.table; hint = { placed: true, bought: true, flips: 9 }; shopOpen = run.round > 1; shopK = 0; intro = false; introFor = 0; go("game"); } else { store.set(SAVE, null); } }]);
  buttons.push(["new", UI.newGame, RED, () => { if (has) ask = true; else go("choose"); }]);
  for (const [id, t, col, act] of buttons) { press(id, bx, y, bw, 82, t, col, act, { size: 34 }); y += 96; }
  press("book", bx, y, 194, 60, UI.parts, BLUE, () => { back = "title"; go("book"); }, { size: 20 }); press("sound", bx + 206, y, 194, 60, UI.settings, GOLD, () => { pause = true; }, { size: 20 });
  if (!L.portrait) ["toaster", "boba", "octo", "cake", "camera", "gumball", "plant", "mushroom"].forEach((id, i) => { const gap = (cx * 2) / 8; if (!has || i < 2 || i > 5) icon(id, gap * (i + 0.5), 862 - Math.max(0, Math.sin(clock * 3 - i * 0.7)) * 9, fit(id)); });
}

// ---------- choosing a table ----------
const CAST: Record<string, [string, string, string, string]> = { street: ["soda", "toaster", "mushroom", "octo"], night: ["noodle", "boba", "tea", "camera"], circus: ["jack", "ferris", "rocket", "gumball"] };
/** A window onto the middle of a table, at its own size: Big Boi and the parts round him. */
function closeUp(q: Pen, id: string, x: number, y: number, w: number, h: number, k: number): void {
  const s = rect(x, y, w, h, 8), cv = cabSprite(id, k), bx = FX + px(T.BOI.x), by = FY + py(T.BOI.y) - 22;
  q.within(s, () => { q.at(x + w / 2, y + h / 2, () => {
    q.c.drawImage(cv.cv, -bx, -by, cv.w, cv.h);
    // the parts stand where this window shows them whole
    const far = Math.min(12.4, w / 2 / k / UX - 2.7), wide = w / h > 1.35, spots: P[] = wide ? [[-Math.min(7.6, far), -2.2], [Math.min(7.6, far), -2.2], [-far, 1.6], [far, 1.6]] : [[-far, -2.4], [far, -2.4], [-far + 0.5, 6.6], [far - 0.5, 6.6]];
    const all = [...CAST[id]!.map((p2, m): [string, number, number] => [p2, ...spots[m]!]).map(([p2, dx, dy]) => ({ dy, f: () => q.at(px(T.BOI.x + dx), py(T.BOI.y + dy), () => q.c.drawImage(partSprite(v, p2, { step: p2 === "jack" ? 1 : p2 === "boba" ? 5 : 0 }).cv, -100, -150, 200, 210)) })), { dy: 0, f: () => q.at(px(T.BOI.x), py(T.BOI.y), () => { cushion(q, id, false); q.at(0, -6, () => boiFace(q, id)); }) }].sort((a, b) => a.dy - b.dy);
    q.c.translate(FX - bx, FY - by); for (const a of all) a.f();
  }, 0, k); });
  q.ink(s, 3);
}
function drawChoose(): void {
  const L = v.lay, n = TABLES.length, P2 = L.portrait, gap = P2 ? 22 : 30, pw = P2 ? Math.min(1100, L.w - 40) : Math.round((Math.min(1720, L.w - 60) - gap * 2) / 3), ph = P2 ? Math.round((L.h - 124) / 3 - gap) : 748, x0 = P2 ? (L.w - pw) / 2 : (L.w - pw * 3 - gap * 2) / 2, top = P2 ? 108 : 124;
  press("back", 24, 22, 130, 56, UI.back, GOLD, () => go("title"), { size: 20 });
  v.title(UI.choose, L.w / 2 + (P2 ? 70 : 0), 54, P2 ? 44 : 56, C.yellow);
  for (let i = 0; i < n; i++) {
    const t = TABLES[i]!, x = P2 ? x0 : x0 + i * (pw + gap), y = top + (P2 ? i * (ph + gap) : 0), on = v.zone({ id: `t${i}`, x, y, w: pw, h: ph, act: () => { snd.click(); start(t.id); } });
    if (on) choice = i;
    const lift = choice === i && !v.mouse.touch ? -7 : 0, side = P2 && ph < 470, textH = P2 ? 236 : 262, sh = side ? ph - 28 : ph - 28 - textH, sw = side ? Math.round(pw * 0.46) : pw - 28;
    v.blit(v.sprite(`pick/${t.id}/${pw}/${ph}`, pw + 30, ph + 40, 10, 16, (q) => { card(q, pw, ph, C.paper); closeUp(q, t.id, 14, 14, sw, sh, side ? 1.1 : P2 ? Math.max(1.2, sw / 640) : 1.12); }), x, y + lift);
    const tx = side ? x + sw + 34 : x + 26, tw = side ? pw - sw - 58 : pw - 52, ty = side ? y + lift + 14 : y + lift + sh + 14, low = side ? y + lift + ph - 94 : ty + textH - 82;
    v.title(t.name.toUpperCase(), tx, ty + 36, P2 ? 38 : 32, THEME[t.id]!.cab, { align: "left", max: tw });
    const top1 = best()[t.id]; if (top1) v.label(`${UI.best}: ${top1.toLocaleString("en-US")}`, side ? tx : tx + tw, side ? low - 22 : ty + 38, P2 ? 20 : 14, "#8b5a4a", side ? "left" : "right");
    v.para(fillText(t), tx, ty + 64, tw, side ? 130 : P2 ? 92 : 100, P2 ? 26 : 20);
    press(`play${i}`, tx, low, tw, 70, UI.playTable, choice === i ? RED : GOLD, () => start(t.id), { size: 28 });
  }
}

// ---------- the part book ----------
function drawBook(): void {
  const L = v.lay, m = 30, tabs = [UI.partsTab, UI.stickersTab, UI.bossTab];
  press("back", 24, 22, 130, 56, UI.back, GOLD, () => go(back), { size: 20 });
  tabs.forEach((t, i) => press(`tab${i}`, (L.portrait ? 176 : 520) + i * 226, 22, 212, 56, t, bookTab === i ? RED : BLUE, () => { bookTab = i; bookPick = ""; }, { size: 20 }));
  const list = bookTab === 0 ? PARTS.map((d) => d.id) : bookTab === 1 ? STICKERS.map((s) => s.id) : BOSSES.map((b) => b.id), P2 = L.portrait, cols = P2 ? (bookTab === 2 ? 3 : 4) : bookTab === 0 ? 9 : bookTab === 1 ? 8 : 7, dh = P2 ? (bookTab === 0 ? 480 : 260) : 190, cw = (L.w - m * 2) / cols, rows = Math.ceil(list.length / cols), ch = Math.min(P2 ? (bookTab === 2 ? 330 : 260) : bookTab === 0 ? 196 : bookTab === 1 ? 300 : 460, (L.h - 126 - dh) / rows);
  if (!bookPick) bookPick = list[0]!;
  list.forEach((id, i) => {
    const x = m + (i % cols) * cw + 5, y = 100 + Math.floor(i / cols) * ch, w = Math.round(cw - 10), h = Math.round(ch - 12), on = v.zone({ id: `b${id}`, x, y, w, h, act: () => { bookPick = id; snd.tick(); } });
    if (on && !v.mouse.touch) bookPick = id;
    paper(x, y, w, h, bookPick === id ? "#ffe08a" : C.paper); const cx = x + w / 2, flat = ["ketchup", "eraser", "flipper", "domino"].includes(id), name = bookTab === 0 ? part(id).name : bookTab === 1 ? sticker(id).name : BOSSES.find((b) => b.id === id)!.name;
    if (bookTab === 0) icon(id, cx, y + h - (P2 ? (flat ? 88 : 76) : flat ? 84 : 66), fit(id) * Math.min(1.08, h / (P2 ? 178 : 160))); else if (bookTab === 1) stick(id, cx, y + h / 2 - 14, Math.min(1.7, h / 130)); else boss(id, cx, y + h / 2 - 12, Math.min(2, h / 190, w / 130));
    v.title(name, cx, y + h - 18, P2 ? 21 : bookTab ? 17 : 14.5, INK, { outline: null, max: w - 14 });
  });
  const bw = L.w - 60, bx = 30, by = L.h - dh - 8;
  paper(bx, by, bw, dh, C.paper, C.red);
  if (bookTab === 0) {
    const d = part(bookPick), n = topLevel(d); v.title(d.name, bx + 24, by + 32, 27, INK, { outline: null, align: "left" }); c.font = '400 27px "Rammetto One"'; const nw = c.measureText(d.name).width, w0 = chip(bx + 44 + nw, by + 22, d.kind, 14); v.label(`${money(d.price)}, ${d.rarity}`, bx + 60 + nw + w0, by + 33, 18, "#8b5a4a");
    for (let l = 1; l <= n; l++) { const lw = P2 ? bw - 48 : (bw - 48) / n - 20, lx = P2 ? bx + 24 : bx + 24 + (l - 1) * (lw + 20), ly = P2 ? by + 62 + (l - 1) * 138 : by + 60; for (let k = 0; k < l; k++) v.blit(v.sprite("st/true", 24, 24, 12, 12, (q) => { q.star(0, 0, 9, C.yellow, 1.7); }), lx + 9 + k * 20, ly + 10); v.para(partText(d, l), lx, ly + 24, lw, P2 ? 106 : 96, P2 ? 25 : 18, INK, { min: 13 }); }
  } else { const s = bookTab === 1 ? sticker(bookPick) : null, b = s ? null : BOSSES.find((q) => q.id === bookPick)!; v.title(s ? s.name : b!.name, bx + 28, by + 46, 32, INK, { outline: null, align: "left" }); v.para(s ? fillText(s) : b!.text, bx + 28, by + 80, bw - 56, P2 ? 160 : 90, P2 ? 32 : 25); }
}

// ---------- the game: left board ----------
function drawMap(x: number, y: number, w: number): void {
  const at = (i: number): P => { const row = i < 6 ? 0 : 1, k = row ? 11 - i : i; return [x + 22 + (k * (w - 44)) / 5, y + row * 48]; };
  v.blit(v.sprite(`map/${w}`, w + 20, 90, 10, 20, (q) => { const pts = Array.from({ length: 12 }, (_, i): P => { const a = at(i); return [a[0] - x, a[1] - y]; }); q.ink(line(...pts), 7, "#e3c89d"); }), x, y);
  for (let i = 0; i < ROUNDS; i++) {
    const [a, b] = at(i), done = i + 1 < run.round, now = i + 1 === run.round, bs = (i + 1) % 3 === 0, r = bs ? 18 : 12.5, fill = done ? "#8cc46c" : now ? C.yellow : bs ? "#f6b8a8" : C.white;
    v.blit(v.sprite(`stop/${bs}/${fill}`, 50, 50, 25, 25, (q) => { q.draw(oval(0, 0, r), { fill, hi: 2, w: 2.3 }); if (done) q.ink(poly([[-5, 0], [-1, 5], [6, -5]], false), 3.2, C.white); }), a, b, { sx: now ? 1.12 + Math.sin(clock * 5) * 0.06 : 1 });
    if (!done) { if (bs) boss(run.bossAt(i + 1)!, a, b, 0.24); else v.title(String(i + 1), a, b + 1, 12, INK, { outline: null }); }
  }
}
function drawTray(x: number, y: number, w: number, cell: number, cols: number): void {
  v.title(UI.spare, x + 4, y + 2, v.lay.portrait ? 22 : 18, C.white, { align: "left" }); spot.tray = real(x, y + 20, w, Math.ceil(TRAY / cols) * (cell + 6));
  for (let i = 0; i < TRAY; i++) {
    const cx = x + (i % cols) * (w / cols), cy = y + 20 + Math.floor(i / cols) * (cell + 6), cw = w / cols - 8, s = run.tray[i], hot = v.over({ x: cx, y: cy, w: cw, h: cell });
    v.blit(v.sprite(`slot/${Math.round(cw)}/${cell}/${hot && carry ? 1 : 0}`, cw + 8, cell + 8, 4, 4, (q) => { const r = rect(0, 0, cw, cell, 9); q.draw(r, { fill: hot && carry ? "#a9714c" : "#7b4a38", w: 2.6 }).within(r, () => q.fill(rect(0, 0, cw, 9), "rgba(40,10,20,.35)")); }), cx, cy);
    if (s && !(carry?.from === "tray" && carry.slot === i)) { icon(s.id, cx + cw / 2, cy + cell * 0.5 + Math.min(cell, cw * 1.25) * 0.27, fit(s.id) * Math.min(cell / 130, cw / 104), s.level); v.zone({ id: `s${i}`, x: cx, y: cy, w: cw, h: cell, drag: () => { carry = { from: "tray", s, slot: i, rot: 0, sx: v.mouse.x, sy: v.mouse.y, moved: false, sticky: false }; snd.tick(); } }); if (hot && !carry) tip = { id: s.id, level: s.level, x: (cx + cw / 2) * v.zoom, y: cy * v.zoom }; }
  }
}
interface Tip { id: string; level: number; x: number; y: number }
let tip = null as Tip | null, stip = null as Tip | null;
function ballAt(cx: number, cy: number, i: number, k = 1): void { const on = i < run.ballsLeft; v.blit(v.sprite(`rack/${on}`, 70, 70, 35, 35, (q) => { q.draw(oval(0, 0, 30), { fill: "#5a2a3c", w: 2.6 }); if (on) steelBall(q, 23); }), cx, cy, { sx: k }); if (i === run.ballsLeft - 1 && run.phase === "play") { c.strokeStyle = C.yellow; c.lineWidth = 4 * k; c.beginPath(); c.arc(cx, cy, 33 * k, 0, 7); c.stroke(); } }
function drawBalls(x: number, y: number, w: number): void { v.title(UI.balls, x + 4, y, 20, C.white, { align: "left" }); for (let i = 0; i < run.balls; i++) ballAt(x + 40 + i * Math.min(86, (w - 80) / Math.max(1, run.balls - 1)), y + 56, i); }
function drawStickers(x: number, y: number, w: number): void {
  v.title(UI.stickers, x + 4, y + 2, 16, C.white, { align: "left" });
  if (!run.stickers.length) { v.label(UI.noStickers, x + 4, y + 34, 16, C.white, "left", w); return; }
  const n = Math.max(5, run.stickers.length); run.stickers.forEach((id, i) => { const cx = x + ((i + 0.5) * w) / n, cy = y + 52, on = Math.hypot(v.mouse.x - cx, v.mouse.y - cy) < 32; stick(id, cx, cy, Math.min(0.72, (w / n / 92) * 1.0) * (on ? 1.15 : 1), ((i % 3) - 1) * 0.12); if (on) stip = { id, level: 1, x: cx * v.zoom, y: cy * v.zoom }; });
}
function bossCard(x: number, y: number, w: number, h: number): void {
  const now = run.boss, next = now ?? run.bossAt(Math.ceil(run.round / 3) * 3)!, b = BOSSES.find((q) => q.id === next)!;
  paper(x, y, w, h, now ? "#ffc9b8" : C.paper, now ? C.red : C.blue); boss(next, x + 54, y + h / 2 + 6, now ? 0.86 + Math.sin(clock * 5) * 0.03 : 0.78);
  v.title(now ? UI.bossNow : `${UI.bossNext}: ${UI.round} ${Math.ceil(run.round / 3) * 3}`, x + 108, y + 20, 13, now ? C.red : "#8b5a4a", { outline: null, align: "left", max: w - 120 });
  v.title(b.name, x + 108, y + 42, 20, INK, { outline: null, align: "left", max: w - 120 }); v.para(b.text, x + 108, y + 56, w - 122, h - 62, 15.5);
}
function boiCard(x: number, y: number, w: number, h: number): void {
  paper(x, y, w, h, C.paper, C.yellow); face(x + 55, y + h - 12, 0.76); v.title("Big Boi", x + 110, y + 24, 21, INK, { outline: null, align: "left" }); v.para(fillText(run.tableDef), x + 110, y + 40, w - 124, h - 48, 16);
}
const inShop = (): boolean => run.phase === "shop";
/** Boxes on screen that other code asks about, as they were last drawn. */
const spot: { tray: Box; shop: Box; sell: Box | null } = { tray: { x: 0, y: 0, w: 0, h: 0 }, shop: { x: 0, y: 0, w: 0, h: 0 }, sell: null };
const real = (x: number, y: number, w: number, h: number): Box => ({ x: x * v.zoom, y: y * v.zoom, w: w * v.zoom, h: h * v.zoom });
let shopOpen = false, shopK = 0, introFor = 0, flying: { id: string; a: P; b: P; t: number }[] = [];
function openShop(): void { picked = 0; run.stopTest(); shopOpen = true; snd.whoosh(); }
function goPlay(): void { run.stopTest(); picked = 0; shopOpen = false; if (run.boss && introFor !== run.round) { introFor = run.round; intro = true; introAt = clock; snd.whoosh(); return; } intro = false; save(); run.startRound(); live.shown = 0; snd.whoosh(); }
let intro = false, introAt = 0;
const test = (): void => { if (run.testing) run.stopTest(); else { picked = 0; run.startTest(); live.shown = 0; } };
/** Where a carried part is dropped to sell it. It takes the place of the buttons while a part is in the hand. */
function drawSell(x: number, y: number, w: number, h: number): void {
  spot.sell = real(x, y, w, h); const on = v.over({ x, y, w, h });
  v.blit(v.sprite(`sell/${w}/${h}/${on}`, w + 16, h + 16, 6, 6, (q) => { q.draw(rect(0, 0, w, h, 16), { fill: on ? "#74bd55" : "#3f7d42", hi: 4, w: 3.4 }).ink(rect(12, 12, w - 24, h - 24, 10), 2.4, "#cfe8b0"); }), x, y);
  v.title(`${UI.sell} ${money(run.sellPrice(carry!.s))}`, x + w / 2, y + h * 0.42, Math.min(46, h * 0.36), C.yellow, { max: w - 40 }); v.label(UI.sellHere, x + w / 2, y + h * 0.75, Math.min(24, h * 0.17), C.white, "center", w - 40);
}
const selling = (): boolean => carry !== null && carry.from !== "offer";

// ---------- the game on a wide screen: cards on the body of the machine ----------
const wingZoom = (): number => Math.min(1.04, ((v.lay.w - 732) / 2 - 20) / 384);
function drawWings(): void {
  const L = v.lay, z = v.zoom, ww = (L.w - 732 / z) / 2, w = 376, x = (ww - w) / 2, y = 176 / z, over = run.round > ROUNDS;
  paper(x, y, w, 158, C.paper, C.red);
  v.title(`${UI.round} ${run.round}`, x + 16, y + 32, 34, THEME[run.table]!.cab, { align: "left" }); v.title(over ? UI.endlessOf : UI.of, x + w - 36, y + 36, 16, "#8b5a4a", { outline: null, align: "right" });
  drawMap(x + 6, y + 78, w - 12); boiCard(x, y + 174, w, 144); bossCard(x, y + 334, w, 126);
  if (run.stickers.length) drawStickers(x + 4, y + 486, w - 8);
  press("pause", x, L.h - 78, 72, 58, "II", GOLD, () => { pause = true; }, { size: 24 });
  const x2 = L.w - ww + x, yb = L.h - 22;
  if (!inShop()) { drawBalls(x2, y + 20, w); v.title(UI.earners, x2 + 4, y + 126, 17, C.white, { align: "left", max: w - 8 }); earners(x2, y + 144, w, 96, Math.floor((yb - 190 - y - 144) / 96)); controls(x2, yb - 172, w); return; }
  coin(x2 + 26, y + 26, 24); v.title(money(run.money), x2 + 60, y + 28, 42, C.yellow, { align: "left" });
  drawTray(x2, y + 82, w + 8, 98, 3);
  if (selling()) { drawSell(x2, y + 330, w, yb - y - 330); return; }
  spot.shop = real(x2, y + 334, w, 92); press("shop", x2, y + 334, w, 88, UI.shop, BLUE, openShop, { size: 34 });
  press("test", x2, y + 442, w, 56, run.testing ? UI.stopTest : UI.test, GREEN, test, { size: 20 });
  press("go", x2, yb - 128, w, 116, UI.play, RED, goPlay, { size: 40 });
}

// ---------- the game on a tall screen: everything on the front of the machine ----------
function pad(x: number, y: number, w: number, h: number, side: number, text: string): void {
  const down = run.sim.flippers.some((f) => f.key === side && f.on) || (charge >= 0 && run.waiting() !== null && !run.launched), col = text ? GOLD : RED;
  v.blit(v.sprite(`pad/${w}/${h}/${side}/${down}/${col[0]}`, w + 24, h + 34, 10, 14, (q) => { button(q, w, h, col[0], col[1], down); if (!text) { const m = down ? 5 : 0, k = Math.min(1.5, h / 150); q.at(w / 2, h / 2 + m, () => { q.draw(poly([[side * 62, 0], [side * 4, -46], [side * 4, -18], [-side * 52, -18], [-side * 52, 18], [side * 4, 18], [side * 4, 46]]), { fill: C.white, hi: 4, w: 4 }); }, 0, k); } }), x, y);
  if (text) v.title(text, x + w / 2, y + h / 2 + (down ? 5 : 0), Math.min(48, h * 0.3), C.white, { max: w - 40 });
}
function drawApron(): void {
  const A = v.lay.apron, x = A.x + 18, w = A.w - 36, y = A.y + 88, h = A.h - 104, roomy = h >= 270;
  if (inShop()) {
    if (roomy) {
      const cell = Math.min(128, (h - 190) * 0.62), y2 = y + cell + 46, bh = Math.min(118, (h - cell - 64) * 0.6), y3 = y2 + bh + 18, bh3 = Math.min(74, y + h - y3 - 4);
      drawTray(x, y + 6, w + 8, cell, 6);
      if (selling()) { drawSell(x, y2, w, y + h - y2 - 6); return; }
      spot.shop = real(x, y2, 330, bh); press("shop", x, y2, 330, bh, UI.shopShort, BLUE, openShop, { size: 42 }); press("go", x + 348, y2, w - 348, bh, UI.play, RED, goPlay, { size: 50 });
      press("test", x, y3, 330, bh3, run.testing ? UI.stopTest : UI.test, GREEN, test, { size: 27 }); press("pause", x + w - 104, y3, 104, bh3, "II", GOLD, () => { pause = true; }, { size: 30 });
      if (run.stickers.length) run.stickers.slice(-5).forEach((id, i) => stickerDot(id, x + 390 + i * 74, y3 + bh3 / 2, 0.62));
    } else {
      drawTray(x, y - 4, 440, h - 20, 6);
      if (selling()) { drawSell(x + 456, y - 4, w - 456, h - 2); return; }
      spot.shop = real(x + 456, y, 150, h - 14); press("shop", x + 456, y, 146, h - 14, UI.shopShort, BLUE, openShop, { size: 28 }); press("go", x + 616, y, w - 616 - 76, h - 14, UI.playShort, RED, goPlay, { size: 32 }); press("pause", x + w - 64, y, 64, h - 14, "II", GOLD, () => { pause = true; }, { size: 24 });
    }
    return;
  }
  const cards = h >= 400 ? 168 : 0, py2 = y + cards + (cards ? 18 : 0), ph = y + h - py2 - 12, pw = roomy ? 296 : 270;
  if (cards) v.scaled(1.25, () => { const q = v.zoom; boiCard(x / q, y / q, 336, 134); bossCard((x + w) / q - 336, y / q, 336, 134); });
  if (run.waiting() && !run.launched) { pad(x, py2, w - 122, ph, 0, UI.pull); press("pause", x + w - 104, py2, 104, Math.min(ph, 100), "II", GOLD, () => { pause = true; }, { size: 30 }); return; }
  pad(x, py2, pw, ph, -1, ""); pad(x + w - pw, py2, pw, ph, 1, "");
  const mx = x + pw + 14, mw = w - pw * 2 - 28; for (let i = 0; i < run.balls; i++) ballAt(mx + (mw * (i + 0.5)) / run.balls, py2 + (roomy ? 40 : 28), i, roomy ? 0.9 : 0.7);
  press("pause", mx + mw / 2 - 52, py2 + ph - (roomy ? 80 : 56), 104, roomy ? 74 : 50, "II", GOLD, () => { pause = true; }, { size: roomy ? 30 : 22 });
}
function stickerDot(id: string, x: number, y: number, k: number): void { const on = Math.hypot(v.mouse.x - x, v.mouse.y - y) < 55 * k; stick(id, x, y, k * (on ? 1.12 : 1)); if (on) stip = { id, level: 1, x: x * v.zoom, y: y * v.zoom }; }
let btip = null as { x: number; y: number } | null;

// ---------- the shop: a stall that slides in over the table ----------
function shopCard(o: Offer, i: number, x: number, y: number, w: number, h: number, still: boolean): void {
  const d = part(o.id), f = w / 300, cost = run.offerPrice(o), can = cost <= run.money, nh = Math.round(h * 0.38), flat = ["ketchup", "eraser", "flipper", "domino"].includes(o.id);
  if (o.sold) { v.blit(v.sprite(`sold/${w}/${h}`, w + 16, h + 16, 6, 6, (q) => shutter(q, w, h, "#e8b98a")), x, y); v.title(UI.sold, x + w / 2, y + h / 2, 34 * f, C.white, { rot: -0.08 }); return; }
  const hot = v.zone({ id: `o${i}`, x, y, w, h, drag: () => { tug = { o, x: v.mouse.x, y: v.mouse.y }; } }) && still, lift = hot ? -6 : 0; y += lift;
  v.blit(v.sprite(`item/${w}/${h}/${d.kind}/${d.rarity}/${hot}`, w + 24, h + 30, 10, 14, (q) => {
    card(q, w, h, hot ? "#fffdf2" : C.paper); const n = rect(10, 10, w - 20, nh, 8); q.draw(n, { fill: KIND[d.kind].pale, w: 2.6 });
    q.within(n, () => { for (let a = 0; a < 16; a += 2) { const t0 = (a / 16) * Math.PI * 2, t1 = ((a + 1) / 16) * Math.PI * 2; q.fill(poly([[w / 2, nh * 0.7], [w / 2 + Math.cos(t0) * w, nh * 0.7 + Math.sin(t0) * w], [w / 2 + Math.cos(t1) * w, nh * 0.7 + Math.sin(t1) * w]]), "rgba(255,255,255,.45)"); } q.fill(rect(0, nh - 14 * f, w, 40), KIND[d.kind].main); }); q.ink(n, 2.6);
  }), x, y);
  const k = shelf(o.id) * (nh / 138) * (hot ? 1.06 : 1); v.blit(partSprite(v, o.id, { step: o.id === "jack" ? 1 : o.id === "boba" ? 5 : 0, rot: o.id === "ketchup" ? 14 : 0 }), x + w / 2, y + nh - (flat ? nh * 0.4 : 32 * k + 4), { sx: k });
  if (run.parts.some((q) => q.id === o.id && q.level < topLevel(d))) { v.blit(v.sprite(`own/${w}`, 130 * f, 40 * f, 0, 0, (q) => { q.draw(rect(3, 3, 112 * f, 27 * f, 7), { fill: C.yellow, w: 2.4 }); }), x + w - 126 * f, y + 14); v.title(UI.levelTag, x + w - 126 * f + 3 + 56 * f, y + 17 + 14 * f, 13.5 * f, INK, { outline: null }); }
  v.title(d.name, x + 14 * f, y + nh + 30 * f, 21 * f, INK, { outline: null, align: "left", max: w - 28 * f });
  const cw = chip(x + 14 * f, y + nh + 45 * f, d.kind, Math.round(12 * f)); if (d.rarity !== "common") v.label(d.rarity, x + 24 * f + cw, y + nh + 54 * f, 15 * f, RARE[d.rarity][1]);
  const bh = Math.round(48 * f), ty = y + nh + 70 * f; v.para(partText(d), x + 14 * f, ty, w - 28 * f, y + h - bh - 16 * f - ty, 17.5 * f, INK, { min: 12 * f });
  v.blit(v.sprite(`buy/${w}/${can}/${hot}`, w + 10, bh + 24, 0, 8, (q) => q.at(14 * f, 0, () => button(q, w - 28 * f, bh, can ? GREEN[0] : GREY[0], can ? GREEN[1] : GREY[1], false))), x, y + h - bh - 14 * f); v.title(`${UI.buy} ${money(cost)}`, x + w / 2, y + h - bh / 2 - 15 * f, 23 * f, C.white);
}
const shelf = (id: string): number => fit(id) * ({ boba: 0.8, soda: 0.82, jack: 0.92, gumball: 0.86, lamp: 0.86, noodle: 0.86, ferris: 0.95 }[id] ?? 0.96);
/** Buys a part into the spare parts box, with the picture flying there. */
function buyToTray(o: Offer): void {
  if (o.sold) return; if (run.offerPrice(o) > run.money) { snd.no(); say(UI.cantAfford); return; }
  if (run.tray.length >= TRAY) { snd.no(); say(UI.trayFull); return; }
  const s = run.buy(o); if (!s) return; run.tray.push(s); hint.bought = true; const t = spot.tray, n = run.tray.length - 1, wide = t.w / t.h > 3 ? 6 : 3; flying.push({ id: o.id, a: [v.mouse.x, v.mouse.y], b: [t.x + ((n % wide) + 0.5) * (t.w / wide), t.y + (Math.floor(n / wide) + 0.6) * (t.h / (6 / wide))], t: 0 }); snd.coin(); snd.place(); save();
}
let tug: { o: Offer; x: number; y: number } | null = null;
function drawShop(): void {
  const P2 = v.lay.portrait, L = v.lay, still = shopK > 0.97, k = shopK >= 1 ? 1 : 1 + 2.1 * (shopK - 1) ** 3 + 1.1 * (shopK - 1) ** 2, cols = P2 ? 2 : 4;
  v.zones = []; veil(0.5 * Math.min(1, shopK));
  const w = P2 ? 876 : Math.min(1300, L.w - 50), gap = 16, cw = Math.floor((w - 56 - gap * (cols - 1)) / cols), ch = P2 ? Math.min(452, Math.floor((L.h - 402) / 2 - gap)) : Math.round(cw * 1.42), rows = P2 ? 2 : 1, foot = P2 ? 262 : 128, h = 128 + rows * (ch + gap) + foot, x = (L.w - w) / 2, y = Math.max(6, (L.h - h) / 2) + (1 - k) * L.h;
  v.blit(v.sprite(`stall/${run.table}/${w}`, w + 30, h + 30, 12, 6, (q) => { stall(q, w, h, [], ...(run.table === "night" ? [C.lilac, C.cream] : run.table === "circus" ? [C.blue, C.white] : [C.red, C.white]) as [string, string]); q.draw(rect(w / 2 - 190, 8, 380, 62, 12), { fill: C.yellow, hi: 5, sh: 6, w: 3.6 }); }), x, y);
  v.title(UI.shop, x + w / 2, y + 40, 38, C.white, { max: 350 });
  coin(x + 56, y + 96, 25); v.title(money(run.money), x + 90, y + 98, 42, C.yellow, { align: "left" });
  press("reroll", x + w - (P2 ? 290 : 260), y + 72, P2 ? 262 : 230, 50, `${UI.reroll} ${money(run.reroll)}`, BLUE, () => { if (!run.restock()) { say(UI.cantAfford); snd.no(); } else { snd.whoosh(); save(); } }, { size: P2 ? 24 : 20, off: run.money < run.reroll });
  run.offers.forEach((o, i) => shopCard(o, i, x + 28 + (i % cols) * (cw + gap), y + 134 + Math.floor(i / cols) * (ch + gap), cw, ch, still));
  const fy = y + 134 + rows * (ch + gap);
  if (P2) { drawTray(x + 28, fy + 10, w - 48, 104, 6); press("done", x + 28, fy + 150, w - 56, 84, UI.toTable, RED, () => { shopOpen = false; snd.whoosh(); }, { size: 38 }); }
  else { drawTray(x + 28, fy + 8, 520, 76, 6); press("done", x + w - 28 - Math.min(560, w - 610), fy + 14, Math.min(560, w - 610), 82, UI.toTable, RED, () => { shopOpen = false; snd.whoosh(); }, { size: 34 }); }
  if (!still) v.zones = [];
}
/** Before a boss round: who the boss is and what it does. */
function drawIntro(): void {
  v.zones = []; const L = v.lay, b = BOSSES.find((q) => q.id === run.boss)!, t = Math.min(1, (clock - introAt) / 0.28), k = 1 - (1 - t) ** 3, w = 520, h = 470, x = (L.w - w) / 2, y = (L.h - h) / 2 + (1 - k) * L.h * 0.7; veil(0.55 * k);
  paper(x, y, w, h, "#ffd9c9", C.red); v.title(UI.bossNow, L.w / 2, y + 4, 54, C.coral, { max: w + 40 }); boss(b.id, L.w / 2, y + 138, 1.55 + Math.sin(clock * 4) * 0.05);
  v.title(b.name, L.w / 2, y + 254, 38, INK, { outline: null, max: w - 40 }); v.para(b.text, x + 40, y + 280, w - 80, 84, 24, INK, { center: true });
  press("next", x + 40, y + h - 98, w - 80, 74, UI.play, RED, goPlay, { size: 32 });
}
function earners(x: number, y: number, w: number, rowH: number, n: number): void {
  const top = run.parts.filter((q) => q.earned > 0).sort((a, b) => b.earned - a.earned).slice(0, n), max = top[0]?.earned ?? 1;
  if (!top.length) { paper(x, y, w, 96, C.paper, C.blue); v.para(UI.noEarners, x + 18, y + 14, w - 36, 72, 18, INK, { center: true, middle: true }); return; }
  top.forEach((q, i) => { const yy = y + i * rowH; paper(x, yy, w, rowH - 12, C.paper); icon(q.id, x + 44, yy + rowH - 34, fit(q.id) * 0.62 * (rowH / 92), q.level); v.title(part(q.id).name, x + 90, yy + 20, 15, INK, { outline: null, align: "left", max: w - 100 }); const bw = w - 106; v.blit(v.sprite(`bar/${bw}`, bw + 6, 22, 3, 3, (k) => { k.draw(rect(0, 0, bw, 14, 6), { fill: "#e3cfae", w: 1.8 }); }), x + 90, yy + 58); c.fillStyle = KIND[part(q.id).kind].main; c.beginPath(); c.roundRect(x + 91.5, yy + 59.5, Math.max(10, (bw - 3) * (q.earned / max)), 11, 5); c.fill(); v.title(q.earned.toLocaleString("en-US"), x + 90, yy + 43, 19, KIND[part(q.id).kind].dark, { outline: null, align: "left" }); });
}
function keycap(x: number, y: number, w: number, face: string): void { v.blit(v.sprite(`key/${face}`, w + 12, 54, 4, 4, (q) => { q.draw(rect(0, 6, w, 38, 8), { fill: "#c9b69a", w: 2.5 }).draw(rect(0, 0, w, 37, 8), { fill: C.white, w: 2.5 }); if (face === "<" || face === ">") { const s = face === "<" ? -1 : 1; q.draw(poly([[w / 2 + s * 10, 18], [w / 2 - s * 6, 8], [w / 2 - s * 6, 28]]), { fill: C.red, w: 2 }); } else q.text(face, w / 2, 19, 15, INK); }), x, y); }
function controls(x: number, y: number, w: number): void {
  paper(x, y, w, 172, C.paper, C.yellow); keycap(x + 18, y + 24, 44, "<"); keycap(x + 70, y + 24, 44, ">"); v.label(UI.keyFlip, x + 132, y + 44, 20); keycap(x + 18, y + 72, 96, "SPACE"); v.label(UI.keyPlunger, x + 132, y + 92, 20); keycap(x + 18, y + 120, 96, "ESC"); v.label(UI.keyPause, x + 132, y + 140, 20);
}
// ---------- the backglass and the coin door ----------
function drawGlass(): void {
  const at = cabAt(), d = DISPLAY_BOX; c.save(); c.translate(at.x, at.y); c.scale(at.k, at.k);
  const shop = inShop() && !run.testing, t = clock;
  const H = d.h, big1 = Math.min(1.35, H / 78), mx = d.x + d.w / 2;
  if (screen === "title") { v.title("BIG BOI", mx, d.y + H * 0.38, 40 * big1, C.yellow, { outline: null }); v.label(`${UI.score}  ${Math.round(live.shown).toLocaleString("en-US")}`, mx, d.y + H * 0.79, 20 * big1, C.cream, "center"); }
  else if (shop) { v.label(run.round > ROUNDS ? `${UI.round} ${run.round}` : `${UI.round} ${run.round} ${UI.of}`, mx, d.y + H * 0.22, 19 * big1, C.cream, "center"); v.title(`${UI.goal} ${run.goal.toLocaleString("en-US")}`, mx, d.y + H * 0.63, 38 * big1, C.yellow, { outline: null, max: d.w - 30 }); }
  else {
    v.title(Math.round(live.shown).toLocaleString("en-US"), d.x + 14, d.y + H * 0.37, 42 * big1, "#ffe27a", { outline: null, align: "left", max: d.w - 142 });
    const pulse = 1 + Math.max(0, live.lampFlash) * 0.05; c.save(); c.translate(d.x + d.w - 62, d.y + H * 0.36); c.scale(pulse, pulse); v.blit(v.sprite("mult", 124, 56, 62, 28, (q) => { q.draw(rect(-54, -21, 108, 42, 9), { fill: C.red, hi: 3, sh: 4, w: 2.6 }); }), 0, 0); v.title(`×${run.mult >= 100 ? Math.round(run.mult) : (Math.round(run.mult * 100) / 100).toString()}`, 0, 2, 25, C.white, { max: 94 }); c.restore();
    const k = Math.min(1, live.shown / run.goal), bw = d.w - 24, by = d.y + H * 0.7, bh = Math.max(18, H * 0.22); c.fillStyle = "#6b3b52"; c.beginPath(); c.roundRect(d.x + 12, by, bw, bh, 8); c.fill(); if (k > 0.01) { c.fillStyle = k >= 1 ? "#8fd35f" : C.coral; c.beginPath(); c.roundRect(d.x + 12, by, Math.max(16, bw * k), bh, 8); c.fill(); }
    v.label(run.testing ? UI.practice : `${UI.goal} ${run.goal.toLocaleString("en-US")}`, mx, by + bh / 2 + 1, 15 * big1, C.white, "center");
  }
  for (let i = 0; i < 17; i++) if ((Math.floor(t * 5) + i) % 4 === 0 || live.lampFlash > 0.4) { c.fillStyle = "#fffbd6"; c.beginPath(); c.arc(d.x + 6 + (i * (d.w - 12)) / 16, d.y + d.h + 25, 3.6, 0, 7); c.fill(); }
  // the timer sits on the coin door, by the flippers
  const y = FY + py(T.H) + 6 + 31; if (screen === "game" && run.live) { const low = run.launched && run.timer < 10 && run.dead === 0; v.title(`${UI.time} ${Math.ceil(run.timer)}`, 374, y, low ? 21 + Math.sin(t * 14) * 2 : 20, low ? "#ff8d78" : C.white, { max: 92, ow: 4 }); } else if (screen === "game") { v.title(money(run.money), 374, y, 25, C.yellow, { max: 116 }); } else v.title("$1", 374, y, 22, C.yellow);
  c.restore();
}

// ---------- the game ----------
const toTable = (sx: number, sy: number): P => { const at = cabAt(); return [((sx - at.x) / at.k - FX) / UX, ((sy - at.y) / at.k - FY) / UY]; };
const fromTable = (x: number, y: number): P => { const at = cabAt(); return [at.x + at.k * (FX + px(x)), at.y + at.k * (FY + py(y))]; };
const hoverPart = (): Placed | null => { if (carry) return null; const [x, y] = toTable(v.mouse.x, v.mouse.y); let bestP: Placed | null = null; for (const q of run.parts) if (Math.abs(x - q.x) < part(q.id).r + 0.2 && y < q.y + part(q.id).r && y > q.y - (part(q.id).bar || q.id === "ketchup" ? 2 : 5.2) && (!bestP || q.y > bestP.y)) bestP = q; return bestP; };
const mainZone = (): Box => { const at = cabAt(); return { x: at.x, y: at.y, w: CAB_W * at.k, h: v.lay.apron.y - at.y }; };
const sellZone = (): Box => spot.sell ?? { x: -1, y: -1, w: 0, h: 0 }, trayZone = (): Box => spot.tray;

function drawGame(): void {
  tip = null; stip = null; btip = null; spot.sell = null;
  const at = cabAt(), sel = run.find(picked) ?? null, hover = inShop() && !run.testing ? hoverPart() : null, focus = sel ?? hover;
  c.save(); if (live.shake > 0.2) c.translate((Math.random() - 0.5) * live.shake, (Math.random() - 0.5) * live.shake); c.translate(at.x, at.y); c.scale(at.k, at.k);
  live.draw({ focus: inShop() ? focus : null, still: inShop() && !run.testing });
  if (inShop() && !run.testing && carry) drawCarry();
  c.restore();
  drawGlass();
  if (inShop() && !run.testing && hover && !carry) v.zones.push({ id: `p${hover.uid}`, ...mainZone(), drag: () => { const o = hover; if (picked !== o.uid) picked = 0; grab = { p: o, x: v.mouse.x, y: v.mouse.y }; } });
  if (v.lay.portrait) drawApron(); else v.scaled(wingZoom(), drawWings);
  if (carry && !overTable()) icon(carry.s.id, v.mouse.x, v.mouse.y + 30, fit(carry.s.id) * 1.05, carry.s.level);
  const covered = shopK > 0.01 && inShop(); if (covered) { tip = null; stip = null; drawShop(); }
  for (const f of flying) { const e = f.t / 0.42; icon(f.id, f.a[0] + (f.b[0] - f.a[0]) * e, f.a[1] + (f.b[1] - f.a[1]) * e - Math.sin(e * Math.PI) * 90, fit(f.id) * (1.1 - e * 0.35)); }
  v.scaled(big(), () => { const z = v.zoom;
  if (focus && !carry && !covered && !intro && inShop() && !run.testing) partPopup(focus, focus === sel);
  else { const q = tip as Tip | null; if (q) infoPopup(q.id, q.level, q.x / z, q.y / z); }
  const st = stip as Tip | null; if (st) { const s = sticker(st.id); smallPopup(s.name, fillText(s), st.x / z, st.y / z - 40); }
  const bt = btip as { x: number; y: number } | null; if (bt) { const b = BOSSES.find((q) => q.id === run.boss)!; smallPopup(b.name, b.text, bt.x / z, bt.y / z); }
  if (!covered && !intro) hints(); });
  if (intro) v.scaled(big(), drawIntro);
  if (run.phase === "won") v.scaled(big(), drawWon); if (run.phase === "sticker") drawSticker(); if (run.phase === "lost") v.scaled(big(), drawLost);
}
/** How much larger the pop-ups are on a phone. */
const big = (): number => Math.max(1, Math.min(1.45, v.lay.h / 640, 0.66 / (v.S / v.dpr)));
let grab: { p: Placed; x: number; y: number } | null = null;
const overTable = (): boolean => { const [x, y] = toTable(v.mouse.x, v.mouse.y - (v.mouse.touch ? 60 : 0)); return x > -1 && x < T.LANE_X + 1 && y > 3 && y < 31; };
function aim(): { x: number; y: number; merge: Placed | null; ok: boolean } {
  const s = carry!.s, [mx, my] = toTable(v.mouse.x, v.mouse.y - (v.mouse.touch ? 60 : 0)), y = my + 0.6, m = run.mergeAt(s.id, mx, y);
  if (m && s.id !== "flipper") return { x: m.x, y: m.y, merge: m, ok: m.level < topLevel(part(s.id)) };
  const q = run.snap(s.id, mx, y, carry!.rot); return q ? { ...q, merge: null, ok: true } : { x: mx, y, merge: null, ok: false };
}
function drawCarry(): void {
  if (!carry) return;
  c.save(); c.translate(FX, FY);
  // where parts may stand
  c.setLineDash([12, 10]); c.lineWidth = 3; c.strokeStyle = "rgba(255,255,255,.75)"; c.beginPath(); c.roundRect(12, py(T.BUILD.top) - 6, px(T.LANE_X) - 22, py(T.BUILD.bottom) - py(T.BUILD.top) + 16, 20); c.stroke(); c.setLineDash([]);
  if (overTable()) {
    const a = aim(), d = part(carry.s.id), x = px(a.x), y = py(a.y);
    if (d.ring) live.ring(a.x, a.y, d.ring, KIND[d.kind].main);
    c.fillStyle = a.ok ? "rgba(110,200,90,.55)" : "rgba(230,60,50,.55)"; c.beginPath(); c.ellipse(x, y, d.r * UX + 9, d.r * UY + 7, 0, 0, 7); c.fill();
    if (!a.merge) v.blit(partSprite(v, carry.s.id, { level: carry.s.level, rot: carry.rot, step: 0 }), x, y, { alpha: a.ok ? 0.92 : 0.5 });
    else if (a.ok) v.title(UI.levelUp.replace("{n}", String(Math.min(3, a.merge.level + carry.s.level))), x, y - 108 + Math.sin(clock * 8) * 4, 25, C.yellow); else v.title("MAX", x, y - 108, 24, C.coral);
  }
  c.restore();
}
function starsText(level: number, x: number, y: number): void { for (let i = 0; i < 3; i++) v.blit(v.sprite(`st/${i < level}`, 24, 24, 12, 12, (q) => { q.star(0, 0, 9, i < level ? C.yellow : "#dccbb0", 1.7); }), x + i * 20, y); }
function popBox(x: number, y: number, w: number, h: number): P { const L = v.lay, bx = Math.max(10, Math.min(L.w - w - 10, x - w / 2)); let by = y - h; if (by < 8) by = Math.min(L.h - h - 10, y + 130); paper(Math.round(bx), Math.round(by), w, h, C.white); return [Math.round(bx), Math.round(by)]; }
function infoPopup(id: string, level: number, x: number, y: number): void {
  const d = part(id), w = 316, [bx, by] = popBox(x, y - 14, w, 150); v.title(d.name, bx + 16, by + 24, 20, INK, { outline: null, align: "left", max: 210 }); if (topLevel(d) > 1) starsText(level, bx + w - 62, by + 24); chip(bx + 16, by + 40, d.kind, 11); v.para(partText(d, level), bx + 16, by + 64, w - 32, 78, 16);
}
function partPopup(q: Placed, open: boolean): void {
  const d = part(q.id), [sx, sy] = fromTable(q.x, q.y), w = 330, h = (open ? 214 : 156) + (q.grown ? 20 : 0), top = part(q.id).bar || q.id === "ketchup" ? 60 : 128, [bx, by] = popBox(sx, sy - top * cabAt().k, w, h);
  v.title(d.name, bx + 16, by + 24, 20, INK, { outline: null, align: "left", max: 220 }); if (topLevel(d) > 1) starsText(q.level, bx + w - 62, by + 24); chip(bx + 16, by + 40, d.kind, 11);
  v.para(partText(d, q.level), bx + 16, by + 64, w - 32, 80, 16); if (q.grown) v.para(`This part has gained ${q.grown} points a hit.`, bx + 16, by + 142, w - 32, 22, 15, "#2f6b3a", { num: "#2f6b3a" });
  if (!open) return;
  const y = by + h - 62; if (d.turns) press("turn", bx + 16, y, 142, 46, UI.turn, BLUE, () => turn(q), { size: 17 });
  press("sell", d.turns ? bx + 172 : bx + 16, y, d.turns ? 142 : w - 32, 46, `${UI.sell} ${money(run.sellPrice(q))}`, GREEN, () => { run.money += run.sellPrice(q); run.lift(q); picked = 0; snd.coin(); save(); }, { size: 17 });
}
function smallPopup(name: string, text: string, x: number, y: number): void { const w = 290, [bx, by] = popBox(x, y, w, 118); v.title(name, bx + 16, by + 24, 19, INK, { outline: null, align: "left", max: w - 32 }); v.para(text, bx + 16, by + 42, w - 32, 70, 16.5); }
function turn(q: Placed): void { const n = part(q.id).turns!; for (let i = 1; i <= n; i++) { const r = (q.rot + i) % n; if (run.fits(q.id, q.x, q.y, r, q.uid)) { q.rot = r; run.build(); snd.place(); save(); return; } } snd.no(); }

function hints(): void {
  if (carry || run.round > 1 || pause || run.testing) return;
  const L = v.lay;
  if (inShop()) {
    const z = v.zoom, at2 = (b: Box, text: string, w: number): void => { const x = (b.x + b.w / 2) / z, y = b.y / z; bubble(Math.max(10, Math.min(L.w - w - 10, x - w / 2)), y - 104, w, text, [x, y + 6]); };
    const t = spot.tray, n = t.w / t.h > 3 ? 6 : 3; if (!hint.placed && run.tray.length) at2({ x: t.x, y: t.y, w: t.w / n, h: 10 }, run.tray[0]!.id === "soda" && !hint.bought ? UI.hintPlace : UI.hintPlace2, 380);
    else if (run.tray.length) at2({ x: t.x, y: t.y, w: t.w / n, h: 10 }, UI.hintPlace2, 380);
    else if (!hint.bought && run.money >= 3 && !picked && !hoverPart()) at2(spot.shop, UI.hintShop.replace("{n}", String(run.money)), 340);
  } else if (run.phase === "play") {
    if (run.waiting() && !run.launched) { const [x, y] = fromTable(32.7, 38); bubble(Math.max(10, x - 420), y - 190, 340, v.mouse.touch ? UI.hintLaunchTouch : UI.hintLaunch, [x - 14, y]); }
    else if (hint.flips < 4 && run.launched) { const [x, y] = fromTable(T.MID, 31); bubble(x - 180, y - 60, 360, v.mouse.touch ? UI.hintFlipTouch : UI.hintFlip, [x, y + 60]); }
  }
}

// ---------- what comes after a round ----------
const veil = (a: number): void => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = `rgba(48,18,54,${a})`; c.fillRect(0, 0, v.fg.width, v.fg.height); c.restore(); };
function drawWon(): void {
  const t = clock - wonAt; if (t < 1.35) { v.zones = []; return; }
  v.zones = []; const k = Math.min(1, (t - 1.35) / 0.25), end = run.round === ROUNDS && !run.endless; veil(0.45 * k);
  const L = v.lay, w = 500, rows = run.payouts.length, star = [...run.parts].sort((a, b) => b.earned - a.earned)[0], bp = star && star.earned ? 104 : 0, h = (end ? 330 : 210) + rows * 40 + bp, x = (L.w - w) / 2, y = 200 - (1 - k) * 60;
  paper(x, y, w, h, C.paper, C.red); v.title(end ? UI.wonRun : UI.wonRound, L.w / 2, y + 6, 50, C.yellow); if (end) { face(x + 60, y + 170, 0.8); v.para(UI.finalText, x + 130, y + 76, w - 160, 40, 24); v.title(run.totalScore.toLocaleString("en-US"), x + 130, y + 136, 36, C.red, { align: "left" }); }
  let yy = y + (end ? 196 : 66); run.payouts.forEach((q, i) => { if (t > 1.6 + i * 0.22) { v.label((UI as Record<string, string>)[q.key]!, x + 40, yy, 23); v.title(money(q.money), x + w - 40, yy, 23, q.money < 0 ? C.red : "#2f6b3a", { outline: null, align: "right" }); } yy += 40; });
  c.fillStyle = INK; c.fillRect(x + 40, yy - 14, w - 80, 2.5); v.title(UI.payTotal, x + 40, yy + 14, 21, INK, { outline: null, align: "left" }); v.title(money(run.payouts.reduce((a, q) => a + q.money, 0)), x + w - 40, yy + 14, 26, "#2f6b3a", { outline: null, align: "right" });
  if (bp) { yy += 34; const q = star!; c.fillStyle = "#ffe9b8"; c.beginPath(); c.roundRect(x + 30, yy + 2, w - 60, 84, 12); c.fill(); icon(q.id, x + 84, yy + 64, fit(q.id) * 0.62, q.level); v.title(UI.bestPart, x + 140, yy + 20, 14, "#8b5a4a", { outline: null, align: "left" }); v.label(part(q.id).name, x + 140, yy + 48, 23); v.title(q.earned.toLocaleString("en-US"), x + w - 46, yy + 48, 24, C.red, { outline: null, align: "right" }); yy += 70; }
  if (end) { press("endless", x + 40, yy + 46, 200, 62, UI.endless, BLUE, () => { run.endless = true; run.proceed(); save(); }, { size: 19 }); press("next", x + 260, yy + 46, 200, 62, UI.menu, RED, () => { store.set(SAVE, null); toTitle(); }, { size: 20 }); }
  else press("next", x + 100, yy + 46, 300, 66, run.boss ? UI.pickSticker : UI.next, RED, () => { run.proceed(); if (inShop()) { save(); shopOpen = true; } snd.whoosh(); }, { size: 23 });
}
function drawSticker(): void {
  v.zones = []; veil(0.6); const L = v.lay, w = L.portrait ? 276 : 330, h = L.portrait ? 470 : 390, gap = L.portrait ? 18 : 40, x0 = (L.w - w * 3 - gap * 2) / 2, y = L.portrait ? 560 : 260, z = L.portrait ? 1.4 : 1;
  v.title(UI.pickSticker, L.w / 2, y - 120, 60, C.yellow); v.label(UI.stickerHelp, L.w / 2, y - 62, 22 * Math.min(1.3, z), C.white, "center");
  run.picks.forEach((id, i) => { const s = sticker(id), x = x0 + i * (w + gap), on = v.zone({ id: `k${i}`, x, y, w, h, act: () => { snd.fanfare(); run.stick(id); shopOpen = true; save(); } }), yy = y + (on ? -10 : 0); paper(x, yy, w, h, on ? "#fff6cf" : C.paper); stick(id, x + w / 2, yy + 118, (L.portrait ? 1.7 : 1.95) + (on ? 0.1 : 0), Math.sin(clock * 2 + i * 2) * 0.05); v.title(s.name, x + w / 2, yy + 244, 27, INK, { outline: null, max: w - 30 }); v.para(fillText(s), x + 22, yy + 268, w - 44, h - 280, 20 * z, INK, { center: true }); });
}
function drawLost(): void {
  const t = clock - wonAt; v.zones = []; if (t < 0.9) return; veil(0.55); const L = v.lay, w = 560, h = 430, x = (L.w - w) / 2, y = 220, top = [...run.parts].sort((a, b) => b.earned - a.earned)[0];
  paper(x, y, w, h, C.paper, C.red); v.title(UI.lostRound, L.w / 2, y + 4, 58, C.coral); face(x + 100, y + 214, 1.05);
  v.title(`${UI.round} ${run.round}`, x + 200, y + 84, 32, INK, { outline: null, align: "left" }); v.para(UI.missed.replace("{n}", Math.max(1, run.goal - run.score).toLocaleString("en-US")), x + 200, y + 110, w - 230, 60, 22); if (top && top.earned) { v.title(UI.bestPart, x + 200, y + 190, 15, "#8b5a4a", { outline: null, align: "left" }); icon(top.id, x + 240, y + 266, fit(top.id) * 0.7, top.level); v.label(part(top.id).name, x + 300, y + 226, 19, INK, "left", 230); v.title(top.earned.toLocaleString("en-US"), x + 300, y + 254, 24, C.red, { outline: null, align: "left" }); }
  press("again", x + 40, y + 326, 230, 72, UI.again, RED, () => { const t2 = run.table; start(t2); }, { size: 24 }); press("menu", x + 290, y + 326, 230, 72, UI.menu, GOLD, () => toTitle(), { size: 22 });
}
function drawPause(): void {
  v.zones = []; veil(0.55); const L = v.lay, inGame = screen === "game", w = 440, h = inGame ? 470 : 310, x = (L.w - w) / 2, y = (L.h - h) / 2 - 30;
  paper(x, y, w, h, C.paper, C.blue); v.title(inGame ? UI.pause : UI.sound, L.w / 2, y + 2, 50, C.yellow); let yy = y + 62; const keep = (): void => { snd.levels(); store.set(SOUND, `${snd.fxOn ? 1 : 0}${snd.musicOn ? 1 : 0}`); };
  press("fx", x + 40, yy, w - 80, 58, `${UI.fx}: ${snd.fxOn ? UI.on : UI.off}`, snd.fxOn ? BLUE : GREY, () => { snd.fxOn = !snd.fxOn; keep(); }, { size: 19 }); yy += 74; press("mu", x + 40, yy, w - 80, 58, `${UI.music}: ${snd.musicOn ? UI.on : UI.off}`, snd.musicOn ? BLUE : GREY, () => { snd.musicOn = !snd.musicOn; keep(); }, { size: 19 }); yy += 74;
  if (inGame) { press("bk", x + 40, yy, w - 80, 58, UI.parts, GOLD, () => { back = "game"; go("book"); }, { size: 19 }); yy += 74; press("quit", x + 40, yy, w - 80, 58, UI.quit, RED, () => toTitle(), { size: 19 }); yy += 74; }
  press("cont", x + 40, yy, w - 80, 66, inGame ? UI.continue : UI.close, GREEN, () => { pause = false; }, { size: 24 });
}
function drawAsk(): void {
  v.zones = []; veil(0.55); const L = v.lay, w = 480, h = 230, x = (L.w - w) / 2, y = (L.h - h) / 2; paper(x, y, w, h, C.paper, C.red); v.title(UI.sure, L.w / 2, y + 54, 28, INK, { outline: null, max: w - 40 }); v.para(UI.abandon, x + 30, y + 80, w - 60, 40, 21, INK, { center: true });
  press("no", x + 36, y + 136, 194, 64, UI.back, GOLD, () => { ask = false; }, { size: 22 }); press("yes", x + 250, y + 136, 194, 64, UI.yes, RED, () => { ask = false; go("choose"); }, { size: 22 });
}

// ---------- pointer and keys ----------
function drop(): void {
  const k = carry!; carry = null; const bought = (): Spare | null => (k.offer ? run.buy(k.offer) : k.s);
  const done = (): void => { if (k.from === "tray") run.tray.splice(k.slot!, 1); if (k.offer) hint.bought = true; if (!run.tray.length) hint.placed = true; save(); };
  const giveBack = (): void => { if (k.orig) { run.parts.push(k.orig); run.build(); } };
  if (overTable()) {
    carry = k; const a = aim(); carry = null;
    if (a.merge) { if (!a.ok) { say(UI.maxLevel); snd.no(); giveBack(); return; } const s = bought(); if (s) { run.raise(a.merge, s); done(); snd.level(); live.burst(px(a.x), py(a.y) - 40, 18, [C.yellow, C.white, C.coral], { kind: "star", speed: 240, r: 8 }); } return; }
    if (!a.ok) { say(UI.noRoom); snd.no(); giveBack(); return; }
    if (k.orig) { k.orig.x = a.x; k.orig.y = a.y; k.orig.rot = k.rot; run.parts.push(k.orig); run.build(); picked = 0; snd.place(); save(); }
    else { const s = bought(); if (s) { run.put(s, a.x, a.y, k.rot); done(); snd.place(); if (k.offer) snd.coin(); } }
    live.burst(px(a.x), py(a.y) + 6, 8, [C.cream, "#e0c9a6"], { speed: 150, up: 20 }); return;
  }
  if (v.over(trayZone()) && k.from !== "tray") { if (run.tray.length >= TRAY) { say(UI.trayFull); snd.no(); giveBack(); return; } const s = bought(); if (s) { run.tray.push(s); if (k.offer) hint.bought = true; snd.place(); save(); } return; }
  if (v.over(sellZone()) && k.from !== "offer") { run.money += run.sellPrice(k.s); if (k.from === "tray") run.tray.splice(k.slot!, 1); snd.coin(); save(); return; }
  giveBack();
}
const root = v.fg, keys = new Set<string>(), fingers = new Map<number, -1 | 1>();
const playing = (): boolean => screen === "game" && run.live && !pause;
root.addEventListener("pointerdown", (e) => {
  snd.wake(); Object.assign(v.mouse, v.toStage(e.clientX, e.clientY), { down: true, touch: e.pointerType === "touch" }); root.setPointerCapture(e.pointerId);
  if (e.button === 2) { spin(1); return; }
  if (carry?.sticky) return;
  const z = v.hot();
  if (z?.drag) { z.drag(); return; }
  if (z) return;
  if (playing()) {
    if (run.waiting() && !run.launched) { charge = 0; return; }
    const at = cabAt(), side = v.mouse.x < at.x + at.k * (FX + px(T.MID)) ? -1 : 1; fingers.set(e.pointerId, side); run.press(side, true); hint.flips++; return;
  }
  picked = 0;
});
root.addEventListener("pointermove", (e) => {
  Object.assign(v.mouse, v.toStage(e.clientX, e.clientY));
  if (grab && Math.hypot(v.mouse.x - grab.x, v.mouse.y - grab.y) > 9) { const q = grab.p; grab = null; picked = 0; const s = run.lift(q); carry = { from: "table", s, orig: q, rot: q.rot, sx: v.mouse.x, sy: v.mouse.y, moved: true, sticky: false }; snd.tick(); }
  if (tug && Math.hypot(v.mouse.x - tug.x, v.mouse.y - tug.y) > 12) { const o = tug.o; tug = null; if (!o.sold) { if (run.offerPrice(o) > run.money) { snd.no(); say(UI.cantAfford); } else { carry = { from: "offer", s: { id: o.id, level: 1, grown: 0, paid: run.offerPrice(o) }, offer: o, rot: o.id === "ketchup" ? 12 : 0, sx: v.mouse.x, sy: v.mouse.y, moved: true, sticky: false }; snd.whoosh(); } } }
  if (carry && Math.hypot(v.mouse.x - carry.sx, v.mouse.y - carry.sy) > 9) carry.moved = true;
});
const up = (e: PointerEvent): void => {
  Object.assign(v.mouse, v.toStage(e.clientX, e.clientY)); const was = v.mouse.down; v.mouse.down = false; if (e.button === 2) return;
  const f = fingers.get(e.pointerId); if (f) { fingers.delete(e.pointerId); run.press(f, false); return; }
  if (charge >= 0 && !keys.has("Space")) { fire(); return; }
  if (tug) { const o = tug.o; tug = null; if (v.hot()?.id === `o${run.offers.indexOf(o)}`) buyToTray(o); return; }
  if (grab) { picked = picked === grab.p.uid ? 0 : grab.p.uid; grab = null; snd.tick(); return; }
  if (carry) { if (!carry.moved && !carry.sticky) { carry.sticky = true; carry.moved = true; return; } drop(); return; }
  if (was) v.hot()?.act?.();
  if (e.pointerType === "touch") { v.mouse.x = -999; v.mouse.y = -999; }
};
root.addEventListener("pointerup", up); root.addEventListener("pointercancel", up); root.addEventListener("contextmenu", (e) => e.preventDefault());
root.addEventListener("wheel", (e) => { if (carry) spin(Math.sign(e.deltaY)); }, { passive: true });
function spin(d: number): void { if (carry) { const n = part(carry.s.id).turns; if (n) { carry.rot = (carry.rot + d + n) % n; snd.tick(); } } else { const q = run.find(picked) ?? hoverPart(); if (q && inShop() && part(q.id).turns) turn(q); } }
function fire(): void { if (run.waiting()) { run.launch(Math.min(1, charge)); snd.launch(charge); if (!live.calm) live.shake = 5; } charge = -1; }
const LEFT_KEYS = ["ArrowLeft", "KeyA", "KeyZ", "ShiftLeft"], RIGHT_KEYS = ["ArrowRight", "KeyD", "KeyM", "Slash", "ShiftRight"];
addEventListener("keydown", (e) => {
  snd.wake(); if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(e.code)) e.preventDefault(); if (e.repeat) return; keys.add(e.code);
  if (playing()) { if (LEFT_KEYS.includes(e.code)) { run.press(-1, true); hint.flips++; } if (RIGHT_KEYS.includes(e.code)) { run.press(1, true); hint.flips++; } if ((e.code === "Space" || e.code === "ArrowDown") && run.waiting()) charge = 0; }
  if (e.code === "KeyR") spin(1);
  if (e.code === "Escape") { if (ask) ask = false; else if (carry) { const k = carry; carry = null; if (k.orig) { run.parts.push(k.orig); run.build(); } } else if (picked) picked = 0; else if (intro) intro = false; else if (shopOpen && inShop()) shopOpen = false; else if (pause) pause = false; else if (screen === "game") pause = true; else if (screen === "book") go(back); else if (screen === "choose") go("title"); }
  if (screen === "choose") { if (e.code === "ArrowRight") choice = (choice + 1) % 3; if (e.code === "ArrowLeft") choice = (choice + 2) % 3; }
  if (e.code === "Enter" && !carry) { const order = ask ? ["yes"] : pause ? ["cont"] : screen === "title" ? ["resume", "new"] : screen === "choose" ? [`play${choice}`] : ["next", "again", "done", "go"]; const z = order.map((id) => v.zones.find((q) => q.id === id)).find(Boolean); z?.act?.(); }
});
addEventListener("keyup", (e) => { keys.delete(e.code); if (LEFT_KEYS.includes(e.code) && !LEFT_KEYS.some((k) => keys.has(k))) run.press(-1, false); if (RIGHT_KEYS.includes(e.code) && !RIGHT_KEYS.some((k) => keys.has(k))) run.press(1, false); if ((e.code === "Space" || e.code === "ArrowDown") && charge >= 0) fire(); });
addEventListener("blur", () => { keys.clear(); if (bot === null) { run.press(-1, false); run.press(1, false); } charge = -1; });
document.addEventListener("visibilitychange", () => { if (document.hidden && screen === "game" && run.phase === "play") pause = true; });

// ---------- the clock ----------
function heard(): void {
  for (const e of run.events) {
    live.on(e); if (bot) continue;
    if (e.t === "hit") snd.hit(e.id, e.id === "boi" ? "boi" : part(e.id).kind); if (e.t === "sling") snd.sling(); if (e.t === "flip") snd.flip(); if (e.t === "letter") snd.letter(); if (e.t === "drain") snd.drain(); if (e.t === "grow") snd.level(); if (e.t === "bird" || e.t === "rocket" || e.t === "pour") snd.whoosh(); if (e.t === "say" && e.kind === "coin") snd.coin(); if (e.t === "ball") snd.fanfare();
    if (e.t === "banner") live.say((UI as Record<string, string>)[e.key]!, { saved: "#3fa99f", timeUp: "#8a4fb0", extra: "#4a8fd4", party: "#e86d8d", letters: "#f79a3b" }[e.key] ?? C.red);
    if (e.t === "goal") { live.say(UI.goalHit, "#5fae4a"); wonAt = clock; snd.fanfare(true); for (let i = 0; i < 5; i++) setTimeout(() => live.burst(80 + Math.random() * 480, 120 + Math.random() * 260, 26, [C.red, C.yellow, C.blue, C.green, C.pink, C.white], { kind: "bit", speed: 380, life: 1.3, r: 9 }), i * 130); if (run.round === ROUNDS && !run.endless) store.set(SAVE, null); score(); }
    if (e.t === "lost") { wonAt = clock; snd.lost(); store.set(SAVE, null); score(); }
  }
  run.events.length = 0;
}
function score(): void { const b = best(); if (run.totalScore > (b[run.table] ?? 0)) { b[run.table] = run.totalScore; store.set(BEST, JSON.stringify(b)); } }
let last = performance.now(), owed = 0;
export const stats = { ms: 0, frames: 0 };
function step(dt: number): void {
  clock += dt; toast.t += dt; const want = shopOpen && inShop() && !carry && !run.testing ? 1 : 0; shopK = Math.max(0, Math.min(1, shopK + (want ? dt / 0.34 : -dt / 0.2)));
  for (const f of flying) f.t += dt; flying = flying.filter((f) => f.t < 0.42);
  if (!pause && !ask && (screen === "title" || screen === "game")) {
    if (bot) { bot.play(dt); if (run.phase !== "play") { const t = run.table; run = demo(t); live = new Live(v, run); bot = new Bot(run, 0.8, 11 + Math.floor(clock)); } }
    owed += dt; const n = Math.floor(owed * 240); owed -= n / 240; run.advance(n / 240); heard(); live.tick(dt);
    if (charge >= 0) { charge = Math.min(1, charge + dt * 0.95); if (!run.waiting()) charge = -1; }
    live.pull += ((charge >= 0 ? charge : 0) - live.pull) * Math.min(1, dt * (charge >= 0 ? 30 : 45));
  }
}
function paint(): void {
  if (v.stale) { v.stale = false; paintBack(); }
  v.begin();
  if (screen === "title") { const at = cabAt(); c.save(); c.translate(at.x, at.y); c.scale(at.k, at.k); live.draw(); c.restore(); const L = v.lay; if (!L.portrait) drawGlass(); v.scaled(L.portrait ? Math.min(1.12, L.h / 1500) : 1, drawTitle); }
  if (screen === "choose") drawChoose(); if (screen === "book") drawBook(); if (screen === "game") drawGame();
  if (pause) v.scaled(big(), drawPause); if (ask) v.scaled(big(), drawAsk);
  if (toast.t < 1.8) { const L = v.lay, y = L.portrait ? L.h * 0.42 : 480; c.globalAlpha = Math.min(1, (1.8 - toast.t) * 4); v.title(toast.text, L.w / 2, y - Math.min(20, toast.t * 90), 32, C.white); c.globalAlpha = 1; }
  root.style.cursor = carry || grab ? "grabbing" : v.hot() ? (v.hot()!.drag ? "grab" : "pointer") : "default";
}
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; const t0 = performance.now(); step(dt); paint(); stats.ms += (performance.now() - t0 - stats.ms) * 0.05; stats.frames++; requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// for the smoke test and for looking at a given moment of the game
Object.assign(window, { __ready: true, __game: { get run() { return run; }, get live() { return live; }, get screen() { return screen; }, v, stats, start, go, step, fy: () => FY, shop: (k = 1) => { shopOpen = k > 0; shopK = k; }, play: goPlay, setTab: (i: number) => { bookTab = i; bookPick = ""; }, touch: () => { v.stale = true; } } });

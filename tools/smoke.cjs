/**
 * Plays the built game (dist/index.html) in a real browser with a real pointer, and stops at the first thing wrong.
 * `node tools/smoke.cjs [desktop|phone|tablet]`; with no name, all three at the same time.
 */
const { execFile } = require("node:child_process"), path = require("node:path"), assert = require("node:assert");
const SIZES = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844, touch: true }, tablet: { width: 820, height: 1180, touch: true } };
const name = process.argv[2];
if (!name) { let bad = 0, left = 3; for (const n of Object.keys(SIZES)) execFile(process.execPath, [__filename, n], (e, out, err) => { process.stdout.write(out + err); if (e) bad = 1; if (!--left) process.exit(bad); }); }
else (async () => {
  const { chromium } = require("playwright"), size = SIZES[name], browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height }, hasTouch: !!size.touch, deviceScaleFactor: size.touch ? 2 : 1 }), page = await ctx.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(`file://${path.resolve(__dirname, "../dist/index.html")}`); await page.waitForFunction(() => window.__ready, null, { timeout: 20000 });
  const g = (f, a) => page.evaluate(f, a), wait = (ms) => page.waitForTimeout(ms);
  const zone = async (id) => { for (let i = 0; i < 40; i++) { const at = await g((id) => { const v = window.__game.v, z = v.zones.find((q) => q.id === id); return z ? [((z.x + z.w / 2) * v.S + v.ox) / v.dpr, ((z.y + z.h / 2) * v.S + v.oy) / v.dpr] : null; }, id); if (at) return at; await wait(50); } throw new Error(`nothing to press called ${id}`); };
  const press = async (id) => { const at = await zone(id); if (size.touch) await page.touchscreen.tap(...at); else await page.mouse.click(...at); await wait(120); };
  const table = (x, y) => g(([x, y]) => { const v = window.__game.v, a = v.lay.cab, uy = (v.lay.portrait ? (v.lay.apron.y / a.k - 6 - window.__game.fy()) / 42 : 15.6); return [((a.x + a.k * (56 + x * 20)) * v.S + v.ox) / v.dpr, ((a.k * (window.__game.fy() + y * uy)) * v.S + v.oy) / v.dpr]; }, [x, y]);
  const drag = async (from, to) => { await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 4 }); await page.mouse.move(...to, { steps: 5 }); await wait(60); await page.mouse.up(); await wait(120); };
  const run = () => g(() => { const r = window.__game.run; return { phase: r.phase, round: r.round, parts: r.parts.map((p) => [p.id, p.level, p.x, p.y]), tray: r.tray.length, money: r.money, score: r.score, launched: r.launched, balls: r.ballsLeft, testing: r.testing, flips: r.sim.flippers.map((f) => f.on) }; });

  // title, then a table
  await press("new"); await press("play1"); assert.equal((await run()).phase, "shop"); await wait(150);
  // drag two sodas onto the table, and the third onto the first to raise it
  await drag(await zone("s0"), await table(6, 13)); await drag(await zone("s0"), await table(25, 13)); await drag(await zone("s0"), await table(6, 13));
  let r = await run(); assert.deepEqual(r.parts.map((p) => p.slice(0, 2)), [["soda", 2], ["soda", 1]]); assert.equal(r.tray, 0);
  // the shop slides in; a press buys into the box, a pull puts the part on the table and hides the shop
  await g(() => { const q = window.__game.run; q.money = 40; q.offers = ["mushroom", "jack", "tea", "eraser"].map((id) => ({ id, price: 1, sold: false })); });
  await press("shop"); await wait(600); await press("o1"); r = await run(); assert.equal(r.tray, 1); assert.equal(r.money, 37);
  await drag(await zone("o0"), await table(15.5, 23.4)); r = await run(); assert.equal(r.parts.length, 3); assert.equal(r.money, 34);
  await wait(500); await press("reroll"); assert.equal((await run()).money, 33); await press("done"); await wait(400);
  await drag(await zone("s0"), await table(6, 21)); r = await run(); assert.equal(r.parts.length, 4);
  // move a part, then sell one from its card
  const at = await table(r.parts[2][2], r.parts[2][3]); await drag(at, await table(24, 21.5)); r = await run(); assert.equal(r.parts.length, 4); assert.ok(r.parts.some((p) => p[0] === "mushroom" && p[2] > 22));
  const jack = r.parts.find((p) => p[0] === "jack"); const j = await table(jack[2], jack[3]); if (size.touch) { await page.mouse.move(...j); } await page.mouse.click(...j); await wait(150); await press("sell"); assert.equal((await run()).parts.length, 3); await page.mouse.move(5, 5);
  // a round: hold and let go, flip, pause, carry on
  await press("go"); await wait(200); assert.equal((await run()).phase, "play"); const mid = await table(8, 30);
  await page.mouse.move(...mid); await page.mouse.down(); await wait(500); await page.mouse.up(); await wait(300); assert.equal((await run()).launched, true);
  await page.mouse.down(); await wait(80); assert.equal((await run()).flips[0], true); await page.mouse.up(); await wait(80); assert.equal((await run()).flips[0], false);
  await page.keyboard.down("ArrowRight"); await wait(60); assert.equal((await run()).flips[1], true); await page.keyboard.up("ArrowRight");
  await press("pause"); const s0 = (await run()).score; await wait(500); assert.equal((await run()).score, s0); await press("cont");
  await wait(3000); const ms = await g(() => window.__game.stats.ms);
  // win, through the shop, up to the boss card and its sticker
  const win = async () => { await g(() => { window.__game.run.score = 1e6; }); await wait(1900); await press("next"); };
  await win(); r = await run(); assert.deepEqual([r.phase, r.round], ["shop", 2]); await wait(600); await press("done"); await wait(400); await press("go"); await wait(200); await win(); await wait(600); await press("done"); await wait(400);
  await press("go"); await wait(400); assert.equal((await run()).phase, "shop"); await press("next"); await wait(200); assert.equal((await run()).phase, "play"); await win(); assert.equal((await run()).phase, "sticker"); await press("k1"); r = await run(); assert.deepEqual([r.phase, r.round], ["shop", 4]);
  // a reload picks the run up again
  await page.reload(); await page.waitForFunction(() => window.__ready); await press("resume"); r = await run(); assert.equal(r.round, 4); assert.equal(r.parts.length, 3);
  // lose
  await wait(600); await press("done"); await wait(400); await press("go"); await wait(200); for (let i = 0; i < 12 && (await run()).phase === "play"; i++) { await g(() => { const q = window.__game.run; q.launch(0.4); q.sinceLaunch = 99; for (const b of q.sim.balls) { b.inLane = false; b.y = 60; } }); await wait(150); } assert.equal((await run()).phase, "lost"); await wait(1000); await press("menu"); assert.equal(await g(() => window.__game.screen), "title"); await press("book"); assert.equal(await g(() => window.__game.screen), "book");
  assert.deepEqual(errors, []); console.log(`${name}: played a run to round 4 and lost it. No errors. ${ms.toFixed(1)} ms of work a frame.`); await browser.close();
})().catch((e) => { console.error(`${name}: ${e.message}\n${(e.stack || "").split("\n").filter((l) => l.includes("smoke.cjs")).join("\n")}`); process.exit(1); });

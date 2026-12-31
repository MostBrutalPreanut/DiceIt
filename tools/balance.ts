/** What the bot scores each round. `node tools/balance.ts [runs] [skill] [real]` plays the runs across the processor's cores. */
import { fork } from "node:child_process";
import { availableParallelism } from "node:os";
import { measure } from "../src/game/bot.ts";
import type { RoundLog } from "../src/game/bot.ts";
import { TABLES } from "../src/game/content.ts";

if (process.send) {
  process.on("message", (m: { seed: number; skill: number; real: boolean } | "stop") => {
    if (m === "stop") process.exit(0);
    process.send!(measure(TABLES[m.seed % 3]!.id, m.seed * 7919 + 13, m.skill, 12, m.real));
  });
} else {
  const runs = Number(process.argv[2] ?? 24), skill = Number(process.argv[3] ?? 0.7), real = process.argv[4] === "real";
  const logs: RoundLog[][] = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(runs, availableParallelism()) }, () => new Promise<void>((done) => {
    const w = fork(process.argv[1]!, []);
    const give = (): void => { if (next < runs) w.send({ seed: ++next, skill, real }); else { w.send("stop"); done(); } };
    w.on("message", (m) => { logs.push(m as RoundLog[]); give(); }); give();
  })));
  const q = (a: number[], k: number): number => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * k))] ?? 0;
  console.log("round   goal    25%    50%    75%  cleared  s/ball parts money");
  for (let r = 0; r < 12; r++) {
    const row = logs.flatMap((l) => (l[r] ? [l[r]!] : []));
    if (!row.length) break;
    const s = row.map((x) => x.score);
    console.log([r + 1, row[0]!.goal, q(s, 0.25), q(s, 0.5), q(s, 0.75), `${row.filter((x) => x.won).length}/${row.length}`, (row.reduce((a, x) => a + x.ballSecs, 0) / row.length).toFixed(0), (row.reduce((a, x) => a + x.parts, 0) / row.length).toFixed(1), q(row.map((x) => x.money), 0.5)].map((v) => String(v).padStart(7)).join(""));
  }
  const share: Record<string, [number, number]> = {};
  for (const l of logs) for (const x of l.slice(5)) for (const [id, v] of Object.entries(x.by)) { const e = (share[id] ??= [0, 0]); e[0] += v / Math.max(1, x.score); e[1]++; }
  console.log("share of a late round's points, for each part that was on the table:");
  console.log(Object.entries(share).map(([id, [v, n]]) => [id, v / n, n] as const).sort((a, b) => b[1] - a[1]).map(([id, v, n]) => `${id} ${(v * 100).toFixed(0)}% (${n})`).join(", "));
  if (real) console.log(`won the run: ${logs.filter((l) => l.length === 12 && l[11]!.won).length} of ${runs}`);
}

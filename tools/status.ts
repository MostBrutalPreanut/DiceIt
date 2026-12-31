/**
 * Where the game stands, read from the repository so that no status page has to be kept up to date:
 * the weight level and its switches, the open cards, the work in progress with its age, the latest journal entries,
 * what is in the content folders, and the game's own motifs with their counts.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { checkNames } from "./naming-gate.ts";
import { counter, loadDebt, loadPlan } from "./sittings.ts";
import { RECORD, left, loadStage1 } from "./stage-1.ts";
import { RECORD_2, left2, loadStage2 } from "./stage-2.ts";
import { SWITCH_LEVEL, filesUnder, isOn, loadConfig, readJson } from "./repo.ts";

export function status(root: string, today = new Date()): string {
  const config = loadConfig(root);
  const out: string[] = [];
  const switches = Object.keys(SWITCH_LEVEL);
  out.push(`Level: ${config.level}`);
  out.push(`  on:  ${switches.filter((name) => isOn(config, name)).join(", ")}`);
  out.push(`  off: ${switches.filter((name) => !isOn(config, name)).join(", ") || "none"}`);

  const plan = loadPlan(root);
  out.push("", plan === null ? "Sittings: none yet. The first one ends in a playable sketch (stages/play-first.md)." : counter(plan));
  const debt = loadDebt(root).filter((entry) => entry.status === "open");
  if (debt.length > 0) out.push("", `Shortcuts still open: ${debt.length}`, ...debt.map((entry) => `  ${entry.what}: ${entry.shortcut} (since ${entry.since})`));

  const stages: [string, string, () => string[], () => boolean][] = [
    ["Stage 1, genre and difference", RECORD, () => left(root), () => loadStage1(root)?.closed === true],
    ["Stage 2, vision pillars", RECORD_2, () => left2(root), () => loadStage2(root)?.closed === true],
  ];
  for (const [name, record, todo, closed] of stages) {
    if (!existsSync(join(root, record))) {
      out.push("", `${name}: no cards drawn yet`);
      continue;
    }
    const items = todo();
    out.push("", `${name}: ${closed() ? "closed" : items.length === 0 ? "nothing left; ready to close" : `${items.length} left`}`, ...items.map((item) => `  ${item}`));
  }

  const queue = existsSync(join(root, "decisions/queue.md")) ? readFileSync(join(root, "decisions/queue.md"), "utf8").split("\n").filter((line) => line.startsWith("- ")) : [];
  out.push("", `Open cards: ${queue.length}`, ...queue.map((line) => `  ${line}`));

  const ideas = readJson<{ proposedBy?: string }[]>(join(root, "decisions/ideas.json"), []);
  const by = (who: string): number => ideas.filter((idea) => idea.proposedBy === who).length;
  out.push("", `Ideas logged: ${ideas.length} (${by("owner")} from the owner, ${by("claude")} from Claude)`);

  const work = filesUnder(root, "docs/work").filter((file) => file.endsWith(".md"));
  out.push("", `Work in progress: ${work.length}`);
  for (const file of work) {
    const stamp = /(\d{4})-(\d{2})-(\d{2})/u.exec(file);
    const days = stamp ? Math.floor((today.getTime() - Date.UTC(Number(stamp[1]), Number(stamp[2]) - 1, Number(stamp[3]))) / 86_400_000) : null;
    out.push(`  ${file}${days === null ? "" : `  (${days} days old)`}`);
  }

  const journal = filesUnder(root, "docs/journal").filter((file) => file.endsWith(".md"));
  out.push("", `Journal entries: ${journal.length}`, ...journal.slice(-10).reverse().map((file) => `  ${file}`));

  out.push("", "Content:");
  for (const dir of config.playerText.dirs) {
    const files = filesUnder(root, dir).filter((file) => file.endsWith(".json"));
    const kinds = new Map<string, number>();
    for (const file of files) kinds.set(file.split("/").slice(0, 2).join("/"), (kinds.get(file.split("/").slice(0, 2).join("/")) ?? 0) + 1);
    out.push(files.length === 0 ? `  ${dir}: empty` : [...kinds].map(([kind, n]) => `  ${kind}: ${n}`).join("\n"));
  }

  const gate = checkNames(root, config);
  if (Object.keys(gate.counts).length > 0) {
    out.push("", "The game's own motifs:", ...Object.entries(gate.counts).map(([motif, n]) => `  ${motif}: ${n} names`));
    for (const crowded of gate.crowded) out.push(`  crowded: "${crowded.motif}" is in ${crowded.names} of ${crowded.of} names. Worth a card to the owner.`);
  }
  return out.join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) console.log(status(process.cwd()));

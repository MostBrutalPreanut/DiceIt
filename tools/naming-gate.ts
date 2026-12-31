/**
 * The naming gate: names a game may not use without someone having decided so.
 *
 * Four lists, each a file under names/:
 *   borrowed.json  names that belong to the owner's reference games: [{ "name", "from" }]. Built in stage 1.
 *   defaults.json  names and word parts a model reaches for by default: { "names": [...], "motifs": [...] },
 *                  each with its "source". Only part of the starting list is sourced; the rest is marked "memory".
 *   labels.json    working labels and codenames that must not leak into the game: ["..."]
 *   own.json       names and motifs the owner has made part of this game: [{ "motif" | "name", "from" }].
 *                  These pass the gate. They are still counted.
 * And names/measured/<kind>.json holds runs of names asked for with no context: { "kind", "runs": [["..."], ...] }.
 * A name that comes back in two or more runs is a default for this game.
 *
 * Borrowed names and working labels are refused in every line a player reads. Default names and motifs are refused
 * in names only: a baker may appear in a sentence, and may not be what a character is called by default.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { playerText } from "./player-text.ts";
import { escapeRegExp, filesUnder, readJson } from "./repo.ts";
import type { Config, Violation } from "./repo.ts";

interface Borrowed {
  name: string;
  from: string;
}
interface Defaults {
  names: { name: string; source: string }[];
  motifs: { motif: string; source: string }[];
}
interface Own {
  motif?: string;
  name?: string;
  from: string;
}
interface Measured {
  kind: string;
  runs: string[][];
}

export interface GateReport {
  violations: Violation[];
  /** How many names carry each of the game's own motifs. */
  counts: Record<string, number>;
  /** The game's own motifs that carry more than the configured share of all names. Told to the owner, never a failure. */
  crowded: { motif: string; names: number; of: number }[];
}

const wholeWord = (word: string): RegExp => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(word)}(?![\\p{L}\\p{N}])`, "iu");
const wordStart = (part: string): RegExp => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(part)}`, "iu");

/** Names that came back in two or more runs of a measurement. */
export function measuredDefaults(root: string): string[] {
  const repeats = new Set<string>();
  for (const file of filesUnder(root, "names/measured").filter((name) => name.endsWith(".json"))) {
    const measured = JSON.parse(readFileSync(join(root, file), "utf8")) as Measured;
    const seen = new Map<string, number>();
    for (const run of measured.runs) for (const name of new Set(run.map((n) => n.toLowerCase()))) seen.set(name, (seen.get(name) ?? 0) + 1);
    for (const [name, runs] of seen) if (runs >= 2) repeats.add(name);
  }
  return [...repeats];
}

export function checkNames(root: string, config: Config): GateReport {
  const borrowed = readJson<Borrowed[]>(join(root, "names/borrowed.json"), []);
  const defaults = readJson<Defaults>(join(root, "names/defaults.json"), { names: [], motifs: [] });
  const labels = readJson<string[]>(join(root, "names/labels.json"), []);
  const own = readJson<Own[]>(join(root, "names/own.json"), []);
  const ownMotifs = own.flatMap((entry) => (entry.motif ? [entry.motif.toLowerCase()] : []));
  const ownNames = own.flatMap((entry) => (entry.name ? [entry.name.toLowerCase()] : []));
  const defaultNames = [...defaults.names.map((entry) => entry.name), ...measuredDefaults(root)];
  const { lines, names } = playerText(root, config);
  const violations: Violation[] = [];

  for (const line of lines) {
    for (const entry of borrowed) {
      if (wholeWord(entry.name).test(line.text)) violations.push({ check: "naming-gate", where: line.where, says: `"${entry.name}" belongs to ${entry.from}. The line: "${line.text}"` });
    }
    for (const label of labels) {
      if (wholeWord(label).test(line.text)) violations.push({ check: "naming-gate", where: line.where, says: `"${label}" is a working label and must not reach the game. The line: "${line.text}"` });
    }
  }

  const counts: Record<string, number> = {};
  for (const name of names) {
    if (ownNames.includes(name.text.toLowerCase())) continue;
    for (const entry of defaultNames) {
      if (ownNames.includes(entry.toLowerCase())) continue;
      if (wholeWord(entry).test(name.text)) violations.push({ check: "naming-gate", where: name.where, says: `"${entry}" is a name a model reaches for by default. The name: "${name.text}"` });
    }
    for (const entry of defaults.motifs) {
      if (ownMotifs.includes(entry.motif.toLowerCase())) continue;
      if (wordStart(entry.motif).test(name.text)) violations.push({ check: "naming-gate", where: name.where, says: `"${entry.motif}" is a default motif. Tag it as this game's own in names/own.json, or rename. The name: "${name.text}"` });
    }
  }
  for (const motif of ownMotifs) counts[motif] = names.filter((name) => wordStart(motif).test(name.text)).length;
  const crowded = Object.entries(counts)
    .filter(([, n]) => names.length > 0 && n / names.length > config.crowdedShare)
    .map(([motif, n]) => ({ motif, names: n, of: names.length }));
  return { violations, counts, crowded };
}

/**
 * Every line and every name a player reads. Content is data: JSON files under the folders the configuration names.
 * A string counts as a line when it has a space in it, and as a name when it sits under one of the name keys.
 * Keys that hold ids and file paths are skipped.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { filesUnder } from "./repo.ts";
import type { Config } from "./repo.ts";

export interface Line {
  /** The file and the path inside it, such as `content/items/rope.json description`. */
  where: string;
  text: string;
}

export interface PlayerText {
  lines: Line[];
  names: Line[];
}

export function playerText(root: string, config: Config): PlayerText {
  const lines: Line[] = [];
  const names: Line[] = [];
  const visit = (value: unknown, file: string, path: string, key: string): void => {
    if (typeof value === "string") {
      const where = `${file} ${path}`;
      if (config.playerText.nameKeys.includes(key)) names.push({ where, text: value });
      if (value.includes(" ") || config.playerText.nameKeys.includes(key)) lines.push({ where, text: value });
    } else if (Array.isArray(value)) {
      value.forEach((item, at) => visit(item, file, `${path}[${at}]`, key));
    } else if (value !== null && typeof value === "object") {
      for (const [k, v] of Object.entries(value)) {
        if (config.playerText.ignoreKeys.includes(k)) continue;
        visit(v, file, path === "" ? k : `${path}.${k}`, k);
      }
    }
  };
  for (const dir of config.playerText.dirs) {
    for (const file of filesUnder(root, dir).filter((name) => name.endsWith(".json"))) {
      visit(JSON.parse(readFileSync(join(root, file), "utf8")), file, "", "");
    }
  }
  return { lines, names };
}

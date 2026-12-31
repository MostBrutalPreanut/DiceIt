/**
 * What every check shares: the configuration with its weight level, a few file helpers, and the shape of a finding.
 * A check is a function from a repository's root to a list of violations, so the same function runs on the real
 * repository (where it must find nothing) and on a broken copy in a test (where it must find the break).
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

export type Level = "light" | "steady" | "strict";

export interface Config {
  level: Level;
  /** A switch set here wins over the level: the owner may take some of a level and leave the rest. */
  switches: Record<string, boolean>;
  baseBranch: string;
  playerText: { dirs: string[]; ignoreKeys: string[]; nameKeys: string[] };
  /** The share of all names one motif may carry before the owner is told. A guess, to be set from real games. */
  crowdedShare: number;
}

export interface Violation {
  check: string;
  where: string;
  says: string;
}

/** The level each switch comes on at, unless the owner set it by hand. */
export const SWITCH_LEVEL: Record<string, Level> = {
  journal: "light",
  "idea-log": "light",
  "decision-queue": "light",
  "text-voice": "light",
  "naming-gate": "light",
  sittings: "light",
  "stage-1": "light",
  "stage-2": "light",
  "three-folders": "steady",
  lock: "steady",
  "doc-refs": "steady",
  "page-shape": "strict",
  absolutes: "strict",
};

const ORDER: Level[] = ["light", "steady", "strict"];

const DEFAULTS: Config = {
  level: "light",
  switches: {},
  baseBranch: "main",
  playerText: { dirs: ["content"], ignoreKeys: ["id", "key", "file", "path", "sprite", "icon", "sound", "type", "kind"], nameKeys: ["name", "title"] },
  crowdedShare: 0.1,
};

export function loadConfig(root: string): Config {
  const file = join(root, "kit.config.json");
  const given = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Partial<Config>) : {};
  return { ...DEFAULTS, ...given, playerText: { ...DEFAULTS.playerText, ...(given.playerText ?? {}) }, switches: given.switches ?? {} };
}

export function isOn(config: Config, name: string): boolean {
  if (name in config.switches) return config.switches[name] === true;
  const at = SWITCH_LEVEL[name];
  return at !== undefined && ORDER.indexOf(config.level) >= ORDER.indexOf(at);
}

export function readJson<T>(path: string, otherwise: T): T {
  return existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as T) : otherwise;
}

/** Every file under a folder, as paths relative to the root, sorted. A missing folder is an empty list. */
export function filesUnder(root: string, dir: string): string[] {
  const start = join(root, dir);
  if (!existsSync(start)) return [];
  const out: string[] = [];
  const walk = (at: string): void => {
    for (const name of readdirSync(at).sort()) {
      if (name === "node_modules" || name === ".git") continue;
      const path = join(at, name);
      if (statSync(path).isDirectory()) walk(path);
      else out.push(relative(root, path).split("\\").join("/"));
    }
  };
  walk(start);
  return out;
}

/** A git command's output, or null where there is no repository, no such branch, or no git. */
export function git(root: string, args: string[]): string | null {
  try {
    return execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return null;
  }
}

export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

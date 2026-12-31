/**
 * The document checks.
 *
 * At every level: the journal, the idea log and the decision queue.
 * From Steady: docs/ holds three folders (rules, work, journal), a rule page changes only with a journal entry that
 * names it, a journal entry is never edited, and every path a document cites exists.
 * At Strict: every rule page has one shape, and a new absolute in a rule page is named in the journal.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { filesUnder, git, readJson } from "./repo.ts";
import type { Config, Violation } from "./repo.ts";

const ENTRY_NAME = /^\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-[a-z0-9-]+\.md$/u;
const read = (root: string, file: string): string => readFileSync(join(root, file), "utf8");
const journalEntries = (root: string): string[] => filesUnder(root, "docs/journal").filter((file) => file.endsWith(".md"));

/** One file a session: named by its time, titled, and saying what the owner decided and which rules changed. */
export function checkJournal(root: string): Violation[] {
  const out: Violation[] = [];
  for (const file of journalEntries(root)) {
    const name = file.split("/").pop() ?? "";
    const text = read(root, file);
    if (!ENTRY_NAME.test(name)) out.push({ check: "journal", where: file, says: "an entry is named like 2026-12-06-21-30-the-title.md" });
    if (!text.startsWith("# ")) out.push({ check: "journal", where: file, says: "an entry opens with its title as a `# ` heading" });
    for (const heading of ["## Decisions", "## Rule changes"]) {
      if (!text.split("\n").includes(heading)) out.push({ check: "journal", where: file, says: `an entry has a \`${heading}\` section, even when it says "None"` });
    }
  }
  return out;
}

interface Idea {
  idea?: unknown;
  origin?: unknown;
  proposedBy?: unknown;
  reference?: unknown;
}

/** Every idea says where it came from and who first proposed it. */
export function checkIdeaLog(root: string): Violation[] {
  const file = "decisions/ideas.json";
  if (!existsSync(join(root, file))) return [{ check: "idea-log", where: file, says: "the idea log is missing" }];
  const out: Violation[] = [];
  readJson<Idea[]>(join(root, file), []).forEach((entry, at) => {
    const where = `${file} [${at}]`;
    if (typeof entry.idea !== "string" || entry.idea.trim() === "") out.push({ check: "idea-log", where, says: "an entry names its idea" });
    if (!["game", "reference", "default"].includes(entry.origin as string)) out.push({ check: "idea-log", where, says: 'origin is "game", "reference" or "default"' });
    if (!["owner", "claude"].includes(entry.proposedBy as string)) out.push({ check: "idea-log", where, says: 'proposedBy is "owner" or "claude"' });
    if (entry.origin === "reference" && typeof entry.reference !== "string") out.push({ check: "idea-log", where, says: "an idea taken from a reference names the reference" });
  });
  return out;
}

export function checkQueue(root: string): Violation[] {
  return existsSync(join(root, "decisions/queue.md")) ? [] : [{ check: "decision-queue", where: "decisions/queue.md", says: "the decision queue is missing" }];
}

/** docs/ holds rules, work and journal, and nothing else. */
export function checkThreeFolders(root: string): Violation[] {
  const docs = join(root, "docs");
  if (!existsSync(docs)) return [{ check: "three-folders", where: "docs", says: "docs/ is missing" }];
  return readdirSync(docs)
    .filter((name) => !["rules", "work", "journal"].includes(name))
    .map((name) => ({ check: "three-folders", where: `docs/${name}`, says: "docs/ holds rules/, work/ and journal/ and nothing else. A new design or plan goes in docs/work/" }));
}

/** A rule page is a title, one line on what it owns, then Rules, How it works and Where it lives, in that order. */
export function checkPageShape(root: string): Violation[] {
  const out: Violation[] = [];
  for (const file of filesUnder(root, "docs/rules").filter((name) => name.endsWith(".md"))) {
    const lines = read(root, file).split("\n");
    const headings = lines.filter((line) => line.startsWith("## "));
    const body = lines.slice(1).filter((line) => line.trim() !== "");
    if (!lines[0]?.startsWith("# ")) out.push({ check: "page-shape", where: file, says: "a rule page opens with its title" });
    if (body[0] === undefined || body[0].startsWith("#")) out.push({ check: "page-shape", where: file, says: "under the title, one line says what the page owns" });
    if (headings.join("|") !== "## Rules|## How it works|## Where it lives") out.push({ check: "page-shape", where: file, says: "the sections are Rules, How it works and Where it lives, in that order" });
  }
  return out;
}

/** Every repository path a document cites in backticks exists, and nothing outside docs/work points into it. */
export function checkDocRefs(root: string): Violation[] {
  const top = new Set(readdirSync(root));
  const documents = [...filesUnder(root, "docs").filter((file) => file.endsWith(".md")), ...["README.md", "CLAUDE.md"].filter((file) => existsSync(join(root, file)))];
  const out: Violation[] = [];
  for (const file of documents) {
    for (const match of read(root, file).matchAll(/`([^`\s]+)`/gu)) {
      const cited = (match[1] ?? "").replace(/[.,;:]+$/u, "");
      const first = cited.split("/")[0] ?? "";
      if (!cited.includes("/") || /[*<>{}$]/u.test(cited) || !top.has(first)) continue;
      if (!existsSync(join(root, cited))) out.push({ check: "doc-refs", where: file, says: `it cites \`${cited}\`, which does not exist` });
      if (cited.startsWith("docs/work/") && !file.startsWith("docs/work/")) out.push({ check: "doc-refs", where: file, says: `it points into docs/work/ (\`${cited}\`). Work in progress may point at anything; nothing points at it` });
    }
  }
  return out;
}

/** Pages changed against the base branch, with what was added to each, and the journal entries added or edited. */
export interface Changes {
  rulePages: { file: string; added: string[] }[];
  journalAdded: string[];
  journalEdited: string[];
}

export function changes(root: string, config: Config): Changes | null {
  const base = git(root, ["merge-base", "HEAD", config.baseBranch])?.trim();
  if (!base) return null;
  const status = (git(root, ["diff", "--name-status", base, "--", "docs"]) ?? "").split("\n").filter(Boolean).map((line) => line.split("\t"));
  const untracked = (git(root, ["ls-files", "--others", "--exclude-standard", "docs"]) ?? "").split("\n").filter(Boolean);
  const rulePages = status
    .filter(([, file]) => file?.startsWith("docs/rules/"))
    .map(([, file]) => ({
      file: file as string,
      added: (git(root, ["diff", "--unified=0", base, "--", file as string]) ?? "").split("\n").filter((line) => line.startsWith("+") && !line.startsWith("+++")).map((line) => line.slice(1)),
    }));
  for (const file of untracked.filter((name) => name.startsWith("docs/rules/"))) rulePages.push({ file, added: read(root, file).split("\n") });
  const journal = status.filter(([, file]) => file?.startsWith("docs/journal/"));
  return {
    rulePages,
    journalAdded: [...journal.filter(([kind]) => kind === "A").map(([, file]) => file as string), ...untracked.filter((name) => name.startsWith("docs/journal/"))],
    journalEdited: journal.filter(([kind]) => kind !== "A").map(([, file]) => file as string),
  };
}

/** The text under `## Rule changes` in an entry. */
function ruleChanges(entry: string): string {
  const lines = entry.split("\n");
  const from = lines.indexOf("## Rule changes");
  if (from < 0) return "";
  const rest = lines.slice(from + 1);
  const to = rest.findIndex((line) => line.startsWith("## "));
  return (to < 0 ? rest : rest.slice(0, to)).join("\n");
}

/** A changed rule page is named under Rule changes in a journal entry of the same branch, and no entry is edited. */
export function lockViolations(found: Changes, journalTexts: string[]): Violation[] {
  const accepted = journalTexts.map(ruleChanges).join("\n");
  const out: Violation[] = found.rulePages
    .filter((page) => !accepted.includes(page.file))
    .map((page) => ({ check: "lock", where: page.file, says: "a rule page changed with no journal entry naming it under `## Rule changes`. A rule changes only after the owner accepts a rule-change card" }));
  for (const file of found.journalEdited) out.push({ check: "lock", where: file, says: "a journal entry is never edited or removed. A later entry is how a thing changed" });
  return out;
}

/** A rule page that gains *never*, *always* or *only* has that word named on an `Adds an absolute:` line. */
export function absoluteViolations(found: Changes, journalTexts: string[]): Violation[] {
  const named = journalTexts.flatMap((text) => text.split("\n").filter((line) => line.trim().startsWith("Adds an absolute:"))).join("\n").toLowerCase();
  const out: Violation[] = [];
  for (const page of found.rulePages) {
    for (const word of ["never", "always", "only"]) {
      const gained = page.added.some((line) => new RegExp(`\\b${word}\\b`, "iu").test(line));
      if (gained && !new RegExp(`\\b${word}\\b`, "u").test(named)) out.push({ check: "absolutes", where: page.file, says: `the page gains "${word}" and no journal line starting \`Adds an absolute:\` names it. An absolute is flagged, not slipped in` });
    }
  }
  return out;
}

export function checkLock(root: string, config: Config): Violation[] {
  const found = changes(root, config);
  return found === null ? [] : lockViolations(found, found.journalAdded.map((file) => read(root, file)));
}

export function checkAbsolutes(root: string, config: Config): Violation[] {
  const found = changes(root, config);
  return found === null ? [] : absoluteViolations(found, found.journalAdded.map((file) => read(root, file)));
}

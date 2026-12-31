/**
 * Stage 1, genre and difference: its record, what is left before it can close, and the rules it holds on the way.
 *
 * The record is design/stage-1.json, written as the owner answers each card (stages/1-genre-and-difference.md).
 * Two pages go with it: design/genre.md (the idea and the research) and design/takes.md (what is taken and not).
 *
 * `left` lists what the stage still needs. It is shown by the status command, and is no failure while the stage
 * is open. The check fails on three things only: a rule broken at any time (below), a record marked closed with
 * something left, and a record that cannot be read.
 *
 * Rules held at any time:
 *   - "What is yours" is the owner's answer. Claude does not draft it.
 *   - A pitch Claude generated is changed by the owner before it is the idea.
 *   - Pictures of references are shown from their own pages. None is saved under design/.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { filesUnder, readJson } from "./repo.ts";
import type { Violation } from "./repo.ts";

type Who = "owner" | "claude";

interface Answer {
  answer?: string;
  /** Drafted from something the owner did not say. */
  guess?: boolean;
  note?: string;
}

/** A follow-up choice: what was asked, the options offered with the recommended one first, and the answer. */
export interface Choice {
  question: string;
  options?: string[];
  answer?: string;
  proposedBy?: Who;
  note?: string;
}

export interface Stage1 {
  closed?: boolean;
  idea?: {
    /** The owner's words, unedited, or the pitch as the owner changed it. */
    text?: string;
    from?: "owner" | "pitch";
    /** For a pitch: what the owner changed (card 1.0f). At least one, or a note. */
    changed?: string[];
    note?: string;
  };
  questionnaire?: {
    coreAction?: Answer;
    games?: Answer & { chosen?: string[] };
    /** One per chosen game. */
    love?: Record<string, Answer>;
    leaveBehind?: Record<string, Answer>;
    yours?: Answer & { by?: Who };
    played?: Answer;
    sitting?: Answer;
    size?: Answer;
  };
  references?: {
    name: string;
    /** learn: the design learns from it. field: the game will be compared with it. look: art, from anywhere. */
    group: "learn" | "field" | "look";
    why: string;
    /** The page its picture is shown from. */
    page?: string;
    addedBy: Who;
    answer?: "keep" | "drop";
  }[];
  difference?: { ownerSaid?: string; pitch?: string; closest?: string[]; answer?: "accepted" | "close" | "no"; note?: string };
  takes?: { label: string; from: string; does: string; effort: "small" | "medium" | "large"; serves?: string; answer?: "approve" | "change" | "skip" | "later"; note?: string }[];
  notWorthTaking?: { label: string; from: string; why: string }[];
  flaws?: { flaw: string; in: string; source: "reviews" | "critic" | "memory"; instead: string; answer?: "agree" | "not-a-flaw" | "later"; note?: string }[];
  defaults?: { default: string; reason: string; instead: string; answer?: "keep" | "replace" | "own" | "later"; note?: string }[];
  /** Small follow-up choices that came up between cards, each put to the owner as a Choose card. */
  choices?: Choice[];
}

export const RECORD = "design/stage-1.json";
export const GENRE_PAGE = "design/genre.md";
export const TAKES_PAGE = "design/takes.md";

/** The research page's sections, in order. */
export const GENRE_SECTIONS = ["The idea", "The reference games", "The field today", "White space", "Lessons the genre teaches", "Anatomy", "Vocabulary", "Technical findings", "Sources"];

const IMAGE = /\.(?:png|jpe?g|gif|webp|avif|svg|bmp)$/iu;
const said = (text: string | undefined): boolean => typeof text === "string" && text.trim() !== "";

export function loadStage1(root: string): Stage1 | null {
  return existsSync(join(root, RECORD)) ? (JSON.parse(readFileSync(join(root, RECORD), "utf8")) as Stage1) : null;
}

/**
 * The lines of the research page that state something and do not say what kind of fact it is: a list item or a
 * table row, outside the owner's idea and the list of sources, with no link, no (memory) and no (inference).
 */
export function unmarkedFacts(page: string): string[] {
  const out: string[] = [];
  const lines = page.split("\n");
  const isRule = (line: string | undefined): boolean => line !== undefined && /^\s*\|[\s:|-]+\|\s*$/u.test(line);
  let section = "";
  lines.forEach((line, at) => {
    if (line.startsWith("## ")) section = line.slice(3).trim();
    if (section === "" || section === "The idea" || section === "Sources") return;
    const isItem = /^\s*(?:[-*]|\d+\.)\s+\S/u.test(line);
    /** A table row that is neither the rule under the header nor the header above it. */
    const isRow = /^\s*\|/u.test(line) && !isRule(line) && !isRule(lines[at + 1]);
    if (!isItem && !isRow) return;
    if (/\]\(https?:\/\/|\(memory\)|\(inference\)/u.test(line)) return;
    out.push(`${section}: ${line.trim()}`);
  });
  return out;
}

/** What stage 1 still needs before it can close, in the order the stage asks for it. */
export function left(root: string): string[] {
  const stage = loadStage1(root);
  if (stage === null) return ["card 1.0: the owner's idea"];
  const out: string[] = [];
  const queue = existsSync(join(root, "decisions/queue.md")) ? readFileSync(join(root, "decisions/queue.md"), "utf8") : "";
  const ideas = readJson<{ idea?: string }[]>(join(root, "decisions/ideas.json"), []).map((entry) => entry.idea);
  const later = (kind: string, label: string): void => {
    if (!queue.includes(label)) out.push(`${kind} "${label}" was answered "decide later" and is not in decisions/queue.md`);
  };

  if (!said(stage.idea?.text)) out.push("card 1.0: the owner's idea");

  const q = stage.questionnaire ?? {};
  const chosen = q.games?.chosen ?? [];
  if (!said(q.coreAction?.answer)) out.push("Q1: the core action");
  if (chosen.length === 0) out.push("Q2: the games it stands beside");
  for (const game of chosen) {
    if (!said(q.love?.[game]?.answer)) out.push(`Q2.1: what the owner wants from ${game}`);
    if (!said(q.leaveBehind?.[game]?.answer)) out.push(`Q2.2: what to leave behind from ${game}`);
  }
  if (!said(q.played?.answer) || !said(q.sitting?.answer) || !said(q.size?.answer)) out.push("Q3: where it is played, how long a sitting is, how big the game is");
  if (!said(q.yours?.answer)) out.push("Q4: what is the owner's own");

  const references = stage.references ?? [];
  if (references.length === 0) out.push("card 1.2: the reference board");
  for (const reference of references) if (reference.answer === undefined) out.push(`card 1.2: keep or drop ${reference.name}`);

  if (!existsSync(join(root, GENRE_PAGE))) out.push(`the research page, ${GENRE_PAGE}`);
  else {
    const page = readFileSync(join(root, GENRE_PAGE), "utf8");
    const sections = page.split("\n").filter((line) => line.startsWith("## ")).map((line) => line.slice(3).trim());
    if (!/^Snapshot: \d{4}-\d{2}-\d{2}/mu.test(page)) out.push("the research page opens with `Snapshot: ` and its date");
    for (const section of GENRE_SECTIONS) if (!sections.includes(section)) out.push(`the research page's section "${section}"`);
    if (said(stage.idea?.text) && !page.includes((stage.idea?.text ?? "").trim())) out.push("the research page carries the owner's idea, unedited, under The idea");
    for (const fact of unmarkedFacts(page)) out.push(`a fact on the research page with no source, (memory) or (inference): ${fact}`);
  }

  if (stage.difference?.answer !== "accepted") out.push("card 1.3: the owner accepts the difference");

  const takes = stage.takes ?? [];
  if (takes.length === 0) out.push("card 1.4: the takes");
  for (const take of takes) {
    if (take.answer === undefined) out.push(`card 1.4: an answer on "${take.label}"`);
    if (take.answer === "later") later("the take", take.label);
    if ((take.answer === "approve" || take.answer === "change") && !ideas.includes(take.label)) out.push(`the take "${take.label}" is not in the idea log with its origin`);
  }
  for (const flaw of stage.flaws ?? []) {
    if (flaw.answer === undefined) out.push(`card 1.5: an answer on "${flaw.flaw}"`);
    if (flaw.answer === "later") later("the flaw", flaw.flaw);
  }
  if (stage.flaws === undefined) out.push("card 1.5: the flaws not to copy");
  for (const entry of stage.defaults ?? []) {
    if (entry.answer === undefined) out.push(`card 1.6: an answer on "${entry.default}"`);
    if (entry.answer === "later") later("the genre default", entry.default);
  }
  if (stage.defaults === undefined) out.push("card 1.6: the genre defaults");
  for (const choice of stage.choices ?? []) if (!said(choice.answer)) out.push(`a follow-up choice: ${choice.question}`);

  if (!existsSync(join(root, TAKES_PAGE))) out.push(`the takes page, ${TAKES_PAGE}`);
  return out;
}

export function checkStage1(root: string): Violation[] {
  const out: Violation[] = [];
  for (const file of filesUnder(root, "design").filter((name) => IMAGE.test(name))) {
    out.push({ check: "stage-1", where: file, says: "a picture is saved under design/. Pictures of references are shown from their own pages, not kept in the repository" });
  }
  let stage: Stage1 | null;
  try {
    stage = loadStage1(root);
  } catch {
    return [...out, { check: "stage-1", where: RECORD, says: "the record is not valid JSON" }];
  }
  if (stage === null) return out;
  const yours = stage.questionnaire?.yours;
  if (said(yours?.answer) && yours?.by !== "owner") out.push({ check: "stage-1", where: `${RECORD} questionnaire.yours`, says: '"What is yours" is the owner\'s answer, recorded with by: "owner". Claude does not draft it' });
  if (yours?.guess === true) out.push({ check: "stage-1", where: `${RECORD} questionnaire.yours`, says: '"What is yours" is never a guess' });
  if (stage.idea?.from === "pitch" && said(stage.idea.text) && (stage.idea.changed ?? []).length === 0 && !said(stage.idea.note)) {
    out.push({ check: "stage-1", where: `${RECORD} idea`, says: "the idea came from a pitch and records nothing the owner changed. A pitch is Claude's until the owner changes it (card 1.0f)" });
  }
  if (stage.closed === true) for (const item of left(root)) out.push({ check: "stage-1", where: RECORD, says: `the stage is marked closed and still needs: ${item}` });
  return out;
}

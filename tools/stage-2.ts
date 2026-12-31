/**
 * Stage 2, vision pillars: its record, what is left before it can close, and the rules it holds on the way.
 *
 * The record is design/stage-2.json, written as the owner answers each card (stages/2-vision-pillars.md).
 * The page that goes with it is design/vision.md: the one rule, the pillars, how they hold each other up, what
 * would trade a pillar away, the voice, and the decisions so far.
 *
 * As in stage 1, `left` lists what the stage still needs and is no failure while the stage is open. The check
 * fails on a record marked closed with something left, a record that cannot be read, and two rules that hold at
 * any time:
 *   - A pillar says where it comes from: the owner's answer, a reference, or a genre default.
 *   - Every line of voice shown to the owner passes the writing rules. A sample that breaks them teaches the
 *     owner to pick a voice the game is then not allowed to use.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { readJson } from "./repo.ts";
import type { Violation } from "./repo.ts";
import { loadStage1 } from "./stage-1.ts";
import type { Choice } from "./stage-1.ts";
import { habitsFor, habitsIn } from "./text-voice.ts";

export interface Stage2 {
  closed?: boolean;
  rule?: { text?: string; answer?: "accepted" | "rewritten"; draft?: string; note?: string };
  pillars?: {
    pillar: string;
    from?: "owner" | "reference" | "default";
    /** The answer, reference or default it comes from, in a few words. */
    source?: string;
    /** Which other pillar weakens without it. */
    without?: string;
    answer?: "approve" | "reword" | "drop";
    note?: string;
  }[];
  /** Things from the owner's answers that are on no pillar (card 2.3). An empty list means nothing was missing. */
  missing?: { item: string; answer?: "add" | "leave-out"; note?: string }[];
  voice?: {
    /** The same lines written several ways, by label. */
    samples?: Record<string, string[]>;
    /** A sample's label, or "own" for lines the owner wrote. */
    answer?: string;
    lines?: string[];
    tone?: string;
    note?: string;
  };
  decisions?: { rows?: { what: string; decision: string }[]; answer?: "accepted" | "changed"; note?: string };
  /** Small follow-up choices that came up between cards. */
  choices?: Choice[];
}

export const RECORD_2 = "design/stage-2.json";
export const VISION_PAGE = "design/vision.md";
export const VISION_SECTIONS = ["The one rule", "Pillars", "How the pillars hold each other up", "What would trade a pillar away", "The voice", "Decisions so far"];
/** Fewer than this and the page is a slogan, not a set of pillars. A guess, to be set from real games. */
export const FEWEST_PILLARS = 3;

const said = (text: string | undefined): boolean => typeof text === "string" && text.trim() !== "";

export function loadStage2(root: string): Stage2 | null {
  return existsSync(join(root, RECORD_2)) ? (JSON.parse(readFileSync(join(root, RECORD_2), "utf8")) as Stage2) : null;
}

/** What stage 2 still needs before it can close, in the order the stage asks for it. */
export function left2(root: string): string[] {
  const out: string[] = [];
  if (loadStage1(root)?.closed !== true) out.push("stage 1 is closed");
  const stage = loadStage2(root);
  if (stage === null) return [...out, "card 2.1: the one rule"];

  if (!said(stage.rule?.text) || stage.rule?.answer === undefined) out.push("card 2.1: the one rule, accepted or rewritten by the owner");

  const pillars = stage.pillars ?? [];
  const kept = pillars.filter((pillar) => pillar.answer === "approve" || pillar.answer === "reword");
  if (pillars.length === 0) out.push("card 2.2: the pillars");
  for (const pillar of pillars) {
    if (pillar.answer === undefined) out.push(`card 2.2: an answer on "${pillar.pillar}"`);
    if (pillar.answer !== "drop" && !said(pillar.without)) out.push(`the pillar "${pillar.pillar}" says which other pillar weakens without it`);
  }
  if (pillars.length > 0 && pillars.every((pillar) => pillar.answer !== undefined) && kept.length < FEWEST_PILLARS) out.push(`at least ${FEWEST_PILLARS} pillars the owner kept`);

  if (stage.missing === undefined) out.push("card 2.3: what is missing");
  for (const item of stage.missing ?? []) if (item.answer === undefined) out.push(`card 2.3: add or leave out "${item.item}"`);

  if (!said(stage.voice?.answer) || (stage.voice?.lines ?? []).length === 0) out.push("card 2.4: the voice");
  else {
    if (!said(stage.voice?.tone)) out.push("the tone, in a sentence, after card 2.4");
    const glossary = readJson<Record<string, string[]>>(join(root, "voice/glossary.json"), {});
    if (Object.keys(glossary).length === 0) out.push("the game's own words in voice/glossary.json, after card 2.4");
  }

  if (stage.decisions?.answer !== "accepted") out.push("card 2.5: the owner accepts the decisions so far");

  if (!existsSync(join(root, VISION_PAGE))) out.push(`the vision page, ${VISION_PAGE}`);
  else {
    const page = readFileSync(join(root, VISION_PAGE), "utf8");
    const sections = page.split("\n").filter((line) => line.startsWith("## ")).map((line) => line.slice(3).trim());
    for (const section of VISION_SECTIONS) if (!sections.includes(section)) out.push(`the vision page's section "${section}"`);
    if (said(stage.rule?.text) && !page.includes((stage.rule?.text ?? "").trim())) out.push("the vision page carries the one rule as the owner accepted it");
    for (const pillar of kept) if (!page.includes(pillar.pillar.trim())) out.push(`the vision page carries the pillar "${pillar.pillar}"`);
    for (const pillar of pillars.filter((entry) => entry.answer === "drop")) if (page.includes(pillar.pillar.trim())) out.push(`the vision page still carries the dropped pillar "${pillar.pillar}"`);
  }
  return out;
}

export function checkStage2(root: string): Violation[] {
  let stage: Stage2 | null;
  try {
    stage = loadStage2(root);
  } catch {
    return [{ check: "stage-2", where: RECORD_2, says: "the record is not valid JSON" }];
  }
  if (stage === null) return [];
  const out: Violation[] = [];
  (stage.pillars ?? []).forEach((pillar, at) => {
    if (!["owner", "reference", "default"].includes(pillar.from as string) || !said(pillar.source)) {
      out.push({ check: "stage-2", where: `${RECORD_2} pillars[${at}]`, says: `the pillar "${pillar.pillar}" does not say where it comes from: the owner's answer, a reference or a genre default, and which` });
    }
  });
  const habits = habitsFor(root);
  const shown: [string, string][] = [
    ...Object.entries(stage.voice?.samples ?? {}).flatMap(([label, lines]) => lines.map((line, at): [string, string] => [`voice.samples.${label}[${at}]`, line])),
    ...(stage.voice?.lines ?? []).map((line, at): [string, string] => [`voice.lines[${at}]`, line]),
  ];
  const seen = new Set<string>();
  for (const [where, line] of shown) {
    if (seen.has(line)) continue;
    seen.add(line);
    for (const habit of habitsIn(line, habits)) out.push({ check: "stage-2", where: `${RECORD_2} ${where}`, says: `a line of voice breaks the writing rules. ${habit.id}: ${habit.says}. The line: "${line}"` });
  }
  if (stage.closed === true) for (const item of left2(root)) out.push({ check: "stage-2", where: RECORD_2, says: `the stage is marked closed and still needs: ${item}` });
  return out;
}

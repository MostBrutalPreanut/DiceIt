/**
 * Sittings: how the owner's time is spent, and what each stretch of it gave them.
 *
 * The process is play first (stages/play-first.md). The owner's time comes in sittings. A sitting asks at most
 * five decisions and ends in something the owner can see: a build to play, a picture or a page. The record is
 * design/sittings.json. Two more lists sit beside it:
 *
 *   decidedForYou  inside each sitting: the small choices Claude made without asking, each one changeable.
 *   design/debt.json  shortcuts taken to show something sooner, kept in view until rebuilt or accepted as they are.
 *
 * The check fails on: a sitting with more than five decisions; a closed sitting with no result, or that does not
 * say what its result proves and what it does not; a result that is a build with nowhere to play it; and a debt
 * marked rebuilt or accepted with no date.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";

import { readJson } from "./repo.ts";
import type { Violation } from "./repo.ts";

export const SITTINGS = "design/sittings.json";
export const DEBT = "design/debt.json";
/** The most decisions one sitting may ask. From Power Inc's bible plan: "at most five decisions per sitting". */
export const MOST_DECISIONS = 5;

export interface Sitting {
  /** What the owner gets at the end, said before the sitting starts. */
  youGet: string;
  /** The cards asked, one line each, with the answer once given. */
  decisions?: { card: string; answer?: string }[];
  /** Small choices Claude made without asking. The owner may change any. */
  decidedForYou?: { what: string; choice: string; changedTo?: string }[];
  result?: {
    kind: "build" | "picture" | "page";
    /** Where the owner sees it: a link to play, or a path in the repository. */
    where?: string;
    proves?: string;
    doesNotProve?: string;
  };
  closed?: boolean;
}

export interface Plan {
  /** How many sittings the whole game is expected to take. A guess, said as one, and revised in the open. */
  expected?: number;
  sittings: Sitting[];
}

export interface Debt {
  what: string;
  /** The shortcut taken and what the keeper version needs. */
  shortcut: string;
  since: string;
  status: "open" | "rebuilt" | "accepted";
  settled?: string;
}

const said = (text: string | undefined): boolean => typeof text === "string" && text.trim() !== "";

export function loadPlan(root: string): Plan | null {
  return existsSync(join(root, SITTINGS)) ? readJson<Plan>(join(root, SITTINGS), { sittings: [] }) : null;
}

export function loadDebt(root: string): Debt[] {
  return readJson<Debt[]>(join(root, DEBT), []);
}

/** The line shown at the top of every message to the owner. */
export function counter(plan: Plan): string {
  const at = plan.sittings.findIndex((sitting) => sitting.closed !== true);
  if (at < 0) return `All ${plan.sittings.length} sittings so far are closed.`;
  const sitting = plan.sittings[at] as Sitting;
  const open = (sitting.decisions ?? []).filter((decision) => !said(decision.answer)).length;
  const of = plan.expected === undefined ? "" : ` of about ${Math.max(plan.expected, plan.sittings.length)}`;
  return `Sitting ${at + 1}${of} · ${open} ${open === 1 ? "decision" : "decisions"} open · next you get: ${sitting.youGet}`;
}

export function checkSittings(root: string): Violation[] {
  const out: Violation[] = [];
  const plan = loadPlan(root);
  (plan?.sittings ?? []).forEach((sitting, at) => {
    const where = `${SITTINGS} sittings[${at}]`;
    if (!said(sitting.youGet)) out.push({ check: "sittings", where, says: "a sitting says what the owner gets at its end, before it starts" });
    if ((sitting.decisions ?? []).length > MOST_DECISIONS) out.push({ check: "sittings", where, says: `a sitting asks at most ${MOST_DECISIONS} decisions. Move the rest to the next sitting, or decide the small ones and list them under decidedForYou` });
    if (sitting.closed !== true) return;
    if (sitting.result === undefined) {
      out.push({ check: "sittings", where, says: "a closed sitting ended in something the owner can see: a build, a picture or a page" });
      return;
    }
    if (!said(sitting.result.where)) out.push({ check: "sittings", where, says: "the result says where the owner sees it: a link to play, or a path" });
    if (!said(sitting.result.proves) || !said(sitting.result.doesNotProve)) out.push({ check: "sittings", where, says: "the result says what it proves and what it does not prove" });
    for (const decision of sitting.decisions ?? []) if (!said(decision.answer)) out.push({ check: "sittings", where, says: `the sitting is closed with a card unanswered: ${decision.card}` });
  });
  loadDebt(root).forEach((debt, at) => {
    const where = `${DEBT} [${at}]`;
    if (!said(debt.what) || !said(debt.shortcut) || !said(debt.since)) out.push({ check: "sittings", where, says: "a shortcut says what was built, what the shortcut is, and since when" });
    if (debt.status !== "open" && !said(debt.settled)) out.push({ check: "sittings", where, says: "a shortcut marked rebuilt or accepted says when, so it is the owner's answer and not a silent close" });
  });
  return out;
}

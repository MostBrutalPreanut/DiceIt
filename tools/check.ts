/**
 * Every check that the game's weight level switches on, run against a repository. `npm run check` prints what it
 * found; the test suite requires that it finds nothing.
 */
import { checkAbsolutes, checkDocRefs, checkIdeaLog, checkJournal, checkLock, checkPageShape, checkQueue, checkThreeFolders } from "./docs.ts";
import { checkNames } from "./naming-gate.ts";
import { isOn, loadConfig } from "./repo.ts";
import type { Config, Violation } from "./repo.ts";
import { checkSittings } from "./sittings.ts";
import { checkStage1 } from "./stage-1.ts";
import { checkStage2 } from "./stage-2.ts";
import { checkVoice } from "./text-voice.ts";

export const CHECKS: Record<string, (root: string, config: Config) => Violation[]> = {
  journal: (root) => checkJournal(root),
  "idea-log": (root) => checkIdeaLog(root),
  "decision-queue": (root) => checkQueue(root),
  "text-voice": checkVoice,
  "naming-gate": (root, config) => checkNames(root, config).violations,
  "three-folders": (root) => checkThreeFolders(root),
  lock: checkLock,
  "doc-refs": (root) => checkDocRefs(root),
  "page-shape": (root) => checkPageShape(root),
  absolutes: checkAbsolutes,
  sittings: (root) => checkSittings(root),
  "stage-1": (root) => checkStage1(root),
  "stage-2": (root) => checkStage2(root),
};

export function runChecks(root: string): { ran: string[]; violations: Violation[] } {
  const config = loadConfig(root);
  const ran = Object.keys(CHECKS).filter((name) => isOn(config, name));
  return { ran, violations: ran.flatMap((name) => (CHECKS[name] as (root: string, config: Config) => Violation[])(root, config)) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { ran, violations } = runChecks(process.cwd());
  for (const violation of violations) console.log(`${violation.check}  ${violation.where}\n    ${violation.says}`);
  console.log(`${ran.length} checks ran (${ran.join(", ")}). ${violations.length === 0 ? "Nothing found." : `${violations.length} found.`}`);
  process.exit(violations.length === 0 ? 0 : 1);
}

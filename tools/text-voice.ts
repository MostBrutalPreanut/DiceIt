/**
 * The writing rules: habits refused in any line a player reads.
 *
 * A habit is a name, a sentence saying what it is, and a function that finds it. The list is a record of what the
 * owner objected to, so it grows one way: the owner flags lines, a habit is proposed with the lines it would catch,
 * and the owner approves it. The first nine come from WEAVE's lint. The rest are the best-known tells of machine
 * writing in public lists, each one added on the owner's word on 6 December 2026.
 *
 * Three files beside this one belong to the game:
 *   voice/avoid.json     words this game avoids, as habits: [{ "id", "says", "pattern" }]
 *   voice/glossary.json  one word for one thing: { "the term": ["a refused synonym", ...] }
 *   voice/passed.json    lines the pattern gets wrong, passed by name on the owner's word: [{ "where", "habit" }]
 */
import { join } from "node:path";

import { playerText } from "./player-text.ts";
import { escapeRegExp, readJson } from "./repo.ts";
import type { Config, Violation } from "./repo.ts";

export interface Habit {
  id: string;
  says: string;
  from: "WEAVE" | "public lists" | "this game";
  finds: (text: string) => boolean;
  /** Not switched on until its pattern has been shown not to misfire on real games. */
  experimental?: boolean;
}

/** The sentences of a line, each trimmed, its end mark kept. */
export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=[A-Z"“‘'[(])/u)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence !== "");
}

/** The first two words of a sentence, lower-cased, or null when it has fewer than five. */
function opening(sentence: string): string | null {
  const words = sentence.toLowerCase().match(/[a-z']+/gu) ?? [];
  return words.length < 5 ? null : words.slice(0, 2).join(" ");
}

export const HABITS: readonly Habit[] = [
  {
    id: "blow",
    from: "WEAVE",
    says: "the word *blow* for an attack or a hit",
    finds: (text) =>
      /\b(?:a|an|the|every|each|any|your|their|its|his|her|our|my|heavy|physical|next|first|one)\s+(?:\w+\s+)?blows?\b/iu.test(text),
  },
  { id: "a-thing", from: "WEAVE", says: "*a thing* or *the thing* for a creature, a person or an effect", finds: (text) => /\b(?:a|the) thing\b/iu.test(text) },
  { id: "another-hand", from: "WEAVE", says: "*another hand* for another player", finds: (text) => /\banother hand\b/iu.test(text) },
  {
    id: "author-note",
    from: "WEAVE",
    says: "a note the writer left for themselves: *In the game:*, *For the …*, *piece 1 of 5*",
    finds: (text) => /^In the game\b|^For (?:the|a|an) [A-Z][\w-]*(?: [A-Z][\w-]*)*\.$|\bpiece \d+ of \d+\b/u.test(text),
  },
  {
    id: "meta",
    from: "WEAVE",
    says: "a word about the game and not the world: *mid-game*, *late game*, *a player who …*",
    finds: (text) => /\b(?:mid|late|early|end)[- ]?game\b|\ba player who\b|\bevent only\b/iu.test(text),
  },
  { id: "colon-list", from: "WEAVE", says: "a colon, then a list of three", finds: (text) => /:\s[^.:!?]*,[^.:!?]*(?:,|\band\b|\bor\b)/u.test(text) },
  {
    id: "not-x-y",
    from: "WEAVE",
    says: "a fragment opening *Not …*, five words or fewer",
    finds: (text) => sentences(text).some((sentence) => /^["“‘']?Not\b/u.test(sentence) && (sentence.match(/[\p{L}']+/gu) ?? []).length <= 5),
  },
  {
    id: "riddle",
    from: "WEAVE",
    says: "a sentence whose subject is *What …* and is not a question",
    finds: (text) => sentences(text).some((sentence) => /^["“‘']?What\b/u.test(sentence) && !sentence.includes("?")),
  },
  {
    id: "mirrored",
    from: "WEAVE",
    says: "two sentences in a row opening with the same two words",
    finds: (text) => {
      const openings = sentences(text).map(opening);
      return openings.some((first, at) => first !== null && first === openings[at + 1]);
    },
  },
  {
    id: "chat-words",
    from: "public lists",
    says: "a word machine writing overuses: *delve*, *tapestry*, *testament to*, *vibrant*, *pivotal*, *intricate*",
    finds: (text) =>
      /\b(?:delv(?:e|es|ed|ing)|tapestr(?:y|ies)|testament to|vibrant|pivotal|intricate|intricacies|meticulous(?:ly)?|underscor(?:e|es|ed|ing)|showcas(?:e|es|ed|ing)|garner(?:s|ed|ing)?|interplay|bolster(?:s|ed|ing)?)\b/iu.test(text),
  },
  { id: "em-dash", from: "public lists", says: "a long dash where a comma or a colon would do", finds: (text) => text.includes("—") },
  {
    id: "leaked-format",
    from: "public lists",
    says: "formatting or a chat reply left in player text: `**`, a backtick, a `#` heading, *Certainly!*, *I'd be happy to*",
    finds: (text) =>
      /\*\*|`|^#{1,6}\s|[✅✔\u{1F680}]|^(?:Certainly|Sure|Of course|Absolutely)[!,]\s|\bI'd be happy to\b|\bAs an AI\b|\bHere(?:'s| is) (?:a|the|your) (?:revised |updated |rewritten |short |brief )?(?:version|description|draft|rewrite)\b/iu.test(text),
  },
  {
    id: "not-just-but",
    from: "public lists",
    says: "a contrast that corrects a mistake nobody made: *not just X, but Y*",
    finds: (text) =>
      /\bnot (?:just|only|merely|simply)\b[^.!?]*\bbut\b|\b(?:isn't|aren't|wasn't|is not|are not) (?:just|only|merely)\b[^.!?]*[,;]\s*(?:it's|it is|they're|they are)\b/iu.test(text),
  },
  {
    id: "grand-verb",
    from: "public lists",
    says: "a grander verb where *is* or *has* would do: *serves as*, *stands as*, *boasts*",
    finds: (text) => /\b(?:serves? as|stands? as|boasts?)\b|\bfeatur(?:es|ing) an?\b/iu.test(text),
  },
  {
    id: "threes",
    from: "public lists",
    says: "three single words in a row by reflex: *past, present and future*",
    finds: (text) => /\b[\p{L}'-]+, [\p{L}'-]+,? and [\p{L}'-]+\b/u.test(text),
    experimental: true,
  },
];

interface Avoid {
  id: string;
  says: string;
  pattern: string;
}

/** The habits in force for a game: the shared list, less the experimental ones, plus the game's own. */
export function habitsFor(root: string): Habit[] {
  const own = readJson<Avoid[]>(join(root, "voice/avoid.json"), []).map(
    (avoid): Habit => ({ id: avoid.id, says: avoid.says, from: "this game", finds: (text) => new RegExp(avoid.pattern, "iu").test(text) }),
  );
  return [...HABITS.filter((habit) => habit.experimental !== true), ...own];
}

export function habitsIn(text: string, habits: readonly Habit[] = HABITS): Habit[] {
  return habits.filter((habit) => habit.finds(text));
}

export function checkVoice(root: string, config: Config): Violation[] {
  const habits = habitsFor(root);
  const passed = readJson<{ where: string; habit: string }[]>(join(root, "voice/passed.json"), []);
  const glossary = readJson<Record<string, string[]>>(join(root, "voice/glossary.json"), {});
  const isPassed = (where: string, habit: string): boolean => passed.some((pass) => pass.where === where && pass.habit === habit);
  const out: Violation[] = [];
  for (const line of playerText(root, config).lines) {
    for (const habit of habitsIn(line.text, habits)) {
      if (!isPassed(line.where, habit.id)) out.push({ check: "text-voice", where: line.where, says: `${habit.id}: ${habit.says}. The line: "${line.text}"` });
    }
    for (const [term, refused] of Object.entries(glossary)) {
      for (const word of refused) {
        if (new RegExp(`\\b${escapeRegExp(word)}\\b`, "iu").test(line.text) && !isPassed(line.where, "one-word")) {
          out.push({ check: "text-voice", where: line.where, says: `one-word: "${word}" where this game says "${term}". The line: "${line.text}"` });
        }
      }
    }
  }
  return out;
}

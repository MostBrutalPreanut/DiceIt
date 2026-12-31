import { describe, expect, it } from "vitest";
import { BOSSES, fillText, MAX_LEVEL, PARTS, partText, STICKERS, TABLES, topLevel } from "../src/game/content.ts";

const sentences = (t: string): string[] => t.split(/(?<=[.!?]) (?=[A-Z])/);
/** A sentence with a noun phrase in front and a verb after it. The list is every verb the rules use. */
const VERB = /\b(pays?|adds?|drops?|holds?|earns?|falls?|catches|pours|empties|drives|slaps|counts|lights|burn|multiplied|jumps|stand|grows?|gains?|flies|hits?|multiplies|throws|saves|bounces|shoots|rolls|moves?|does|is|are|starts?|get|costs?|longer|turn|cuts?|covers?|bounce|makes?|sleeps|swapped|carry|goes|sucks|pulls|switches)\b/i;

describe("what the player reads", () => {
  const all: [string, string][] = [
    ...PARTS.flatMap((d) => Array.from({ length: topLevel(d) }, (_, i): [string, string] => [`${d.id} level ${i + 1}`, partText(d, i + 1)])),
    ...STICKERS.map((s): [string, string] => [s.id, fillText(s)]), ...TABLES.map((s): [string, string] => [s.id, fillText(s)]), ...BOSSES.map((b): [string, string] => [b.id, b.text]),
  ];
  it("fills in every number", () => { for (const [id, t] of all) expect(t, id).not.toMatch(/[{}|]|undefined|NaN/); });
  it("is made of whole sentences: each has a verb, and starts with who or what does it", () => {
    for (const [id, t] of all) for (const s of sentences(t)) { expect(s, id).toMatch(/[.!?]$/); expect(s, id).toMatch(VERB); expect(s, id).not.toMatch(/^(Pays|Adds|Drops|Gives|Doubles|Earns|Saves|Hits|Bounces|Gains|Starts|Costs)\b/); }
  });
  it("fits on its card", () => { for (const [id, t] of all) expect(t.length, id).toBeLessThan(165); });
  it("has numbers for every level", () => { for (const d of PARTS) for (const [k, n] of Object.entries(d.n)) expect(n.length, `${d.id} ${k}`).toBe(d.id === "flipper" ? 1 : MAX_LEVEL); });
  it("names each thing once", () => { const names = [...PARTS, ...STICKERS, ...BOSSES].map((d) => d.name); expect(new Set(names).size).toBe(names.length); });
});

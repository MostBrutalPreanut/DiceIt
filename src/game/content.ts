import partsJson from "../../content/parts.json" with { type: "json" };
import stickersJson from "../../content/stickers.json" with { type: "json" };
import bossesJson from "../../content/bosses.json" with { type: "json" };
import tablesJson from "../../content/tables.json" with { type: "json" };
import ui from "../../content/ui.json" with { type: "json" };
import type { Kind } from "../art/skirt.ts";

export type Rarity = "common" | "uncommon" | "rare" | "legendary";
export interface PartDef { id: string; name: string; kind: Kind; rarity: Rarity; price: number; r: number; bar?: number; ring?: number; turns?: number; n: Record<string, number[]>; text: string; }
export interface StickerDef { id: string; name: string; n: Record<string, number>; text: string; }
export interface BossDef { id: string; name: string; text: string; }
export interface TableDef { id: string; name: string; boi: string; n: Record<string, number>; text: string; }

export const PARTS = partsJson as unknown as PartDef[];
export const STICKERS = stickersJson as unknown as StickerDef[];
export const BOSSES = bossesJson as BossDef[];
export const TABLES = tablesJson as unknown as TableDef[];
export const UI = ui;
export const part = (id: string): PartDef => PARTS.find((p) => p.id === id)!;
export const sticker = (id: string): StickerDef => STICKERS.find((s) => s.id === id)!;
export const MAX_LEVEL = 3;
export const topLevel = (d: PartDef): number => Math.min(MAX_LEVEL, Object.values(d.n)[0]!.length);

export const show = (v: number): string => (Number.isInteger(v) ? v.toLocaleString("en-US") : String(Math.round(v * 100) / 100));
/** A rule's sentence with its numbers in place. The game scores with the same numbers. */
export function partText(d: PartDef, level = 1): string {
  return d.text
    .replace(/\{(\w+)\|([^|}]+)\|([^}]+)\}/g, (_, k: string, one: string, many: string) => { const v = d.n[k]![level - 1]!; return `${show(v)} ${v === 1 ? one : many}`; })
    .replace(/\{(\w+)\}/g, (_, k: string) => show(d.n[k]![level - 1] ?? 0));
}
export const fillText = (d: { text: string; n: Record<string, number> }): string => d.text.replace(/\{(\w+)\}/g, (_, k: string) => show(d.n[k]!));

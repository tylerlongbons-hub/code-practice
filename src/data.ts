import type { Item, Tip, Unit } from "./types";
import unitsJson from "./data/units.json";
import tipsJson from "./data/tips.json";

export const UNITS = unitsJson as Unit[];
export const TIPS = tipsJson as Tip[];

const modules = import.meta.glob("./data/questions/*.json", { eager: true });

function asItems(mod: unknown): Item[] {
  if (Array.isArray(mod)) return mod as Item[];
  if (mod && typeof mod === "object" && "default" in mod) {
    const value = (mod as { default: unknown }).default;
    if (Array.isArray(value)) return value as Item[];
  }
  return [];
}

const byUnit: Record<string, Item[]> = {};
for (const [file, mod] of Object.entries(modules)) {
  const id = file.split("/").pop()?.replace(/\.json$/, "") ?? "";
  byUnit[id] = asItems(mod);
}

/** Curriculum order, then file order. Ids stay stable so spaced repetition keeps working. */
export const ITEMS: Item[] = UNITS.flatMap((unit) => byUnit[unit.id] ?? []);

export function unitName(id: string): string {
  return UNITS.find((unit) => unit.id === id)?.name ?? id;
}

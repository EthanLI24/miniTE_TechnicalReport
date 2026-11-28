/** Class chrome + SVG silhouettes (procedural until ripped NES CHR is wired). */

export const CLASS_HUE: Record<string, string> = {
  villager: "#8b7355",
  fighter: "#b54a3a",
  hero: "#d4af37",
  soldier: "#5a7a9a",
  knight: "#6a7080",
  baron: "#4a5568",
  cavalier: "#3d7a5a",
  paladin: "#2f9e6b",
  gold_knight: "#c9a227",
  pegasus_knight: "#7eb6d9",
  falcon_knight: "#9ad0f0",
  mercenary: "#a65d3f",
  myrmidon: "#c45c26",
  dread_fighter: "#6b2d5b",
  archer: "#5c8a4a",
  sniper: "#3f6b32",
  bow_knight: "#6b9e4a",
  mage_m: "#6b5b95",
  mage_f: "#9b6b9b",
  mage: "#6b5b95",
  sage: "#4a3f7a",
  cleric: "#e8d5a3",
  saint: "#f0e6c8",
  priestess: "#d4a0c0",
  princess: "#e8b4d4",
  witch: "#9b3a6b",
  cantor: "#5a3a7a",
  gargoyle: "#6a6a5a",
  necrodragon: "#3a4a3a",
  duma: "#5a2028",
};

export type SpriteArchetype =
  | "sword"
  | "lance"
  | "axe"
  | "bow"
  | "mage"
  | "cleric"
  | "cavalry"
  | "pegasus"
  | "armor"
  | "villager"
  | "beast"
  | "boss";

const ARCHETYPE: Record<string, SpriteArchetype> = {
  villager: "villager",
  fighter: "axe",
  hero: "sword",
  soldier: "lance",
  knight: "armor",
  baron: "armor",
  cavalier: "cavalry",
  paladin: "cavalry",
  gold_knight: "cavalry",
  pegasus_knight: "pegasus",
  falcon_knight: "pegasus",
  mercenary: "sword",
  myrmidon: "sword",
  dread_fighter: "sword",
  archer: "bow",
  sniper: "bow",
  bow_knight: "bow",
  mage_m: "mage",
  mage_f: "mage",
  mage: "mage",
  sage: "mage",
  cleric: "cleric",
  saint: "cleric",
  priestess: "cleric",
  princess: "cleric",
  witch: "mage",
  cantor: "mage",
  gargoyle: "beast",
  necrodragon: "beast",
  duma: "boss",
};

export function classColor(classId: string): string {
  return CLASS_HUE[classId] ?? "#888";
}

export function unitMonogram(name: string): string {
  return name.slice(0, 1);
}

export function classArchetype(classId: string): SpriteArchetype {
  return ARCHETYPE[classId] ?? "sword";
}

/** Tiny inline SVG paths per archetype (16×16 viewBox). */
export const ARCHETYPE_PATHS: Record<SpriteArchetype, string> = {
  sword:
    "M8 1 L9.2 6 L14 7 L9.2 8 L8 14 L6.8 8 L2 7 L6.8 6 Z M7 14 h2 v1.5 H7 Z",
  lance:
    "M8 1 L8.6 10 L11 15 L8 13.5 L5 15 L7.4 10 Z M7.2 10.5 h1.6 v3 H7.2 Z",
  axe:
    "M4 3 L10 2 L12 6 L9 7 L11 14 H5 L7 7 L4 6 Z",
  bow:
    "M3 2 Q8 8 3 14 M3 2 L5 3 M3 14 L5 13 M5 8 H13 M12 6 L14 8 L12 10",
  mage:
    "M8 1 L10 6 L14 7 L10 9 L11 14 L8 11 L5 14 L6 9 L2 7 L6 6 Z",
  cleric:
    "M7 2 H9 V6 H13 V8 H9 V14 H7 V8 H3 V6 H7 Z",
  cavalry:
    "M3 10 Q5 4 8 3 Q11 4 13 10 L12 14 H4 Z M6 6 H10 M5 12 H11",
  pegasus:
    "M2 8 Q5 3 8 4 Q10 2 14 5 Q12 8 10 8 L9 14 H7 L6 9 Q4 10 2 8 Z",
  armor:
    "M4 3 H12 V5 L13 8 V14 H3 V8 L4 5 Z M6 8 H10 V12 H6 Z",
  villager:
    "M6 3 H10 V6 H12 V10 H10 V14 H6 V10 H4 V6 H6 Z",
  beast:
    "M2 8 L5 3 L8 5 L11 3 L14 8 L12 14 H4 Z M5 9 H7 M9 9 H11",
  boss:
    "M4 2 H12 L14 6 V12 L8 15 L2 12 V6 Z M6 7 H10 V10 H6 Z M5 4 H7 M9 4 H11",
};

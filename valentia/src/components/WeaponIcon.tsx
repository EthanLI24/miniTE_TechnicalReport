import type { CSSProperties } from "react";
import type { WeaponKind } from "../data/weapons";

const SHEET = "/art/weapon-icons.png";
const CELL = 16;
const COUNT = 8;
const SHEET_W = COUNT * CELL;

const KIND_INDEX: Record<WeaponKind | "item", number> = {
  sword: 0,
  lance: 1,
  axe: 2,
  bow: 3,
  magic: 4,
  shield: 5,
  ring: 6,
  item: 7,
};

export function weaponIconIndex(kind: WeaponKind | "item"): number {
  return KIND_INDEX[kind] ?? 7;
}

export function WeaponIcon({
  kind,
  scale = 1,
  title,
}: {
  kind: WeaponKind | "item";
  scale?: number;
  title?: string;
}) {
  const col = weaponIconIndex(kind);
  const s = CELL * scale;
  const style: CSSProperties = {
    width: s,
    height: s,
    backgroundImage: `url(${SHEET})`,
    backgroundRepeat: "no-repeat",
    backgroundSize: `${SHEET_W * scale}px ${CELL * scale}px`,
    backgroundPosition: `-${col * s}px 0`,
    imageRendering: "pixelated",
    display: "inline-block",
    flexShrink: 0,
  };
  return <i className="weapon-icon" style={style} title={title} aria-hidden />;
}
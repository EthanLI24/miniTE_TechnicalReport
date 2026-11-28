import type { CSSProperties } from "react";

/** NES bank000 HUD atlas — see scripts/build-combat-ui.py */
const TILE = 8;
const SHEET = "/art/combat-ui.png";
const COLS = 13;
const ROWS = 3;
const SHEET_W = COLS * TILE;
const SHEET_H = ROWS * TILE;

type LabelKind = "hit" | "atc" | "def" | "exp";

const LABEL_COLS: Record<LabelKind, { start: number; len: number }> = {
  hit: { start: 0, len: 3 },
  atc: { start: 3, len: 3 },
  def: { start: 6, len: 3 },
  exp: { start: 9, len: 4 },
};

export function glyphStyle(
  col: number,
  row: number,
  scale: number,
): CSSProperties {
  const s = TILE * scale;
  return {
    width: s,
    height: s,
    backgroundImage: `url(${SHEET})`,
    backgroundRepeat: "no-repeat",
    backgroundSize: `${SHEET_W * scale}px ${SHEET_H * scale}px`,
    backgroundPosition: `-${col * s}px -${row * s}px`,
    imageRendering: "pixelated",
    display: "inline-block",
    flexShrink: 0,
  };
}

/** NES digit string (0-9 only; other chars skipped). */
export function NesDigits({
  value,
  scale = 2,
  pad = 0,
}: {
  value: number | string;
  scale?: number;
  pad?: number;
}) {
  const raw = String(value).replace(/\D/g, "");
  const text = pad > 0 ? raw.padStart(pad, "0") : raw || "0";
  return (
    <span className="nes-digits" aria-hidden>
      {[...text].map((ch, i) => (
        <i key={`${i}-${ch}`} style={glyphStyle(Number(ch), 0, scale)} />
      ))}
    </span>
  );
}

export function NesLabel({
  kind,
  scale = 2,
}: {
  kind: LabelKind;
  scale?: number;
}) {
  const { start, len } = LABEL_COLS[kind];
  return (
    <span className="nes-label" aria-hidden>
      {Array.from({ length: len }, (_, i) => (
        <i key={i} style={glyphStyle(start + i, 1, scale)} />
      ))}
    </span>
  );
}

export function NesHeart({ scale = 2 }: { scale?: number }) {
  return <i className="nes-heart" style={glyphStyle(10, 0, scale)} aria-hidden />;
}

/** Level-up caret (row 2, col 0). */
export function NesCaret({ scale = 2 }: { scale?: number }) {
  return <i className="nes-caret" style={glyphStyle(0, 2, scale)} aria-hidden />;
}

/** Pip HP bar using bank000 meter tiles. */
export function NesHpPips({
  hp,
  maxHp,
  scale = 2,
  maxPips = 10,
}: {
  hp: number;
  maxHp: number;
  scale?: number;
  maxPips?: number;
}) {
  const filled = Math.max(
    0,
    Math.min(maxPips, Math.round((hp / Math.max(1, maxHp)) * maxPips)),
  );
  return (
    <span className="nes-hp-pips" aria-hidden>
      {Array.from({ length: maxPips }, (_, i) => (
        <i key={i} style={glyphStyle(i < filled ? 11 : 12, 0, scale)} />
      ))}
    </span>
  );
}

/** Row-2 bank000 kanji: 守 / 速 / 技 / 兵 (see build-combat-ui.py). */
export type StatKanjiKind = "def" | "spd" | "skl" | "troop";

const STAT_KANJI_COL: Record<StatKanjiKind, number> = {
  def: 1,
  spd: 2,
  skl: 3,
  troop: 4,
};

export function NesStatKanji({
  kind,
  scale = 2,
}: {
  kind: StatKanjiKind;
  scale?: number;
}) {
  return (
    <i
      className="nes-stat-kanji"
      style={glyphStyle(STAT_KANJI_COL[kind], 2, scale)}
      aria-hidden
    />
  );
}

/** Gaiden EXP meter: EXP. label + EX box tiles + pip fill (0–100). */
export function NesExpBar({
  exp,
  maxExp = 100,
  scale = 2,
  maxPips = 10,
}: {
  exp: number;
  maxExp?: number;
  scale?: number;
  maxPips?: number;
}) {
  const filled = Math.max(
    0,
    Math.min(maxPips, Math.round((exp / Math.max(1, maxExp)) * maxPips)),
  );
  return (
    <span className="nes-exp-bar" aria-hidden>
      <NesLabel kind="exp" scale={scale} />
      <i style={glyphStyle(5, 2, scale)} />
      <i style={glyphStyle(6, 2, scale)} />
      {Array.from({ length: maxPips }, (_, i) => (
        <i key={i} style={glyphStyle(i < filled ? 11 : 12, 0, scale)} />
      ))}
      <NesDigits value={Math.min(maxExp, Math.max(0, exp))} scale={scale} pad={2} />
    </span>
  );
}

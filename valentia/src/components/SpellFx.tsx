import type { CSSProperties } from "react";

/** Must match scripts/build-spell-fx.py FRAMES (orb → spiral → impact). */
const FRAMES = 6;
const PALETTE_ROWS = 6;
const PALETTE_ROW: Record<string, number> = {
  fire: 0,
  thunder: 1,
  holy: 2,
  dark: 3,
  arcane: 4,
  heal: 5,
};

interface Props {
  palette: string;
  /** Display size in CSS px. */
  size?: number;
  className?: string;
}

/** CHR spell FX — bank001 orbs + bank008 spiral/impact, palette-tinted. */
export function SpellFx({ palette, size = 48, className = "" }: Props) {
  const row = PALETTE_ROW[palette] ?? PALETTE_ROW.arcane!;
  const style: CSSProperties = {
    width: size,
    height: size,
    backgroundImage: "url(/art/spell-fx.png)",
    backgroundRepeat: "no-repeat",
    backgroundSize: `${FRAMES * size}px ${PALETTE_ROWS * size}px`,
    backgroundPositionY: `-${row * size}px`,
    imageRendering: "pixelated",
    ["--spell-fx-size" as string]: `${size}px`,
    ["--spell-fx-frames" as string]: String(FRAMES),
  };
  return (
    <span
      className={`spell-fx spell-fx--${palette} ${className}`.trim()}
      style={style}
      aria-hidden
    />
  );
}

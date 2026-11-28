import type { CSSProperties } from "react";

const FRAMES = 4;
const ROWS = 3;

interface Props {
  kind: "melee" | "bow" | "spark";
  size?: number;
  className?: string;
}

/** CHR slash / bow dart / hit spark from public/art/slash-fx.png. */
export function SlashFx({ kind, size = 56, className = "" }: Props) {
  const row = kind === "bow" ? 1 : kind === "spark" ? 2 : 0;
  const style: CSSProperties = {
    width: size,
    height: size,
    backgroundImage: "url(/art/slash-fx.png)",
    backgroundRepeat: "no-repeat",
    backgroundSize: `${FRAMES * size}px ${ROWS * size}px`,
    backgroundPositionY: `-${row * size}px`,
    imageRendering: "pixelated",
    ["--slash-fx-size" as string]: `${size}px`,
  };
  return (
    <span
      className={`slash-fx slash-fx--${kind} ${className}`.trim()}
      style={style}
      aria-hidden
    />
  );
}

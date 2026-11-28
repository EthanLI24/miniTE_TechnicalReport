import { PORTRAIT_CELL, PORTRAIT_COUNT, portraitIndexFor } from "../data/portraits";
import "./Portrait.css";

interface Props {
  characterId?: string;
  classId?: string;
  name?: string;
  team?: "player" | "enemy";
  size?: number;
}

export function Portrait({
  characterId,
  classId,
  name,
  team = "player",
  size = 64,
}: Props) {
  const idx = portraitIndexFor(characterId, classId);
  return (
    <span
      className={`portrait portrait--${team}`}
      title={name}
      style={{
        width: size,
        height: size,
        backgroundImage: "url(/art/portrait-atlas.png)",
        backgroundPosition: `-${idx * PORTRAIT_CELL * (size / PORTRAIT_CELL)}px 0`,
        backgroundSize: `${PORTRAIT_COUNT * size}px ${size}px`,
      }}
      aria-hidden={!name}
      role={name ? "img" : undefined}
      aria-label={name}
    />
  );
}

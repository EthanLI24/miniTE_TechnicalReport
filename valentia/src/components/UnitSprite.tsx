import {
  ATLAS_CELL,
  ATLAS_COUNT,
  ATLAS_FRAMES,
  ARCHETYPE_PATHS,
  atlasIndexForClass,
  classArchetype,
  classColor,
  unitMonogram,
} from "../data/sprites";

interface Props {
  name: string;
  classId: string;
  team: "player" | "enemy";
  moved?: boolean;
  selected?: boolean;
  boss?: boolean;
  striking?: boolean;
  hitFlash?: boolean;
  /** Mirror atlas horizontally (Gaiden map facing). */
  faceLeft?: boolean;
  hp: number;
  maxHp: number;
}

export function UnitSprite({
  name,
  classId,
  team,
  moved,
  selected,
  boss,
  striking,
  hitFlash,
  faceLeft,
  hp,
  maxHp,
}: Props) {
  const arch = classArchetype(classId);
  const hue = classColor(classId);
  const path = ARCHETYPE_PATHS[arch];
  const atlasIdx = atlasIndexForClass(classId);
  const sheet =
    team === "player" ? "/art/unit-atlas-player.png" : "/art/unit-atlas-enemy.png";
  const ratio = maxHp > 0 ? hp / maxHp : 0;
  const hpPct = ratio <= 0.25 ? "low" : ratio <= 0.5 ? "mid" : "high";

  return (
    <span
      className={[
        "unit",
        `unit--${team}`,
        `unit--arch-${arch}`,
        moved ? "unit--moved" : "",
        selected ? "unit--selected" : "",
        boss ? "unit--boss" : "",
        striking ? "unit--strike" : "",
        hitFlash ? "unit--hit" : "",
        faceLeft ? "unit--face-left" : "",
      ].join(" ")}
      style={{ ["--unit-class" as string]: hue }}
      title={`${name}${boss ? " · 首领" : ""}`}
    >
      <span
        className="unit__atlas"
        style={{
          backgroundImage: `url(${sheet})`,
          backgroundPositionX: `-${atlasIdx * ATLAS_CELL}px`,
          backgroundPositionY: 0,
          backgroundSize: `${ATLAS_COUNT * ATLAS_CELL}px ${ATLAS_FRAMES * ATLAS_CELL}px`,
        }}
        aria-hidden
      />
      <svg
        className="unit__svg unit__svg--fallback"
        viewBox="0 0 16 16"
        aria-hidden
        width="70%"
        height="70%"
      >
        <path d={path} fill="currentColor" stroke="rgba(0,0,0,0.35)" strokeWidth="0.4" />
      </svg>
      <span className="unit__glyph">{unitMonogram(name)}</span>
      <span className="unit__hp" data-pct={hpPct}>
        <i style={{ width: `${Math.max(0, ratio * 100)}%` }} />
      </span>
    </span>
  );
}

import {
  ATLAS_CELL,
  ATLAS_COUNT,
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
  hp,
  maxHp,
}: Props) {
  const arch = classArchetype(classId);
  const hue = classColor(classId);
  const path = ARCHETYPE_PATHS[arch];
  const atlasIdx = atlasIndexForClass(classId);
  const sheet =
    team === "player" ? "/art/unit-atlas-player.png" : "/art/unit-atlas-enemy.png";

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
      ].join(" ")}
      style={{ ["--unit-class" as string]: hue }}
      title={`${name}${boss ? " · 首领" : ""}`}
    >
      <span
        className="unit__atlas"
        style={{
          backgroundImage: `url(${sheet})`,
          backgroundPosition: `-${atlasIdx * ATLAS_CELL}px 0`,
          backgroundSize: `${ATLAS_COUNT * ATLAS_CELL}px ${ATLAS_CELL}px`,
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
      <span className="unit__hp">
        <i style={{ width: `${Math.max(0, (hp / maxHp) * 100)}%` }} />
      </span>
    </span>
  );
}

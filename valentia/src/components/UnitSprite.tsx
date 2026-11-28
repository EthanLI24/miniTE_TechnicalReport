import { classArchetype, classColor, ARCHETYPE_PATHS, unitMonogram } from "../data/sprites";

interface Props {
  name: string;
  classId: string;
  team: "player" | "enemy";
  moved?: boolean;
  selected?: boolean;
  hp: number;
  maxHp: number;
}

export function UnitSprite({
  name,
  classId,
  team,
  moved,
  selected,
  hp,
  maxHp,
}: Props) {
  const arch = classArchetype(classId);
  const hue = classColor(classId);
  const path = ARCHETYPE_PATHS[arch];

  return (
    <span
      className={[
        "unit",
        `unit--${team}`,
        `unit--arch-${arch}`,
        moved ? "unit--moved" : "",
        selected ? "unit--selected" : "",
      ].join(" ")}
      style={{ ["--unit-class" as string]: hue }}
      title={`${name}`}
    >
      <svg
        className="unit__svg"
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

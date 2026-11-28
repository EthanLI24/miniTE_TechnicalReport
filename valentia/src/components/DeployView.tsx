import { useState } from "react";
import { CHARACTERS } from "../data/characters";
import { CLASSES } from "../data/classes";
import type { ChapterDef, RosterUnitState } from "../data/types";
import { Portrait } from "./Portrait";
import { UnitSprite } from "./UnitSprite";
import "./BattleView.css";

interface Props {
  chapter: ChapterDef;
  roster: string[];
  units: Record<string, RosterUnitState>;
  onConfirm: (deployedIds: string[]) => void;
  onCancel: () => void;
}

function allowedOnChapter(characterId: string, chapter: ChapterDef): boolean {
  const r = CHARACTERS[characterId]?.route;
  if (!r) return false;
  if (chapter.route === "shared") return true;
  return r === chapter.route || r === "both";
}

/** Gaiden formation: pick who fills the chapter's player slots. */
export function DeployView({ chapter, roster, units, onConfirm, onCancel }: Props) {
  const slots = chapter.units.filter((u) => u.team === "player");
  const max = Math.max(1, slots.length);
  const forced: string[] = slots
    .map((u) => u.characterId ?? u.id)
    .filter((id) => id === "alm" || id === "celica");

  const army = roster.filter((id) => allowedOnChapter(id, chapter));

  const candidates = Array.from(
    new Set([
      ...slots
        .map((u) => u.characterId ?? u.id)
        .filter((id) => allowedOnChapter(id, chapter) || forced.includes(id)),
      ...army,
    ]),
  ).filter((id) => !!CHARACTERS[id]);

  const [picked, setPicked] = useState<string[]>(() => {
    const initial = slots
      .map((u) => u.characterId ?? u.id)
      .filter(
        (id) =>
          forced.includes(id) ||
          (army.includes(id) && allowedOnChapter(id, chapter)),
      );
    const uniq = Array.from(new Set([...forced, ...initial]));
    return uniq.slice(0, max);
  });

  const toggle = (id: string) => {
    if (forced.includes(id)) return;
    setPicked((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= max) return prev;
      return [...prev, id];
    });
  };

  return (
    <div className="battle__overlay battle__overlay--talk">
      <div className="battle__modal battle__modal--talk deploy">
        <p className="battle__brand">编制</p>
        <h2>出战编制</h2>
        <p className="deploy__hint">
          {chapter.title} {chapter.subtitle} · 最多 {max} 人（领主强制出战）
        </p>
        <ul className="deploy__list">
          {candidates.map((id) => {
            const c = CHARACTERS[id]!;
            const st = units[id];
            const on = picked.includes(id);
            const lock = forced.includes(id);
            return (
              <li key={id} className={on ? "deploy__row deploy__row--on" : "deploy__row"}>
                <span className="deploy__sprites" aria-hidden>
                  <UnitSprite
                    name={c.name}
                    classId={st?.classId ?? c.classId}
                    team="player"
                    hp={st?.maxHp ?? c.maxHp}
                    maxHp={st?.maxHp ?? c.maxHp}
                    selected={on}
                  />
                  <Portrait
                    characterId={id}
                    classId={st?.classId ?? c.classId}
                    name={c.name}
                    size={40}
                  />
                </span>
                <div className="deploy__meta">
                  <strong>{c.name}</strong>
                  <span>
                    {CLASSES[st?.classId ?? c.classId]?.name} · Lv.{st?.level ?? c.level}
                  </span>
                </div>
                <button
                  type="button"
                  className="battle__btn"
                  disabled={lock || (!on && picked.length >= max)}
                  onClick={() => toggle(id)}
                >
                  {lock ? "领主" : on ? "撤下" : "出战"}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="deploy__actions">
          <button type="button" className="battle__btn battle__btn--ghost" onClick={onCancel}>
            撤回地图
          </button>
          <button
            type="button"
            className="title__cta"
            disabled={picked.length === 0}
            onClick={() => onConfirm(picked)}
          >
            出征（{picked.length}/{max}）
          </button>
        </div>
      </div>
    </div>
  );
}

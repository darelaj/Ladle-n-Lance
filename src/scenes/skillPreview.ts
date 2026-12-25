import type { Character } from '../core/character';
import type { Effect } from '../core/skillfx';
import type { Unit } from '../core/types';
import { balance } from '../data/balance';
import { CLASSES } from '../data/classes';

export type ReqItem = { ok: boolean; text: string };

export type PreviewFrame = {
  from: number;
  to: number;
  enemyX: number;
  showEnemy: boolean;
  label: string;
  color: string;
  kind: Effect['kind'];
};

/** Builds a human-readable requirement checklist for learning `skillId` in `classId`. */
export function skillChecklist(ch: Character, classId: string, skillId: string): ReqItem[] {
  const skills = CLASSES[classId]?.skills ?? [];
  const byId = Object.fromEntries(skills.map((s) => [s.id, s]));
  const skill = byId[skillId];
  if (!skill) return [];
  const learned = new Set(ch.classId === classId ? ch.learned : []);
  if (learned.has(skillId)) return [{ ok: true, text: 'Learned' }];

  const items: ReqItem[] = [];
  for (const r of skill.requires ?? []) {
    items.push({ ok: learned.has(r), text: `${byId[r]?.name ?? r} learned` });
  }
  if (skill.requiresAny?.length) {
    items.push({
      ok: skill.requiresAny.some((r) => learned.has(r)),
      text: `One of: ${skill.requiresAny.map((r) => byId[r]?.name ?? r).join(', ')}`,
    });
  }
  if (skill.branch) {
    const takenOther = skills.some((s) => s.branch && s.branch !== skill.branch && learned.has(s.id));
    if (takenOther) items.push({ ok: false, text: 'Another branch already chosen' });
  }
  items.push({ ok: ch.classPoints >= 1, text: `1 class point (you have ${ch.classPoints})` });
  return items;
}

type By = Partial<Pick<Unit, 'str' | 'mag'>>;

/** What an attack deals or a heal gives when `by` uses it: attacks count Str or Mag, heals count Mag. */
export const effectPower = (e: Extract<Effect, { kind: 'attack' | 'heal' }>, by?: By) =>
  e.kind === 'attack' ? e.dmg + ((e.magic ? by?.mag : by?.str) ?? 0) : e.amount + Math.floor((by?.mag ?? 0) / balance.healPerMag);

/** Computes a single frame of the 5-tile (0..4) skill effect preview animation. */
export function previewMotion(effect: Effect, progress: number, by?: By): PreviewFrame {
  const k = Math.max(0, Math.min(1, progress));
  const from = effect.kind === 'pull' ? Math.min(effect.range, 4) : effect.kind === 'throw' ? 3 : 1;
  const to = effect.kind === 'push'
    ? Math.min(1 + effect.dist, 4)
    : effect.kind === 'pull'
      ? Math.max(1, from - effect.dist)
      : from;
  const enemyX = from + (to - from) * k;
  const showEnemy = effect.kind !== 'passive' && effect.kind !== 'heal' && effect.kind !== 'use_well';

  let label = '';
  let color = '#ff8b78';
  switch (effect.kind) {
    case 'attack':
      label = `-${effectPower(effect, by)}`;
      break;
    case 'push':
      label = effect.dmg ? `-${effect.dmg}` : `Push ${effect.dist}`;
      color = effect.dmg ? '#ff8b78' : '#f5c869';
      break;
    case 'pull':
      label = `Pull ${effect.dist}`;
      color = '#8cc4ff';
      break;
    case 'throw':
      label = 'Throw';
      color = '#f5c869';
      break;
    case 'mop':
      label = 'Slick';
      color = '#f5c869';
      break;
    case 'channel':
      label = 'Flood';
      color = '#5ba8e8';
      break;
    case 'heal':
      label = `+${effectPower(effect, by)} HP`;
      color = '#6cc268';
      break;
    case 'use_well':
      label = 'Cleanse';
      color = '#6cc268';
      break;
    case 'passive': {
      color = '#6cc268';
      if ('when' in effect) label = `+${effect.dmg} Dmg`;
      else label = [effect.hp && `+${effect.hp} HP`, effect.move && `+${effect.move} Move`, effect.dmg && `+${effect.dmg} Dmg`].filter(Boolean).join(' ') || 'Passive';
      break;
    }
  }
  return { from, to, enemyX, showEnemy, label, color, kind: effect.kind };
}

/** Steps through `ids` with wrap-around for ArrowLeft / ArrowRight skill navigation. */
export function stepSkillId(ids: readonly string[], current: string, delta: number): string {
  if (!ids.length) return current;
  const idx = ids.indexOf(current);
  if (idx < 0) return ids[0];
  return ids[(idx + (delta % ids.length) + ids.length) % ids.length];
}

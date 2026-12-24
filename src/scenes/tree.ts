// Skill trees as round nodes joined by lines (class tree at camp, universal tree on the title screen).
import { displayClassName, skillState } from '../core/classes';
import type { SkillState } from '../core/classes';
import { isRevealed, universalState, universalTree } from '../core/universal';
import { toUnit } from '../core/character';
import type { Character } from '../core/character';
import type { Effect } from '../core/skillfx';
import type { Condition, Unit, UnitChange } from '../core/types';
import type { Foe, Run, RunNode } from '../core/run';
import { balance } from '../data/balance';
import { CLASSES } from '../data/classes';
import { INGREDIENTS } from '../data/cooking';
import { ENCOUNTERS } from '../data/encounters';
import { GEAR } from '../data/gear';
import { stamp } from './book';
import { el, panel } from './dom';
import { fightGoal } from './hud';
import { prefersReducedMotion } from './fxPlan';
import { iconImg } from './icons';
import { illustrationUrl } from './illustrations';
import { ingredientUrl } from './ingredients';
import { placeProps } from './scenery';
import { gearIconUrl, picture } from './sheet';
import { previewMotion, skillChecklist } from './skillPreview';
import { portraitUrl } from './sprites';
import { cardTree, classTree, runLayout } from './treeLayout';
import type { Layout } from './treeLayout';
import { BRANCHES, FLAWS, PERSONALS } from '../data/trees';
import { UNIVERSAL } from '../data/universal';
import { className, RANK_LABEL } from './ui';

export const CLASS_COLOR: Record<string, string> = {
  civilian: '#e8c14a',
  fisherman: '#55a8ff',
  janitor: '#5fd47a',
  butcher: '#ff6b5c',
  plumber: '#ff9d42',
  baker: '#f4a261',
  apothecary: '#b48cff',
  smith: '#e07a5f',
  courier: '#38d9c0',
  android: '#4dd0e1',
  mech: '#e69f4c',
  juggernaut: '#c85a3a',
};

/** 24x24 line icons. */
const ICON = {
  attack: 'M4 20l4-4M6 14l4 4M9 15L20 4v5l-9 8',
  push: 'M4 5v14M8 12h12M15 7l5 5-5 5',
  pull: 'M14 4v10a5 5 0 0 1-10 0v-2M10 8l4-4 4 4',
  throw: 'M3 19C6 6 15 4 20 12M20 5v7h-7',
  mop: 'M19 3l-8 10M11 13l-7 4 4 4 6-6z',
  channel: 'M12 3c-4 6-6 9-6 12a6 6 0 0 0 12 0c0-3-2-6-6-12z',
  heart: 'M12 20s-8-5-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z',
  feet: 'M4 6l6 6-6 6M12 6l6 6-6 6',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',
  star: 'M12 3l3 6 6 1-4 4 1 7-6-3-6 3 1-7-4-4 6-1z',
  tent: 'M12 4L3 20h18zM12 12l-4 8M12 12l4 8',
  person: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4 21c1-5 4-7 8-7s7 2 8 7',
  bag: 'M5 8h14l1 12H4zM9 8V6a3 3 0 0 1 6 0v2',
  chest: 'M3 10c0-4 3-5 9-5s9 1 9 5v9H3zM3 11h18M12 10v4',
  key: 'M8 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 12h9M17 12v4M21 12v3',
  unknown: 'M8 9a4 4 0 1 1 5 4c-1 .5-1 1-1 2M12 18v1',
  skull: 'M12 3c-5 0-8 3-8 8 0 3 2 4 3 5v4h10v-4c1-1 3-2 3-5 0-5-3-8-8-8zM9 11v1M15 11v1M10 20v-2M14 20v-2',
};
const KIND_ICON: Record<Effect['kind'], string> = { attack: ICON.attack, heal: ICON.heart, push: ICON.push, pull: ICON.pull, throw: ICON.throw, mop: ICON.mop, channel: ICON.channel, use_well: ICON.channel, passive: ICON.heart };
const ATTR_ICON: Record<string, string> = { tubuh: ICON.heart, tenaga: ICON.attack, kelincahan: ICON.feet, akal: ICON.eye, nyali: ICON.shield, bakat: ICON.star };

const WHEN: Record<Condition, string> = { beside_water: 'next to water', beside_ally: 'next to an ally', alone: 'with no ally next to it', wounded: 'at half HP or less', full_hp: 'at full HP' };

const unitText = (u: UnitChange = {}) => [
  u.immune && `cannot be ${u.immune.map((s) => ({ burn: 'set on fire', dazed: 'dazed', poison: 'poisoned' })[s]).join(' or ')}`,
  u.aid && `allies helped up get ${Math.round(u.aid * 100)}% more of their HP`,
  u.wellBonus && `wells heal ${u.wellBonus} more`,
  u.reflect && 'sends thrown things back',
];

/** `by`: who would use it, so attacks and heals count their Str or Mag. */
export function describe(e: Effect, by?: Unit): string {
  switch (e.kind) {
    case 'attack': return `Hit for ${e.dmg + ((e.magic ? by?.mag : by?.str) ?? 0)}${e.range ? ` from up to ${e.range} tiles` : ''}${e.proneMult ? `, x${e.proneMult} on knocked down enemies` : ''}${e.inflicts ? `, inflicts ${e.inflicts}` : ''}.`;
    case 'heal': return `Heal ${e.amount + Math.floor((by?.mag ?? 0) / balance.healPerMag)} HP${e.cleanse ? ' and cleanse statuses' : ''} within ${e.range} tiles.`;
    case 'push': return `Push ${e.dist} ${e.dist > 1 ? 'tiles' : 'tile'}${e.dmg ? ` and deal ${e.dmg}` : ''}.`;
    case 'pull': return `Pull ${e.dist} tiles, from up to ${e.range} away.`;
    case 'throw': return 'Throw the barrel or bucket next to you.';
    case 'mop': return `Make a tile within ${e.range} slippery.`;
    case 'channel': return `Next to water or a well: flood a tile within ${e.range}.`;
    case 'use_well': return 'Heal at the well.';
    case 'passive': return 'when' in e ? `While ${WHEN[e.when]}: Damage +${e.dmg}.` : `Always on: ${[e.hp && `HP +${e.hp}`, e.move && `Move +${e.move}`, e.dmg && `Damage +${e.dmg}`, ...unitText(e.unit)].filter(Boolean).join(', ')}.`;
  }
}

type Spot = { state: SkillState; icon: string; iconId?: string; label?: string; tip: string; big?: boolean; here?: boolean; color: string; onClick?: () => void };

function svg(tag: string, attrs: Record<string, string>) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

type DrawOptions = {
  hub?: HTMLElement;
  /** Links run left to right rather than up the tree. */
  across?: boolean;
  lit?: (from: string, to: string) => boolean;
  /** Focusing a node shows its text in the hint too, not only pointing at it. */
  focusHint?: boolean;
};

function drawTree(cls: string, layout: Layout, spots: Record<string, Spot>, hint: HTMLElement, { hub, across, lit: isLit, focusHint }: DrawOptions = {}) {
  const at = (id: string) => layout.nodes.find((n) => n.id === id) ?? { x: 0.5, y: 0.5 };
  const lines = svg('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none' });
  for (const link of layout.links) {
    const a = at(link.from), b = at(link.to);
    const lit = isLit ? isLit(link.from, link.to) : spots[link.to].state === 'learned';
    const [ax, ay, bx, by] = [a.x * 100, a.y * 100, b.x * 100, b.y * 100];
    const bend = across ? `${(ax + bx) / 2} ${ay} ${(ax + bx) / 2} ${by}` : `${ax} ${(ay + by) / 2} ${bx} ${(ay + by) / 2}`;
    const path = svg('path', { d: `M${ax} ${ay}C${bend} ${bx} ${by}`, class: lit ? 'lit' : spots[link.to].state === 'closed' ? 'closed' : '' });
    path.style.setProperty('--c', spots[link.to].color);
    lines.append(path);
  }

  const nodes = layout.nodes.map((n) => {
    const s = spots[n.id];
    const dot = el('button', { class: 'dot', title: s.tip, onClick: s.onClick }) as HTMLButtonElement;
    const pxIcon = s.iconId ? iconImg(s.iconId, s.big ? 48 : 36, s.label ?? '') : null;
    if (pxIcon) {
      dot.append(pxIcon);
    } else {
      const icon = svg('svg', { viewBox: '0 0 24 24' });
      icon.append(svg('path', { d: s.icon }));
      dot.append(icon);
    }
    dot.setAttribute('aria-label', s.tip);
    const node = el('div', { class: `skill ${s.state}${s.big ? ' big' : ''}${s.here ? ' here' : ''}` }, dot, s.label ? el('span', {}, s.label) : null);
    node.style.left = `${n.x * 100}%`;
    node.style.top = `${n.y * 100}%`;
    node.style.setProperty('--c', s.color);
    node.addEventListener('mouseenter', () => { hint.textContent = s.tip; });
    if (focusHint) dot.addEventListener('focus', () => { hint.textContent = s.tip; });
    return node;
  });

  const box = el('div', { class: `tree ${cls}` }, ...nodes, hub);
  box.prepend(lines);
  return box;
}

export const CARD_COLOR = ['#a8322a', '#3d6b3a', '#2f5f7a'];

/** A sheet of the recipe book behind part of the tree; percentages of the box. */
function recipeCard(left: number, top: number, width: number, height: number, ...children: HTMLElement[]) {
  const card = el('div', { class: 'rcard' }, ...children);
  Object.assign(card.style, { left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` });
  return card;
}

/** The character's own tree as recipe cards: personal skill, three branches, flaw and hidden node. */
export function universalTreeView(ch: Character, spend: (nodeId: string) => void): HTMLElement[] {
  const hint = el('p', { class: 'muted hint' }, 'Permanent upgrades. Point at one to read it.');
  const tree = ch.tree;
  if (!tree) return [hint];
  const skill = PERSONALS[tree.personal];
  const branches = tree.branches.map((id) => BRANCHES[id]);
  const nodes = universalTree(ch);
  const flaw = FLAWS[ch.trait];
  const NOTE: Record<SkillState, string> = { learned: 'Taken.', ready: 'Click to take it.', open: 'Needs a universal point.', locked: 'Take the one above first.', closed: 'Closed: you hold another keystone.' };
  const spots: Record<string, Spot> = {
    personal: { state: 'learned', color: '#d8a23a', big: true, icon: ICON.star, tip: `${skill.name} (personal skill, always on): ${skill.text}` },
  };
  for (const u of nodes) {
    const col = branches.findIndex((b) => b.nodes.includes(u.id));
    const state = universalState(ch, u.id);
    const hidden = !isRevealed(ch, u);
    const kind = u.keystone ? 'keystone' : u.id === flaw ? 'flaw' : u.id === tree.hidden ? 'hidden' : branches[col].name;
    spots[u.id] = {
      state, big: u.keystone, color: col < 0 ? '#7c5120' : CARD_COLOR[col],
      icon: hidden ? ICON.unknown : u.keystone ? ICON.key : ATTR_ICON[u.attr],
      label: hidden ? '???' : u.name,
      tip: hidden ? `Hidden. ${u.clue}` : `${u.name} (${kind}): ${u.text} ${NOTE[state]}`,
      onClick: state === 'ready' ? () => spend(u.id) : undefined,
    };
  }

  const secret = UNIVERSAL[tree.hidden];
  const deed = secret.reveal && 'event' in secret.reveal ? secret.reveal : undefined;
  const clue = isRevealed(ch, secret) ? '' : `${secret.clue}${deed ? ` (${ch.events[deed.event] ?? 0}/${deed.count})` : ''}`;
  // its node stands at the left of the card, so a long text cannot run under it
  const personal = recipeCard(1.5, 1, 97, 23, el('h3', {}, skill.name), el('p', {}, skill.text));
  personal.classList.add('beside');
  const cards = [
    personal,
    ...branches.map((b, i) => {
      const title = el('h3', {}, b.name);
      title.style.color = CARD_COLOR[i];
      return recipeCard(i * 33.33 + 1.5, 25.5, 30.33, 48.5, title);
    }),
    recipeCard(8, 75.5, 40, 24, el('h3', {}, 'Flaw')),
    recipeCard(52, 75.5, 40, 24, el('h3', {}, 'Hidden'), el('p', {}, clue)),
  ];
  const lit = (from: string, to: string) => [from, to].every((id) => spots[id].state === 'learned');
  const box = drawTree('recipe', cardTree(branches.map((b) => b.nodes), flaw, tree.hidden), spots, hint, { lit });
  box.prepend(...cards);
  return [box, hint];
}

export const NODE_LABEL: Record<RunNode['kind'], string> = { camp: 'Camp', combat: 'Fight', recruit: 'Recruit', shop: 'Shop', treasure: 'Treasure', event: 'Event', boss: 'Boss' };
const NODE_ICON: Record<RunNode['kind'], string> = { camp: ICON.tent, combat: ICON.attack, recruit: ICON.person, shop: ICON.bag, treasure: ICON.chest, event: ICON.star, boss: ICON.skull };
const NODE_COLOR: Record<RunNode['kind'], string> = { camp: '#e8c14a', combat: '#ff6b5c', recruit: '#5fd47a', shop: '#55a8ff', treasure: '#ff9d42', event: '#c084fc', boss: '#ff4d6d' };

/** "Boar x2, Elite goblin": foes of one kind and rank are counted together. */
export function foeNames(foes: Foe[]): string {
  const names = foes.map(({ type, rank }) => {
    const kind = type.replace(/\d+$/, '').replace(/_/g, ' ');
    return className(rank ? `${RANK_LABEL[rank]} ${kind}` : kind);
  });
  return [...new Set(names)].map((name) => {
    const n = names.filter((other) => other === name).length;
    return n > 1 ? `${name} x${n}` : name;
  }).join(', ');
}

/** A small picture of the place, with whoever stands there; `left` are the crew, who face the foes. */
export function placeScene(run: Run, foes: Foe[], left: string[] = []): HTMLElement {
  const group = (who: string[], cls: string, facing: string) =>
    el('span', { class: `place-group ${cls}` }, ...who.map((w) => el('span', { class: 'place-spot' }, picture(portraitUrl(w, facing), 'place-figure', ''))));
  return el('span', { class: `place${left.length ? ' versus' : ''}` },
    ...placeProps(run.theme).map((url) => picture(url, 'place-prop', '')),
    left.length ? group(left, 'ours', 'south-east') : null,
    group(foes.map((f) => f.type), 'theirs', left.length ? 'south-west' : 'south-east'));
}

/** What a won fight gives, each thing with its picture. */
export function rewardChips(run: Run, i: number): HTMLElement {
  const { coins, crest, curio, ingredients } = run.rewardAt(i);
  const chip = (text: string, url?: string) => el('span', { class: 'reward' }, url ? picture(url, 'reward-ico', '') : null, text);
  const iconOf = (line: string) => ingredientUrl(Object.keys(INGREDIENTS).find((id) => line.startsWith(INGREDIENTS[id].name)) ?? '');
  return el('span', { class: 'rewards' },
    chip(`${coins} coins`, gearIconUrl('lucky_coin')),
    ...ingredients.map((line) => chip(line, iconOf(line))),
    crest ? chip('Elite Crest') : null,
    curio ? chip('Curio Essence') : null);
}

/** What waits at stop `i`: who fights there, what it gives, and what else to know. */
function nodeParts(run: Run, i: number): { foes?: string; goal?: string; reward: string; notes: string[] } {
  const n = run.nodes[i];
  const notes = [
    n.elite ? `An elite is among them: +${balance.threat.eliteRisk} Threat for good.` : '',
    n.exit ? 'Way out: the run can be ended here, keeping everything.' : '',
  ].filter(Boolean);
  if (n.kind === 'combat' || n.kind === 'boss') {
    const { coins, crest, curio, ingredients } = run.rewardAt(i);
    const goal = fightGoal(ENCOUNTERS[n.encounter!]?.goal);
    return { foes: foeNames(run.foesAt(i)), goal, reward: [`${coins} coins`, ...ingredients, crest && 'Elite Crest', curio && 'Curio Essence'].filter(Boolean).join(', '), notes };
  }
  const gear = (n.gear ?? []).map((id) => GEAR[id].name).join(', ');
  const reward = {
    camp: gear ? `Set your party and skills. New gear: ${gear}.` : 'Set your party and skills.',
    recruit: 'Someone may join the crew.',
    shop: 'Spend coins on gear, lessons, upgrades and supplies.',
    treasure: n.kind === 'treasure' ? `${run.rewardAt(i).coins} coins and a piece of gear.` : '',
    event: 'A chance encounter with a choice to make.',
  }[n.kind];
  return { reward, notes };
}

/** The same in one line, for pointing at the map. */
function describeNode(run: Run, i: number): string {
  const { foes, goal, reward, notes } = nodeParts(run, i);
  const text = foes ? `${foes}. Goal: ${goal}. Reward: ${reward}.` : reward;
  return [`${NODE_LABEL[run.nodes[i].kind]}: ${text}`, ...notes].join(' ');
}

/** The picture on the card of a stop where nobody is waiting for a fight. */
const WAY_ART: Partial<Record<RunNode['kind'], string>> = { camp: 'cauldra', shop: 'shop', treasure: 'smugglers_cache' };

function wayPicture(run: Run, i: number): HTMLElement {
  const { kind } = run.nodes[i];
  if (kind === 'combat' || kind === 'boss') return placeScene(run, run.foesAt(i));
  const art = WAY_ART[kind];
  if (art) {
    const view = el('span', { class: `place art-${kind}` });
    view.style.backgroundImage = `url("${illustrationUrl(art)}")`;
    return view;
  }
  // who or what it is stays a surprise
  const scene = placeScene(run, []);
  scene.append(el('span', { class: 'place-mark' }, '?'));
  return scene;
}

/** One of the open ways: who or what is there on the left, the reward and the rest on the right. */
export function wayCard(run: Run, i: number, choose: () => void): HTMLElement {
  const n = run.nodes[i];
  const { foes, goal, reward, notes } = nodeParts(run, i);
  const label = n.elite ? `${NODE_LABEL[n.kind]} · Elite` : n.exit ? `${NODE_LABEL[n.kind]} / Exit` : NODE_LABEL[n.kind];
  const card = el('button', { class: 'way-card', onClick: choose },
    wayPicture(run, i),
    el('span', { class: 'way-info' },
      el('span', { class: 'way-head' },
        el('span', { class: 'way-tag' }, label),
        foes ? el('span', { class: 'way-meta' }, `Lv ${run.enemyLevel()}`) : null),
      foes ? el('strong', { class: 'way-foes' }, foes) : null,
      goal ? el('span', { class: 'way-meta' }, `Goal: ${goal}`) : null,
      foes ? rewardChips(run, i) : el('span', { class: 'way-reward' }, reward),
      ...notes.map((note) => el('span', { class: 'way-note' }, note)),
      el('span', { class: `way-cta${n.elite ? ' primary' : ''}` }, 'Choose path →')));
  card.style.setProperty('--c', NODE_COLOR[n.kind]);
  return card;
}

/** The whole way of this run; at a fork the open ways can be clicked. */
export function runMapView(run: Run, choose: (index: number) => void): HTMLElement[] {
  const hint = el('p', { class: 'muted hint' }, 'Point at a stop to see what is there.');
  const options = run.options();
  // nodes that can still be walked to from here
  const ahead = new Set<number>();
  const visit = (i: number) => { if (!ahead.has(i)) { ahead.add(i); (run.nodes[i].next ?? []).forEach(visit); } };
  if (run.status() === 'ongoing') visit(run.index);
  const spots = Object.fromEntries(run.nodes.map((n, i) => {
    const walked = run.path.includes(i);
    const state: SkillState = options.includes(i) ? 'ready' : walked ? 'learned' : ahead.has(i) ? 'open' : 'closed';
    return [String(i), {
      state, color: NODE_COLOR[n.kind], icon: NODE_ICON[n.kind], label: n.exit ? 'Exit' : n.elite ? 'Elite' : NODE_LABEL[n.kind], big: n.kind === 'boss',
      here: i === run.index && !options.length,
      tip: describeNode(run, i),
      onClick: state === 'ready' ? () => choose(i) : undefined,
    }];
  }));
  const lit = (from: string, to: string) => run.path.indexOf(Number(from)) >= 0 && run.path[run.path.indexOf(Number(from)) + 1] === Number(to);
  return [drawTree('route', runLayout(run.nodes), spots, hint, { across: true, lit, focusHint: true }), hint];
}

export type SkillScreenOpts = {
  onSelect: (skillId: string) => void;
  onLearn: (skillId: string) => void;
  loadoutPanel: HTMLElement;
  formPanels: HTMLElement[];
};

/** Renders the 2-column Camp Skills tab matching `docs/concept/ui/skills.html`. */
export function skillScreen(ch: Character, selectedId: string, opts: SkillScreenOpts): { panels: HTMLElement[]; cleanup: () => void } {
  const skills = CLASSES[ch.classId].skills;
  const active = skills.find((s) => s.id === selectedId) ?? skills[0];
  const color = CLASS_COLOR[ch.classId] ?? CLASS_COLOR.civilian;
  const unit = toUnit(ch, { x: 0, y: 0 });
  const layout = classTree(skills);

  const spots = Object.fromEntries(skills.map((s) => {
    const state = skillState(ch, s.id);
    return [s.id, {
      state, color, icon: KIND_ICON[s.effect.kind], iconId: s.id, label: s.name, big: s.ultimate,
      tip: `${s.name}${s.ultimate ? ' (ultimate)' : ''}: ${describe(s.effect, unit)}`,
      onClick: () => opts.onSelect(s.id),
    }];
  }));

  const hint = el('p', { class: 'empty' });
  const treeEl = drawTree('class sk-tree', layout, spots, hint);

  // Highlight selected node
  const nodeIndex = layout.nodes.findIndex((n) => n.id === active.id);
  const skillNodes = treeEl.querySelectorAll('.skill');
  if (nodeIndex >= 0 && skillNodes[nodeIndex]) skillNodes[nodeIndex].classList.add('sel');

  // Tier labels along the left edge
  const tierYs = [...new Set(layout.nodes.map((n) => n.y))].sort((a, b) => b - a);
  const tierNames = ['Start', 'Mid', 'Branch', 'Ultimate'];
  tierYs.forEach((y, i) => {
    if (!tierNames[i]) return;
    const lbl = el('div', { class: 'sk-tier' }, tierNames[i]);
    lbl.style.top = `${y * 100}%`;
    treeEl.prepend(lbl);
  });

  // Branch bands behind columns a / b / c
  const branches = ['a', 'b', 'c'] as const;
  for (const br of branches) {
    const brNodes = layout.nodes.filter((n) => skills.find((s) => s.id === n.id)?.branch === br);
    if (!brNodes.length) continue;
    const cx = brNodes[0].x * 100;
    const ys = brNodes.map((n) => n.y * 100);
    const topPct = Math.max(4, Math.min(...ys) - 9);
    const botPct = Math.min(96, Math.max(...ys) + 11);
    const band = el('div', { class: `sk-band${active.branch === br ? ' on' : ''}` });
    band.style.left = `${cx}%`;
    band.style.top = `${topPct}%`;
    band.style.height = `${botPct - topPct}%`;
    treeEl.prepend(band);
  }

  const pts = ch.classPoints;
  const treePanel = panel('sk-tree-panel', `${displayClassName(ch)} skills: ${pts} ${pts === 1 ? 'point' : 'points'}`,
    el('p', { class: 'text-sm muted' }, 'Choose one branch of three. Click a skill to preview, then Learn.'),
    treeEl);

  // Right column: inspector + canvas preview + checklist + Learn button
  const canvas = document.createElement('canvas');
  canvas.className = 'sk-preview';
  canvas.width = 320;
  canvas.height = 148;

  const still = prefersReducedMotion();
  let timer: number | undefined;
  let stopped = false;
  const t0 = performance.now();

  const heroImg = new Image();
  const foeImg = new Image();
  let heroReady = false;
  let foeReady = false;
  heroImg.onload = () => { heroReady = true; if (still) drawFrame(t0); };
  foeImg.onload = () => { foeReady = true; if (still) drawFrame(t0); };
  heroImg.src = portraitUrl(ch.sprite ?? ch.id) ?? '';
  foeImg.src = portraitUrl('thug') ?? '';

  const drawFrame = (now: number) => {
    if (stopped) return;
    const g = canvas.getContext('2d');
    if (!g) return;
    const raw = still ? 1 : ((now - t0) % 2400 - 450) / 650;
    const k = still ? 1 : Math.max(0, Math.min(1, raw));
    const f = previewMotion(active.effect, k);
    g.clearRect(0, 0, canvas.width, canvas.height);

    const tileAt = (tx: number): [number, number] => [62 + tx * 48, 86 + tx * 11];
    for (let tx = 0; tx < 5; tx++) {
      const [cx, cy] = tileAt(tx);
      g.beginPath();
      g.moveTo(cx, cy - 14);
      g.lineTo(cx + 26, cy);
      g.lineTo(cx, cy + 14);
      g.lineTo(cx - 26, cy);
      g.closePath();
      let fill = '#2e231c';
      if (tx === f.from && k > 0.15) {
        if (f.kind === 'mop') fill = '#6a5b2c';
        else if (f.kind === 'channel') fill = '#27577a';
      }
      g.fillStyle = fill;
      g.fill();
      g.strokeStyle = '#7c5120';
      g.lineWidth = 2;
      g.stroke();
    }

    const drawUnit = (img: HTMLImageElement, ready: boolean, tx: number, fallbackCol: string) => {
      const [ux, uy] = tileAt(tx);
      g.fillStyle = 'rgba(0,0,0,0.4)';
      g.beginPath();
      g.ellipse(ux, uy + 2, 16, 6, 0, 0, Math.PI * 2);
      g.fill();
      if (ready) {
        g.imageSmoothingEnabled = false;
        g.drawImage(img, ux - 28, uy - 52, 56, 56);
      } else {
        g.fillStyle = fallbackCol;
        g.beginPath();
        g.arc(ux, uy - 18, 12, 0, Math.PI * 2);
        g.fill();
      }
      return [ux, uy] as [number, number];
    };

    const me = drawUnit(heroImg, heroReady, 0, '#e3a845');
    const foe = f.showEnemy ? drawUnit(foeImg, foeReady, f.enemyX, '#df5643') : me;

    if (f.kind === 'attack' && k > 0.1 && k < 0.95) {
      g.strokeStyle = '#f5c869';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(foe[0], foe[1] - 24, 10 + k * 18, -2.3, 0.5);
      g.stroke();
    }
    if (f.kind === 'throw' && k > 0 && k < 1) {
      const px = me[0] + (foe[0] - me[0]) * k;
      const py = me[1] - 28 + (foe[1] - me[1]) * k - Math.sin(k * Math.PI) * 34;
      g.fillStyle = '#c88a4b';
      g.strokeStyle = '#2a1c0c';
      g.lineWidth = 2;
      g.fillRect(px - 6, py - 6, 12, 12);
      g.strokeRect(px - 6, py - 6, 12, 12);
    }
    if (f.label && k >= 0.65) {
      const [tx, ty] = f.showEnemy ? foe : me;
      g.font = 'bold 18px "Trebuchet MS", sans-serif';
      g.textAlign = 'center';
      g.lineWidth = 4;
      g.strokeStyle = '#140f0c';
      g.strokeText(f.label, tx, ty - 56 - (k - 0.65) * 18);
      g.fillStyle = f.color;
      g.fillText(f.label, tx, ty - 56 - (k - 0.65) * 18);
    }
  };

  drawFrame(t0);
  if (!still) timer = window.setInterval(() => drawFrame(performance.now()), 60);
  const cleanup = () => {
    stopped = true;
    if (timer !== undefined) window.clearInterval(timer);
  };

  const state = skillState(ch, active.id);
  const reqs = skillChecklist(ch, ch.classId, active.id);
  const learnBtn = state === 'learned'
    ? null
    : stamp('Learn', () => opts.onLearn(active.id), { disabled: state !== 'ready' });

  const inspectPanel = el('section', { class: 'window sk-inspect' },
    el('h3', { class: 'sk-title' }, active.name),
    el('p', { class: 'text-sm mb-2' }, describe(active.effect, unit)),
    canvas,
    el('div', { class: 'sk-reqs' },
      ...reqs.map((r) => el('div', { class: `sk-req${r.ok ? ' ok' : ''}` }, `${r.ok ? '✓' : '○'} ${r.text}`))),
    learnBtn);

  const rightCol = el('div', { class: 'sk-right-col' }, inspectPanel, opts.loadoutPanel, ...opts.formPanels);
  return { panels: [treePanel, rightCol], cleanup };
}

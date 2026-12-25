// The Bonds tab of camp: every pair of the crew on the left, the chosen pair on the right.
// A pair that is ready talks by the fire first; nothing is spent until the stamp is pressed.
import { bondPairs, nextRank } from '../core/bonds';
import type { BondAbility, BondPair, BondRank } from '../core/bonds';
import type { Character } from '../core/character';
import type { Run } from '../core/run';
import { balance } from '../data/balance';
import { ABILITIES, talkLines } from '../data/bonds';
import { playSfx } from './audio';
import { bookPages, stamp } from './book';
import { button, el } from './dom';
import { saveNow } from './session';
import { facePicture } from './sheet';

/** The chosen pair, and whether it is talking right now with the ability picked so far. */
export type BondsState = { pair: string; talking: boolean; ability?: BondAbility };

const keyOf = (p: BondPair) => `${p.a}|${p.b}`;
const bonusText = (rank: BondRank) => `Hit +${balance.bonds.bonus[rank].hit}, Avoid +${balance.bonds.bonus[rank].avoid}`;

const steps = (p: BondPair) => el('span', { class: 'bond-steps', title: `${p.bond.points} points` },
  ...Array.from({ length: 5 }, (_, i) => el('i', { class: i < p.steps ? 'on' : '' })));

const rankMark = (rank?: BondRank) => el('b', { class: `bond-rank${rank ? '' : ' none'}`, title: rank ? `Rank ${rank}` : 'No rank yet' }, rank ?? '–');

const standing = (run: Run) => bondPairs(run.roster.filter((c) => !run.fallen.has(c.id)).map((c) => c.id), run.bonds);

/** Whether a pair is ready to talk and the fire of this camp is still free. */
export const wantsToTalk = (run: Run) => !run.satDown && standing(run).some((p) => p.ready);

export function bondsPanel(run: Run, state: BondsState, redraw: () => void): HTMLElement {
  const who = (id: string): Character => run.roster.find((c) => c.id === id)!;
  const pairs = standing(run);
  const cls = 'camp-body tab-bonds';
  if (!pairs.length) return bookPages([el('h2', {}, 'Bonds'), el('p', { class: 'book-note' }, 'It takes two to share a fire.')], [], { cls });

  const p = pairs.find((x) => keyOf(x) === state.pair) ?? pairs[0];
  state.pair = keyOf(p);
  const [a, b] = [who(p.a), who(p.b)];
  const go = (change: () => void) => () => {
    playSfx('click');
    change();
    redraw();
  };
  const sit = go(() => {
    if (!run.sit(p.a, p.b, state.ability).ok) return;
    state.talking = false;
    delete state.ability;
    saveNow();
  });
  const portraits = (big = false) => el('div', { class: `bond-duo${big ? ' big' : ''}` },
    ...[a, b].map((c) => el('figure', {}, facePicture(c, 'bond-face', c.name), el('figcaption', {}, c.name))));

  if (state.talking && p.ready && !run.satDown) {
    const [open, reply, closing] = talkLines(a.trait, b.trait, p.ready);
    const said = (c: Character, text: string) => el('p', { class: 'bond-said' }, el('strong', {}, c.name), text);
    const last = p.ready === 'A';
    const abilities = last ? el('div', { class: 'bond-abilities' },
      el('p', { class: 'book-note' }, 'Choose what they learn. It stays with them for good.'),
      ...(Object.keys(ABILITIES) as BondAbility[]).map((id) => el('button', {
        class: `bond-ability${state.ability === id ? ' on' : ''}`,
        onClick: go(() => { state.ability = id; }),
      }, el('strong', {}, ABILITIES[id].name), el('span', {}, ABILITIES[id].text)))) : null;
    return bookPages([
      el('div', { class: 'bond-page' }, portraits(!last), abilities),
    ], [
      el('h2', {}, 'By the fire', el('small', {}, `Rank ${p.ready}`)),
      said(a, open),
      said(b, reply),
      el('p', { class: 'bond-close' }, closing),
      el('div', { class: 'book-foot' },
        button('Not yet', go(() => { state.talking = false; delete state.ability; })),
        el('p', { class: 'book-note' }, `Side by side: ${bonusText(p.ready)}`),
        stamp('Rank up', sit, { disabled: last && !state.ability })),
    ], { cls: `${cls} bond-talk` });
  }

  const row = (x: BondPair) => {
    const on = keyOf(x) === state.pair;
    return el('button', { class: `bond-row${on ? ' on' : ''}`, onClick: go(() => { state.pair = keyOf(x); }) },
      facePicture(who(x.a), 'book-crew-face', ''),
      facePicture(who(x.b), 'book-crew-face', ''),
      el('span', { class: 'bond-names' }, `${who(x.a).name} + ${who(x.b).name}`),
      rankMark(x.bond.rank),
      x.ready ? el('span', { class: 'bond-ready' }, 'Ready to talk') : steps(x));
  };

  const { rank, ability, points } = p.bond;
  const next = nextRank(p.bond);
  const { turnPoints, fightCap, sitPoints } = balance.bonds;
  const line = (label: string, text: string) => el('p', { class: 'bond-line' }, el('strong', {}, label), text);
  return bookPages([
    el('h2', {}, 'Bonds', el('small', {}, 'one pair per camp')),
    el('div', { class: 'bond-list' }, ...pairs.map(row)),
  ], [
    el('h2', {}, `${a.name} + ${b.name}`, el('small', {}, rank ? `Rank ${rank}` : 'No rank yet')),
    portraits(),
    line('Side by side', rank ? bonusText(rank) : 'Nothing yet'),
    ability ? line(ABILITIES[ability].name, ABILITIES[ability].text) : null,
    next ? line(`Next, Rank ${next}`, `${bonusText(next)}${next === 'A' ? ', and an ability of their own' : ''}`) : null,
    next ? el('div', { class: 'bond-grow' },
      p.ready ? el('span', { class: 'bond-ready' }, 'Ready to talk') : steps(p),
      el('span', { class: 'book-note' }, p.why ?? (p.ready ? 'They have something to say to each other.' : `${balance.bonds.rank[next] - points} more points to Rank ${next}`))) : null,
    next && !p.ready && !p.why
      ? el('p', { class: 'book-note' }, `A turn ended side by side gives ${turnPoints}, up to ${fightCap} a fight. Sitting together gives ${sitPoints}.`) : null,
    el('div', { class: 'book-foot' },
      run.satDown
        ? el('p', { class: 'book-note' }, 'The fire has burned low. Sit together at the next camp.')
        : !next || p.why
          ? el('p', { class: 'book-note' }, next ? 'Let another pair have the fire.' : 'They are as close as can be. Let another pair have the fire.')
          : stamp('Sit together', p.ready ? go(() => { state.talking = true; }) : sit)),
  ], { cls });
}

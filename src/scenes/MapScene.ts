import Phaser from 'phaser';
import { describeTrait } from '../data/traits';
import { displayClassName } from '../core/classes';
import type { Result } from '../core/types';
import { balance } from '../data/balance';
import { ENCOUNTERS } from '../data/encounters';
import { GEAR } from '../data/gear';
import { RELICS } from '../data/relics';
import { THEMES } from '../data/themes';
import { button, el, mount, panel } from './dom';
import { STAT_LABEL } from '../core/growth';
import { levelOf } from '../core/progress';
import { STAT_KEYS } from '../core/types';
import { playMusic, playSfx } from './audio';
import { infirmary, woundBadges } from './infirmary';
import { describeGear, picture } from './sheet';
import { portraitUrl } from './sprites';
import { foeNames, NODE_LABEL, runMapView, wayCard } from './tree';
import { attrLine, className } from './ui';
import { describeHaul, extract, saveNow, session } from './session';

export class MapScene extends Phaser.Scene {
  constructor() {
    super('map');
  }

  create() {
    playMusic('calm');
    const run = session.run;
    const threat = run.threat();
    const root = mount(this, 'screen');
    if (session.levelUps.length) {
      this.levelUpScreen(root);
      return;
    }
    const news = [...run.discovered.map((d) => `${run.roster.find((c) => c.id === d.charId)!.name} discovered ${className(d.classId)}`), ...session.notes];
    root.append(
      el('div', { class: 'sheet menu map-sheet' },
        el('header', { class: 'window hero-bar' },
          el('div', { class: 'hero-title' },
            el('h1', {}, THEMES[run.theme].name),
            el('div', { class: 'hero-meta' },
              el('span', { class: 'pill area' }, `Area ${run.area + 1} / ${run.totalAreas}`),
              run.mode ? el('span', { class: 'pill', title: 'Chosen at the start of the run.' }, run.mode === 'classic' ? 'Classic' : 'Casual') : null,
              el('span', { class: 'pill coins' }, `${run.coins} coins`),
              el('span', {
                class: 'pill area',
                title: 'Party Power follows your classes, gear and relics, and drops with losses. The Journey grows with each area, elite fights, risky choices and the points spent before the run, and never goes down. Higher Threat: more foes, more elites, better rewards.',
              }, `Threat ${threat.total}/${balance.threat.max} ${balance.threat.tiers[threat.tier].name} = Party ${threat.power} + Journey ${threat.journey}`),
              el('span', { class: 'pill', title: 'Earned by this run; kept in full only if you win or get out.' }, describeHaul(run)),
              run.smokeBomb ? el('span', { class: 'pill', title: 'Use it right after a won fight to end the run safely.' }, 'Smoke Bomb') : null,
              run.salts ? el('span', { class: 'pill', title: 'Brings one fallen crew member back at a camp or a shop, injured and Fragile.' }, 'Smelling Salts') : null,
              run.splint ? el('span', { class: 'pill', title: 'Heals one injury at a camp or a shop.' }, 'Splint Kit') : null,
              ...run.relics.map((id) => el('span', { class: 'pill points', title: RELICS[id]?.desc }, RELICS[id]?.name ?? id))))),
        panel('route-panel', null, ...runMapView(run, (i) => this.choose(i))),
        el('div', { class: 'map-body' },
          el('div', { class: 'stack' },
            this.nextStep(),
            infirmary(() => this.scene.restart())),
          el('div', { class: 'stack' },
            this.wayOut(),
            panel('', 'Crew',
              el('div', { class: 'stack' },
                ...run.roster.map((c) =>
                  el('div', { class: `flex flex-wrap items-center justify-between gap-2 text-sm ${run.fallen.has(c.id) ? 'muted line-through' : ''}` },
                    el('span', {}, `${c.name} — Lv ${levelOf(c)} ${displayClassName(c)}`),
                    ...woundBadges(run.injuries[c.id] ?? [], run.fragile.has(c.id), run.rested[c.id]),
                    el('span', { class: 'badge' }, run.fallen.has(c.id) ? 'Fallen' : run.activeIds.includes(c.id) ? 'Active' : 'Bench'))))),
            news.length ? panel('', 'News', ...news.map((line) => el('p', { class: 'note text-sm' }, line))) : null),
        ),
      ),
    );
  }

  /** One window for each member who levelled up in the fight just won. */
  private levelUpScreen(root: HTMLElement) {
    playSfx('win');
    root.append(
      el('div', { class: 'sheet menu items-center' },
        el('div', { class: 'flex flex-wrap justify-center gap-3' },
          ...session.levelUps.map(({ name, before, after }) =>
            panel('w-[220px]', 'LEVEL UP',
              el('strong', {}, name),
              el('p', { class: 'note font-bold mb-2' }, `Lv ${before.level} → ${after.level}`),
              el('dl', { class: 'stats' }, ...STAT_KEYS.flatMap((key) => {
                const up = after.stats[key] > before.stats[key];
                return [el('dt', {}, STAT_LABEL[key]), el('dd', { class: up ? 'note' : '' }, `${after.stats[key]}${up ? ' ▲' : ''}`)];
              }))))),
        button('Continue', () => {
          playSfx('click');
          session.levelUps = [];
          this.scene.restart();
        }, { class: 'primary big' })));
  }

  private choose(index: number) {
    session.run.choose(index);
    saveNow();
    this.scene.restart();
  }

  private shop(): HTMLElement {
    const run = session.run;
    const message = el('p', { class: 'error' });
    const buy = (deal: () => Result) => () => {
      const r = deal();
      if (r.ok) {
        playSfx('coin');
        saveNow();
        this.scene.restart();
      } else {
        message.textContent = r.error;
      }
    };
    const { gear, lesson, salts, splint, smokeBomb } = balance.shop;
    const upgradeables = run.upgradeableGear();
    return panel('', 'Shop',
      el('p', { class: 'muted' }, `You have ${run.coins} coins. Gear goes into the bag; put it on at camp.`),
      el('div', { class: 'stack' },
        ...run.stock.map((id) => button(`${GEAR[id].name}: ${gear} coins`, buy(() => run.buyGear(id)), { title: describeGear(id) })),
        run.smokeBomb ? null : button(`Smoke Bomb: ${smokeBomb} coins`, buy(() => run.buySmokeBomb()), { title: 'Use it right after a won fight to end the run safely.' }),
        run.saltsForSale && !run.salts ? button(`Smelling Salts: ${salts} coins`, buy(() => run.buySalts()), { title: 'Brings one fallen crew member back, injured and Fragile.' }) : null,
        run.splintForSale && !run.splint ? button(`Splint Kit: ${splint} coins`, buy(() => run.buySplint()), { title: 'Heals one injury at a camp or a shop.' }) : null,
        ...run.roster.filter((c) => !run.fallen.has(c.id)).map((c) => button(`Lesson for ${c.name} (+1 class point): ${lesson} coins`, buy(() => run.buyLesson(c.id))))),
      upgradeables.length
        ? el('div', { class: 'stack mt-3 pt-2 border-t border-brass-dark/60' },
            el('strong', { class: 'text-brass-bright text-sm' }, 'Forge — Upgrade Gear (max +2)'),
            ...upgradeables.map((id) => {
              const lvl = run.gearLevels[id] ?? 0;
              const cost = run.upgradeCost(id)!;
              return button(`Upgrade ${GEAR[id].name}${lvl > 0 ? ` +${lvl}` : ''} -> +${lvl + 1} (${cost} coins)`, buy(() => run.upgradeGear(id)), {
                disabled: run.coins < cost,
                title: describeGear(id, lvl + 1),
              });
            }))
        : null,
      message,
      button('Leave shop', () => { run.leaveShop(); saveNow(); this.scene.restart(); }, { class: 'primary' }));
  }

  /** Offer to end the run with everything it earned, when there is a way out here. */
  private wayOut(): HTMLElement | null {
    const run = session.run;
    const way = run.wayOut();
    if (!way) return null;
    const text = {
      exit: 'An unguarded way out of the district.',
      boss: 'With the boss beaten, the road home is open.',
      bomb: 'Use your Smoke Bomb to slip away.',
    }[way];
    const leave = button('Go home', () => {
      if (leave.textContent === 'Go home') {
        leave.textContent = 'Really end the run?';
        return;
      }
      playSfx('turn');
      extract();
      this.scene.restart();
    });
    return panel('', 'Way out',
      el('p', {}, text),
      el('p', { class: 'muted text-sm mb-2' }, `Ends the run and keeps everything: ${describeHaul(run)}.`),
      leave);
  }

  /** What the player can do at the current node. */
  private nextStep(): HTMLElement {
    const run = session.run;
    const status = run.status();
    if (status !== 'ongoing') {
      return panel('', status === 'won' ? 'Run over: victory!' : status === 'extracted' ? 'Run over: safely home' : 'Run over: defeat',
        button('To title', () => this.scene.start('title'), { class: 'primary' }));
    }
    if (run.relicChoices.length > 0) {
      return panel('', 'Boss Victory — Choose 1 Relic',
        el('p', { class: 'muted text-sm mb-2' }, 'Pick one permanent run Relic before continuing into the next area:'),
        el('div', { class: 'stack' },
          ...run.relicChoices.map((id) => {
            const r = RELICS[id];
            return button(`${r.name} — ${r.desc}`, () => {
              playSfx('coin');
              run.pickRelic(id);
              session.notes.push(`Relic gained: ${r.name}`);
              saveNow();
              this.scene.restart();
            }, { class: 'primary' });
          })));
    }
    if (run.options().length) {
      return panel('', 'Choose your way',
        el('div', { class: 'ways' }, ...run.options().map((i) => wayCard(run, i, () => this.choose(i)))));
    }
    const node = run.current();
    if (node.kind === 'shop') return this.shop();
    if (node.kind === 'event') {
      const ev = run.currentEvent();
      const message = el('p', { class: 'error' });
      if (!ev) return panel('', 'Event', el('p', {}, 'The alley is quiet.'));
      return panel('', ev.title,
        el('p', { class: 'mb-2' }, ev.text),
        el('div', { class: 'stack' },
          ...ev.choices.map((c, idx) => button(`${c.label} — ${c.desc}`, () => {
            const res = run.resolveEvent(idx);
            if (res.ok) {
              playSfx('coin');
              if (res.note) session.notes.push(res.note);
              saveNow();
              this.scene.restart();
            } else {
              message.textContent = res.error;
            }
          }, { disabled: !!c.costCoins && run.coins < c.costCoins, class: idx === 0 ? 'primary' : '' }))),
        message);
    }
    if (node.kind === 'treasure') {
      return panel('', NODE_LABEL.treasure,
        el('p', {}, 'A chest nobody is watching.'),
        button('Open it', () => {
          playSfx('coin');
          const loot = run.openTreasure()!;
          session.notes.push(`The chest held ${loot.coins} coins${loot.gear ? ` and a ${GEAR[loot.gear].name}` : ''}.`);
          saveNow();
          this.scene.restart();
        }, { class: 'primary big' }));
    }
    if (node.kind === 'camp') {
      return panel('', 'Camp',
        el('p', {}, 'Set your party, switch class, learn skills.'),
        button('Enter camp', () => this.scene.start('camp'), { class: 'primary big' }));
    }
    if (node.kind === 'recruit') {
      const next = run.peekRecruit();
      const answer = (accept: boolean) => () => {
        playSfx('click');
        run.resolveRecruit(accept);
        saveNow();
        this.scene.restart();
      };
      if (!next) return panel('', 'Recruit', el('p', {}, 'No one else to recruit.'), button('Continue', answer(false), { class: 'primary' }));
      return panel('', `${next.name} wants to join`,
        el('div', { class: 'unit-head' },
          picture(portraitUrl(next.sprite ?? next.id), 'unit-face', next.name),
          el('div', { class: 'unit-title' },
            el('strong', {}, next.name),
            el('span', {}, `Trait: ${describeTrait(next.trait)}`))),
        el('p', { class: 'muted text-sm' }, attrLine(next.attrs)),
        el('div', { class: 'row' }, button('Accept', answer(true), { class: 'primary' }), button('Decline', answer(false))));
    }
    const enc = ENCOUNTERS[node.encounter!];
    const reward = run.rewardAt(run.index);
    const message = el('p', { class: 'error' });
    return panel('', node.kind === 'boss' ? 'Boss fight' : 'Fight',
      el('p', {}, `Enemies (Lv ${run.enemyLevel()}): ${foeNames(run.foes())}`),
      el('p', { class: 'coins' }, `Reward: ${reward.coins} coins${reward.crest ? ', Elite Crest' : ''}${reward.curio ? ', Curio Essence' : ''}`),
      el('p', { class: 'muted' }, `Battlefield ${enc.size}x${enc.size}`),
      button('Start fight', () => {
        const r = run.startCombat();
        if (r.ok) this.scene.start('combat');
        else message.textContent = r.error;
      }, { class: 'primary big' }),
      message);
  }
}

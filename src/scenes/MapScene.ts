import Phaser from 'phaser';
import { describeTrait } from '../data/traits';
import { displayClassName } from '../core/classes';
import type { Result } from '../core/types';
import { balance } from '../data/balance';
import { ENCOUNTERS } from '../data/encounters';
import { COOKING } from '../data/cooking';
import { GEAR } from '../data/gear';
import { RELICS } from '../data/relics';
import { THEMES } from '../data/themes';
import { button, el, mount, panel } from './dom';
import { STAT_LABEL } from '../core/growth';
import { levelOf } from '../core/progress';
import { STAT_KEYS } from '../core/types';
import { playMusic, playSfx } from './audio';
import { infirmary, woundBadges } from './infirmary';
import { iconImg } from './icons';
import { describeGear, gearIconUrl, gearModsText, picture } from './sheet';
import { portraitUrl } from './sprites';
import { CLASS_COLOR, foeNames, NODE_LABEL, runMapView, wayCard } from './tree';
import { attrLine, className } from './ui';
import { BRANCHES, PERSONALS } from '../data/trees';
import type { Character } from '../core/character';
import { describeHaul, extract, saveNow, session } from './session';

/** What sets a recruit's skill tree apart: the personal skill and the three branches. */
const recruitTree = ({ tree }: Character): HTMLElement[] => {
  if (!tree) return [];
  const skill = PERSONALS[tree.personal];
  return [
    el('p', { class: 'text-sm' }, el('strong', {}, `${skill.name}: `), skill.text),
    el('p', { class: 'muted text-sm' }, `Branches: ${tree.branches.map((id) => BRANCHES[id].name).join(', ')}`),
  ];
};

export class MapScene extends Phaser.Scene {
  private shopFilter: 'all' | 'gear' | 'supplies' | 'training' | 'forge' = 'all';
  private showMapOverlay = false;
  private showNewsOverlay = false;

  constructor() {
    super('map');
  }

  create() {
    playMusic('calm');
    const run = session.run;
    const threat = run.threat();
    const options = run.options();
    const status = run.status();
    const node = run.current();
    const isRouteChoice = status === 'ongoing' && run.relicChoices.length === 0 && options.length > 0;
    const isStage = status === 'ongoing' && run.relicChoices.length === 0 && !isRouteChoice && (node.kind === 'camp' || node.kind === 'shop' || node.kind === 'event');
    const stageKind = isStage ? node.kind : isRouteChoice ? 'route' : 'default';

    const root = mount(this, `screen map-screen v2-stage stage-${stageKind}`);
    if (session.levelUps.length) {
      this.levelUpScreen(root);
      return;
    }
    const news = this.formatNews();
    const tierName = balance.threat.tiers[threat.tier].name;
    const tierCls = threat.tier >= 2 ? 'high' : threat.tier >= 1 ? 'mid' : 'low';
    const extras = [
      run.smokeBomb ? el('span', { class: 'pill util', title: 'Use it right after a won fight to end the run safely.' }, iconImg('smoke_flask', 15, ''), 'Smoke Bomb') : null,
      run.salts ? el('span', { class: 'pill util', title: 'Brings one fallen crew member back at a camp or a shop, injured and Fragile.' }, iconImg('bell_salts', 15, ''), 'Smelling Salts') : null,
      run.splint ? el('span', { class: 'pill util', title: 'Heals one injury at a camp or a shop.' }, iconImg('heal', 15, ''), 'Splint Kit') : null,
      ...run.relics.map((id) => el('span', { class: 'pill points', title: RELICS[id]?.desc }, RELICS[id]?.name ?? id)),
    ].filter(Boolean);

    const subtitle = status !== 'ongoing'
      ? 'Run Complete'
      : isStage
        ? (node.kind === 'camp' ? 'Nightfall · Safe Sanctuary' : node.kind === 'shop' ? 'Outpost · Merchant Stall' : 'Random Event · Choice')
        : `Area ${run.area + 1} / ${run.totalAreas}`;

    const mapToggleBtn = isStage
      ? button(this.showMapOverlay ? 'Hide Map' : 'Route Map', () => {
          playSfx('click');
          this.showMapOverlay = !this.showMapOverlay;
          this.showNewsOverlay = false;
          this.scene.restart();
        }, { class: `hud-toggle${this.showMapOverlay ? ' on' : ''}` })
      : null;
    const newsToggleBtn = news.length
      ? button(`News (${news.length})`, () => {
          playSfx('click');
          this.showNewsOverlay = !this.showNewsOverlay;
          this.showMapOverlay = false;
          this.scene.restart();
        }, { class: `hud-toggle${this.showNewsOverlay ? ' on' : ''}` })
      : null;

    const header = el('header', { class: 'v2-hud' },
      el('div', { class: 'v2-hud-left' },
        el('h1', {}, THEMES[run.theme].name),
        el('span', { class: 'v2-hud-sub' }, subtitle),
        run.mode ? el('span', { class: 'meta-tag', title: 'Chosen at the start of the run.' }, run.mode === 'classic' ? 'Classic' : 'Casual') : null,
        el('span', {
          class: `pill threat ${tierCls}`,
          title: `Party Power ${threat.power} + Journey ${threat.journey} = ${threat.total}/${balance.threat.max}.`,
        }, `Threat ${threat.total}/${balance.threat.max} · ${tierName}`)),
      el('div', { class: 'v2-hud-right' },
        el('span', { class: 'pill coins hero-coin' }, `${run.coins} coins`),
        el('span', { class: 'pill haul', title: 'Earned by this run; kept in full only if you win or get out.' }, describeHaul(run)),
        mapToggleBtn,
        newsToggleBtn));

    const extrasBar = extras.length ? el('div', { class: 'v2-extras' }, ...extras) : null;

    const mapDrawer = isStage && this.showMapOverlay
      ? el('div', { class: 'v2-overlay' },
          panel('route-panel v2-map-drawer', null,
            el('div', { class: 'panel-head-row' },
              el('h2', {}, `${THEMES[run.theme].name} — Route Map`),
              button('Close', () => { this.showMapOverlay = false; this.scene.restart(); }, { class: 'corner-btn' })),
            ...runMapView(run, (i) => this.choose(i))))
      : null;

    const newsDrawer = news.length && this.showNewsOverlay
      ? el('div', { class: 'v2-overlay' },
          panel('news-panel v2-news-drawer', null,
            el('div', { class: 'panel-head-row' },
              el('h2', {}, 'Expedition Log'),
              button('Close', () => { this.showNewsOverlay = false; this.scene.restart(); }, { class: 'corner-btn' })),
            el('ul', { class: 'news-list' },
              ...news.map((item) => el('li', { class: `news-item ${item.kind}` }, item.text)))))
      : null;

    const wayOutNode = this.wayOut();

    // V2 Stage screens: Hearth Camp, Sprite Bazaar Shop, Story Tome Event
    if (isStage && node.kind === 'camp') {
      root.append(el('div', { class: 'sheet v2-sheet' }, header, extrasBar, this.campHearth(), mapDrawer, newsDrawer));
      return;
    }
    if (isStage && node.kind === 'shop') {
      root.append(el('div', { class: 'sheet v2-sheet' }, header, extrasBar, this.shopBazaar(), this.spriteTray(), mapDrawer, newsDrawer));
      return;
    }
    if (isStage && node.kind === 'event') {
      root.append(el('div', { class: 'sheet v2-sheet' }, header, extrasBar, this.eventTome(), this.spriteTray(), mapDrawer, newsDrawer));
      return;
    }

    // Route Choice & Fight / Treasure / Recruit / Relic / End screens keep the full route map front & center with the Sprite Party Tray below!
    root.append(
      el('div', { class: 'sheet menu map-sheet v2-sheet' },
        header,
        extrasBar,
        panel('route-panel', null, ...runMapView(run, (i) => this.choose(i))),
        el('div', { class: 'v2-route-main' },
          this.nextStep(),
          infirmary(() => this.scene.restart()),
          wayOutNode),
        this.spriteTray(),
        newsDrawer),
    );
  }

  /** Horizontal sprite-forward party tray shown at the bottom of Route Choice, Shop, and Event. */
  private spriteTray(): HTMLElement {
    const run = session.run;
    const activeCount = run.roster.filter((c) => !run.fallen.has(c.id) && run.activeIds.includes(c.id)).length;
    return el('div', { class: 'sprite-tray' },
      el('div', { class: 'sprite-tray-head' }, `${activeCount}/${run.roster.length} Active`),
      el('div', { class: 'sprite-tray-list' },
        ...run.roster.map((c) => {
          const isFallen = run.fallen.has(c.id);
          const isActive = run.activeIds.includes(c.id);
          const injured = (run.injuries[c.id]?.length ?? 0) > 0;
          const status = isFallen ? 'fallen' : isActive ? 'active' : 'bench';
          const clsColor = CLASS_COLOR[c.classId] ?? '#e3a845';
          const card = el('div', { class: `st-card ${status}` },
            el('div', { class: 'st-pedestal' },
              picture(portraitUrl(c.sprite ?? c.id), 'st-sprite', c.name),
              isFallen ? el('span', { class: 'st-alert', title: 'Fallen — revive with Smelling Salts' }, '!') : null),
            el('div', { class: 'st-info' },
              el('div', { class: 'st-name-row' },
                el('strong', { class: 'st-name' }, c.name),
                !isFallen && c.classPoints > 0 ? el('span', { class: 'st-cp' }, `${c.classPoints} CP`) : null),
              el('span', { class: 'st-sub' }, `Lv ${levelOf(c)} · ${isFallen ? 'Fallen' : displayClassName(c)}`),
              el('div', { class: 'st-bar' },
                el('span', { class: `st-fill ${isFallen ? 'fallen' : injured ? 'warn' : isActive ? 'ok' : 'bench'}` }))));
          card.style.setProperty('--c', clsColor);
          return card;
        })));
  }

  /** V2 Campfire Hearth Diorama: all hero sprites gathered around a warm glowing fire with 4 edge action cards. */
  private campHearth(): HTMLElement {
    const run = session.run;
    const node = run.current();
    const living = run.roster.filter((c) => !run.fallen.has(c.id));
    const cpTotal = living.reduce((n, c) => n + c.classPoints, 0);
    const injuredCount = run.roster.filter((c) => (run.injuries[c.id]?.length ?? 0) > 0).length;
    const fallenCount = run.fallen.size;
    const nextElite = (node.next ?? []).some((i) => run.nodes[i]?.elite);
    const goCamp = () => { playSfx('click'); this.scene.start('camp'); };
    const goCook = () => { playSfx('click'); this.scene.start('camp', { tab: 'Cook' }); };

    const actionCard = (title: string, badge: string, desc: string, tone: string, onClick: () => void, primary = false) =>
      el('button', { class: `hearth-card ${tone}${primary ? ' primary' : ''}`, onClick },
        el('span', { class: `camp-card-badge ${tone}` }, badge),
        el('strong', { class: 'hearth-card-title' }, title),
        el('span', { class: 'hearth-card-desc' }, desc));

    const infEl = infirmary(() => this.scene.restart());

    return el('div', { class: 'hearth-stage' },
      el('div', { class: 'hearth-title' },
        el('h2', {}, 'Gather by the Fire'),
        el('p', {}, nextElite
          ? 'Elite Fight waits at dawn — equip gear, spend class points, or treat wounds.'
          : 'Rest and prepare before heading down the trail.')),
      el('div', { class: 'hearth-layout' },
        el('div', { class: 'hearth-side' },
          actionCard('Party & Bag', `${run.bag.length} item${run.bag.length === 1 ? '' : 's'} in bag`, 'Swap active crew & equip gear', 'brass', goCamp),
          actionCard('Cook', run.meal ? 'Cooked here' : `${run.pantry.length}/${run.pantrySize()} in pantry`, 'Pot, pantry & recipe book', 'herb', goCook),
          infEl
            ? el('div', { class: 'hearth-infirmary' }, infEl)
            : actionCard(
                'Infirmary',
                fallenCount > 0 ? `${fallenCount} fallen${run.salts ? ' · Salts ready' : ''}` : injuredCount > 0 ? `${injuredCount} injured${run.splint ? ' · Splint ready' : ''}` : 'Crew healthy',
                fallenCount > 0 ? 'Need Smelling Salts to revive' : injuredCount > 0 ? 'Need Splint Kit to heal' : 'No treatment needed',
                fallenCount > 0 ? 'tomato' : injuredCount > 0 ? 'ember' : 'herb',
                goCamp,
              )),
        el('div', { class: 'hearth-fire-arena' },
          el('div', { class: 'hearth-glow' }),
          el('div', { class: 'hearth-ring' }),
          el('div', { class: 'hearth-flame' }, '✦'),
          el('div', { class: 'hearth-sprites' },
            ...run.roster.slice(0, 6).map((c, idx) => {
              const isFallen = run.fallen.has(c.id);
              const injured = (run.injuries[c.id]?.length ?? 0) > 0;
              const clsColor = CLASS_COLOR[c.classId] ?? '#e3a845';
              const fig = el('div', { class: `hearth-hero pos-${idx}${isFallen ? ' fallen' : ''}` },
                el('div', { class: 'hearth-shadow' }),
                picture(portraitUrl(c.sprite ?? c.id), 'hearth-sprite', c.name),
                isFallen ? el('span', { class: 'st-alert hearth-alert' }, '!') : null,
                el('div', { class: 'hearth-plate' },
                  el('span', {}, `${c.name} · Lv ${levelOf(c)}`),
                  el('div', { class: 'st-bar' },
                    el('span', { class: `st-fill ${isFallen ? 'fallen' : injured ? 'warn' : 'ok'}` }))));
              fig.style.setProperty('--c', clsColor);
              return fig;
            }))),
        el('div', { class: 'hearth-side' },
          actionCard('Class & Tree', `${cpTotal} class pt${cpTotal === 1 ? '' : 's'} ready`, 'Learn skills & promote classes', cpTotal > 0 ? 'herb' : 'neutral', goCamp),
          actionCard('Enter Camp →', nextElite ? `Elite ahead (+${balance.threat.eliteRisk} Threat)` : 'Safe Zone', 'Manage party, gear & skills', 'brass', goCamp, true))),
      el('div', { class: 'hearth-footer' },
        el('span', { class: 'pill threat low' }, '✦  Campfire · Safe Zone  ✦')));
  }

  /** V2 Sprite Bazaar Shop: Merchant Stall + Spotlight on left, filterable 4-column visual shelf on right. */
  private shopBazaar(): HTMLElement {
    const run = session.run;
    const message = el('p', { class: 'error shop-error' });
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

    type ShopEntry = { cat: 'gear' | 'supplies' | 'training' | 'forge'; name: string; tag: string; desc: string; price: number; icon: Node | null; tip: string; accent: string; onClick: () => void };
    const entries: ShopEntry[] = [
      ...run.stock.map((id) => {
        const g = GEAR[id];
        const url = gearIconUrl(id);
        const fit = g.fits ? ` · ${className(g.fits)} fit` : '';
        return {
          cat: 'gear' as const,
          name: g.name,
          tag: g.slot,
          desc: `${gearModsText(id)}${fit}`,
          price: gear,
          icon: url ? picture(url, 'bz-px', g.name) : null,
          tip: describeGear(id),
          accent: '#e3a845',
          onClick: buy(() => run.buyGear(id)),
        };
      }),
      ...(!run.smokeBomb ? [{
        cat: 'supplies' as const, name: 'Smoke Bomb', tag: 'Escape', desc: 'Safe exit after any won fight.', price: smokeBomb,
        icon: iconImg('smoke_flask', 34, 'Smoke Bomb'), tip: 'Use after a won fight to end the run safely.', accent: '#5ba8e8', onClick: buy(() => run.buySmokeBomb()),
      }] : []),
      {
        cat: 'supplies' as const, name: 'Rock Spice', tag: 'Cooking', desc: `Pantry ingredient, lasts ${COOKING.shelfAreas} areas.`, price: COOKING.spicePrice,
        icon: picture(gearIconUrl('mortar')!, 'bz-px', 'Rock Spice'), tip: 'Adds one Rock Spice to the pantry for the pot.', accent: '#c9783a', onClick: buy(() => run.buySpice()),
      },
      ...(run.saltsForSale && !run.salts ? [{
        cat: 'supplies' as const, name: 'Smelling Salts', tag: 'Revive', desc: 'Revive 1 fallen ally (Fragile).', price: salts,
        icon: iconImg('bell_salts', 34, 'Smelling Salts'), tip: 'Brings one fallen crew member back.', accent: '#df5643', onClick: buy(() => run.buySalts()),
      }] : []),
      ...(run.splintForSale && !run.splint ? [{
        cat: 'supplies' as const, name: 'Splint Kit', tag: 'Heal', desc: 'Heal 1 injury at camp or shop.', price: splint,
        icon: iconImg('heal', 34, 'Splint Kit'), tip: 'Heals one injury.', accent: '#6cc268', onClick: buy(() => run.buySplint()),
      }] : []),
      ...run.roster.filter((c) => !run.fallen.has(c.id)).map((c) => ({
        cat: 'training' as const,
        name: `Lesson · ${c.name}`,
        tag: `${c.classPoints} CP`,
        desc: `+1 ${displayClassName(c)} class point`,
        price: lesson,
        icon: picture(portraitUrl(c.sprite ?? c.id), 'bz-hero', c.name),
        tip: `Give ${c.name} +1 class point.`,
        accent: CLASS_COLOR[c.classId] ?? '#6cc268',
        onClick: buy(() => run.buyLesson(c.id)),
      })),
      ...upgradeables.map((id) => {
        const g = GEAR[id];
        const lvl = run.gearLevels[id] ?? 0;
        const cost = run.upgradeCost(id)!;
        const url = gearIconUrl(id);
        return {
          cat: 'forge' as const,
          name: `${g.name} +${lvl}→+${lvl + 1}`,
          tag: 'Forge',
          desc: gearModsText(id, lvl + 1),
          price: cost,
          icon: url ? picture(url, 'bz-px', g.name) : iconImg('wrench', 34, ''),
          tip: describeGear(id, lvl + 1),
          accent: '#e56a38',
          onClick: buy(() => run.upgradeGear(id)),
        };
      }),
    ];

    const visible = this.shopFilter === 'all' ? entries : entries.filter((e) => e.cat === this.shopFilter);
    const bestPick = entries.find((e) => run.coins >= e.price);

    const filterTabs = (['all', 'gear', 'supplies', 'training', 'forge'] as const)
      .map((cat) => {
        const count = cat === 'all' ? entries.length : entries.filter((e) => e.cat === cat).length;
        if (cat !== 'all' && count === 0) return null;
        const label = `${cat[0].toUpperCase()}${cat.slice(1)} (${count})`;
        return button(label, () => {
          playSfx('click');
          this.shopFilter = cat;
          this.scene.restart();
        }, { class: `bz-tab${this.shopFilter === cat ? ' on' : ''}` });
      })
      .filter((n): n is HTMLElement => !!n);

    return el('div', { class: 'bz-layout' },
      el('aside', { class: 'bz-stall' },
        el('div', { class: 'bz-peddler-stage' },
          el('div', { class: 'bz-lantern' }),
          el('span', { class: 'bz-peddler-glyph' }, '◈'),
          el('span', { class: 'pill coins' }, 'MERCHANT')),
        el('p', { class: 'bz-quote' }, '“Coin buys dry boots, friend. The road keeps everything else.”'),
        bestPick
          ? el('div', { class: 'bz-spotlight' },
              el('span', { class: 'pill threat low' }, `★ Affordable Pick · ${bestPick.price}c`),
              el('strong', {}, bestPick.name),
              el('span', { class: 'shop-desc' }, bestPick.desc))
          : el('div', { class: 'bz-spotlight short' },
              el('span', { class: 'pill threat high' }, 'Low on coins'),
              el('span', { class: 'shop-desc' }, 'Win fights or sell runs to earn more coins.')),
        message,
        button('Leave Outpost →', () => { this.shopFilter = 'all'; run.leaveShop(); saveNow(); this.scene.restart(); }, { class: 'primary big bz-leave' })),
      el('section', { class: 'bz-shelf' },
        el('div', { class: 'bz-tabs' }, ...filterTabs),
        el('div', { class: 'bz-grid' },
          ...visible.map((e) => {
            const ok = run.coins >= e.price;
            const tile = el('button', {
              class: `bz-card${ok ? ' affordable' : ' unaffordable'}`,
              disabled: !ok,
              title: ok ? `${e.tip} — Click to buy for ${e.price} coins.` : `Need ${e.price - run.coins} more coins.`,
              onClick: e.onClick,
            },
              el('div', { class: 'bz-icon' }, e.icon ?? el('span', {}, '•')),
              el('span', { class: 'bz-tag' }, e.tag),
              el('strong', { class: 'bz-name' }, e.name),
              el('span', { class: 'bz-desc' }, e.desc),
              el('span', { class: `bz-buy${ok ? '' : ' short'}` }, ok ? `Buy · ${e.price}c` : `Need ${e.price}c`));
            tile.style.setProperty('--c', e.accent);
            return tile;
          }))));
  }

  /** V2 Event Story Tome: tall diorama plate with leader sprite on the left, story + risk-coded choices on the right. */
  private eventTome(): HTMLElement {
    const run = session.run;
    const ev = run.currentEvent();
    const message = el('p', { class: 'error' });
    if (!ev) return panel('', 'Event', el('p', {}, 'The alley is quiet.'));
    const leader = run.roster.find((c) => !run.fallen.has(c.id)) ?? run.roster[0];
    const hurtCount = run.roster.filter((c) => run.fallen.has(c.id) || (run.injuries[c.id]?.length ?? 0) > 0).length;

    return el('div', { class: 'tome-wrap' },
      el('div', { class: 'tome' },
        el('div', { class: 'tome-plate' },
          el('div', { class: 'tome-glow' }),
          el('span', { class: 'tome-emblem' }, '?'),
          leader ? el('div', { class: 'tome-hero' },
            el('div', { class: 'hearth-shadow' }),
            picture(portraitUrl(leader.sprite ?? leader.id), 'tome-sprite', leader.name)) : null,
          el('span', { class: 'pill event-tag tome-cap' }, ev.title)),
        el('div', { class: 'tome-story' },
          el('span', { class: 'pill event-tag' }, 'Event Encounter · Choice'),
          el('h2', { class: 'tome-title' }, ev.title),
          el('p', { class: 'tome-text' }, ev.text),
          el('div', { class: 'event-choices' },
            ...ev.choices.map((c, idx) => {
              const cantAfford = !!c.costCoins && run.coins < c.costCoins;
              const tone = cantAfford ? 'short' : idx === 0 ? 'safe' : c.costCoins ? 'risky' : 'neutral';
              const tag = c.costCoins ? `${c.costCoins}c` : idx === 0 ? 'Choice' : 'Other';
              return el('button', {
                class: `event-choice ${tone}`,
                disabled: cantAfford,
                onClick: () => {
                  const res = run.resolveEvent(idx);
                  if (res.ok) {
                    playSfx('coin');
                    if (res.note) session.notes.push(res.note);
                    saveNow();
                    this.scene.restart();
                  } else {
                    message.textContent = res.error;
                  }
                },
              },
                el('span', { class: 'event-choice-info' },
                  el('strong', {}, c.label),
                  el('span', { class: 'event-choice-desc' }, c.desc)),
                el('span', { class: `event-choice-badge ${tone}` }, tag));
            })),
          el('div', { class: 'tome-react' },
            leader ? el('span', { class: 'meta-tag' }, `In front: ${leader.name}`) : null,
            hurtCount > 0 ? el('span', { class: 'pill threat high' }, `${hurtCount} crew hurt/fallen`) : null),
          message)));
  }

  private crewPanel(): HTMLElement {
    const run = session.run;
    const activeCount = run.roster.filter((c) => !run.fallen.has(c.id) && run.activeIds.includes(c.id)).length;
    return panel('crew-panel', null,
      el('div', { class: 'panel-head-row' },
        el('h2', {}, 'Crew'),
        el('span', { class: 'meta-tag' }, `${activeCount}/${run.roster.length} Active`)),
      el('div', { class: 'crew-list' },
        ...run.roster.map((c) => {
          const isFallen = run.fallen.has(c.id);
          const isActive = run.activeIds.includes(c.id);
          const status = isFallen ? 'fallen' : isActive ? 'active' : 'bench';
          const statusLabel = isFallen ? 'Fallen' : isActive ? 'Active' : 'Bench';
          const wounds = woundBadges(run.injuries[c.id] ?? [], run.fragile.has(c.id), run.rested[c.id]);
          const row = el('div', { class: `crew-row ${status}` },
            el('div', { class: 'crew-avatar' }, picture(portraitUrl(c.sprite ?? c.id), 'crew-face', c.name)),
            el('div', { class: 'crew-info' },
              el('div', { class: 'crew-name' }, c.name),
              el('div', { class: 'crew-sub' }, `Lv ${levelOf(c)} · ${displayClassName(c)}`),
              wounds.length ? el('div', { class: 'badges' }, ...wounds) : null),
            el('span', { class: `status-pill ${status}` }, statusLabel));
          row.style.setProperty('--c', CLASS_COLOR[c.classId] ?? '#e3a845');
          return row;
        })));
  }

  private formatNews(): { text: string; kind: 'discover' | 'level' | 'note' }[] {
    const run = session.run;
    const byClass = new Map<string, string[]>();
    for (const d of run.discovered) {
      const who = run.roster.find((c) => c.id === d.charId)?.name ?? d.charId;
      const cls = className(d.classId);
      const list = byClass.get(cls) ?? [];
      if (!list.includes(who)) list.push(who);
      byClass.set(cls, list);
    }
    const items: { text: string; kind: 'discover' | 'level' | 'note' }[] = [];
    for (const [cls, names] of byClass) {
      items.push({ text: `${names.join(', ')} discovered ${cls}`, kind: 'discover' });
    }
    const seen = new Set<string>();
    for (const raw of session.notes) {
      if (seen.has(raw)) continue;
      seen.add(raw);
      items.push({ text: raw, kind: raw.includes('Lv ') ? 'level' : 'note' });
    }
    return items;
  }

  private newsPanel(items: { text: string; kind: 'discover' | 'level' | 'note' }[]): HTMLElement {
    return panel('news-panel', 'News',
      el('ul', { class: 'news-list' },
        ...items.map((item) => el('li', { class: `news-item ${item.kind}` }, item.text))));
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
    const message = el('p', { class: 'error shop-error' });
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
    const card = (
      iconNode: Node | null,
      title: string,
      tag: string | null,
      desc: string,
      price: number,
      onClick: () => void,
      extraTip = '',
    ) => {
      const canAfford = run.coins >= price;
      const tip = [extraTip, canAfford ? `Click to buy for ${price} coins.` : `Need ${price - run.coins} more coins.`].filter(Boolean).join(' ');
      return el('button', {
        class: `shop-card${canAfford ? '' : ' unaffordable'}`,
        title: tip,
        disabled: !canAfford,
        onClick,
      },
        el('div', { class: 'shop-ico' }, iconNode ?? el('span', { class: 'shop-ico-fallback' }, '•')),
        el('div', { class: 'shop-info' },
          el('div', { class: 'shop-title-row' },
            el('strong', { class: 'shop-name' }, title),
            tag ? el('span', { class: 'shop-tag' }, tag) : null),
          el('span', { class: 'shop-desc' }, desc)),
        el('div', { class: `shop-price${canAfford ? '' : ' short'}` }, `${price}c`));
    };

    const { gear, lesson, salts, splint, smokeBomb } = balance.shop;
    const upgradeables = run.upgradeableGear();
    const gearCards = run.stock.map((id) => {
      const g = GEAR[id];
      const iconUrl = gearIconUrl(id);
      const fit = g.fits ? ` · ${className(g.fits)} bonus` : '';
      return card(
        iconUrl ? picture(iconUrl, 'shop-px', g.name) : null,
        g.name,
        g.slot,
        `${gearModsText(id)}${fit}`,
        gear,
        buy(() => run.buyGear(id)),
        describeGear(id),
      );
    });
    const supplyCards = [
      run.smokeBomb ? null : card(
        iconImg('smoke_flask', 28, 'Smoke Bomb'),
        'Smoke Bomb',
        'Escape',
        'End a run safely after any won fight.',
        smokeBomb,
        buy(() => run.buySmokeBomb()),
      ),
      run.saltsForSale && !run.salts ? card(
        iconImg('bell_salts', 28, 'Smelling Salts'),
        'Smelling Salts',
        'Revive',
        'Revive 1 fallen ally (injured & Fragile).',
        salts,
        buy(() => run.buySalts()),
      ) : null,
      run.splintForSale && !run.splint ? card(
        iconImg('heal', 28, 'Splint Kit'),
        'Splint Kit',
        'Heal',
        'Heal 1 injury at camp or shop.',
        splint,
        buy(() => run.buySplint()),
      ) : null,
    ].filter((n): n is HTMLElement => !!n);
    const lessonCards = run.roster.filter((c) => !run.fallen.has(c.id)).map((c) =>
      card(
        picture(portraitUrl(c.sprite ?? c.id), 'shop-face', c.name),
        `Lesson · ${c.name}`,
        `${c.classPoints} pt`,
        `+1 ${displayClassName(c)} class point`,
        lesson,
        buy(() => run.buyLesson(c.id)),
      ),
    );
    const forgeCards = upgradeables.map((id) => {
      const g = GEAR[id];
      const lvl = run.gearLevels[id] ?? 0;
      const cost = run.upgradeCost(id)!;
      const iconUrl = gearIconUrl(id);
      return card(
        iconUrl ? picture(iconUrl, 'shop-px', g.name) : iconImg('wrench', 28, ''),
        `${g.name} +${lvl} → +${lvl + 1}`,
        'Forge',
        gearModsText(id, lvl + 1),
        cost,
        buy(() => run.upgradeGear(id)),
        describeGear(id, lvl + 1),
      );
    });

    const group = (label: string, items: HTMLElement[]) => items.length
      ? el('div', { class: 'shop-group' },
          el('div', { class: 'shop-group-label' }, label),
          el('div', { class: 'shop-grid' }, ...items))
      : null;

    return panel('shop-panel', null,
      el('div', { class: 'shop-head' },
        el('div', {},
          el('h2', {}, 'Shop'),
          el('p', { class: 'muted text-sm' }, 'Gear goes into your bag — equip it at camp.')),
        el('span', { class: 'pill coins' }, `${run.coins} coins`)),
      el('div', { class: 'shop-scroll' },
        group('Gear', gearCards),
        group('Supplies', supplyCards),
        group('Training', lessonCards),
        group('Forge · Upgrade Gear (max +2)', forgeCards)),
      el('div', { class: 'shop-footer' },
        message,
        button('Leave shop', () => { run.leaveShop(); saveNow(); this.scene.restart(); }, { class: 'primary' })));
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
      const opts = run.options();
      return panel('ways-panel', null,
        el('div', { class: 'panel-head-row' },
          el('h2', {}, 'Choose your way'),
          el('span', { class: 'meta-tag' }, `${opts.length} open ${opts.length === 1 ? 'path' : 'paths'}`)),
        el('div', { class: 'ways' }, ...opts.map((i) => wayCard(run, i, () => this.choose(i)))));
    }
    const node = run.current();
    if (node.kind === 'shop') return this.shop();
    if (node.kind === 'event') {
      const ev = run.currentEvent();
      const message = el('p', { class: 'error' });
      if (!ev) return panel('', 'Event', el('p', {}, 'The alley is quiet.'));
      return panel('event-panel', null,
        el('div', { class: 'panel-head-row' },
          el('h2', {}, ev.title),
          el('span', { class: 'pill event-tag' }, 'Event · Choice')),
        el('div', { class: 'event-story' },
          el('div', { class: 'event-art' }, '?'),
          el('p', { class: 'event-text' }, ev.text)),
        el('div', { class: 'event-choices' },
          ...ev.choices.map((c, idx) => {
            const cantAfford = !!c.costCoins && run.coins < c.costCoins;
            const tone = cantAfford ? 'short' : idx === 0 ? 'safe' : c.costCoins ? 'risky' : 'neutral';
            const tag = c.costCoins ? `${c.costCoins}c` : idx === 0 ? 'Choice' : 'Other';
            return el('button', {
              class: `event-choice ${tone}`,
              disabled: cantAfford,
              onClick: () => {
                const res = run.resolveEvent(idx);
                if (res.ok) {
                  playSfx('coin');
                  if (res.note) session.notes.push(res.note);
                  saveNow();
                  this.scene.restart();
                } else {
                  message.textContent = res.error;
                }
              },
            },
              el('span', { class: 'event-choice-info' },
                el('strong', {}, c.label),
                el('span', { class: 'event-choice-desc' }, c.desc)),
              el('span', { class: `event-choice-badge ${tone}` }, tag));
          })),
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
      const living = run.roster.filter((c) => !run.fallen.has(c.id));
      const cpTotal = living.reduce((n, c) => n + c.classPoints, 0);
      const injuredCount = run.roster.filter((c) => (run.injuries[c.id]?.length ?? 0) > 0).length;
      const fallenCount = run.fallen.size;
      const nextElite = (node.next ?? []).some((i) => run.nodes[i]?.elite);
      const campCard = (title: string, badgeText: string, desc: string, tone: string) =>
        el('div', { class: `camp-card ${tone}` },
          el('strong', { class: 'camp-card-title' }, title),
          el('span', { class: `camp-card-badge ${tone}` }, badgeText),
          el('span', { class: 'camp-card-desc' }, desc));
      return panel('camp-hub', null,
        el('div', { class: 'panel-head-row' },
          el('h2', {}, 'Camp'),
          el('span', { class: 'pill threat low' }, 'Safe Zone')),
        el('p', { class: 'muted camp-intro' }, 'Rest before heading out. Manage your crew, equip bag gear, and spend class points.'),
        el('div', { class: 'camp-cards' },
          campCard('Party & Bag', `${run.bag.length} item${run.bag.length === 1 ? '' : 's'} in bag`, 'Swap active crew & equip gear', 'brass'),
          campCard('Class & Tree', `${cpTotal} class pt${cpTotal === 1 ? '' : 's'} ready`, 'Learn skills & promote classes', cpTotal > 0 ? 'herb' : 'neutral'),
          campCard(
            'Infirmary',
            fallenCount > 0 ? `${fallenCount} fallen${run.salts ? ' · Salts ready' : ''}` : injuredCount > 0 ? `${injuredCount} injured${run.splint ? ' · Splint ready' : ''}` : 'Crew healthy',
            fallenCount > 0 ? 'Revive fallen ally at camp' : injuredCount > 0 ? 'Treat injuries before fighting' : 'No treatment needed',
            fallenCount > 0 ? 'tomato' : injuredCount > 0 ? 'ember' : 'herb',
          )),
        el('div', { class: 'camp-hub-footer' },
          nextElite
            ? el('span', { class: 'camp-warn' }, `Elite ahead: +${balance.threat.eliteRisk} Threat for good.`)
            : el('span', { class: 'muted text-sm' }, 'Take your time — nothing advances until you leave camp.'),
          button('Enter camp', () => this.scene.start('camp'), { class: 'primary big' })));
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
        ...recruitTree(next),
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

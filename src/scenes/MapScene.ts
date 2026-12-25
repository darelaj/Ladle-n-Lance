import Phaser from 'phaser';
import { introOf } from '../data/recruits';
import { describeTrait } from '../data/traits';
import { displayClassName } from '../core/classes';
import type { Result } from '../core/types';
import { balance } from '../data/balance';
import { ENCOUNTERS } from '../data/encounters';
import { COOKING, INGREDIENTS } from '../data/cooking';
import { GEAR } from '../data/gear';
import { RELICS } from '../data/relics';
import { skyOf } from '../data/sky';
import { THEMES } from '../data/themes';
import { button, el, mount, panel } from './dom';
import type { Child } from './dom';
import { wantsToTalk } from './bondsPanel';
import { bookPages, bookWide, stamp, storyPicture } from './book';
import { endingOf } from '../core/ending';
import { STAT_LABEL } from '../core/growth';
import { runHaul } from '../core/meta';
import { levelOf } from '../core/progress';
import { STAT_KEYS } from '../core/types';
import { playMusic, playSfx } from './audio';
import { infirmary } from './infirmary';
import { campSpots, figureUrl, FIRE_X, homeBackground, runLevels } from './homeArt';
import { illustrationUrl } from './illustrations';
import { ingredientUrl } from './ingredients';
import { iconImg } from './icons';
import { attrBoxes, describeGear, facePicture, gearIconUrl, gearModsText, picture } from './sheet';
import { portraitUrl } from './sprites';
import { CARD_COLOR, CLASS_COLOR, foeNames, NODE_LABEL, placeScene, rewardChips, runMapView, wayCard } from './tree';
import { fightGoal } from './hud';
import { className } from './ui';
import { BRANCHES, PERSONALS } from '../data/trees';
import { UNIVERSAL } from '../data/universal';
import type { Character } from '../core/character';
import { describeHaul, extract, saveNow, session } from './session';

/** What sets a recruit's skill tree apart: the personal skill and the three branches. */
const recruitTree = ({ tree }: Character): HTMLElement[] => {
  if (!tree) return [];
  const skill = PERSONALS[tree.personal];
  return [
    el('div', { class: 'note-box fact' }, el('strong', {}, skill.name), skill.text),
    el('h3', { class: 'cs-sec' }, 'Can learn'),
    el('div', { class: 'branch-cards' }, ...tree.branches.map((id, i) => {
      const { name, nodes } = BRANCHES[id];
      const card = el('div', { class: 'branch-card' }, el('strong', {}, name), ...nodes.map((n) => el('span', { title: UNIVERSAL[n].text }, UNIVERSAL[n].name)));
      card.style.setProperty('--c', CARD_COLOR[i]);
      return card;
    })),
  ];
};

/** The recipe book of a route, fight or result screen: the header on the desk, two pages, then what sits under the book. */
export function mapBook(header: HTMLElement, left: Child[], right: Child[], extras: Child[]): HTMLElement {
  return el('div', { class: 'book-wrap' }, header, bookPages(left, right), ...extras);
}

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
    root.style.setProperty('--sky', skyOf(run.area).veil);
    if (session.levelUps.length) {
      this.levelUpScreen(root);
      return;
    }
    root.classList.add('paper', `theme-${run.theme}`);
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
        ? (node.kind === 'camp' ? 'Nightfall · Safe Sanctuary' : node.kind === 'shop' ? 'Outpost · Merchant Stall' : 'Random Event')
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

    // the book header, shared by the route, event and stop screens
    const bookHead = el('header', { class: 'book-head' },
      el('h1', {}, THEMES[run.theme].name),
      el('span', { class: 'pill' }, subtitle),
      run.mode ? el('span', { class: 'pill', title: 'Chosen at the start of the run.' }, run.mode === 'classic' ? 'Classic' : 'Casual') : null,
      el('span', {
        class: `pill threat ${tierCls}`,
        title: `Party Power ${threat.power} + Journey ${threat.journey} = ${threat.total}/${balance.threat.max}.`,
      }, `Threat ${threat.total}/${balance.threat.max} · ${tierName}`),
      el('span', { class: 'pill hero-coin' }, `${run.coins} coins`),
      el('span', { class: 'pill haul', title: 'Earned by this run; kept in full only if you win or get out.' }, describeHaul(run)),
      mapToggleBtn,
      newsToggleBtn);
    const desk = el('div', { class: 'book-desk' }, ...extras, this.crewTray());

    // Campfire and shop: the picture behind, the book header, the cards or goods, and the drawers
    if (isStage && node.kind === 'camp') {
      root.append(this.backdrop('camp', this.campFigures()),
        el('div', { class: 'book-wrap hall-wrap' }, bookHead, ...this.campHearth(),
          extras.length ? el('div', { class: 'book-desk' }, ...extras) : null, mapDrawer, newsDrawer));
      return;
    }
    if (isStage && node.kind === 'shop') {
      root.append(this.backdrop('shop', []),
        el('div', { class: 'book-wrap hall-wrap' }, bookHead, this.shopBazaar(), desk, mapDrawer, newsDrawer));
      return;
    }
    if (isStage && node.kind === 'event') {
      const page = this.eventPage();
      root.append(mapBook(bookHead, page.art, page.story, [desk, mapDrawer, newsDrawer]));
      return;
    }

    // Route, fight, treasure, recruit, relic and run-over screens: the route on the left page (a recruit's portrait or the chest at their stop), the choice or the fight on the right
    const [routeTree, hint] = runMapView(run, (i) => this.choose(i));
    const art = this.stopArt();
    root.append(mapBook(bookHead,
      art ?? [el('h2', {}, 'Route map'), routeTree],
      [this.nextStep(), wayOutNode, art ? null : el('div', { class: 'book-hint' }, hint)],
      [desk, newsDrawer]));
  }

  /** Left page of a treasure or recruit stop, or of a run that is over: the chest, the recruit's portrait, or the ending's picture. None when the route stays there. */
  private stopArt(): HTMLElement[] | null {
    const run = session.run;
    const ending = endingOf(run);
    if (ending) return [storyPicture(ending)];
    if (run.relicChoices.length > 0 || run.options().length > 0) return null;
    const node = run.current();
    if (node.kind === 'treasure') return [picture(illustrationUrl('smugglers_cache')!, 'event-pic', 'A locked chest')];
    const next = node.kind === 'recruit' ? run.peekRecruit() : null;
    return next
      ? [el('div', { class: 'event-plate' },
          facePicture(next, 'event-sprite', next.name),
          el('div', { class: 'recruit-name' }, el('strong', {}, next.name), `Lv ${levelOf(next)} · ${displayClassName(next)}`),
          attrBoxes(next.attrs))]
      : null;
  }

  /** The crew on the desk under the book: portrait, name, and level, class and state. */
  private crewTray(): HTMLElement {
    const run = session.run;
    return el('div', { class: 'book-crew book-tray' },
      ...run.roster.map((c) => {
        const state = run.fallen.has(c.id) ? 'Fallen' : (run.injuries[c.id]?.length ?? 0) > 0 ? 'Injured' : run.activeIds.includes(c.id) ? 'Active' : 'Bench';
        return el('div', { class: `book-crew-pick ${state.toLowerCase()}` },
          facePicture(c, 'book-crew-face', c.name),
          el('span', {}, el('strong', {}, c.name), el('small', {}, `Lv ${levelOf(c)} · ${displayClassName(c)}`), el('small', {}, state)));
      }));
  }

  /** The picture behind a stop: 480x270 at 3x (4x on a bigger window), centred and cropped, never stretched. `figures` stand in its frame. */
  private backdrop(kind: 'camp' | 'shop', figures: Child[]): HTMLElement {
    const url = illustrationUrl('shop');
    const frame = el('div', { class: `hall-frame ${kind}${kind === 'camp' || url ? ' has-art' : ''}` }, ...figures);
    // the campfire keeps its own light: the night opens around it
    if (kind === 'camp') frame.style.backgroundImage = homeBackground(runLevels(session.run), 'radial-gradient(ellipse 27% 36% at 41.7% 34%, transparent 25%, var(--sky))');
    else if (url) frame.style.backgroundImage = `linear-gradient(var(--sky), var(--sky)), url("${url}")`;
    return el('div', { class: 'hall-backdrop' }, frame);
  }

  /** The crew as small figures round the fire on Cauldra's back; their names are on `campPlates`. */
  private campFigures(): Child[] {
    const run = session.run;
    const crew = run.roster.slice(0, 6);
    return campSpots(crew.length).map(([x, y], i) => {
      const c = crew[i];
      const fig = el('div', { class: `hall-hero${run.fallen.has(c.id) ? ' fallen' : ''}${x * 4.8 > FIRE_X ? ' flip' : ''}` },
        picture(figureUrl(c.sprite ?? c.id), 'hall-sprite', c.name));
      fig.style.left = `${x}%`;
      fig.style.top = `${y}%`;
      fig.style.zIndex = String(Math.round(y));
      return fig;
    });
  }

  /** One name plate per crew member, in a row over the cards. */
  private campPlates(): HTMLElement {
    const run = session.run;
    return el('div', { class: 'hall-crew' }, ...run.roster.slice(0, 6).map((c) => {
      const isFallen = run.fallen.has(c.id);
      const injured = (run.injuries[c.id]?.length ?? 0) > 0;
      const plate = el('div', { class: 'hall-plate' },
        el('strong', {}, c.name),
        el('span', {}, isFallen ? `Lv ${levelOf(c)} · Fallen` : `Lv ${levelOf(c)}`),
        el('span', { class: 'hall-bar' }, el('span', { class: `hall-fill ${isFallen ? 'fallen' : injured ? 'warn' : 'ok'}` })));
      plate.style.setProperty('--c', CLASS_COLOR[c.classId] ?? '#e3a845');
      return plate;
    }));
  }

  /** Campfire: a paper note, the cards that open the camp at their tab, the infirmary when it is open, and Continue as the stamp. */
  private campHearth(): Child[] {
    const run = session.run;
    const node = run.current();
    const active = run.roster.filter((c) => !run.fallen.has(c.id) && run.activeIds.includes(c.id)).length;
    const cpTotal = run.roster.filter((c) => !run.fallen.has(c.id)).reduce((n, c) => n + c.classPoints, 0);
    const bagCount = run.bag().length;
    const nextElite = (node.next ?? []).some((i) => run.nodes[i]?.elite);
    const message = el('p', { class: 'error' });
    const openCamp = (tab: 'Party' | 'Gear' | 'Cook' | 'Class' | 'Bonds') => () => {
      playSfx('click');
      this.scene.start('camp', { tab });
    };
    const card = (title: string, badge: string, desc: string, tone: string, onClick: () => void) =>
      el('button', { class: `hall-card ${tone}`, onClick },
        el('span', { class: 'hall-card-badge' }, badge),
        el('strong', { class: 'hall-card-title' }, title),
        el('span', { class: 'hall-card-desc' }, desc));
    const cont = () => {
      playSfx('click');
      const r = run.leaveCamp();
      if (r.ok) {
        saveNow();
        this.scene.restart();
      } else {
        message.textContent = r.error;
      }
    };
    // the infirmary replaces its card while someone is fallen or injured
    const infEl = infirmary(() => this.scene.restart());

    return [
      el('button', { class: 'hall-note', title: 'Open the Bonds page', onClick: openCamp('Bonds') },
        el('h2', {}, 'Gather by the Fire'),
        wantsToTalk(run) ? el('p', { class: 'hall-talk' }, 'Two of the crew want to talk.') : null,
        el('p', {}, nextElite
          ? 'Elite Fight waits at dawn — equip gear, spend class points, or treat wounds.'
          : 'Rest and prepare before heading down the trail.'),
        run.harvest.length ? el('p', {}, `From the garden: ${run.harvest.map((id) => INGREDIENTS[id].name).join(', ')}.`) : null),
      el('div', { class: 'hall-space' }),
      el('div', { class: 'hall-bottom' },
        this.campPlates(),
        infEl ? el('div', { class: 'hall-infirm' }, infEl) : null,
        el('div', { class: 'hall-cards' },
          card('Party', `${active} / 4 active`, 'Swap the active crew', 'brass', openCamp('Party')),
          card('Gear', `${bagCount} item${bagCount === 1 ? '' : 's'} in bag`, 'Equip gear from the bag', 'brass', openCamp('Gear')),
          card('Cook', run.meal ? 'Cooked here' : `${run.pantry.length}/${run.pantrySize()} in pantry`, 'Pot, pantry & recipe book', 'herb', openCamp('Cook')),
          card('Class & Skills', `${cpTotal} class pt${cpTotal === 1 ? '' : 's'} ready`, 'Learn skills & promote classes', cpTotal > 0 ? 'herb' : 'neutral', openCamp('Class')),
          infEl ? null : card('Infirmary', 'Crew healthy', 'No treatment needed', 'herb', openCamp('Party')),
          el('div', { class: 'hall-leave' }, message, stamp('Continue', cont)))),
    ];
  }

  /** Outpost: the merchant's note, the affordable pick, the infirmary when it is open and Leave Outpost on the left; the goods as paper price tags on the right. */
  private shopBazaar(): HTMLElement {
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
          icon: url ? picture(url, 'shop-px', g.name) : null,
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
        icon: picture(ingredientUrl('rock_spice')!, 'shop-px', 'Rock Spice'), tip: 'Adds one Rock Spice to the pantry for the pot.', accent: '#c9783a', onClick: buy(() => run.buySpice()),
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
        icon: picture(portraitUrl(c.sprite ?? c.id), 'shop-hero', c.name),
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
          icon: url ? picture(url, 'shop-px', g.name) : iconImg('wrench', 34, ''),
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
        }, { class: `shop-filter${this.shopFilter === cat ? ' on' : ''}` });
      })
      .filter((n): n is HTMLElement => !!n);

    const infEl = infirmary(() => this.scene.restart());

    return el('div', { class: 'shop-main' },
      el('aside', { class: 'shop-stall' },
        el('h2', {}, 'Merchant'),
        el('p', { class: 'shop-quote' }, '“Coin buys dry boots, friend. The road keeps everything else.”'),
        bestPick
          ? el('div', { class: 'shop-spot' },
              el('span', { class: 'pill threat low' }, `★ Affordable Pick · ${bestPick.price}c`),
              el('strong', {}, bestPick.name),
              el('span', { class: 'shop-desc' }, bestPick.desc))
          : el('div', { class: 'shop-spot' },
              el('span', { class: 'pill threat high' }, 'Low on coins'),
              el('span', { class: 'shop-desc' }, 'Win fights or sell runs to earn more coins.')),
        infEl ? el('div', { class: 'shop-infirm' }, infEl) : null,
        message,
        stamp('Leave Outpost →', () => { this.shopFilter = 'all'; run.leaveShop(); saveNow(); this.scene.restart(); })),
      el('section', { class: 'shop-shelf' },
        el('div', { class: 'shop-tabs' }, ...filterTabs),
        el('div', { class: 'shop-tags' },
          ...visible.map((e) => {
            const ok = run.coins >= e.price;
            const tag = el('button', {
              class: 'shop-tag',
              disabled: !ok,
              title: ok ? `${e.tip} — Click to buy for ${e.price} coins.` : `Need ${e.price - run.coins} more coins.`,
              onClick: e.onClick,
            },
              el('span', { class: 'shop-tag-icon' }, e.icon ?? el('span', {}, '•')),
              el('span', { class: 'shop-tag-kind' }, e.tag),
              el('strong', { class: 'shop-tag-name' }, e.name),
              el('span', { class: 'shop-tag-desc' }, e.desc),
              el('span', { class: `shop-tag-price${ok ? '' : ' short'}` }, ok ? `Buy · ${e.price}c` : `Need ${e.price}c`));
            tag.style.setProperty('--c', e.accent);
            return tag;
          }))));
  }

  /** Event: the picture on the left page (or a framed plate with the leader), the story and equal choices on the right. */
  private eventPage(): { art: Child[]; story: Child[] } {
    const run = session.run;
    const ev = run.currentEvent();
    if (!ev) return { art: [], story: [panel('', 'Event', el('p', {}, 'The alley is quiet.'))] };
    const message = el('p', { class: 'error' });
    const leader = run.roster.find((c) => !run.fallen.has(c.id)) ?? run.roster[0];
    const hurtCount = run.roster.filter((c) => run.fallen.has(c.id) || (run.injuries[c.id]?.length ?? 0) > 0).length;
    const url = illustrationUrl(ev.id);

    return {
      art: [url
        ? picture(url, 'event-pic', ev.title)
        : el('div', { class: 'event-plate' },
            el('span', { class: 'event-emblem' }, '?'),
            leader ? picture(portraitUrl(leader.sprite ?? leader.id), 'event-sprite', leader.name) : null)],
      story: [
        el('h2', {}, ev.title),
        el('p', { class: 'book-text' }, ev.text),
        el('div', { class: 'event-choices' },
          ...ev.choices.map((c, idx) => {
            const cantAfford = !!c.costCoins && run.coins < c.costCoins;
            return el('button', {
              class: 'event-choice',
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
              c.costCoins ? el('span', { class: 'event-choice-badge' }, `${c.costCoins} coins`) : null);
          })),
        el('div', { class: 'tome-react' },
          leader ? el('span', { class: 'meta-tag' }, `In front: ${leader.name}`) : null,
          hurtCount > 0 ? el('span', { class: 'pill threat high' }, `${hurtCount} crew hurt/fallen`) : null),
        message],
    };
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

  /** Level up: one note card per member over an empty book, with Continue as the stamp. */
  private levelUpScreen(root: HTMLElement) {
    playSfx('win');
    root.classList.add('paper', `theme-${session.run.theme}`);
    root.append(el('div', { class: 'book-wrap' },
      el('header', { class: 'book-head' }, el('h1', {}, 'Level Up')),
      bookWide([
        el('div', { class: 'level-list' },
          ...session.levelUps.map(({ name, before, after }) =>
            el('article', { class: 'note-card' },
              el('strong', {}, name),
              el('p', { class: 'note-lv' }, `Lv ${before.level} → ${after.level}`),
              el('dl', { class: 'note-stats' }, ...STAT_KEYS.flatMap((key) => {
                const up = after.stats[key] > before.stats[key];
                return [el('dt', {}, STAT_LABEL[key]), el('dd', { class: up ? 'up' : '' }, `${after.stats[key]}${up ? ' ▲' : ''}`)];
              }))))),
        stamp('Continue', () => {
          playSfx('click');
          session.levelUps = [];
          this.scene.restart();
        }),
      ], 'level-up')));
  }

  private choose(index: number) {
    session.run.choose(index);
    saveNow();
    this.scene.restart();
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
    return panel('way-out', 'Way out',
      el('p', {}, text),
      el('p', { class: 'muted text-sm mb-2' }, `Ends the run and keeps everything: ${describeHaul(run)}.`),
      leave);
  }

  /** What the player can do at the current node. */
  private nextStep(): HTMLElement {
    const run = session.run;
    const ending = endingOf(run);
    if (ending) {
      return panel('story', ending.title,
        ...ending.lines.map((line) => el('p', { class: 'book-text' }, line)),
        el('p', { class: 'story-haul' }, `Brought home: ${describeHaul(runHaul(run))}`),
        stamp('To title', () => this.scene.start('title')));
    }
    if (run.relicChoices.length > 0) {
      return panel('', 'Boss Victory — Choose 1 Relic',
        el('p', { class: 'muted text-sm mb-2' }, 'Pick one permanent run Relic before continuing into the next area:'),
        el('div', { class: 'event-choices' },
          ...run.relicChoices.map((id) => {
            const r = RELICS[id];
            return el('button', { class: 'event-choice', onClick: () => {
              playSfx('coin');
              run.pickRelic(id);
              session.notes.push(`Relic gained: ${r.name}`);
              saveNow();
              this.scene.restart();
            } },
              el('span', { class: 'event-choice-info' },
                el('strong', {}, r.name),
                el('span', { class: 'event-choice-desc' }, r.desc)));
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
    if (node.kind === 'treasure') {
      return panel('story', NODE_LABEL.treasure,
        el('p', { class: 'book-text' }, 'A chest nobody is watching. The lantern beside it is still lit, so better be quick.'),
        el('p', { class: 'story-haul' }, `Inside: ${run.rewardAt(run.index).coins} coins and a piece of gear.`),
        stamp('Open it', () => {
          playSfx('coin');
          const loot = run.openTreasure()!;
          session.notes.push(`The chest held ${loot.coins} coins${loot.gear ? ` and a ${GEAR[loot.gear].name}` : ''}.`);
          saveNow();
          this.scene.restart();
        }));
    }
    if (node.kind === 'recruit') {
      const next = run.peekRecruit();
      const answer = (accept: boolean) => () => {
        playSfx('click');
        run.resolveRecruit(accept);
        saveNow();
        this.scene.restart();
      };
      if (!next) return panel('', 'Recruit', el('p', {}, 'No one else to recruit.'), stamp('Continue', answer(false)));
      return panel('recruit', `${next.name} wants to join`,
        introOf(next) ? el('p', { class: 'intro-quote' }, introOf(next)!) : null,
        el('div', { class: 'note-box fact' }, el('strong', {}, 'Trait'), describeTrait(next.trait).replace(/^./, (c) => c.toUpperCase())),
        ...recruitTree(next),
        el('div', { class: 'row' }, stamp('Accept', answer(true)), button('Decline', answer(false))));
    }
    const enc = ENCOUNTERS[node.encounter!];
    const message = el('p', { class: 'error' });
    const fact = (label: string, value: string) => el('div', { class: 'cs-attr' }, el('span', { class: 'cs-attr-k' }, label), el('strong', { class: 'cs-attr-v' }, value));
    const crew = run.roster.filter((c) => run.activeIds.includes(c.id) && !run.fallen.has(c.id));
    return panel('fight-panel', node.kind === 'boss' ? 'Boss fight' : 'Fight',
      placeScene(run, run.foes(), crew.map((c) => c.sprite ?? c.id)),
      el('strong', { class: 'way-foes' }, foeNames(run.foes())),
      el('div', { class: 'cs-attrs' },
        fact('Enemy level', String(run.enemyLevel())),
        fact('Goal', fightGoal(enc.goal)),
        fact('Battlefield', `${enc.size}x${enc.size}`)),
      el('h3', { class: 'cs-sec' }, 'Reward'),
      rewardChips(run, run.index),
      stamp('Start fight', () => {
        const r = run.startCombat();
        if (r.ok) this.scene.start('combat');
        else message.textContent = r.error;
      }),
      message);
  }
}

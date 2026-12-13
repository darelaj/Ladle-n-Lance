import Phaser from 'phaser';
import { describeTrait } from '../data/traits';
import { effectiveStats } from '../core/character';
import { spendUniversalPoint } from '../core/universal';
import { unlockProgress } from '../core/classes';
import { formsOfClass } from '../core/forms';
import { respecUniversal, setPermanent, unlockRecipe } from '../core/meta';
import { balance } from '../data/balance';
import { CLASSES } from '../data/classes';
import { button, el, mount, panel } from './dom';
import { playMusic, playSfx } from './audio';
import { recipeRows } from './forms';
import { picture } from './sheet';
import { portraitUrl } from './sprites';
import { universalTreeView } from './tree';
import { className, legacyLine } from './ui';
import { describeHaul, newRun, resetSave, saveNow, session } from './session';

export class TitleScene extends Phaser.Scene {
  private selected = '';
  private message = '';
  private confirmReset = false;
  private root!: HTMLElement;

  constructor() {
    super('title');
  }

  create() {
    playMusic('calm');
    this.root = mount(this, 'screen');
    this.selected = session.meta.roster[0].id;
    this.message = '';
    this.confirmReset = false;
    this.refresh();
  }

  private refresh() {
    const meta = session.meta;
    const act = (fn: () => string | void) => () => {
      playSfx('click');
      this.message = fn() ?? '';
      this.refresh();
    };
    const ch = meta.roster.find((c) => c.id === this.selected)!;
    const s = effectiveStats(ch);
    const progress = Object.entries(ch.classWins).map(([id, n]) => `${className(id)} ${ch.mastered.includes(id) ? 'mastered' : `${n}/${s.masteryWins}`}`);

    const options = meta.roster.flatMap((c) => c.mastered.filter((id) => CLASSES[id]).map((id) => ({ charId: c.id, classId: id })));
    const cur = meta.permanent ? `${meta.roster.find((c) => c.id === meta.permanent!.charId)?.name} as ${className(meta.permanent.classId)}` : 'none';
    const cycle = () => {
      const i = meta.permanent ? options.findIndex((o) => o.charId === meta.permanent!.charId && o.classId === meta.permanent!.classId) : -1;
      const next = options[i + 1];
      const r = next ? setPermanent(meta, next.charId, next.classId) : setPermanent(meta, null, null);
      if (r.ok) saveNow();
    };

    this.root.replaceChildren(
      el('div', { class: 'sheet' },
        el('header', { class: 'window hero-bar' },
          el('div', { class: 'hero-title' },
            el('h1', {}, 'Ladle & Lance'),
            el('div', { class: 'hero-meta' },
              el('span', { class: 'pill' }, `Runs finished: ${meta.runs}`),
              el('span', { class: 'pill' }, describeHaul(meta)),
              meta.bestThreat ? el('span', { class: 'pill points', title: 'Highest Threat at which you won a fight.' }, `Best Threat: ${meta.bestThreat}`) : null,
              el('span', { class: 'pill area' }, `Permanent: ${cur}`))),
          el('div', { class: 'row' },
            session.hasSavedRun && session.run.status() === 'ongoing'
              ? button(`Continue run (Area ${session.run.area + 1}/${session.run.totalAreas})`, () => {
                  playSfx('turn');
                  this.scene.start('map');
                }, { class: 'primary big' })
              : null,
            button(session.hasSavedRun && session.run.status() === 'ongoing' ? 'New run' : 'Start run', () => {
              playSfx('turn');
              newRun();
              this.scene.start('map');
            }, { class: session.hasSavedRun && session.run.status() === 'ongoing' ? '' : 'primary big' }))),
        el('div', { class: 'crew' },
          ...meta.roster.map((c) => el('button', {
            class: `portrait${c.id === this.selected ? ' active' : ''}`,
            onClick: act(() => { this.selected = c.id; }),
          }, picture(portraitUrl(c.sprite ?? c.id), 'face', ''), el('span', {}, c.name), el('span', { class: 'text-xs muted' }, `${c.mastered.length} mastered`)))),
        el('div', { class: 'title-grid' },
          el('div', { class: 'stack' },
            panel('', ch.name,
              el('p', { class: 'mb-1.5' }, `Trait: ${describeTrait(ch.trait)}`),
              el('div', { class: 'badges mb-2' },
                el('span', { class: 'badge' }, `HP ${s.maxHp}`),
                el('span', { class: 'badge' }, `Move ${s.move}`),
                el('span', { class: 'badge' }, `Dmg +${s.damage}`),
                el('span', { class: 'badge' }, `Mastery ${s.masteryWins} wins`)),
              el('p', { class: 'muted text-sm' }, `Progress: ${progress.join(', ') || 'none yet'}`),
              options.length ? button('Change permanent class', act(cycle)) : null),
            panel('', `Recipes of ${ch.name}`,
              ...recipeRows(ch, meta.materials.elite_crest ?? 0, (formId) => act(() => {
                const r = unlockRecipe(meta, ch.id, formId);
                if (r.ok) saveNow();
                return r.ok ? '' : r.error;
              })())),
            panel('', 'Class Unlock Guide',
              el('div', { class: 'stack gap-1.5 text-sm' },
                ...Object.values(CLASSES).filter((c) => c.id !== 'civilian').map((c) => {
                  const prog = unlockProgress(ch, c.id);
                  const mastered = ch.mastered.includes(c.id);
                  const badge = mastered
                    ? el('span', { class: 'badge poison' }, 'Mastered')
                    : prog.unlocked
                      ? el('span', { class: 'badge text-brass-bright border-brass' }, c.innateFor ? 'Innate' : 'Unlocked')
                      : c.innateFor
                        ? el('span', { class: 'badge' }, 'Innate')
                        : el('span', { class: 'badge' }, `${prog.done}/${prog.need}`);
                  return el('div', { class: 'rounded border border-brass-dark/60 bg-[#1a130f] px-2.5 py-1.5' },
                    el('div', { class: 'row spread' },
                      el('strong', { class: 'text-brass-bright' }, `${className(c.id)} -> ${c.evolution?.name ?? formsOfClass(c.id).filter((f) => !f.from.length).map((f) => f.name).join(' or ')}`),
                      badge),
                    el('p', { class: 'muted text-xs mt-0.5' }, `${c.role} · ${c.unlockHint}`),
                    el('p', { class: 'muted text-xs' }, legacyLine(c)));
                }))),
            panel('', 'Save data',
              el('p', { class: 'muted text-sm mb-2' }, 'Mastery progress and universal points are saved locally.'),
              button(this.confirmReset ? 'Really delete save?' : 'Delete save', () => {
                if (!this.confirmReset) {
                  this.confirmReset = true;
                  this.refresh();
                  return;
                }
                resetSave();
                this.scene.restart();
              }, { class: 'danger' })),
            this.message ? el('p', { class: 'error' }, this.message) : null),
          panel('', `Universal points: ${ch.universalPoints}`,
            ...universalTreeView(ch, (nodeId) => act(() => {
              const r = spendUniversalPoint(ch, nodeId);
              if (r.ok) saveNow();
              return r.ok ? '' : r.error;
            })()),
            Object.keys(ch.universal).length
              ? button(`Reset tree (${balance.universal.respec} Renown)`, act(() => {
                  const r = respecUniversal(meta, ch.id, session.hasSavedRun ? session.run : undefined);
                  if (r.ok) saveNow();
                  return r.ok ? '' : r.error;
                }), { title: 'Between runs only. Every point comes back, and what was revealed stays revealed.' })
              : null),
        ),
      ),
    );
  }
}

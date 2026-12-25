import { CLASSES, SKILLS } from '../data/classes';
import { DISHES, EXTRA, INGREDIENTS } from '../data/cooking';
import { EVENTS } from '../data/events';
import { balance } from '../data/balance';
import { GEAR } from '../data/gear';
import { INJURIES } from '../data/injuries';
import { MATERIALS } from '../data/materials';
import { RELICS } from '../data/relics';
import { tidyBonds } from './bonds';
import { newMeta, SAVE_VERSION } from './meta';
import type { Meta } from './meta';
import { progressOf } from './classes';
import { formsOfClass } from './forms';
import { validHome } from './home';
import type { Character } from './character';
import { restoreRun, RUN_SNAPSHOT_VERSION } from './run';
import { ensureTrees } from './treegen';
import type { Run, RunSnapshot } from './run';
import { generateAreaRoute, TOTAL_AREAS } from './routegen';

export const SAVE_KEY = 'ladle-n-lance-save';
export const RUN_SAVE_KEY = 'ladle-n-lance-run';
type Store = Pick<Storage, 'getItem' | 'setItem'> & Partial<Pick<Storage, 'removeItem'>>;

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isCount = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0;
const strings = (x: unknown, ok: (s: string) => boolean): x is string[] => Array.isArray(x) && x.every((s) => typeof s === 'string' && ok(s));
const numbers = (x: unknown, ok: (k: string) => boolean): boolean =>
  isObj(x) && Object.entries(x).every(([k, v]) => ok(k) && isCount(v));

const isMaterial = (id: string) => Object.hasOwn(MATERIALS, id);
const validStock = (x: unknown): boolean => Array.isArray(x) && x.every((s) => isObj(s) && typeof s.id === 'string' && Object.hasOwn(INGREDIENTS, s.id) && isCount(s.left));

function validCharacter(c: unknown): boolean {
  if (!isObj(c)) return false;
  const cls = typeof c.classId === 'string' ? CLASSES[c.classId] : undefined;
  if (typeof c.id !== 'string' || !c.id || typeof c.name !== 'string' || typeof c.trait !== 'string' || !cls) return false;
  if (c.sprite !== undefined && (typeof c.sprite !== 'string' || !c.sprite)) return false;
  if (c.evolvedClass !== undefined && c.evolvedClass !== null && (typeof c.evolvedClass !== 'string' || !CLASSES[c.evolvedClass])) return false;
  if (!isObj(c.attrs) || !['tubuh', 'tenaga', 'kelincahan', 'akal', 'nyali', 'bakat'].every((a) => isCount((c.attrs as Record<string, unknown>)[a]))) return false;
  // nodes this version does not know are skipped where the tree is read
  if (!isObj(c.universal) || !Object.values(c.universal).every(isCount)) return false;
  if (!isObj(c.gear) || !Object.entries(c.gear).every(([slot, id]) => typeof id === 'string' && GEAR[id]?.slot === slot)) return false;
  // what is in it is not checked: `loadout` skips whatever no longer fits, which must not cost the player the save
  if (c.loadout !== undefined && !strings(c.loadout, () => true)) return false;
  // nor are evolved forms: `formChain` skips the unknown ones
  for (const list of [c.forms, c.masteredForms, c.recipes]) if (list !== undefined && !strings(list, () => true)) return false;
  if (c.formWins !== undefined && !numbers(c.formWins, () => true)) return false;
  const known = (id: string) => !!CLASSES[id];
  return (
    isCount(c.universalPoints) && isCount(c.classPoints) &&
    strings(c.discovered, known) && strings(c.mastered, known) &&
    strings(c.learned, (id) => [...cls.skills, ...formsOfClass(cls.id).flatMap((f) => f.skills)].some((s) => s.id === id) || cls.evolution?.skill.id === id) &&
    numbers(c.events, () => true) && numbers(c.skillUses, (k) => !!SKILLS[k]) && numbers(c.classWins, known) &&
    (c.inherited === null || typeof c.inherited === 'string') // `loadout` skips one that does not fit
  );
}

function validMeta(m: unknown): m is Meta {
  if (!isObj(m) || m.version !== SAVE_VERSION || !isCount(m.runs)) return false;
  if (!isCount(m.renown) || !isCount(m.bestThreat) || !numbers(m.materials, isMaterial)) return false;
  // `load` fills in an empty cookbook when the save has none; the other two may be missing
  if (!numbers(m.cookbook, (id) => Object.hasOwn(DISHES, id))) return false;
  if (m.pantry !== undefined && !validStock(m.pantry)) return false;
  if (m.pantryUpgrades !== undefined && !isCount(m.pantryUpgrades)) return false;
  if (m.home !== undefined && !validHome(m.home)) return false;
  if (!Array.isArray(m.roster) || m.roster.length === 0 || !m.roster.every(validCharacter)) return false;
  const ids = (m.roster as { id: string }[]).map((c) => c.id);
  return new Set(ids).size === ids.length;
}

// Characters were renamed after the first release; older saves still use these ids.
const RENAMED: Record<string, string> = { sari: 'sally', bimo: 'bob', dewi: 'daisy', joko: 'jack', rina: 'rita', tono: 'tom', mira: 'mia' };
// Traits are stored in the save too, so the first release's Indonesian ones need translating.
const OLD_TRAITS: Record<string, string> = {
  'takut air': 'afraid of water', rakus: 'glutton', ceroboh: 'careless', pemalas: 'lazy',
  pemberani: 'brave', 'cepat bosan': 'easily bored', teliti: 'meticulous',
};

/** Translates old traits, and moves old characters to their new id and name unless the save already has the new one. */
function renameOld(data: unknown): void {
  if (!isObj(data) || !Array.isArray(data.roster)) return;
  const roster = data.roster.filter(isObj);
  for (const c of roster) {
    const trait = String(c.trait);
    if (Object.hasOwn(OLD_TRAITS, trait)) c.trait = OLD_TRAITS[trait];
    const id = String(c.id);
    const next = Object.hasOwn(RENAMED, id) ? RENAMED[id] : undefined;
    if (!next || roster.some((o) => o.id === next)) continue;
    if (isObj(data.permanent) && data.permanent.charId === id) data.permanent.charId = next;
    c.id = next;
    c.name = next[0].toUpperCase() + next.slice(1);
  }
}

/** Classes that now have several forms: whoever had the old single evolution gets the first form, which took its place. */
function evolveOld(data: unknown): void {
  if (!isObj(data) || !Array.isArray(data.roster)) return;
  for (const c of data.roster.filter(isObj)) {
    const first = formsOfClass(String(c.classId))[0];
    if (!first || c.evolvedClass !== c.classId) continue;
    c.evolvedClass = null;
    c.forms = [first.id];
  }
}

/** Cleans what is kept for classes left behind, after the save has passed: a bad entry must not cost the player the save. */
function tidyProgress(ch: Character): void {
  if (ch.progress === undefined) return;
  const kept = isObj(ch.progress) ? Object.keys(ch.progress).filter((id) => Object.hasOwn(CLASSES, id)) : [];
  ch.progress = Object.fromEntries(kept.map((id) => [id, progressOf(ch, id)]));
}

/** The one class a run could start with before there was a plan moves into it; a broken plan is dropped rather than the save. */
function tidyPlan(data: unknown): void {
  if (!isObj(data)) return;
  const p = data.permanent;
  if (isObj(p) && data.startPlan === undefined) data.startPlan = { classes: { [String(p.charId)]: p.classId }, gear: [], items: [] };
  delete data.permanent;
  const plan = data.startPlan;
  const any = () => true;
  const sound = isObj(plan) && isObj(plan.classes) && strings(Object.values(plan.classes), any) && strings(plan.gear, any) && strings(plan.items, any);
  if (!sound) delete data.startPlan;
  if (!isCount(data.startExtra)) delete data.startExtra;
}

export const serialize = (meta: Meta): string => JSON.stringify(meta);

/** Anything missing, broken, from another version or not making sense gives a fresh game. */
export function load(raw: string | null): Meta {
  if (!raw) return newMeta();
  try {
    const data: unknown = JSON.parse(raw);
    renameOld(data);
    evolveOld(data);
    tidyPlan(data);
    // a mode this version does not know reads as none, so the player picks again
    if (isObj(data) && data.mode !== 'classic' && data.mode !== 'casual') delete data.mode;
    if (isObj(data) && data.introSeen !== true) delete data.introSeen;
    // saves from before these existed
    const full = isObj(data) ? { renown: 0, materials: {}, bestThreat: 0, cookbook: {}, ...data } : data;
    if (!validMeta(full)) return newMeta();
    full.roster.forEach(tidyProgress);
    // saves from before the per-character trees; a broken list is started again rather than losing the save
    if (!strings(full.treePrints, () => true)) full.treePrints = [];
    ensureTrees(full.roster, full.treePrints);
    full.bonds = tidyBonds(full.bonds);
    if (!strings(full.gone, () => true)) full.gone = [];
    return full;
  } catch {
    return newMeta();
  }
}

const browserStore = (): Store | undefined => (typeof localStorage === 'undefined' ? undefined : localStorage);

export function writeSave(meta: Meta, store: Store | undefined = browserStore()): boolean {
  try {
    store?.setItem(SAVE_KEY, serialize(meta));
    return !!store;
  } catch {
    return false;
  }
}

export function readSave(store: Store | undefined = browserStore()): Meta {
  try {
    return load(store?.getItem(SAVE_KEY) ?? null);
  } catch {
    return newMeta();
  }
}

const validMeal = (m: unknown): boolean => isObj(m)
  && typeof m.dishId === 'string' && Object.hasOwn(DISHES, m.dishId)
  && typeof m.quality === 'string' && ['porridge', 'good', 'great'].includes(m.quality)
  && isCount(m.tier) && typeof m.factor === 'number'
  && (m.extra === undefined || (typeof m.extra === 'string' && Object.hasOwn(EXTRA, m.extra)));

function validRunSnapshot(x: unknown, roster: Character[]): x is RunSnapshot {
  if (!isObj(x) || x.version !== RUN_SNAPSHOT_VERSION) return false;
  if (!isCount(x.seed) || !isCount(x.area) || x.area >= TOTAL_AREAS || !isCount(x.index) || !isCount(x.coins)) return false;
  const rosterIds = new Set(roster.map((c) => c.id));
  const inRoster = (id: string) => rosterIds.has(id);
  const validGear = (id: string) => !!GEAR[id];
  const validClass = (id: string) => !!CLASSES[id];
  if (!Array.isArray(x.path) || !x.path.length || !x.path.every(isCount)) return false;
  if (!Array.isArray(x.ways) || !x.ways.every(isCount)) return false;
  if (!strings(x.stock, validGear) || !strings(x.loot, validGear)) return false;
  if (!strings(x.activeIds, inRoster) || x.activeIds.length < 1 || x.activeIds.length > 4) return false;
  if (!strings(x.fallen, inRoster) || !strings(x.lastWinners, inRoster)) return false;
  if (!numbers(x.wins, inRoster)) return false;
  if (!Array.isArray(x.discovered) || !x.discovered.every((d) => isObj(d) && typeof d.charId === 'string' && inRoster(d.charId) && typeof d.classId === 'string' && validClass(d.classId))) return false;
  if (x.relics !== undefined && !strings(x.relics, (id) => !!RELICS[id])) return false;
  if (x.relicChoices !== undefined && !strings(x.relicChoices, (id) => !!RELICS[id])) return false;
  if (x.gearLevels !== undefined && !numbers(x.gearLevels, (id) => !!GEAR[id])) return false;
  if (x.eventId !== undefined && x.eventId !== null && (typeof x.eventId !== 'string' || !EVENTS.some((e) => e.id === x.eventId))) return false;
  if (x.renown !== undefined && !isCount(x.renown)) return false;
  if (x.materials !== undefined && !numbers(x.materials, isMaterial)) return false;
  if (x.smokeBomb !== undefined && typeof x.smokeBomb !== 'boolean') return false;
  for (const flag of [x.salts, x.saltsForSale, x.splint, x.splintForSale, x.medicReady, x.tentReady, x.satDown]) if (flag !== undefined && typeof flag !== 'boolean') return false;
  if (x.revives !== undefined && (!numbers(x.revives, inRoster) || Object.values(x.revives as Record<string, number>).some((n) => n > balance.revive.full.length))) return false;
  if (x.injuries !== undefined && (!isObj(x.injuries) || !Object.entries(x.injuries).every(([id, list]) => inRoster(id) && strings(list, (i) => Object.hasOwn(INJURIES, i))))) return false;
  if (x.fragile !== undefined && !strings(x.fragile, inRoster)) return false;
  if (x.rested !== undefined && !numbers(x.rested, inRoster)) return false;
  if (x.feats !== undefined && (!isObj(x.feats) || !Object.entries(x.feats).every(([id, list]) => inRoster(id) && strings(list, () => true)))) return false;
  for (const n of [x.risk, x.peakThreat]) if (n !== undefined && !isCount(n)) return false;
  // saves from before cooking have none of these; each is checked only when present
  if (x.pantry !== undefined && !validStock(x.pantry)) return false;
  if (x.pantryBase !== undefined && !isCount(x.pantryBase)) return false;
  if (x.meal !== undefined && x.meal !== null && !validMeal(x.meal)) return false;
  if (x.lastDish !== undefined && typeof x.lastDish !== 'string') return false;
  if (x.streak !== undefined && !isCount(x.streak)) return false;
  if (x.home !== undefined && !validHome(x.home)) return false;
  if (x.harvest !== undefined && !strings(x.harvest, (id) => Object.hasOwn(INGREDIENTS, id))) return false;
  // Verify node index and ways fit the generated area route for this seed
  const len = generateAreaRoute(x.area, x.seed).length;
  return x.index < len && x.path.every((i) => (i as number) < len) && x.ways.every((i) => (i as number) < len);
}

export const serializeRun = (snap: RunSnapshot): string => JSON.stringify(snap);

export function loadRun(raw: string | null, roster: Character[]): Run | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    return validRunSnapshot(data, roster) ? restoreRun(roster, data) : null;
  } catch {
    return null;
  }
}

export function clearRunSave(store: Store | undefined = browserStore()): void {
  try {
    store?.removeItem?.(RUN_SAVE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function writeRunSave(run: Run, store: Store | undefined = browserStore()): boolean {
  try {
    const snap = run.snapshot();
    if (!snap) {
      clearRunSave(store);
      return !!store;
    }
    store?.setItem(RUN_SAVE_KEY, serializeRun(snap));
    return !!store;
  } catch {
    return false;
  }
}

export function readRunSave(roster: Character[], store: Store | undefined = browserStore()): Run | null {
  try {
    return loadRun(store?.getItem(RUN_SAVE_KEY) ?? null, roster);
  } catch {
    return null;
  }
}

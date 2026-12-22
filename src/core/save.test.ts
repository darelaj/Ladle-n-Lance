import { describe, expect, test } from 'vitest';
import { newMeta } from './meta';
import { CREW_SPRITES, generateRecruit } from '../data/recruits';
import { fingerprint } from './treegen';
import { load, loadRun, readRunSave, readSave, RUN_SAVE_KEY, serialize, writeRunSave, writeSave } from './save';
import { startRun } from './run';
import { readPlan } from './start';

const fresh = () => JSON.parse(JSON.stringify(newMeta()));
const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe('load', () => {
  test.each([
    ['null', null],
    ['empty', ''],
    ['broken json', '{rusak'],
    ['an array', '[]'],
    ['a string', '"hai"'],
    ['empty object', '{}'],
    ['an older version', JSON.stringify({ ...fresh(), version: 0 })],
    ['a future version', JSON.stringify({ ...fresh(), version: 999 })],
    ['no roster', JSON.stringify({ ...fresh(), roster: [] })],
    ['unknown class', JSON.stringify((() => { const m = fresh(); m.roster[0].classId = 'wizard'; return m; })())],
    ['unknown skill', JSON.stringify((() => { const m = fresh(); m.roster[0].learned = ['nope']; return m; })())],
    ['bad number', JSON.stringify((() => { const m = fresh(); m.roster[0].classPoints = 'x'; return m; })())],
    ['duplicate ids', JSON.stringify((() => { const m = fresh(); m.roster[1].id = m.roster[0].id; return m; })())],
  ])('%s gives a fresh game without throwing', (_n, raw) => {
    const got = load(raw as string | null);
    expect(got.runs).toBe(0);
    expect(got.roster).toHaveLength(3);
  });

  test('a good save round-trips', () => {
    const meta = newMeta();
    meta.roster[0].mastered.push('butcher');
    meta.roster[0].discovered.push('butcher');
    meta.roster[0].universalPoints = 2;
    meta.roster[0].universal = { body: 1 };
    meta.roster[0].classWins = { civilian: 4 };
    meta.roster[1].gear = { tool: 'cleaver' };
    meta.runs = 3;
    expect(load(serialize(meta))).toEqual(meta);
  });

  test('the opening is remembered; a broken value only shows it again', () => {
    expect(newMeta().introSeen).toBeUndefined();
    expect(load(JSON.stringify({ ...fresh(), introSeen: true })).introSeen).toBe(true);
    const broken = load(JSON.stringify({ ...fresh(), runs: 3, introSeen: 'yes' }));
    expect(broken.runs).toBe(3);
    expect(broken.introSeen).toBeUndefined();
  });
});

describe('skill trees', () => {
  /** A save from before trees: the old node levels, no tree and no prints. */
  const oldSave = () => {
    const meta = newMeta(1);
    delete meta.treePrints;
    for (const c of meta.roster) delete c.tree;
    meta.roster[0].universal = { body: 3, force: 1 };
    meta.roster[0].universalPoints = 2;
    return serialize(meta);
  };
  test('an old save gets trees and its spent points back, once', () => {
    const raw = oldSave();
    const once = load(raw);
    expect(once.roster[0]).toMatchObject({ universal: {}, universalPoints: 6 });
    expect(once.treePrints).toContain(fingerprint(once.roster[0].tree!));
    expect(new Set(once.treePrints).size).toBe(once.roster.length);
    expect(load(serialize(once))).toEqual(once);
    expect(load(raw).roster[0].tree).toEqual(once.roster[0].tree);
  });
  test('an unknown id or a broken tree rerolls the tree and keeps the save', () => {
    for (const tree of [{ personal: 'takedown.mend', branches: ['gone', 'guard', 'medic'], hidden: 'h_iron_liver' }, { branches: null }, 'x']) {
      const meta = newMeta(1);
      meta.roster[0].name = 'Kept';
      meta.roster[0].tree = tree as never;
      meta.treePrints = 'broken' as never;
      const got = load(JSON.stringify(meta));
      expect(got.roster[0].name).toBe('Kept');
      expect(got.roster[0].tree!.branches).not.toContain('gone');
      expect(got.treePrints).toContain(fingerprint(got.roster[0].tree!));
    }
  });
});

describe('storage', () => {
  test('write then read', () => {
    const store = memory();
    const meta = newMeta();
    meta.runs = 5;
    expect(writeSave(meta, store)).toBe(true);
    expect(readSave(store).runs).toBe(5);
  });
  test('missing or failing storage never crashes', () => {
    expect(readSave(memory()).runs).toBe(0);
    expect(readSave(memory()).roster).toHaveLength(3);
    const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('full'); } };
    expect(readSave(broken).roster).toHaveLength(3);
    expect(writeSave(newMeta(), broken)).toBe(false);
    expect(readSave(undefined).roster).toHaveLength(3); // no localStorage in node
  });

  test('every new save generates randomized characters with valid sprites and preserves sprite on reload', () => {
    const first = newMeta();
    const names = new Set(Array.from({ length: 12 }, () => newMeta().roster.map((c) => c.name).join(',')));
    expect(names.size).toBeGreaterThan(6);
    for (const c of first.roster) {
      expect(CREW_SPRITES).toContain(c.sprite);
    }
    const reloaded = load(serialize(first));
    expect(reloaded.roster.map((c) => [c.id, c.name, c.sprite])).toEqual(first.roster.map((c) => [c.id, c.name, c.sprite]));
  });

  test('includes android, mech, and big_mech_suit sprites across generated rosters', () => {
    expect(CREW_SPRITES).toContain('android');
    expect(CREW_SPRITES).toContain('mech');
    expect(CREW_SPRITES).toContain('big_mech_suit');

    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const ch = generateRecruit([], 1000 + i);
      if (ch.sprite) seen.add(ch.sprite);
    }
    expect(seen.has('android')).toBe(true);
    expect(seen.has('mech')).toBe(true);
    expect(seen.has('big_mech_suit')).toBe(true);
  });

  test('matches character names to sprite gender and construct type', () => {
    const females = new Set(['sally', 'daisy', 'rita', 'mia', 'pippa', 'clover']);
    const constructs = new Set(['android', 'mech', 'big_mech_suit']);
    const constructNames = new Set(['Unit-7', 'Bolt', 'Aegis', 'Rivet', 'Nova', 'Titan', 'Circuit', 'Cogsworth']);
    const femaleNames = new Set(['Sally', 'Daisy', 'Rita', 'Mia', 'Pippa', 'Clover', 'Mabel', 'Wren', 'Tamsin', 'Nora', 'Poppy', 'Bessie', 'Margo', 'Hazel', 'Freya', 'Della', 'Sylvie', 'Nettie', 'Tilda', 'Beatrice', 'Cora', 'Nell', 'Etta', 'Gretel']);
    for (let i = 0; i < 60; i++) {
      const ch = generateRecruit([], 2000 + i);
      const sp = ch.sprite ?? ch.id;
      if (constructs.has(sp)) expect(constructNames.has(ch.name)).toBe(true);
      else if (females.has(sp)) expect(femaleNames.has(ch.name)).toBe(true);
      else {
        expect(femaleNames.has(ch.name)).toBe(false);
        expect(constructNames.has(ch.name)).toBe(false);
      }
    }
  });
});

describe('saves from before the English names', () => {
  const old = (...pairs: [string, string][]) => {
    const meta = newMeta();
    meta.roster = pairs.map(([id, name], i) => ({ ...structuredClone(meta.roster[i]), id, name }));
    return meta;
  };

  test('get the English names and keep their progress', () => {
    const meta = old(['sari', 'Sari'], ['bimo', 'Bimo'], ['joko', 'Joko']);
    meta.runs = 3;
    meta.roster[1].mastered = ['butcher'];
    const got = load(JSON.stringify({ ...meta, permanent: { charId: 'bimo', classId: 'butcher' } }));
    expect(got.runs).toBe(3);
    expect(got.roster.map((c) => [c.id, c.name])).toEqual([['sally', 'Sally'], ['bob', 'Bob'], ['jack', 'Jack']]);
    expect(got.roster[1].mastered).toEqual(['butcher']);
    expect(got.startPlan?.classes).toEqual({ bob: 'butcher' });
  });

  test('leave an old character alone when the new one is already there', () => {
    const got = load(serialize(old(['joko', 'Joko'], ['jack', 'Jack'])));
    expect(got.roster.map((c) => c.id)).toEqual(['joko', 'jack']);
  });

  test('get English traits, also when the name was already updated', () => {
    const meta = old(['sally', 'Sally'], ['bimo', 'Bimo'], ['dewi', 'Dewi']);
    meta.roster[0].trait = 'takut air';
    meta.roster[1].trait = 'rakus';
    meta.roster[2].trait = 'ceroboh';
    expect(load(serialize(meta)).roster.map((c) => c.trait)).toEqual(['afraid of water', 'glutton', 'careless']);
  });
});

describe('mid-run auto-save', () => {
  const memoryStore = () => {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    };
  };

  test('saves and restores an ongoing run with coins, route, bag, fallen and wins intact', () => {
    const store = memoryStore();
    const meta = newMeta();
    const run = startRun(meta.roster, 42);
    run.coins = 55;
    run.takeGear(meta.roster[0].id, 'frying_pan');
    run.leaveCamp();
    const chosen = run.options()[0];
    run.choose(chosen);
    run.fallen.add(meta.roster[1].id);
    run.wins[meta.roster[0].id] = 2;

    expect(writeSave(meta, store)).toBe(true);
    expect(writeRunSave(run, store)).toBe(true);

    const reloadedMeta = readSave(store);
    const restored = readRunSave(reloadedMeta.roster, store);
    expect(restored).not.toBeNull();
    expect(restored!.seed).toBe(42);
    expect(restored!.area).toBe(run.area);
    expect(restored!.index).toBe(run.index);
    expect(restored!.path).toEqual(run.path);
    expect(restored!.coins).toBe(55);
    expect(restored!.theme).toBe(run.theme);
    expect(restored!.bag()).toEqual(run.bag());
    expect(restored!.fallen.has(meta.roster[1].id)).toBe(true);
    expect(restored!.wins[meta.roster[0].id]).toBe(2);
    expect(reloadedMeta.roster[0].gear.tool).toBe('frying_pan');
  });

  test('corrupt or mismatched run save returns null safely; finished runs clear the save', () => {
    const store = memoryStore();
    const meta = newMeta();
    expect(loadRun('{bad json', meta.roster)).toBeNull();
    expect(loadRun(JSON.stringify({ version: 99, seed: 1 }), meta.roster)).toBeNull();
    expect(loadRun(JSON.stringify({ version: 1, seed: 1, area: 9, index: 0, path: [0], ways: [], coins: 0, stock: [], loot: [], activeIds: ['sally'], fallen: [], wins: {}, lastWinners: [], discovered: [] }), meta.roster)).toBeNull();

    const run = startRun(meta.roster, 7);
    writeRunSave(run, store);
    expect(store.getItem(RUN_SAVE_KEY)).not.toBeNull();
    run.leaveCamp();
    run.choose(run.options()[0]);
    run.startCombat();
    run.combat!.units.filter((u) => u.side === 'party').forEach((u) => (u.hp = 0));
    run.finishCombat('lost');
    writeRunSave(run, store);
    expect(store.getItem(RUN_SAVE_KEY)).toBeNull();
    expect(readRunSave(meta.roster, store)).toBeNull();
  });
});

describe('cookbook and pantry in the save', () => {
  const memoryStore = () => {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    };
  };

  test('cookbook, pantry and pantry upgrades round-trip', () => {
    const store = memoryStore();
    const meta = newMeta();
    meta.cookbook = { salad: 2 };
    meta.pantry = [{ id: 'harbor_fish', left: 2 }];
    meta.pantryUpgrades = 1;
    writeSave(meta, store);
    const back = readSave(store);
    expect(back.cookbook).toEqual({ salad: 2 });
    expect(back.pantry).toEqual([{ id: 'harbor_fish', left: 2 }]);
    expect(back.pantryUpgrades).toBe(1);
  });

  test('a save without the three fields loads with an empty cookbook and keeps its progress', () => {
    const raw = JSON.parse(serialize(newMeta()));
    delete raw.cookbook;
    raw.runs = 3;
    raw.renown = 7;
    const back = load(JSON.stringify(raw));
    expect(back.runs).toBe(3);
    expect(back.renown).toBe(7);
    expect(back.cookbook).toEqual({});
    expect(back.pantry).toBeUndefined();
    expect(back.pantryUpgrades).toBeUndefined();
  });

  test('buildings round-trip; a save without them loads; broken levels are rejected', () => {
    const store = memoryStore();
    const meta = newMeta();
    meta.home = { tent: 1, garden: 2, stove: 0 };
    writeSave(meta, store);
    expect(readSave(store).home).toEqual({ tent: 1, garden: 2, stove: 0 });
    const raw = JSON.parse(serialize(newMeta()));
    raw.runs = 3;
    expect(load(JSON.stringify(raw)).runs).toBe(3);
    for (const home of [{ tent: 3, garden: 0, stove: 0 }, { tent: 0.5, garden: 0, stove: 0 }, { tent: 0, garden: 0 }, 'x']) {
      expect(load(JSON.stringify({ ...raw, home })).runs).toBe(0);
    }
  });

  test('a pantry with an unknown ingredient, or a cookbook with an unknown dish, is rejected', () => {
    const raw = JSON.parse(serialize(newMeta()));
    raw.runs = 3; // a rejected save falls back to a fresh game, which has no runs
    expect(load(JSON.stringify({ ...raw, pantry: [{ id: 'nope', left: 1 }] })).runs).toBe(0);
    expect(load(JSON.stringify({ ...raw, cookbook: { nope: 1 } })).runs).toBe(0);
  });
});

describe('cooking in the save', () => {
  const memoryStore = () => {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    };
  };

  test('a run save naming an unknown ingredient or dish does not load', () => {
    const meta = newMeta();
    const snap = JSON.parse(JSON.stringify(startRun(meta.roster, 7).snapshot()));
    expect(loadRun(JSON.stringify({ ...snap, pantry: [{ id: 'nope', left: 1 }] }), meta.roster)).toBeNull();
    expect(loadRun(JSON.stringify({ ...snap, meal: { dishId: 'nope', quality: 'good', tier: 0, factor: 1 } }), meta.roster)).toBeNull();
    expect(loadRun(JSON.stringify(snap), meta.roster)).not.toBeNull();
  });

  test('a save from before cooking loads with an empty pantry and no meal', () => {
    const meta = newMeta();
    const snap = JSON.parse(JSON.stringify(startRun(meta.roster, 7).snapshot()));
    for (const key of ['pantry', 'pantryBase', 'meal', 'lastDish', 'streak']) delete snap[key];
    const restored = loadRun(JSON.stringify(snap), meta.roster);
    expect(restored).not.toBeNull();
    expect(restored!.pantry).toEqual([]);
    expect(restored!.meal).toBeNull();
    expect(restored!.pantrySize()).toBe(8);
  });

  test('a meal cooked at camp is the same after a reload, failed pots included', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const store = memoryStore();
      const meta = newMeta();
      const run = startRun(meta.roster, seed);
      run.pantry = [{ id: 'wild_greens', left: 2 }, { id: 'rock_spice', left: 2 }];
      expect(run.cook(meta.roster[0].id, [0, 1], {}).ok).toBe(true);
      expect(writeRunSave(run, store)).toBe(true);
      const restored = readRunSave(meta.roster, store);
      expect(restored).not.toBeNull();
      expect(restored!.meal).toEqual(run.meal);
      expect(restored!.pantry).toEqual([]);
    }
  });
});

describe('classic and casual in the save', () => {
  test('a save without a mode loads with none; a known mode is kept; an unknown one is read as none', () => {
    expect(load(serialize(newMeta())).mode).toBeUndefined();
    expect(load(JSON.stringify({ ...fresh(), mode: 'casual' })).mode).toBe('casual');
    expect(load(JSON.stringify({ ...fresh(), mode: 'x' })).mode).toBeUndefined();
    expect(load(JSON.stringify({ ...fresh(), mode: 'x' })).roster).toHaveLength(newMeta().roster.length);
  });
  test('a start plan that names a character who is gone is kept, and reads without them', () => {
    const meta = { ...fresh(), startPlan: { classes: { ghost: 'butcher' }, gear: [], items: [] } };
    const loaded = load(JSON.stringify(meta));
    expect(loaded.roster).toHaveLength(newMeta().roster.length);
    expect(readPlan(loaded).classes).toEqual({});
  });
});

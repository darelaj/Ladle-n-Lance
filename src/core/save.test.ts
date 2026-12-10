import { describe, expect, test } from 'vitest';
import { newMeta } from './meta';
import { load, readSave, serialize, writeSave } from './save';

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
    ['permanent without mastery', JSON.stringify((() => { const m = fresh(); m.permanent = { charId: 'sally', classId: 'butcher' }; return m; })())],
  ])('%s gives a fresh game without throwing', (_n, raw) => {
    expect(load(raw as string | null)).toEqual(newMeta());
  });

  test('a good save round-trips', () => {
    const meta = newMeta();
    meta.roster[0].mastered.push('butcher');
    meta.roster[0].discovered.push('butcher');
    meta.roster[0].universalPoints = 2;
    meta.roster[0].universal = { body: 1 };
    meta.roster[0].classWins = { civilian: 4 };
    meta.roster[1].gear = { tool: 'cleaver' };
    meta.permanent = { charId: 'sally', classId: 'butcher' };
    meta.runs = 3;
    expect(load(serialize(meta))).toEqual(meta);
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
    expect(readSave(memory())).toEqual(newMeta());
    const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('full'); } };
    expect(readSave(broken)).toEqual(newMeta());
    expect(writeSave(newMeta(), broken)).toBe(false);
    expect(readSave(undefined)).toEqual(newMeta()); // no localStorage in node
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
    meta.roster[1].mastered = ['civilian'];
    meta.permanent = { charId: 'bimo', classId: 'civilian' };
    const got = load(serialize(meta));
    expect(got.runs).toBe(3);
    expect(got.roster.map((c) => [c.id, c.name])).toEqual([['sally', 'Sally'], ['bob', 'Bob'], ['jack', 'Jack']]);
    expect(got.roster[1].mastered).toEqual(['civilian']);
    expect(got.permanent).toEqual({ charId: 'bob', classId: 'civilian' });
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

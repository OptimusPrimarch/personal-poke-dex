// Run with:  node --test tests/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { NAMES, WILD } = require('../data.js');
const { ITEMS, AREAS } = require('../rules.js');
const L = require('../logic.js');

const dex = name => NAMES.indexOf(name) + 1;
const area = id => AREAS.find(a => a.id === id);
const withAll = (...ids) => new Set(ids.flatMap(id => [...L.withPrerequisites(id)]));
const openNow = (id, version, have) => L.lookout(area(id), version, have).filter(e => !e.best.missing.length).map(e => NAMES[e.dex - 1]);

test('every map is used once, apart from the S.S. Anne dock', () => {
  const used = AREAS.flatMap(a => Object.keys(a.maps));
  assert.equal(new Set(used).size, used.length);
  assert.deepEqual(Object.keys(WILD).filter(m => !used.includes(m)), ['SSANNE_EXTERIOR']);
  used.forEach(m => assert.ok(WILD[m], m));
});

test('every requirement names a real item, and area ids are unique', () => {
  const needs = AREAS.flatMap(a => ['fire', 'leaf'].flatMap(v => L.sources(a, v).flatMap(s => s.needs)));
  [...needs, ...Object.values(ITEMS).flatMap(i => i.implies)].forEach(id => assert.ok(ITEMS[id], id));
  assert.equal(new Set(AREAS.map(a => a.id)).size, AREAS.length);
});

test('a new game opens only the first few areas', () => {
  const open = L.nextAreas('leaf', new Set(), new Set()).map(x => x.area.id).sort();
  assert.deepEqual(open, ['pallet', 'r1', 'r22']);
});

test('versions differ on Route 5', () => {
  const have = withAll('ticket');
  assert.ok(openNow('r5', 'leaf', have).includes('Bellsprout'));
  assert.ok(!openNow('r5', 'leaf', have).includes('Oddish'));
  assert.ok(openNow('r5', 'fire', have).includes('Oddish'));
});

test('an HM is no use without its badge', () => {
  const have = withAll('surf');
  assert.deepEqual(L.missing(['surf'], have), ['soul']);
  assert.ok(!openNow('viridian', 'leaf', have).length);
  have.add('soul');
  assert.ok(openNow('viridian', 'leaf', have).length);
});

test('rods unlock fishing one at a time', () => {
  const have = withAll('old');
  assert.deepEqual(openNow('vermilion', 'leaf', have), ['Farfetch’d', 'Magikarp']);
  have.add('super');
  assert.ok(openNow('vermilion', 'leaf', have).includes('Shellder') || openNow('vermilion', 'leaf', have).includes('Krabby'));
});

test('Route 12 has fishing before the Poké Flute and grass after', () => {
  const have = withAll('cut', 'cascade', 'old');
  assert.deepEqual(openNow('r12', 'leaf', have), ['Magikarp']);
  withAll('flute').forEach(i => have.add(i));
  assert.ok(openNow('r12', 'leaf', have).includes('Snorlax'));
  assert.ok(openNow('r12', 'leaf', have).includes('Bellsprout'));
});

test('Pokémon Tower needs the Silph Scope', () => {
  const have = withAll('rainbow');
  assert.ok(!openNow('tower', 'leaf', have).length);
  have.add('scope');
  assert.ok(openNow('tower', 'leaf', have).includes('Gastly'));
});

test('ticking a late item fills in what came before', () => {
  const have = withAll('champion');
  ['boulder', 'earth', 'flute', 'surf', 'strength', 'ticket', 'parcel'].forEach(i => assert.ok(have.has(i), i));
  ['natdex', 'super', 'bike'].forEach(i => assert.ok(!have.has(i), i));
});

test('evolutions past 151 wait for the National Dex', () => {
  const caught = new Set([dex('Golbat'), dex('Pidgey')]);
  assert.deepEqual(L.evolvable(new Set(), caught).map(e => e.dex), [dex('Pidgeotto')]);
  assert.ok(L.evolvable(withAll('natdex'), caught).some(e => e.dex === dex('Crobat')));
});

test('version exclusives point to a trade', () => {
  assert.equal(L.waysToGet(dex('Ekans'), 'leaf', new Set())[0].kind, 'trade');
  assert.equal(L.waysToGet(dex('Sandshrew'), 'fire', new Set())[0].kind, 'trade');
  assert.notEqual(L.waysToGet(dex('Pidgey'), 'leaf', new Set())[0].kind, 'trade');
});

test('both games together cover the Kanto dex except Mew', () => {
  const all = L.trackable();
  const gaps = NAMES.slice(0, 151).filter((_, i) => !all.includes(i + 1));
  assert.deepEqual(gaps, ['Mew']);
});

const at = (name, multiplier) => L.foe(dex(name)).taken.filter(t => t.multiplier === multiplier).map(t => t.type).sort();

test('type matchups follow the Generation 3 chart', () => {
  assert.equal(L.TYPES.length, 17);
  assert.equal(L.effect('Ghost', ['Steel']), 0.5);
  assert.equal(L.effect('Dark', ['Steel']), 0.5);
  assert.equal(L.effect('Ghost', ['Psychic']), 2);
  assert.equal(L.effect('Ice', ['Fire']), 0.5);
  assert.deepEqual(L.foe(dex('Clefairy')).types, ['Normal']);
  assert.deepEqual(L.foe(dex('Magnemite')).types, ['Electric', 'Steel']);
});

test('two types multiply together', () => {
  assert.deepEqual(at('Charizard', 4), ['Rock']);
  assert.deepEqual(at('Charizard', 0), ['Ground']);
  assert.deepEqual(at('Dragonite', 4), ['Ice']);
  assert.deepEqual(at('Gyarados', 4), ['Electric']);
  assert.deepEqual(L.foe(dex('Bulbasaur')).threatens, ['Water', 'Grass', 'Ground', 'Rock']);
});

test('abilities change matchups when they are certain, and are flagged when not', () => {
  assert.ok(at('Gengar', 0).includes('Ground'));
  assert.ok(at('Koffing', 0).includes('Ground'));
  assert.equal(L.foe(dex('Lapras')).maybe, 'Water Absorb');
  assert.equal(L.foe(dex('Vaporeon')).ability, 'Water Absorb');
});

test('Pokémon search forgives punctuation and puts name starts first', () => {
  const found = text => L.findPokemon(text).map(d => NAMES[d - 1]);
  assert.deepEqual(found('mr mime'), ['Mr. Mime']);
  assert.deepEqual(found('farfetchd'), ['Farfetch’d']);
  assert.deepEqual(found('nidoran f'), ['Nidoran♀']);
  assert.deepEqual(found('mew'), ['Mewtwo', 'Mew']);
  assert.deepEqual(found('?'), []);
});

test('HM learners match the games, and only caught Pokémon are listed', () => {
  assert.deepEqual(L.HMS, ['cut', 'fly', 'surf', 'strength', 'flash', 'smash', 'waterfall']);
  L.HMS.forEach(hm => assert.equal(ITEMS[hm].group, 'hm'));
  const caught = new Set(['Charmander', 'Charizard', 'Lapras', 'Magikarp', 'Mew'].map(dex));
  const learners = hm => L.hmLearners(hm, caught).map(e => NAMES[e.dex - 1]);
  assert.deepEqual(learners('fly'), ['Charizard', 'Mew']);
  assert.deepEqual(learners('surf'), ['Lapras', 'Mew']);
  assert.deepEqual(learners('cut'), ['Charmander', 'Charizard', 'Mew']);
  assert.deepEqual(L.hmLearners('surf', caught)[0].also, ['strength', 'smash', 'waterfall']);
  assert.deepEqual(L.hmLearners('surf', new Set()), []);
});

// The rules engine. No page code in here, so tests can run it on its own.
// `have` is a Set of ITEMS ids, `caught` a Set of dex numbers,
// and `version` is 'fire' or 'leaf'.
(function (root) {
  const node = typeof module !== 'undefined';
  const { NAMES, EVOLUTIONS, WILD, TYPES, MATCHUPS, SPECIES_TYPES, TYPE_ABILITIES, HM_LEARNERS } = node ? require('./data.js') : DATA;
  const { ITEMS, METHODS, AREAS, BREEDING } = node ? require('./rules.js') : RULES;

  /** Which of `needs` are still missing. An HM also needs its badge. */
  function missing(needs, have) {
    const out = new Set();
    for (const id of needs) {
      if (!have.has(id)) out.add(id);
      const badge = ITEMS[id].badge;
      if (badge && !have.has(badge)) out.add(badge);
    }
    return [...out];
  }

  /** The item plus everything you must already have had to get it. */
  function withPrerequisites(id, seen = new Set()) {
    if (seen.has(id)) return seen;
    seen.add(id);
    ITEMS[id].implies.forEach(next => withPrerequisites(next, seen));
    return seen;
  }

  /** Every way to get a Pokémon in this area, before looking at progress. */
  const sourceCache = {};
  function sources(area, version) {
    const key = area.id + version;
    if (sourceCache[key]) return sourceCache[key];
    const rateColumn = version === 'fire' ? 2 : 3;
    const list = [];
    for (const [map, spec] of Object.entries(area.maps)) {
      const [floor, floorNeeds] = Array.isArray(spec) ? spec : [spec, []];
      for (const row of WILD[map]) {
        if (!row[rateColumn]) continue;
        const method = row[1];
        list.push({
          dex: row[0], method, how: METHODS[method].name, floor, rate: row[rateColumn], levels: [row[4], row[5]],
          needs: [...area.needs, ...floorNeeds, ...METHODS[method].needs, ...((area.methods || {})[method] || [])],
        });
      }
    }
    for (const s of area.special || []) {
      if (s.only && s.only !== version) continue;
      list.push({ dex: s.dex, method: 'special', how: s.how, note: s.note, needs: [...area.needs, ...(s.needs || [])] });
    }
    return (sourceCache[key] = list);
  }

  /** Best option first: open now, then one-off (always there), then highest rate. */
  function rank(a, b) {
    return a.missing.length - b.missing.length || (b.rate || 101) - (a.rate || 101);
  }

  /** One entry per species in the area: { dex, best, others }. */
  function lookout(area, version, have) {
    const bySpecies = new Map();
    for (const s of sources(area, version)) {
      if (!bySpecies.has(s.dex)) bySpecies.set(s.dex, []);
      bySpecies.get(s.dex).push({ ...s, missing: missing(s.needs, have) });
    }
    return [...bySpecies].map(([dex, options]) => {
      options.sort(rank);
      return { dex, best: options[0], others: options.slice(1) };
    }).sort((a, b) => rank(a.best, b.best) || a.dex - b.dex);
  }

  /** Areas you can enter, most new catches first. */
  function nextAreas(version, have, caught) {
    return AREAS.filter(a => !missing(a.needs, have).length).map(area => ({
      area,
      targets: lookout(area, version, have).filter(e => !e.best.missing.length && !caught.has(e.dex)),
    })).filter(x => x.targets.length).sort((a, b) => b.targets.length - a.targets.length);
  }

  const evolutionNeeds = to => (to > 151 ? ['natdex'] : []);

  /** Uncaught species you could get by evolving something you have caught. */
  function evolvable(have, caught) {
    return EVOLUTIONS.filter(([from, to]) => caught.has(from) && !caught.has(to) && !missing(evolutionNeeds(to), have).length)
      .map(([from, to, how]) => ({ from, dex: to, how }));
  }

  /** All species this version can get without trading for it, by any route. */
  const obtainableCache = {};
  function obtainable(version) {
    if (obtainableCache[version]) return obtainableCache[version];
    const set = new Set();
    AREAS.forEach(a => sources(a, version).forEach(s => set.add(s.dex)));
    const links = [...EVOLUTIONS, ...BREEDING];
    for (let size = -1; size !== set.size;) {
      size = set.size;
      links.forEach(([from, to]) => { if (set.has(from)) set.add(to); });
    }
    return (obtainableCache[version] = set);
  }

  /** Map of dex number to the areas it appears in. Build once, then look up many. */
  function areaIndex(version, have) {
    const index = new Map();
    for (const area of AREAS) {
      for (const { dex, best } of lookout(area, version, have)) {
        if (!index.has(dex)) index.set(dex, []);
        index.get(dex).push({ kind: 'area', area, ...best });
      }
    }
    return index;
  }

  /** Every way to get one species, best first, for the Pokédex detail view. */
  function waysToGet(dex, version, have, index = areaIndex(version, have)) {
    const ways = [...(index.get(dex) || [])];
    ways.sort(rank);
    for (const [from, to, how] of EVOLUTIONS) {
      if (to === dex) ways.push({ kind: 'evolve', from, how, missing: missing(evolutionNeeds(to), have) });
    }
    for (const [from, to] of BREEDING) {
      if (to === dex) ways.push({ kind: 'breed', from, missing: missing(['rainbowpass'], have) });
    }
    const other = version === 'fire' ? 'leaf' : 'fire';
    if (!obtainable(version).has(dex) && obtainable(other).has(dex)) ways.unshift({ kind: 'trade', other, missing: [] });
    return ways;
  }

  /** Species in either game, in dex order. */
  function trackable() {
    const set = new Set([...obtainable('fire'), ...obtainable('leaf')]);
    return [...set].sort((a, b) => a - b);
  }

  // ---------- Type matchups ----------

  /** Damage multiplier for a move of one type against a Pokémon with these types. */
  const effect = (attack, defenders) => defenders.reduce((m, d) => m * (MATCHUPS[attack][d] ?? 1), 1);

  /** The multiplier once the defender's ability is counted. */
  function withAbility(ability, attack, multiplier) {
    const immune = { 'Levitate': 'Ground', 'Flash Fire': 'Fire', 'Water Absorb': 'Water', 'Volt Absorb': 'Electric' };
    if (immune[ability] === attack) return 0;
    if (ability === 'Thick Fat' && ['Fire', 'Ice'].includes(attack)) return multiplier / 2;
    if (ability === 'Wonder Guard' && multiplier < 2) return 0;
    return multiplier;
  }

  /**
   * How every move type does against one Pokémon. An ability it always has is
   * already counted; one it only might have is returned as `maybe`.
   */
  function foe(dex) {
    const types = SPECIES_TYPES[dex - 1].map(i => TYPES[i]);
    const [ability, always] = TYPE_ABILITIES[dex] || [];
    const taken = TYPES.map(type => {
      const multiplier = effect(type, types);
      return { type, multiplier: always ? withAbility(ability, type, multiplier) : multiplier };
    });
    // Types on your side that its own-type moves would hit hard.
    const threatens = TYPES.filter(d => types.some(t => effect(t, [d]) > 1));
    return { types, taken, threatens, ability: always ? ability : null, maybe: always ? null : ability || null };
  }

  /** Names that match what was typed, ignoring punctuation; best matches first. */
  function findPokemon(text) {
    const plain = s => s.toLowerCase().normalize('NFD').replace('♀', 'f').replace('♂', 'm').replace(/[^a-z0-9]/g, '');
    const wanted = plain(text);
    if (!wanted) return [];
    const hits = NAMES.map((name, i) => ({ dex: i + 1, at: String(i + 1) === wanted ? 0 : plain(name).indexOf(wanted) }));
    return hits.filter(h => h.at >= 0).sort((a, b) => (a.at > 0) - (b.at > 0) || a.dex - b.dex).map(h => h.dex);
  }

  // ---------- HMs ----------

  const HMS = Object.keys(HM_LEARNERS);

  /** Caught Pokémon that can be taught this HM, each with the other HMs it can learn. */
  function hmLearners(hm, caught) {
    return HM_LEARNERS[hm].filter(dex => caught.has(dex))
      .map(dex => ({ dex, also: HMS.filter(other => other !== hm && HM_LEARNERS[other].includes(dex)) }));
  }

  const api = { HMS, hmLearners, TYPES, effect, foe, findPokemon, NAMES, missing, withPrerequisites, sources, lookout, nextAreas, evolvable, obtainable, areaIndex, waysToGet, trackable };
  if (node) module.exports = api; else root.LOGIC = api;
})(typeof window !== 'undefined' ? window : globalThis);

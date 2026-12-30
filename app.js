// The page itself: loads your save, draws the current view, handles taps.
(function () {
  const { ITEMS, GROUPS, AREAS } = RULES;
  const L = LOGIC;
  const VERSION_NAMES = { leaf: 'LeafGreen', fire: 'FireRed' };
  const STORAGE_KEY = 'catch-tracker-v1';
  const SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-iii/firered-leafgreen/';
  const $ = selector => document.querySelector(selector);
  const nameOf = dex => L.NAMES[dex - 1];
  const areaById = id => AREAS.find(a => a.id === id);

  // ---------- Save data: one separate game per version ----------

  // All three starters count as caught from the beginning, because both games
  // already got them by trading. Untick them in the Pokédex to change that.
  const newGame = () => ({ caught: [1, 4, 7], items: [], area: 'pallet' });

  /** Accepts anything and returns a valid save, dropping whatever it doesn't know. */
  function clean(raw) {
    const known = new Set(L.trackable());
    const game = g => (g && typeof g === 'object' ? {
      caught: [...new Set(Array.isArray(g.caught) ? g.caught : [])].filter(d => known.has(d)),
      items: [...new Set(Array.isArray(g.items) ? g.items : [])].filter(i => Object.hasOwn(ITEMS, i)),
      area: areaById(g.area) ? g.area : 'pallet',
    } : newGame());
    const s = raw && typeof raw === 'object' ? raw : {};
    return { version: s.version === 'fire' ? 'fire' : 'leaf', leaf: game(s.leaf), fire: game(s.fire) };
  }

  function load() {
    try { return clean(JSON.parse(localStorage.getItem(STORAGE_KEY))); } catch { return clean(null); }
  }

  let save = load();
  let tab = 'here';
  let foeText = '';
  let foeDex = null;
  let pickedType = null;
  let pickedHm = null;
  let filters = { text: '', show: 'missing', range: 'kanto' };

  /** Makes a change, saves it, redraws, and offers Undo when there is a message. */
  function change(update, message) {
    const before = JSON.stringify(save);
    update(save[save.version]);
    persist();
    draw();
    if (message) toast(message, () => { save = JSON.parse(before); persist(); draw(); });
  }

  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)); } catch { toast('This browser is blocking storage, so changes won’t be kept.'); }
  }

  // ---------- Small pieces of HTML ----------

  const itemName = id => (ITEMS[id].group === 'badge' ? `${ITEMS[id].name} Badge` : ITEMS[id].name);
  const needsText = ids => `Needs ${ids.map(itemName).join(', ')}`;
  const sprite = dex => `<img src="${SPRITES}${dex}.png" alt="" width="64" height="64" loading="lazy">`;
  const tick = (dex, on) => `<input type="checkbox" id="mon-${dex}" data-dex="${dex}" aria-label="${nameOf(dex)} caught" ${on ? 'checked' : ''}>`;

  function sourceText(s) {
    const levels = s.levels && (s.levels[0] === s.levels[1] ? `Lv ${s.levels[0]}` : `Lv ${s.levels[0]}–${s.levels[1]}`);
    return [s.rate ? `${s.how} ${s.rate}%` : s.how, s.floor, levels, s.note].filter(Boolean).join(' · ');
  }

  function monRow(entry, caught) {
    const { dex, best } = entry;
    const other = save.version === 'leaf' ? 'fire' : 'leaf';
    const exclusive = !L.obtainable(other).has(dex);
    const blocked = best.missing.length > 0;
    return `<li><label class="mon ${blocked ? 'locked' : ''}">${sprite(dex)}
      <span class="text"><span class="name">${nameOf(dex)}</span>${exclusive ? `<span class="tag">${VERSION_NAMES[save.version]} only</span>` : ''}
      <span class="detail">${blocked ? `${needsText(best.missing)} · ` : ''}${sourceText(best)}</span></span>
      ${tick(dex, caught.has(dex))}</label></li>`;
  }

  const list = rows => `<ul class="list">${rows.join('')}</ul>`;

  // ---------- Views ----------

  function hereView(game, have, caught) {
    const area = areaById(game.area);
    const entries = L.lookout(area, save.version, have);
    const todo = entries.filter(e => !caught.has(e.dex));
    const now = todo.filter(e => !e.best.missing.length);
    const later = todo.filter(e => e.best.missing.length);
    const done = entries.filter(e => caught.has(e.dex));
    const blocked = L.missing(area.needs, have);

    const regions = [...new Set(AREAS.map(a => a.region))];
    const options = regions.map(region => `<optgroup label="${region}">${AREAS.filter(a => a.region === region).map(a =>
      `<option value="${a.id}" ${a === area ? 'selected' : ''}>${a.name}${L.missing(a.needs, have).length ? ' (locked)' : ''}</option>`).join('')}</optgroup>`);

    let html = `<label class="place"><span>Where are you?</span><select id="area">${options.join('')}</select></label>`;
    if (blocked.length) html += `<p class="note">You can’t get here yet. ${needsText(blocked)}.</p>`;
    if (area.tip) html += `<p class="note">${area.tip}</p>`;

    if (now.length) html += `<h1>Look out for ${now.length}</h1><p class="lede">Tap one when you catch it.</p>${list(now.map(e => monRow(e, caught)))}`;
    else if (!todo.length) html += '<h1>All done here</h1><p class="lede">You have everything this area offers.</p>';
    else if (!blocked.length) html += '<h1>Nothing new for now</h1><p class="lede">Come back when you have what’s listed below.</p>';
    if (later.length) html += `<h2>${blocked.length ? 'When you get here' : 'Come back for'} (${later.length})</h2>${list(later.map(e => monRow(e, caught)))}`;
    if (done.length) html += `<details class="fold" id="fold-done"><summary>Already caught (${done.length})</summary>${list(done.map(e => monRow(e, caught)))}</details>`;
    return html;
  }

  function nextView(game, have, caught) {
    const areas = L.nextAreas(save.version, have, caught);
    const evolve = L.evolvable(have, caught);
    let html = '<h1>Where to go next</h1>';
    html += areas.length
      ? `<p class="lede">Places you can reach now, most new catches first.</p>${list(areas.map(({ area, targets }) =>
        `<li><button class="area" id="go-${area.id}" data-go="${area.id}"><span class="text"><span class="name">${area.name}</span>
        <span class="detail">${targets.map(t => nameOf(t.dex)).join(', ')}</span></span><span class="number" aria-label="${targets.length} to catch">${targets.length}</span></button></li>`))}`
      : '<p class="lede">Nothing new within reach. Tick off your latest progress to open more areas.</p>';
    if (evolve.length) {
      html += `<h2>Or evolve one you’ve caught (${evolve.length})</h2>${list(evolve.map(e =>
        `<li><label class="mon">${sprite(e.dex)}<span class="text"><span class="name">${nameOf(e.dex)}</span>
        <span class="detail">${nameOf(e.from)} ${e.how}</span></span>${tick(e.dex, false)}</label></li>`))}`;
    }
    return html;
  }

  function wayText(w) {
    if (w.kind === 'area') return `${w.area.name}: ${sourceText(w)}`;
    if (w.kind === 'evolve') return `Evolve ${nameOf(w.from)} ${w.how}`;
    if (w.kind === 'breed') return `Breed ${nameOf(w.from)} at the Four Island Day Care`;
    return `Trade from ${VERSION_NAMES[w.other]}`;
  }

  /** Where the other player finds something you can only trade for. */
  function partnerPlaces(dex, other) {
    const places = AREAS.filter(a => L.sources(a, other).some(s => s.dex === dex)).map(a => a.name);
    if (!places.length) return ', where it comes from evolving or breeding';
    const extra = places.length - 4;
    return `. Found there at ${places.slice(0, 4).join(', ')}${extra > 0 ? ` and ${extra} more` : ''}`;
  }

  function dexList(have, caught) {
    const index = L.areaIndex(save.version, have);
    const text = filters.text.trim().toLowerCase();
    const rows = L.trackable().filter(d => (filters.range === 'all' || d <= 151)
      && (filters.show === 'all' || caught.has(d) === (filters.show === 'caught'))
      && (!text || nameOf(d).toLowerCase().includes(text) || String(d) === text));
    if (!rows.length) return '<p class="lede">No matches.</p>';
    return list(rows.map(d => {
      const ways = L.waysToGet(d, save.version, have, index);
      // Prefer something you can do today, whichever kind it is.
      const best = ways.find(w => !w.missing.length) || ways[0];
      return `<li class="dex"><details id="dex-${d}"><summary class="mon ${best.missing.length && !caught.has(d) ? 'locked' : ''}">${sprite(d)}
        <span class="text"><span class="name">${nameOf(d)}</span><span class="tag">${d}</span><span class="detail">${best.missing.length ? needsText(best.missing) : wayText(best)}</span></span></summary>
        <ul class="ways">${ways.map(w => `<li class="${w.missing.length ? 'blocked' : ''}">${wayText(w)}${w.kind === 'trade' ? partnerPlaces(d, w.other) : ''}${w.missing.length ? `. ${needsText(w.missing)}` : ''}</li>`).join('')}</ul></details>
        ${tick(d, caught.has(d))}</li>`;
    }));
  }

  function dexView(game, have, caught) {
    const option = (key, value, label) => `<option value="${value}" ${filters[key] === value ? 'selected' : ''}>${label}</option>`;
    return `<h1>Pokédex</h1><p class="lede">Tap a name to see every way to get it.</p>
      <div class="filters"><input type="search" id="dex-text" placeholder="Name or number" aria-label="Search by name or number">
      <select id="dex-show" aria-label="Which to show">${option('show', 'missing', 'Still missing')}${option('show', 'caught', 'Caught')}${option('show', 'all', 'Everything')}</select>
      <select id="dex-range" aria-label="Which Pokédex">${option('range', 'kanto', 'Kanto 151')}${option('range', 'all', 'Include National')}</select></div>
      <div id="dex-list">${dexList(have, caught)}</div>`;
  }

  // ---------- Types ----------

  const chip = type => `<span class="type t-${type.toLowerCase()}">${type}</span>`;
  const chips = types => `<span class="types">${types.map(chip).join('')}</span>`;
  /** One labelled line of types, or nothing if there are none. */
  const matchRow = (label, types) => (types.length ? `<div class="match"><dt>${label}</dt><dd>${chips(types)}</dd></div>` : '');
  const TIMES = { 4: '4×', 2: '2×', 0.5: '½×', 0.25: '¼×', 0: 'No effect' };

  function abilityNote({ ability, maybe }, name) {
    const effects = {
      'Levitate': 'Ground moves never hit', 'Flash Fire': 'Fire moves do nothing', 'Water Absorb': 'Water moves heal it',
      'Volt Absorb': 'Electric moves heal it', 'Thick Fat': 'Fire and Ice moves do half as much', 'Wonder Guard': 'only super-effective moves hurt it',
    };
    if (ability) return `<p class="note">${name} has ${ability}: ${effects[ability]}. That’s counted above.</p>`;
    return maybe ? `<p class="note">Some ${name} have ${maybe}: then ${effects[maybe]}. That’s not counted above.</p>` : '';
  }

  function foeCard(dex) {
    const foe = L.foe(dex);
    const at = m => foe.taken.filter(t => t.multiplier === m).map(t => t.type);
    const rows = (...ms) => ms.map(m => matchRow(TIMES[m], at(m))).join('');
    const good = rows(4, 2);
    const bad = rows(0.5, 0.25, 0);
    return `<section class="foe"><div class="mon">${sprite(dex)}<span class="text"><span class="name">${nameOf(dex)}</span>${chips(foe.types)}</span></div>
      <h2>Use these moves</h2>${good ? `<dl>${good}</dl>` : '<p class="lede">Nothing is extra strong against it.</p>'}
      ${bad ? `<h2>Avoid these moves</h2><dl>${bad}</dl>` : ''}
      <h2>Keep these Pokémon back</h2>${foe.threatens.length ? `<p class="lede">Its own-type moves hit them hard. It may know other moves too.</p>${chips(foe.threatens)}` : '<p class="lede">Its own-type moves aren’t extra strong against anything.</p>'}
      ${abilityNote(foe, nameOf(dex))}</section>`;
  }

  function foeResult() {
    if (foeDex) return foeCard(foeDex);
    if (!foeText.trim()) return '';
    const found = L.findPokemon(foeText);
    if (!found.length) return '<p class="lede">No matches.</p>';
    return list(found.slice(0, 6).map(d => `<li><button class="mon pick" data-foe="${d}">${sprite(d)}<span class="text"><span class="name">${nameOf(d)}</span></span></button></li>`))
      + (found.length > 6 ? `<p class="lede">And ${found.length - 6} more. Keep typing to narrow it down.</p>` : '');
  }

  function typeCard(type) {
    const attack = m => L.TYPES.filter(d => L.effect(type, [d]) === m);
    const defend = m => L.TYPES.filter(a => L.effect(a, [type]) === m);
    const block = (title, rows) => `<h2>${title}</h2><dl>${rows || '<p class="lede">Normal damage across the board.</p>'}</dl>`;
    return `<section class="foe">${block(`Using ${type} moves`, matchRow('Strong against', attack(2)) + matchRow('Weak against', attack(0.5)) + matchRow('No effect on', attack(0)))}
      ${block(`Facing a ${type} type`, matchRow('Hit it with', defend(2)) + matchRow('Avoid', defend(0.5)) + matchRow('No effect', defend(0)))}</section>`;
  }

  function typeGrid() {
    const mark = { 2: ['good', '2'], 0.5: ['bad', '½'], 0: ['none', '0'] };
    const head = L.TYPES.map(t => `<th scope="col" class="t-${t.toLowerCase()}"><span>${t}</span></th>`).join('');
    const rows = L.TYPES.map(a => `<tr><th scope="row" class="t-${a.toLowerCase()}">${a}</th>${L.TYPES.map(d => {
      const [cls, text] = mark[L.effect(a, [d])] || ['', ''];
      return `<td class="${cls}">${text}</td>`;
    }).join('')}</tr>`).join('');
    return `<details class="fold" id="fold-grid"><summary>Full chart</summary>
      <p class="lede">Find the move’s type on the left, then read across to the target. 2 is double damage, ½ is half, 0 is none, and blank is normal.<span class="phone-only"> Swipe the chart sideways for the rest.</span></p>
      <div class="grid"><table><thead><tr><td></td>${head}</tr></thead><tbody>${rows}</tbody></table></div></details>`;
  }

  function typesView() {
    return `<h1><label for="foe-text">Who are you up against?</label></h1>
      <input type="search" id="foe-text" placeholder="Pokémon name" autocomplete="off" autocorrect="off" spellcheck="false">
      <div id="foe-result" aria-live="polite">${foeResult()}</div>
      <h2 class="or">Or look up a type</h2>
      <div class="picker">${L.TYPES.map(t => `<button id="type-${t}" class="type t-${t.toLowerCase()}" data-type="${t}" aria-pressed="${t === pickedType}">${t}</button>`).join('')}</div>
      <div id="type-result" aria-live="polite">${pickedType ? typeCard(pickedType) : ''}</div>
      ${typeGrid()}`;
  }

  // ---------- HMs ----------

  function hmCard(hm, have, caught) {
    const { name, hint, badge } = ITEMS[hm];
    const learners = L.hmLearners(hm, caught);
    let note = '';
    if (!have.has(hm)) note = `You don’t have this HM yet. Where to get it: ${hint}.`;
    else if (!have.has(badge)) note = `You need the ${itemName(badge)} to use it outside battle.`;
    return `${note ? `<p class="note">${note}</p>` : ''}
      <h2>${learners.length ? `${learners.length} of your Pokémon can learn ${name}` : `None of your Pokémon can learn ${name} yet`}</h2>
      ${learners.length ? list(learners.map(({ dex, also }) => `<li class="mon">${sprite(dex)}<span class="text"><span class="name">${nameOf(dex)}</span>
        ${also.length ? `<span class="detail">Also ${also.map(itemName).join(', ')}</span>` : ''}</span></li>`)) : ''}`;
  }

  function hmsView(game, have, caught) {
    return `<h1>Who can learn an HM?</h1><p class="lede">Pick an HM to see which Pokémon you’ve caught can learn it.</p>
      <div class="picker hms">${L.HMS.map(hm => `<button id="hm-${hm}" data-hm="${hm}" aria-pressed="${hm === pickedHm}">${itemName(hm)}</button>`).join('')}</div>
      <div id="hm-result" aria-live="polite">${pickedHm ? hmCard(pickedHm, have, caught) : ''}</div>`;
  }

  function progressView(have) {
    const badge = ([id, item]) => `<button id="item-${id}" data-item="${id}" aria-pressed="${have.has(id)}">${item.name}</button>`;
    const row = ([id, item]) => {
      const waiting = item.badge && have.has(id) && !have.has(item.badge);
      const sub = waiting ? `Needs ${itemName(item.badge)} to use` : (have.has(id) ? '' : item.hint);
      return `<li><label class="step"><span class="text"><span class="name">${item.name}</span>${sub ? `<span class="detail">${sub}</span>` : ''}</span>
        <input type="checkbox" id="item-${id}" data-item="${id}" aria-label="${item.name}" ${have.has(id) ? 'checked' : ''}></label></li>`;
    };
    const groups = Object.entries(GROUPS).map(([group, title]) => {
      const items = Object.entries(ITEMS).filter(([, i]) => i.group === group);
      return `<h2>${title}</h2>${group === 'badge' ? `<div class="badges">${items.map(badge).join('')}</div>` : list(items.map(row))}`;
    });
    return `<h1>Your progress</h1>${groups.join('')}
      <h2>Backup</h2><p class="lede">Your data stays in this browser. Save a file to move it to another device.</p>
      <div class="backup"><button id="export">Save to file</button><button id="import">Load from file</button><input type="file" id="file" accept=".json,application/json" hidden></div>`;
  }

  // ---------- Drawing ----------

  const current = () => {
    const game = save[save.version];
    return [game, new Set(game.items), new Set(game.caught)];
  };

  function draw() {
    const [game, have, caught] = current();
    const focused = document.activeElement && document.activeElement.id;
    const openFolds = [...document.querySelectorAll('details[open]')].map(d => d.id);

    document.documentElement.dataset.version = save.version;
    document.body.dataset.tabOpen = tab;
    document.querySelectorAll('[data-version]').forEach(b => b.tagName === 'BUTTON' && b.setAttribute('aria-pressed', b.dataset.version === save.version));
    document.querySelectorAll('[data-tab]').forEach(b => (b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
    const kanto = game.caught.filter(d => d <= 151).length;
    $('#count').innerHTML = `<b>${kanto}</b> of 151 caught`;

    const views = { here: hereView, next: nextView, dex: dexView, types: typesView, hms: hmsView };
    if (views[tab]) $('#view').innerHTML = views[tab](game, have, caught);
    if ($('#dex-text')) $('#dex-text').value = filters.text;
    if ($('#foe-text')) $('#foe-text').value = foeText;
    $('#progress').innerHTML = progressView(have);

    openFolds.forEach(id => { const d = id && document.getElementById(id); if (d) d.open = true; });
    if (focused && document.getElementById(focused)) document.getElementById(focused).focus({ preventScroll: true });
  }

  let toastTimer;
  function toast(message, undo) {
    const box = $('#toast');
    box.firstElementChild.textContent = message;
    box.lastElementChild.hidden = !undo;
    box.lastElementChild.onclick = () => { box.hidden = true; undo(); };
    box.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { box.hidden = true; }, 6000);
  }

  // ---------- Taps and typing ----------

  function toggleItem(id) {
    const have = new Set(save[save.version].items);
    if (have.has(id)) return change(g => { g.items = g.items.filter(i => i !== id); });
    const added = [...L.withPrerequisites(id)].filter(i => !have.has(i));
    const extra = added.length - 1;
    change(g => { g.items.push(...added); }, extra ? `Ticked ${itemName(id)} and ${extra} earlier ${extra === 1 ? 'step' : 'steps'}.` : '');
  }

  document.addEventListener('click', event => {
    const b = event.target.closest('button');
    if (!b) return;
    if (b.dataset.version) { save.version = b.dataset.version; persist(); draw(); }
    if (b.dataset.tab) { tab = b.dataset.tab; draw(); scrollTo(0, 0); }
    if (b.dataset.go) { tab = 'here'; change(g => { g.area = b.dataset.go; }); scrollTo(0, 0); }
    if (b.dataset.item) toggleItem(b.dataset.item);
    if (b.dataset.foe) { foeDex = Number(b.dataset.foe); foeText = nameOf(foeDex); draw(); }
    if (b.dataset.type) { pickedType = b.dataset.type === pickedType ? null : b.dataset.type; draw(); }
    if (b.dataset.hm) { pickedHm = b.dataset.hm === pickedHm ? null : b.dataset.hm; draw(); }
    if (b.id === 'export') exportFile();
    if (b.id === 'import') $('#file').click();
  });

  document.addEventListener('change', event => {
    const el = event.target;
    if (el.dataset.dex) {
      const dex = Number(el.dataset.dex);
      change(g => { g.caught = el.checked ? [...g.caught, dex] : g.caught.filter(d => d !== dex); },
        `${nameOf(dex)} ${el.checked ? 'caught' : 'marked as not caught'}.`);
    }
    if (el.dataset.item) toggleItem(el.dataset.item);
    if (el.id === 'area') change(g => { g.area = el.value; });
    if (el.id === 'dex-show' || el.id === 'dex-range') { filters[el.id.slice(4)] = el.value; draw(); }
    if (el.id === 'file' && el.files[0]) importFile(el.files[0]);
  });

  document.addEventListener('input', event => {
    if (event.target.id === 'foe-text') {
      foeText = event.target.value;
      const found = L.findPokemon(foeText);
      foeDex = found.length === 1 ? found[0] : null;
      $('#foe-result').innerHTML = foeResult();
    }
    if (event.target.id !== 'dex-text') return;
    filters.text = event.target.value;
    const [, have, caught] = current();
    $('#dex-list').innerHTML = dexList(have, caught);
  });

  // Sprites are decoration, so a missing one (say, offline) just leaves a gap.
  document.addEventListener('error', event => { if (event.target.tagName === 'IMG') event.target.style.visibility = 'hidden'; }, true);

  // Keeps two open tabs from overwriting each other.
  addEventListener('storage', event => { if (event.key === STORAGE_KEY) { save = load(); draw(); } });

  // ---------- Backup ----------

  function exportFile() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(save, null, 2)], { type: 'application/json' }));
    link.download = 'catch-tracker-save.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  async function importFile(file) {
    let raw;
    try { raw = JSON.parse(await file.text()); } catch { raw = null; }
    if (!raw || (!raw.leaf && !raw.fire)) return toast('That isn’t a tracker save file, so nothing changed.');
    const loaded = clean(raw);
    change(() => { save = loaded; }, 'Save file loaded.');
  }

  // Hosted version only: work offline, and ask the browser not to clear the save.
  if (location.protocol === 'https:' || location.hostname === 'localhost') {
    if (navigator.serviceWorker) navigator.serviceWorker.register('sw.js').catch(() => {});
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }

  draw();
})();

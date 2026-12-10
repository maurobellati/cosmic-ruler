// DOM, events and localStorage. Logic lives in core.js, text in i18n.js.
(() => {
  const LANG = 'it';
  const STORAGE_KEY = 'cosmic-ruler.entries';
  const CUSTOM = 'custom';

  const pack = MESSAGES[LANG];
  const text = CosmicCore.createText(pack, DATA);
  const $ = (id) => document.getElementById(id);

  const state = {
    factor: 1,
    entries: loadEntries(),
    editingId: null,
  };

  // --- Storage -------------------------------------------------------------

  function loadEntries() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(raw)
        ? raw.filter((e) => e && typeof e.name === 'string' && e.m > 0 && DATA.categories.includes(e.category))
        : [];
    } catch {
      return [];
    }
  }

  function saveEntries() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.entries));
    } catch {
      // Storage can be blocked (private mode, file:// in some browsers). Entries stay for this visit.
    }
  }

  // --- Items ---------------------------------------------------------------

  const allItems = () => DATA.catalogue.concat(state.entries);
  const findItem = (id) => allItems().find((i) => i.id === id);
  const itemName = (item) => item.name ?? pack.items[item.id];
  const itemMeasure = (item) => (item.measure ? pack.measures[item.measure] : pack.kinds[item.kind]);
  const normalize = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  // --- Helpers -------------------------------------------------------------

  function lookup(key) {
    return key.split('.').reduce((o, k) => (o == null ? o : o[k]), pack);
  }

  function option(value, label) {
    const o = document.createElement('option');
    o.value = value;
    o.textContent = label;
    return o;
  }

  function unitLabel(id) {
    const noun = pack.units[id];
    return Array.isArray(noun) ? noun[1] : noun;
  }

  function fillUnits(select, selected) {
    select.replaceChildren(...DATA.units.map((u) => option(u.id, unitLabel(u.id))));
    select.value = selected;
  }

  function readNumber(input) {
    const n = CosmicCore.parseNumber(input.value);
    const valid = n > 0;
    input.setAttribute('aria-invalid', String(!valid));
    input.title = valid ? '' : pack.ui.invalid;
    return valid ? n : null;
  }

  // --- Anchor --------------------------------------------------------------

  function fillAnchorSources() {
    const select = $('anchor-source');
    const current = select.value || CUSTOM;
    const group = document.createElement('optgroup');
    group.label = pack.ui.anchorItems;
    const items = allItems().slice().sort((a, b) => a.m - b.m);
    group.append(...items.map((i) => option(i.id, itemName(i))));
    select.replaceChildren(option(CUSTOM, pack.ui.anchorMeasure), group);
    select.value = findItem(current) ? current : CUSTOM;
  }

  // The measure fields show the real size of the chosen item.
  function showSourceSize(unitId) {
    const item = findItem($('anchor-source').value);
    if (!item) return;
    const { value, unit } = text.forInput(item.m, unitId);
    $('anchor-from-value').value = value;
    $('anchor-from-value').setAttribute('aria-invalid', 'false');
    $('anchor-from-unit').value = unit;
  }

  function anchorFromMeters() {
    const source = $('anchor-source').value;
    if (source !== CUSTOM) return findItem(source).m;
    const n = readNumber($('anchor-from-value'));
    return n === null ? null : CosmicCore.toMeters(n, $('anchor-from-unit').value, DATA.units);
  }

  // The target follows the factor: "se X fosse grande <X × factor>".
  function syncAnchorTarget() {
    const from = anchorFromMeters();
    if (from === null) return;
    const { value, unit } = text.forInput(from * state.factor);
    $('anchor-to-value').value = value;
    $('anchor-to-value').setAttribute('aria-invalid', 'false');
    $('anchor-to-unit').value = unit;
  }

  // The factor follows the target.
  function onAnchorTarget() {
    const from = anchorFromMeters();
    const n = readNumber($('anchor-to-value'));
    if (from === null || n === null) return;
    const f = CosmicCore.factorFromAnchor(from, CosmicCore.toMeters(n, $('anchor-to-unit').value, DATA.units));
    if (f !== null) {
      state.factor = f;
      render();
    }
  }

  // A new source keeps the scale and shows its scaled size.
  function onAnchorSource() {
    showSourceSize();
    syncAnchorTarget();
  }

  // A typed measure is no longer the item's size.
  function onAnchorFromValue() {
    $('anchor-source').value = CUSTOM;
    syncAnchorTarget();
  }

  // With an item, a new unit converts its size. With a typed measure, the number stays.
  function onAnchorFromUnit() {
    showSourceSize($('anchor-from-unit').value);
    syncAnchorTarget();
  }

  function setFactor(f) {
    state.factor = CosmicCore.snap(f);
    syncAnchorTarget();
    render();
  }

  function fillMeasure(valueInput, unitSelect, { value, unit }) {
    const shown = text.forInput(CosmicCore.toMeters(value, unit, DATA.units), unit);
    valueInput.value = shown.value;
    valueInput.setAttribute('aria-invalid', 'false');
    unitSelect.value = shown.unit;
  }

  // anchor: { from: { item } | { value, unit }, to: { value, unit } }, as in presets.
  function applyAnchor(anchor) {
    if (anchor.from.item) {
      $('anchor-source').value = anchor.from.item;
      showSourceSize();
    } else {
      $('anchor-source').value = CUSTOM;
      fillMeasure($('anchor-from-value'), $('anchor-from-unit'), anchor.from);
    }
    fillMeasure($('anchor-to-value'), $('anchor-to-unit'), anchor.to);
    onAnchorTarget();
  }

  function applyPreset(preset) {
    if (preset.factor) setFactor(preset.factor);
    else applyAnchor(preset);
  }

  // --- URL hash ------------------------------------------------------------

  const builtinIds = DATA.catalogue.map((i) => i.id);

  function readHash() {
    return CosmicCore.decodeHash(location.hash, DATA.units, builtinIds);
  }

  // User entries are not in other browsers: the hash holds their size, not their id.
  function writeHash() {
    let hash = '';
    const fromM = anchorFromMeters();
    if (state.factor !== 1) {
      if (fromM === null) return; // The user is still typing: keep the last hash.
      const source = $('anchor-source').value;
      const toM = fromM * state.factor;
      hash = CosmicCore.encodeHash(builtinIds.includes(source) ? { item: source, toM } : { fromM, toM }, DATA.units);
    }
    try {
      history.replaceState(null, '', hash ? `#${hash}` : location.pathname + location.search);
    } catch {
      // Some browsers refuse replaceState on file://. The page works without the hash.
    }
  }

  function onHashChange() {
    const anchor = readHash();
    if (anchor) applyAnchor(anchor);
    else setFactor(1);
  }

  // --- Table ---------------------------------------------------------------

  function cell(label, ...children) {
    const td = document.createElement('td');
    if (label) td.dataset.label = label;
    td.append(...children);
    return td;
  }

  function span(className, content) {
    const s = document.createElement('span');
    s.className = className;
    s.textContent = content;
    return s;
  }

  function actionButton(label, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'link';
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  }

  function renderRows() {
    const query = normalize($('search').value.trim());
    const category = $('category').value;
    const rows = CosmicCore.scaleItems(allItems(), state.factor, DATA).filter(
      ({ item }) =>
        (!category || item.category === category) && (!query || normalize(itemName(item)).includes(query)),
    );

    const trs = rows.map(({ item, scaled, band, comparison }) => {
      const tr = document.createElement('tr');
      if (band.color) {
        tr.classList.add('tinted');
        tr.style.setProperty('--band', band.color);
      }

      const object = cell(null, span('name', itemName(item)), document.createElement('br'), span('measure', itemMeasure(item)));
      if (item.name !== undefined) {
        const actions = document.createElement('div');
        actions.className = 'row-actions';
        actions.append(
          actionButton(pack.ui.edit, () => startEdit(item)),
          actionButton(pack.ui.delete, () => deleteEntry(item)),
        );
        object.append(actions);
      }

      tr.append(
        object,
        cell(pack.ui.colReal, text.length(item.m)),
        cell(pack.ui.colScaled, span('scaled', text.length(scaled)), document.createElement('br'), span('band', pack.bands[band.id])),
        cell(pack.ui.colCompare, text.comparison(comparison)),
      );
      return tr;
    });

    $('rows').replaceChildren(...trs);
    $('empty').hidden = trs.length > 0;
  }

  function render() {
    $('factor').textContent = text.factor(state.factor);
    $('example').textContent = text.example(state.factor) ?? '';
    renderRows();
    writeHash();
  }

  // --- User entries --------------------------------------------------------

  function resetForm() {
    state.editingId = null;
    $('entry-form').reset();
    $('entry-unit').value = 'm';
    $('entry-category').value = 'custom';
    $('entry-submit').textContent = pack.ui.add;
    $('entry-cancel').hidden = true;
    $('entry-name').removeAttribute('aria-invalid');
    $('entry-value').removeAttribute('aria-invalid');
  }

  function startEdit(item) {
    state.editingId = item.id;
    const { value, unit } = text.forInput(item.m);
    $('entry-name').value = item.name;
    $('entry-value').value = value;
    $('entry-unit').value = unit;
    $('entry-kind').value = item.kind;
    $('entry-category').value = item.category;
    $('entry-submit').textContent = pack.ui.save;
    $('entry-cancel').hidden = false;
    $('entry-name').focus();
  }

  function deleteEntry(item) {
    if (!confirm(text.fill(pack.ui.confirmDelete, { name: item.name }))) return;
    state.entries = state.entries.filter((e) => e.id !== item.id);
    if (state.editingId === item.id) resetForm();
    entriesChanged();
  }

  function submitEntry(event) {
    event.preventDefault();
    const name = $('entry-name').value.trim();
    $('entry-name').setAttribute('aria-invalid', String(!name));
    const value = readNumber($('entry-value'));
    if (!name || value === null) return;

    const entry = {
      id: state.editingId ?? `u-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      name,
      category: $('entry-category').value,
      m: CosmicCore.toMeters(value, $('entry-unit').value, DATA.units),
      kind: $('entry-kind').value,
    };
    state.entries = state.editingId
      ? state.entries.map((e) => (e.id === entry.id ? entry : e))
      : state.entries.concat(entry);
    resetForm();
    entriesChanged();
  }

  function entriesChanged() {
    saveEntries();
    fillAnchorSources();
    showSourceSize();
    syncAnchorTarget();
    render();
  }

  // --- Setup ---------------------------------------------------------------

  function translateStatic() {
    document.documentElement.lang = LANG;
    document.title = pack.ui.title;
    document.querySelectorAll('[data-i18n]').forEach((el) => (el.textContent = lookup(el.dataset.i18n)));
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => (el.placeholder = lookup(el.dataset.i18nPlaceholder)));
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', lookup(el.dataset.i18nAria)));
    const perceptible = DATA.bands[0];
    $('subtitle').textContent = text.fill(pack.ui.subtitle, {
      min: text.length(perceptible.min),
      max: text.length(perceptible.max),
    });
  }

  function setup() {
    translateStatic();

    fillUnits($('anchor-from-unit'), 'nm');
    fillUnits($('anchor-to-unit'), 'nm');
    fillUnits($('entry-unit'), 'm');
    $('anchor-from-value').value = '1';
    fillAnchorSources();
    syncAnchorTarget();

    $('category').replaceChildren(
      option('', pack.ui.allCategories),
      ...DATA.categories.map((c) => option(c, pack.categories[c])),
    );
    $('entry-category').replaceChildren(...DATA.categories.map((c) => option(c, pack.categories[c])));
    $('entry-kind').replaceChildren(...Object.keys(pack.kinds).map((k) => option(k, pack.kinds[k])));

    $('presets').replaceChildren(
      ...DATA.presets.map((p) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = pack.presets[p.id];
        b.addEventListener('click', () => applyPreset(p));
        return b;
      }),
    );

    document.querySelectorAll('[data-step]').forEach((b) =>
      b.addEventListener('click', () => setFactor(state.factor * Number(b.dataset.step))),
    );
    $('reset').addEventListener('click', () => setFactor(1));

    $('anchor-source').addEventListener('change', onAnchorSource);
    $('anchor-from-value').addEventListener('input', onAnchorFromValue);
    $('anchor-from-unit').addEventListener('change', onAnchorFromUnit);
    $('anchor-to-value').addEventListener('input', onAnchorTarget);
    $('anchor-to-unit').addEventListener('change', onAnchorTarget);

    $('search').addEventListener('input', renderRows);
    $('category').addEventListener('change', renderRows);

    $('entry-form').addEventListener('submit', submitEntry);
    $('entry-cancel').addEventListener('click', resetForm);

    window.addEventListener('hashchange', onHashChange);

    resetForm();
    const anchor = readHash();
    if (anchor) applyAnchor(anchor);
    else render();
  }

  setup();
})();

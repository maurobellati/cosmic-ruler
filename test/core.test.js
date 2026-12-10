const test = require('node:test');
const assert = require('node:assert/strict');
const DATA = require('../data.js');
const MESSAGES = require('../i18n.js');
const core = require('../core.js');

const text = core.createText(MESSAGES.it, DATA);
const item = (id) => DATA.catalogue.find((i) => i.id === id);
const near = (actual, expected, tolerance = 0.05) =>
  assert.ok(Math.abs(actual / expected - 1) < tolerance, `${actual} is not near ${expected}`);

test('1 nm = 1 mm: chip and bacterium', () => {
  const f = core.factorFromAnchor(1e-9, 1e-3);
  assert.equal(f, 1e6);
  assert.equal(text.length(item('chip').m * f), '30 km');
  assert.equal(text.length(item('bacterium').m * f), '2 m');
  assert.equal(text.factor(f), '1 milione di volte più grande');
});

test('Sun = 1 m: Earth, Moon and Proxima Centauri', () => {
  const f = core.factorFromAnchor(item('sun').m, 1);
  near(item('earth').m * f, 9e-3, 0.03);
  near(item('earthSun').m * f, 107, 0.01);
  near(item('moon').m * f, 2.5e-3);
  near(item('earthMoon').m * f, 0.28, 0.02);
  near(item('proxima').m * f, 2.9e7, 0.01);
  assert.equal(text.length(item('earthMoon').m * f), '27,6 cm');
  assert.equal(text.length(item('proxima').m * f), '28.800 km');
});

test('Earth = apple', () => {
  const f = core.factorFromAnchor(item('earth').m, 0.08);
  assert.equal(text.length(item('earth').m * f), '8 cm');
});

test('lengths use readable units and Italian format', () => {
  assert.equal(text.length(1e-3), '1 mm');
  assert.equal(text.length(0.5), '50 cm');
  assert.equal(text.length(0.9999999), '1 m');
  assert.equal(text.length(1.2742e7), '12.700 km');
  assert.equal(text.length(1.496e11), '150 milioni di km');
  assert.equal(text.length(item('proxima').m), '4,25 anni luce');
  assert.equal(text.length(item('lightYear').m), '1 anno luce');
  assert.equal(text.length(item('andromeda').m), '2,54 milioni di anni luce');
});

test('lengths outside the outer band show the limit', () => {
  assert.equal(text.length(1e-15), 'meno di 1 pm');
  assert.equal(text.length(item('observableUniverse').m), 'più di 1 miliardo di anni luce');
});

test('factor in words', () => {
  assert.equal(text.factor(1), 'Dimensioni reali');
  assert.equal(text.factor(1000), '1.000 volte più grande');
  assert.equal(text.factor(0.001), '1.000 volte più piccolo');
  assert.equal(text.factor(1e12), '1.000 miliardi di volte più grande');
  assert.equal(text.factor(1e18), '1 seguito da 18 zeri di volte più grande');
  assert.equal(text.factor(3e18), 'circa 1 seguito da 18 zeri di volte più grande');
  assert.equal(text.factor(1 / 1.3927e9), '1,39 miliardi di volte più piccolo');
});

test('repeated ×10 steps snap to a power of ten', () => {
  let f = 1;
  for (let i = 0; i < 9; i++) f *= 10;
  for (let i = 0; i < 12; i++) f /= 10;
  assert.equal(core.snap(f), 1e-3);
});

test('example picks a perceptible result', () => {
  assert.equal(text.example(1e6), '1 µm diventa 1 m');
  assert.equal(text.example(1 / item('sun').m), '1 unità astronomica diventa 107 m');
  assert.equal(text.example(1), null);
});

test('bands', () => {
  const band = (m) => core.bandOf(m, DATA.bands, DATA.outsideBand).id;
  assert.equal(band(1), 'perceptible');
  assert.equal(band(1e-3), 'perceptible');
  assert.equal(band(1e6), 'perceptible');
  assert.equal(band(1e-6), 'imperceptible');
  assert.equal(band(1e12), 'imperceptible');
  assert.equal(band(1e-15), 'outOfScale');
});

test('comparisons', () => {
  const cmp = (m) => text.comparison(core.compare(m, DATA.bands[0], DATA.references));
  assert.equal(cmp(1e-3), 'come un granello di sabbia');
  assert.equal(cmp(0.22), 'come un pallone da calcio');
  assert.equal(cmp(185000), 'come Roma – Napoli');
  assert.equal(cmp(1e-6), 'meno di 1 mm');
  assert.equal(cmp(1e9), 'più di 1.000 km');
});

test('scaled rows are sorted by size', () => {
  const rows = core.scaleItems(DATA.catalogue, 1, DATA);
  assert.equal(rows[0].item.id, 'proton');
  assert.equal(rows[rows.length - 1].item.id, 'observableUniverse');
});

test('parse numbers', () => {
  assert.equal(core.parseNumber('2,5'), 2.5);
  assert.equal(core.parseNumber('2.5'), 2.5);
  assert.equal(core.parseNumber(' 1.000 '), 1000);
  assert.equal(core.parseNumber('1.000,5'), 1000.5);
  assert.equal(core.parseNumber('28800'), 28800);
  assert.ok(Number.isNaN(core.parseNumber('')));
  assert.ok(Number.isNaN(core.parseNumber('1e6')));
  assert.ok(Number.isNaN(core.parseNumber('abc')));
});

test('input values', () => {
  assert.deepEqual(text.forInput(2.88e7), { value: '28.800', unit: 'km' });
  assert.deepEqual(text.forInput(0.0915), { value: '9,15', unit: 'cm' });
  assert.deepEqual(text.forInput(1.3927e9, 'm'), { value: '1.390.000.000', unit: 'm' });
  assert.deepEqual(text.forInput(2.5e-9, 'm'), { value: '0,0000000025', unit: 'm' });
});

test('input values read back', () => {
  for (const m of [2.88e7, 0.0915, 1234.5, 2.5e-9]) {
    const { value, unit } = text.forInput(m, 'm');
    near(core.toMeters(core.parseNumber(value), unit, DATA.units), Number(m.toPrecision(3)), 1e-9);
  }
});

test('URL hash', () => {
  const ids = DATA.catalogue.map((i) => i.id);
  const units = DATA.units;
  assert.equal(core.encodeHash({ item: 'sun', toM: 1 }, units), 'from=sun&to=1m');
  assert.equal(core.encodeHash({ fromM: 1e-9, toM: 1e-3 }, units), 'from=1nm&to=1mm');
  assert.equal(core.encodeHash({ fromM: 1.8, toM: 45000000 }, units), 'from=1.8m&to=45000km');

  assert.deepEqual(core.decodeHash('#from=sun&to=1m', units, ids), {
    from: { item: 'sun' },
    to: { value: 1, unit: 'm' },
  });
  assert.deepEqual(core.decodeHash('from=1nm&to=2.5cm', units, ids), {
    from: { value: 1, unit: 'nm' },
    to: { value: 2.5, unit: 'cm' },
  });
  for (const bad of ['', '#', 'from=sun', 'from=pluto&to=1m', 'from=1xx&to=1m', 'from=0m&to=1m', 'from=sun&to=-1m']) {
    assert.equal(core.decodeHash(bad, units, ids), null, bad);
  }
});

test('URL hash round trip keeps the factor', () => {
  const ids = DATA.catalogue.map((i) => i.id);
  const fromM = 7.3e-15;
  const toM = 0.123456;
  const decoded = core.decodeHash(core.encodeHash({ fromM, toM }, DATA.units), DATA.units, ids);
  const f = core.factorFromAnchor(
    core.toMeters(decoded.from.value, decoded.from.unit, DATA.units),
    core.toMeters(decoded.to.value, decoded.to.unit, DATA.units),
  );
  near(f, toM / fromM, 1e-5);
});

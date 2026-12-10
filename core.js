// Scale, bands, comparisons, number formatting and parsing. No DOM.
// Sizes are in metres. Data comes from data.js, text from a message pack in i18n.js.
const CosmicCore = (() => {
  const EPS = 1e-9;

  function unitById(units, id) {
    const unit = units.find((u) => u.id === id);
    if (!unit) throw new Error(`Unknown unit: ${id}`);
    return unit;
  }

  function toMeters(value, unitId, units) {
    return value * unitById(units, unitId).m;
  }

  // Repeated ×10 steps collect floating-point errors: snap back to the power of ten.
  function snap(factor) {
    const log = Math.log10(factor);
    const exp = Math.round(log);
    return Math.abs(log - exp) < EPS ? Number(`1e${exp}`) : factor;
  }

  function factorFromAnchor(fromMeters, toMeters) {
    if (!(fromMeters > 0) || !(toMeters > 0)) return null;
    return snap(toMeters / fromMeters);
  }

  function bandOf(m, bands, outsideBand) {
    return bands.find((b) => m >= b.min && m <= b.max) || outsideBand;
  }

  // Inside the perceptible band: the nearest reference by ratio. Outside: the band limit.
  function compare(m, perceptible, references) {
    if (m < perceptible.min) return { type: 'below', m: perceptible.min };
    if (m > perceptible.max) return { type: 'above', m: perceptible.max };
    let best = null;
    let bestDistance = Infinity;
    for (const ref of references) {
      const distance = Math.abs(Math.log(m / ref.m));
      if (distance < bestDistance) {
        best = ref;
        bestDistance = distance;
      }
    }
    return { type: 'like', ref: best };
  }

  // Rows sorted by size. The perceptible band is the first one.
  function scaleItems(items, factor, data) {
    return items
      .map((item) => {
        const scaled = item.m * factor;
        return {
          item,
          scaled,
          band: bandOf(scaled, data.bands, data.outsideBand),
          comparison: compare(scaled, data.bands[0], data.references),
        };
      })
      .sort((a, b) => a.item.m - b.item.m);
  }

  // Accepts a decimal comma, a decimal point, and dots as thousands separators
  // ("1.000,5", "2,5", "2.5", "1.000"). Rejects scientific notation.
  function parseNumber(text) {
    let s = String(text).trim().replace(/\s/g, '');
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
    return Number(s);
  }

  // The largest automatic unit not larger than the size. Light years from 0,1 ly.
  function unitFor(m, units) {
    m = Number(m.toPrecision(3)); // 0,9999999 m is shown as 1 m, not 100 cm.
    const auto = units.filter((u) => u.auto).sort((a, b) => a.m - b.m);
    const largest = auto[auto.length - 1];
    if (m >= largest.m / 10) return largest;
    let chosen = auto[0];
    for (const u of auto.slice(0, -1)) if (m >= u.m) chosen = u;
    return chosen;
  }

  // --- URL hash: "from=sun&to=1m" or "from=1nm&to=1mm". Language-neutral. ---

  function measureToken(m, units) {
    const unit = unitFor(m, units);
    return `${Number((m / unit.m).toPrecision(6))}${unit.id}`;
  }

  function parseMeasureToken(token, units) {
    const match = /^([0-9.e+-]+)([a-z]+)$/.exec(token || '');
    if (!match) return null;
    const value = Number(match[1]);
    if (!(value > 0) || !units.some((u) => u.id === match[2])) return null;
    return { value, unit: match[2] };
  }

  // anchor: { item, toM } or { fromM, toM }.
  function encodeHash(anchor, units) {
    const from = anchor.item ?? measureToken(anchor.fromM, units);
    return `from=${encodeURIComponent(from)}&to=${measureToken(anchor.toM, units)}`;
  }

  // Returns { from: { item } | { value, unit }, to: { value, unit } }, or null.
  function decodeHash(hash, units, itemIds) {
    const params = new URLSearchParams(String(hash).replace(/^#/, ''));
    const to = parseMeasureToken(params.get('to'), units);
    const fromText = params.get('from');
    if (!to || !fromText) return null;
    if (itemIds.includes(fromText)) return { from: { item: fromText }, to };
    const from = parseMeasureToken(fromText, units);
    return from ? { from, to } : null;
  }

  // Text, for one message pack.
  function createText(pack, data) {
    const number = new Intl.NumberFormat(pack.locale, {
      maximumSignificantDigits: 3,
      useGrouping: 'always',
    });
    const fill = (template, vars) => template.replace(/\{(\w+)\}/g, (_, k) => vars[k]);
    const forms = (noun) => (Array.isArray(noun) ? noun : [noun, noun]);
    const outer = data.bands[data.bands.length - 1];

    // "28.800 km", "1 anno luce", "150 milioni di km".
    function quantity(n, noun) {
      const [one, many] = forms(noun);
      const rounded = Number(n.toPrecision(3));
      for (const [value, bigOne, bigMany] of pack.bigNumbers) {
        if (rounded >= value) {
          const mantissa = Number((rounded / value).toPrecision(3));
          const big = mantissa === 1 ? bigOne : bigMany;
          return `${number.format(mantissa)} ${big}${pack.bigOf}${many}`;
        }
      }
      return `${number.format(rounded)} ${rounded === 1 ? one : many}`;
    }

    function plainLength(m) {
      const unit = unitFor(m, data.units);
      return quantity(m / unit.m, pack.units[unit.id]);
    }

    function length(m) {
      if (m < outer.min) return fill(pack.below, { v: plainLength(outer.min) });
      if (m > outer.max) return fill(pack.above, { v: plainLength(outer.max) });
      return plainLength(m);
    }

    function factor(f) {
      f = snap(f);
      if (f === 1) return pack.factor.real;
      const n = f > 1 ? f : 1 / f;
      let times;
      if (n >= 1e13) {
        const log = Math.log10(n);
        const z = Math.round(log);
        times = fill(Math.abs(log - z) < EPS ? pack.factor.zeros : pack.factor.aboutZeros, { z });
      } else {
        times = quantity(n, pack.factor.times);
      }
      return fill(f > 1 ? pack.factor.bigger : pack.factor.smaller, { n: times });
    }

    // "1 nm diventa 1 mm": the unit whose scaled size is perceptible and nearest to 1 m.
    function example(f) {
      f = snap(f);
      if (f === 1) return null;
      const perceptible = data.bands[0];
      const score = (u) => {
        const s = u.m * f;
        const inside = s >= perceptible.min && s <= perceptible.max;
        return (inside ? 0 : 100) + Math.abs(Math.log10(s));
      };
      const unit = data.units.reduce((a, b) => (score(b) < score(a) ? b : a));
      return fill(pack.example, { a: quantity(1, pack.units[unit.id]), b: length(unit.m * f) });
    }

    function comparison(c) {
      if (c.type === 'like') return fill(pack.like, { ref: pack.refs[c.ref.id] });
      return fill(c.type === 'below' ? pack.below : pack.above, { v: plainLength(c.m) });
    }

    // A size as an input value: { value: "28.800", unit: "km" }. Without a unit, a readable one.
    // parseNumber reads the value back.
    function forInput(m, unitId) {
      const unit = unitId ? unitById(data.units, unitId) : unitFor(m, data.units);
      return { value: number.format(m / unit.m), unit: unit.id };
    }

    return { fill, quantity, length, factor, example, comparison, forInput };
  }

  return {
    toMeters, snap, factorFromAnchor, bandOf, compare, scaleItems, parseNumber, unitFor,
    encodeHash, decodeHash, createText,
  };
})();

if (typeof module !== 'undefined') module.exports = CosmicCore;

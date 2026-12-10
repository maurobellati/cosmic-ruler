// Numbers and ids only. All text is in i18n.js.
const DATA = (() => {
  const LY = 9.4607304725808e15;
  const AU = 1.495978707e11;

  // `auto`: the unit can be chosen automatically to show a size.
  const units = [
    { id: 'pm', m: 1e-12, auto: true },
    { id: 'nm', m: 1e-9, auto: true },
    { id: 'um', m: 1e-6, auto: true },
    { id: 'mm', m: 1e-3, auto: true },
    { id: 'cm', m: 1e-2, auto: true },
    { id: 'm', m: 1, auto: true },
    { id: 'km', m: 1e3, auto: true },
    { id: 'au', m: AU, auto: false },
    { id: 'ly', m: LY, auto: true },
  ];

  // Nested ranges in metres, innermost first. The innermost band that contains a
  // value gives its label and colour. The first band is human perception: comparisons
  // use it. The last band limits number formatting.
  const bands = [
    { id: 'perceptible', min: 1e-3, max: 1e6, color: null },
    { id: 'imperceptible', min: 1e-12, max: 1e9 * LY, color: '#e0b000' },
  ];
  const outsideBand = { id: 'outOfScale', color: '#d64545' };

  const categories = ['atoms', 'life', 'tech', 'everyday', 'earth', 'solar', 'cosmos', 'custom'];

  // [id, category, metres, kind, measure]. Real average values.
  const catalogue = [
    ['proton', 'atoms', 1.68e-15, 'size', 'diameter'],
    ['hydrogenAtom', 'atoms', 1.06e-10, 'size', 'diameter'],
    ['goldAtom', 'atoms', 2.88e-10, 'size', 'diameter'],
    ['waterMolecule', 'atoms', 2.75e-10, 'size', 'diameter'],
    ['dna', 'atoms', 2e-9, 'size', 'diameter'],
    ['hemoglobin', 'atoms', 5.5e-9, 'size', 'diameter'],

    ['ribosome', 'life', 2.5e-8, 'size', 'diameter'],
    ['fluVirus', 'life', 1e-7, 'size', 'diameter'],
    ['bacterium', 'life', 2e-6, 'size', 'length'],
    ['redBloodCell', 'life', 7.5e-6, 'size', 'diameter'],
    ['pollen', 'life', 2.5e-5, 'size', 'diameter'],
    ['hair', 'life', 7e-5, 'size', 'thickness'],
    ['eggCell', 'life', 1.2e-4, 'size', 'diameter'],
    ['dustMite', 'life', 3e-4, 'size', 'length'],
    ['ant', 'life', 5e-3, 'size', 'length'],
    ['blueWhale', 'life', 25, 'size', 'length'],
    ['sequoia', 'life', 116, 'size', 'height'],

    ['transistor', 'tech', 5e-8, 'size', 'gatePitch'],
    ['greenLight', 'tech', 5.5e-7, 'size', 'wavelength'],
    ['cdTrack', 'tech', 1.6e-6, 'size', 'trackPitch'],
    ['chip', 'tech', 3e-2, 'size', 'side'],
    ['airliner', 'tech', 37.6, 'size', 'length'],
    ['burjKhalifa', 'tech', 828, 'size', 'height'],

    ['apple', 'everyday', 8e-2, 'size', 'diameter'],
    ['smartphone', 'everyday', 0.15, 'size', 'height'],
    ['person', 'everyday', 1.7, 'size', 'height'],
    ['bus', 'everyday', 12, 'size', 'length'],

    ['everest', 'earth', 8849, 'size', 'height'],
    ['marianaTrench', 'earth', 10935, 'size', 'depth'],
    ['iss', 'earth', 4.08e5, 'distance', 'altitude'],
    ['italy', 'earth', 1.2e6, 'size', 'length'],
    ['geostationary', 'earth', 3.5786e7, 'distance', 'altitude'],
    ['earthCircumference', 'earth', 4.0075e7, 'size', 'circumference'],

    ['moon', 'solar', 3.4748e6, 'size', 'diameter'],
    ['mars', 'solar', 6.779e6, 'size', 'diameter'],
    ['earth', 'solar', 1.2742e7, 'size', 'diameter'],
    ['jupiter', 'solar', 1.42984e8, 'size', 'diameter'],
    ['earthMoon', 'solar', 3.844e8, 'distance', 'distance'],
    ['sun', 'solar', 1.3927e9, 'size', 'diameter'],
    ['earthSun', 'solar', 1.496e11, 'distance', 'distance'],
    ['sunNeptune', 'solar', 4.495e12, 'distance', 'distance'],

    ['lightSecond', 'cosmos', 2.99792458e8, 'distance', 'distance'],
    ['betelgeuse', 'cosmos', 1.06e12, 'size', 'diameter'],
    ['lightYear', 'cosmos', LY, 'distance', 'distance'],
    ['proxima', 'cosmos', 4.2465 * LY, 'distance', 'distance'],
    ['sirius', 'cosmos', 8.6 * LY, 'distance', 'distance'],
    ['orionNebula', 'cosmos', 1344 * LY, 'distance', 'distance'],
    ['galacticCenter', 'cosmos', 26000 * LY, 'distance', 'distance'],
    ['milkyWay', 'cosmos', 1e5 * LY, 'size', 'diameter'],
    ['andromeda', 'cosmos', 2.537e6 * LY, 'distance', 'distance'],
    ['observableUniverse', 'cosmos', 9.3e10 * LY, 'size', 'diameter'],
  ].map(([id, category, m, kind, measure]) => ({ id, category, m, kind, measure }));

  // Everyday references for comparisons, inside the perceptible band.
  const references = [
    ['sandGrain', 1e-3],
    ['sesameSeed', 3e-3],
    ['lentil', 5e-3],
    ['riceGrain', 7e-3],
    ['die', 1.6e-2],
    ['euroCoin', 2.325e-2],
    ['golfBall', 4.27e-2],
    ['egg', 6e-2],
    ['tennisBall', 6.7e-2],
    ['pencil', 0.19],
    ['football', 0.22],
    ['a4Sheet', 0.297],
    ['guitar', 1],
    ['door', 2.1],
    ['car', 4.5],
    ['tennisCourt', 23.77],
    ['pisaTower', 56],
    ['footballPitch', 105],
    ['colosseum', 189],
    ['eiffelTower', 330],
    ['circoMassimo', 621],
    ['viaDelCorso', 1600],
    ['messinaStrait', 3100],
    ['montBlanc', 4808],
    ['cruiseAltitude', 11000],
    ['marathon', 42195],
    ['lakeGarda', 52000],
    ['milanTurin', 126000],
    ['romeNaples', 190000],
    ['sardinia', 270000],
    ['milanRome', 477000],
    ['milanPalermo', 886000],
  ].map(([id, m]) => ({ id, m }));

  // `from`/`to`: an anchor. `from` is a catalogue item or a measure.
  const presets = [
    { id: 'transistor', from: { value: 1, unit: 'nm' }, to: { value: 1, unit: 'mm' } },
    { id: 'sunBall', from: { item: 'sun' }, to: { value: 1, unit: 'm' } },
    { id: 'earthApple', from: { item: 'earth' }, to: { value: 8, unit: 'cm' } },
    { id: 'real', factor: 1 },
  ];

  return { units, bands, outsideBand, categories, catalogue, references, presets };
})();

if (typeof module !== 'undefined') module.exports = DATA;

# cosmic-ruler

A web page in Italian that helps people understand sizes outside human experience.

## Idea

A person perceives sizes directly only from about 1 mm to 1000 km. Everything else is a
number without meaning. The user applies one scale factor to the whole catalogue and sees
which objects enter the perceptible range.

Example: if 1 nm became 1 mm, a 3 cm chip would be 30 km wide.

## Constraints

- Plain HTML, CSS and JavaScript. No dependencies, no build step.
- Opens with a double click (`file://`). So no ES modules: use classic `<script>` tags.
- Works well on a phone. Phone use needs static hosting (for example GitHub Pages),
  because mobile browsers do not run local HTML files reliably.
- UI text is in Italian. All text lives in a message pack per language, so that other
  languages can be added later without changes to data or logic.

## Architecture

Data and calculations are separate from the UI, so that a visual (zoomable) view can be
added later without changes to the core.

| File        | Contents                                                        |
|-------------|-----------------------------------------------------------------|
| `data.js`   | Catalogue, everyday references, units, bands, presets. Numbers and ids only. |
| `i18n.js`   | Message packs: every text shown to the user, per language.      |
| `core.js`   | Scale, unit choice, number formatting and parsing, comparisons. No DOM. |
| `ui.js`     | DOM, events, `localStorage`.                                    |
| `index.html`| Markup and styles. Loads the scripts in order.            |

`core.js` also runs in Node, so that tests run without a browser.

## Catalogue

- About 50 entries, from the atom to the galaxy.
- Each entry has: name, category, size in metres, kind (`size` or `distance`), and what
  the size measures (diameter, height, length, ...).
- Use real average values.
- Required entries: atom, DNA, transistor, virus, bacterium, red blood cell, hair, chip,
  apple, person, bus, aeroplane, Everest, Italy, Moon, Earth, Jupiter, Sun, Earth–Moon
  distance, Earth–Sun distance, Proxima Centauri, Milky Way.
- Transistor: use the gate pitch, about 50 nm. Do not use the commercial node name.

### User entries

- The user can add, edit and delete their own entries. Built-in entries are read-only.
- Units for input: from pm to light years, plus the astronomical unit.
- User entries are saved in `localStorage`.

## Scale

One state value: the scale factor. Two controls change it.

1. **Buttons**: ×10, ×100, ×1000, ÷10, ÷100, ÷1000, reset.
2. **Anchor**: "se [oggetto o misura] fosse grande [valore + unità]". The factor is
   calculated from it. When the buttons change the factor, the anchor shows the new value.

The page always shows:

- the factor in words: "1 milione di volte più grande", "1000 volte più piccolo";
- an example: "1 nm diventa 1 mm".

Words for the factor go up to thousands of billions ("9.990 miliardi"). Above that, use
"1 seguito da N zeri".

### Presets

- "Transistor visibile": 1 nm = 1 mm.
- "Il Sole è una palla di 1 m".
- "La Terra è una mela": Earth = 8 cm.
- "Dimensioni reali": factor 1.

### Link to a scale

The URL hash holds the anchor, so that a link opens the page with the same sentence:
`#from=sun&to=1m`, `#from=1nm&to=1mm`. Parameter names are language-neutral. A user entry
is written as its size, because other browsers do not have it. A hash the page cannot read
gives real sizes.

## Bands

A band is a range of sizes with a label and a colour. Bands are nested and configurable
in `data.js`. The innermost band that contains a value gives its label and colour. A
value outside all bands is "fuori scala".

Default bands:

| Band              | Range                   | Colour |
|-------------------|-------------------------|--------|
| percepibile       | 1 mm – 1000 km          | none   |
| fuori percezione  | 1 pm – 1 billion light years | yellow |
| fuori scala       | outside the above       | red    |

Rules:

- Every row shows a text label, not only a colour.
- The outermost band also limits number formatting. Outside it, the value shows as
  "meno di 1 pm" or "più di 1 miliardo di anni luce".

## Table

- Columns: object, real size, scaled size, comparison.
- Sorted by size. Search by name. Filter by category.
- The unit is chosen automatically, so that the number is readable.
- Italian number format: decimal comma, thousands dot. Input accepts the comma.
- Never scientific notation.

### Comparison

- Inside the perceptible band: the everyday reference nearest to the scaled size.
  "Nearest" means the smallest ratio (log scale), not the smallest difference.
  Examples: "come un granello di sabbia", "come un pallone", "come Roma–Napoli".
- About 30 references, from 1 mm to 1000 km, in a separate list in `data.js`. They
  include objects and distances.
- Outside the perceptible band: use the band limit, not an object.
  "meno di 1 mm", "più di 1000 km".

## Acceptance checks

These are automated tests on `core.js`.

- 1 nm = 1 mm: a 3 cm chip becomes 30 km. A 2 µm bacterium becomes 2 m.
- Sun = 1 m: Earth is about 9 mm, at about 107 m from the Sun. The Moon is about 2,5 mm,
  at about 28 cm from the Earth. Proxima Centauri is at about 29.000 km.

## Out of scope for now

- Zoomable graphics.
- Backend, login.

## Later ideas

- A zoomable visual view on top of `core.js`.

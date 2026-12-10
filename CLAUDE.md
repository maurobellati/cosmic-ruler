# cosmic-ruler

Read `SPEC.md` for what the page does and why.

## Run and test

- Open `index.html` in a browser. There is no build step.
- Run the tests with `node --test`.

## Rules

- No dependencies, no build, no ES modules. The page must work from `file://`.
- `data.js` holds data only. `core.js` holds logic only and never touches the DOM.
  `ui.js` is the only file that uses the DOM or `localStorage`.
- `core.js` must load both as a browser script and in Node. Export with
  `if (typeof module !== 'undefined') module.exports = ...`.
- Sizes are always stored in metres. Convert units only at input and output.
- Every change to calculations or formatting comes with a test.

## Language

- UI text is in Italian.
- Code, identifiers, comments, commit messages and docs are in English.

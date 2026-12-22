# Working on muhurat with a coding agent

- Setup: `npm ci`. Checks: `npm test`, `npm run typecheck`, `npm run coverage`.
- Plain JavaScript modules with JSDoc types, no build step, no runtime dependencies, no network calls.
- Everything in `src/` except `cli.js` and `action.js` also runs in the browser, so it must not import Node modules.
- Expected times in `test/times.test.js` come from published almanacs. Never change them to match the code.
- A wrong input must fail loudly. It must never turn into a yes.
- After a change to the card, run `node scripts/samples.js` and include the updated pictures.

# Contributing

```bash
npm ci
npm test && npm run typecheck
node scripts/samples.js   # after any change to the card
```

**A city** is one line in `src/places.js`. **A rule** goes in `src/verdict.js` with a test for the minute it starts and the minute it ends.

If your family or region reckons these times differently, please open an issue and say how. Corrections are as welcome as code. Keep jokes about deploys, not about anyone's beliefs.

The project has no runtime dependencies and makes no network calls, and means to keep it that way.

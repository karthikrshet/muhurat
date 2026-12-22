/** Draw the README pictures for fixed days, so CI can check that they match the code. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { card, findPlace } from '../src/index.js';

mkdirSync('docs/images', { recursive: true });
writeFileSync('docs/images/tuesday.svg', card('2026-12-22', findPlace('Bengaluru')));
writeFileSync('docs/images/friday.svg', card('2026-12-25', findPlace('Bengaluru')));

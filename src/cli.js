#!/usr/bin/env node
import { mkdir, realpath, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';
import { card } from './card.js';
import { findPlace, localTime } from './places.js';
import { DEFAULT_AVOID, RULES, parseFreeze, parseList, verdict } from './verdict.js';
import { sentences } from './words.js';

const HELP = `muhurat: is it a good time to deploy?

Usage
  muhurat [city]                    ask now (default: Bengaluru)
  muhurat [city] && ./deploy.sh     deploy only when the answer is yes

Options
  -a, --avoid <rules>      ${Object.keys(RULES).join(', ')}
                           (default: ${DEFAULT_AVOID.join(', ')}; "" for none)
  -f, --freeze <dates>     such as 2026-12-24..2027-01-02,2027-01-14
      --at <time>          ask about another moment, such as 2026-12-25T17:00+05:30
      --card <file.svg>    draw today's calendar page instead
      --json               answer as JSON
  -h, --help

The city can also be latitude,longitude,Time/Zone.
Exit code: 0 for yes, 1 for no, 2 for a mistake.
`;

/** @param {string[]} argv @param {{ out?: (text: string) => void, now?: number }} [io] @returns {Promise<number>} */
export async function main(argv, { out = (t) => process.stdout.write(t), now = Date.now() } = {}) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      avoid: { type: 'string', short: 'a' },
      freeze: { type: 'string', short: 'f', default: '' },
      at: { type: 'string' },
      card: { type: 'string' },
      json: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });
  if (values.help) {
    out(HELP);
    return 0;
  }
  if (values.at !== undefined) {
    if (!/T.*(Z|[+-]\d{2}:\d{2})$/.test(values.at)) throw new Error(`--at needs a date, a time and an offset, such as 2026-12-25T17:00+05:30`);
    now = Date.parse(values.at);
    if (Number.isNaN(now)) throw new Error(`--at is not a real time: "${values.at}"`);
  }
  const place = findPlace(positionals.join(' ') || 'Bengaluru');
  if (values.card !== undefined) {
    if (!values.card.endsWith('.svg')) throw new Error(`the card must be an .svg file: "${values.card}"`);
    await mkdir(dirname(resolve(values.card)), { recursive: true });
    await writeFile(values.card, card(localTime(now, place.tz).date, place));
    out(`${values.card} is ready.\n`);
    return 0;
  }
  const result = verdict(now, place, { avoid: values.avoid === undefined ? undefined : parseList(values.avoid), freeze: parseFreeze(values.freeze) });
  if (values.json) {
    out(`${JSON.stringify({ ok: result.ok, city: place.name, at: new Date(now).toISOString(), reasons: result.reasons, abhijit: result.abhijit, next: result.next === null ? null : new Date(result.next).toISOString() })}\n`);
  } else {
    const { date, clock } = localTime(now, place.tz);
    out(`${place.name}, ${date} ${clock}\n${sentences(result, place, now).join('\n')}\n`);
  }
  return result.ok ? 0 : 1;
}

if (process.argv[1] && import.meta.filename === await realpath(process.argv[1]).catch(() => '')) {
  main(process.argv.slice(2)).then((code) => (process.exitCode = code), (error) => {
    process.stderr.write(`muhurat: ${error instanceof Error ? error.message : error}\n`);
    process.exitCode = 2;
  });
}

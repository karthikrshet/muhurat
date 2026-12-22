import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve } from 'node:path';
import process from 'node:process';
import { card } from './card.js';
import { findPlace, localTime } from './places.js';
import { parseFreeze, parseList, verdict } from './verdict.js';
import { sentences } from './words.js';

/** Workflow commands are line based; encode so that no message can start a new one. @param {string} text */
const encode = (text) => text.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');

/** @param {NodeJS.ProcessEnv} env @param {{ now?: number, log?: (text: string) => void }} [io] @returns {Promise<boolean>} true when the job may go on */
export async function runAction(env, { now = Date.now(), log = console.log } = {}) {
  const input = (/** @type {string} */ name) => (env[`INPUT_${name.toUpperCase()}`] ?? '').trim();
  const mode = input('mode') || 'warn';
  if (mode !== 'warn' && mode !== 'block') throw new Error(`mode must be warn or block, not "${mode}"`);
  const urgent = input('urgent') || 'false';
  if (urgent !== 'true' && urgent !== 'false') throw new Error(`urgent must be true or false, not "${urgent}"`);
  const place = findPlace(input('city') || 'Bengaluru');
  const result = verdict(now, place, { avoid: parseList(input('avoid')), freeze: parseFreeze(input('freeze')) });

  if (input('card')) {
    const root = resolve(env.GITHUB_WORKSPACE || '.');
    const file = resolve(root, input('card'));
    const inside = relative(root, file);
    if (inside.startsWith('..') || isAbsolute(inside) || !file.endsWith('.svg')) throw new Error(`card must be an .svg file inside the workspace: "${input('card')}"`);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, card(localTime(now, place.tz).date, place));
    log(`wrote ${inside}`);
  }

  const text = sentences(result, place, now).join(' ');
  const next = result.next === null ? '' : new Date(result.next).toISOString();
  if (env.GITHUB_OUTPUT) await appendFile(env.GITHUB_OUTPUT, `ok=${result.ok}\nnext=${next}\nmessage=${text}\n`);
  if (env.GITHUB_STEP_SUMMARY) await appendFile(env.GITHUB_STEP_SUMMARY, `**${place.name}:** ${text}\n`);

  if (result.ok) log(text);
  else if (urgent === 'true') log(`::warning title=muhurat::${encode(`${text} Going ahead anyway, because this is urgent.`)}`);
  else log(`::${mode === 'block' ? 'error' : 'warning'} title=muhurat::${encode(text)}`);
  return result.ok || mode === 'warn' || urgent === 'true';
}

if (process.env.GITHUB_ACTIONS && process.env.INPUT_MODE !== undefined && !process.env.NODE_TEST_CONTEXT) {
  runAction(process.env).then((go) => (process.exitCode = go ? 0 : 1), (error) => {
    console.log(`::error title=muhurat::${encode(String(error instanceof Error ? error.message : error))}`);
    process.exitCode = 1;
  });
}

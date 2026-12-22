import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { runAction } from '../src/action.js';
import { card } from '../src/card.js';
import { main } from '../src/cli.js';
import { findPlace } from '../src/places.js';

const dir = mkdtempSync(join(tmpdir(), 'muhurat-'));
after(() => rmSync(dir, { recursive: true, force: true }));
const RAHU = Date.parse('2026-12-23T13:00:00+05:30');
const FINE = Date.parse('2026-12-23T11:00:00+05:30');
const cli = async (now, ...args) => { let out = ''; const code = await main(args, { now, out: (t) => (out += t) }); return { code, out }; };

test('the terminal answers in words and in exit codes', async () => {
  const no = await cli(RAHU);
  assert.equal(no.code, 1);
  assert.match(no.out, /^Bengaluru, 2026-12-23 13:00\nDon't deploy\.\nRahu Kaal until 13:4\d\.\nNext good time: 13:4\d\.\n$/);
  assert.deepEqual(await cli(FINE), { code: 0, out: 'Bengaluru, 2026-12-23 11:00\nGood time to deploy.\n' });
  assert.match((await cli(RAHU, '--at', '2026-12-22T12:10+05:30')).out, /Abhijit, the best part of the day/);
  assert.match((await cli(RAHU, '--at', '2026-12-25T17:00+05:30')).out, /Friday evening\. Go home\.\nNext good time: Saturday 2026-12-26, 00:00/);
  assert.equal((await cli(RAHU, '-a', '')).code, 0);
  assert.match((await cli(FINE, '-f', '2026-01-01..2030-01-01')).out, /No good time in the next 45 days/);
});

test('two-word cities, JSON, help and the card', async () => {
  const { ok, city, next } = JSON.parse((await cli(RAHU, 'New', 'York', '--json')).out);
  assert.deepEqual([ok, city, typeof next], [true, 'New York', 'string']);
  assert.match((await cli(RAHU, '--help')).out, /friday-evening/);
  assert.equal((await cli(RAHU, '--card', join(dir, 'x/card.svg'))).code, 0);
  assert.match(readFileSync(join(dir, 'x/card.svg'), 'utf8'), /Rahu Kaal 12:1\d to 13:4\d/);
});

test('the real program keeps "no" and "mistake" apart', () => {
  const run = (...args) => spawnSync(process.execPath, [fileURLToPath(new URL('../src/cli.js', import.meta.url)), ...args], { encoding: 'utf8' });
  assert.equal(run('--at', '2026-12-23T13:00+05:30').status, 1);
  assert.equal(run('--at', '2026-12-23T11:00+05:30').status, 0);
  for (const args of [['Atlantis'], ['--at', 'noon'], ['--at', '2026-12-23T13:00'], ['--at', '2026-99-23T13:00Z'], ['-a', 'mercury'], ['-f', 'x'], ['--card', 'x.png'], ['--nope']]) {
    const { status, stderr } = run(...args);
    assert.equal(status, 2, args.join(' '));
    assert.match(stderr, /^muhurat: [^\n]+\n$/);
  }
});

const action = async (inputs, now = RAHU) => {
  const log = [];
  const output = join(dir, `out-${Math.floor(performance.now() * 1000)}`);
  const env = { GITHUB_WORKSPACE: dir, GITHUB_OUTPUT: output, INPUT_AVOID: 'rahu, friday-evening', ...inputs };
  const go = await runAction(env, { now, log: (t) => log.push(t) });
  return { go, log: log.join('\n'), output: readFileSync(output, 'utf8') };
};

test('the action warns by default and never stops the job', async () => {
  const { go, log, output } = await action({});
  assert.equal(go, true);
  assert.match(log, /^::warning title=muhurat::Don't deploy\. Rahu Kaal/);
  assert.match(output, /^ok=false\nnext=2026-12-23T08:1\d:00\.000Z\nmessage=Don't deploy/);
});

test('block mode stops the job, unless it is urgent or the time is good', async () => {
  assert.equal((await action({ INPUT_MODE: 'block' })).go, false);
  assert.equal((await action({ INPUT_MODE: 'block' }, FINE)).go, true);
  const hotfix = await action({ INPUT_MODE: 'block', INPUT_URGENT: 'true' });
  assert.equal(hotfix.go, true);
  assert.match(hotfix.log, /because this is urgent/);
});

test('bad inputs fail loudly instead of quietly passing', async () => {
  for (const bad of [{ INPUT_MODE: 'blcok' }, { INPUT_URGENT: 'yes' }, { INPUT_AVOID: 'rahoo' }, { INPUT_CITY: 'x' }, { INPUT_FREEZE: 'soon' }, { INPUT_CARD: '../x.svg' }, { INPUT_CARD: '/etc/x.svg' }, { INPUT_CARD: 'x.png' }]) {
    await assert.rejects(action(bad), JSON.stringify(bad));
  }
});

test('the card is self-contained and handles every kind of day', () => {
  for (const [date, where] of [['2026-12-22', 'Bengaluru'], ['2026-12-23', 'Delhi'], ['2026-12-25', 'London'], ['2026-06-21', '69.65,18.96,Europe/Oslo'], ['2026-12-27', 'Tokyo']]) {
    const svg = card(date, findPlace(where));
    assert.ok(!/NaN|undefined|<script|href|\son\w+=/.test(svg), date);
    assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>\n'));
  }
  assert.match(card('2026-12-25', findPlace('Delhi')), /And it is Friday/);
  assert.match(card('2026-06-21', findPlace('69.65,18.96,Europe/Oslo')), /No sunrise today/);
  assert.ok(!card('2026-12-22', { ...findPlace('Delhi'), name: '<script>' }).includes('<script>'));
});

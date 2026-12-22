import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findPlace, localTime } from '../src/places.js';
import { parseFreeze, verdict } from '../src/verdict.js';

const home = findPlace('Bengaluru');
const ist = (text) => Date.parse(`${text}:00+05:30`);
const at = (text, rules, place = home) => verdict(ist(text), place, rules);
const clock = (time) => { const t = localTime(time, home.tz); return `${t.date} ${t.clock}`; };

test('Rahu Kaal says no, and names the minute it ends', () => {
  const v = at('2026-12-23T13:00');
  assert.equal(v.ok, false);
  assert.match(v.reasons[0].text, /^Rahu Kaal until 13:4[345]\.$/);
  assert.match(clock(v.next), /^2026-12-23 13:4[345]$/);
  assert.equal(verdict(v.next, home).ok, true, 'the promised time really is good');
  assert.equal(verdict(v.next - 60_000, home).ok, false, 'and it is the first one');
});

test('an ordinary morning is fine, and Abhijit is noticed', () => {
  const morning = at('2026-12-22T11:00');
  assert.deepEqual([morning.ok, morning.abhijit, morning.reasons.length], [true, false, 0]);
  assert.equal(at('2026-12-22T12:10').abhijit, true);
});

test('Friday evening waits for Saturday, or for Monday when weekends are off', () => {
  assert.match(clock(at('2026-12-25T17:00').next), /^2026-12-26 00:00$/);
  assert.match(clock(at('2026-12-25T17:00', { avoid: ['friday-evening', 'weekend', 'night'] }).next), /^2026-12-28 09:00$/);
  assert.equal(at('2026-12-25T15:59').ok, true);
});

test('freeze dates cover both ends and pile up with other reasons', () => {
  const rules = { avoid: ['rahu'], freeze: parseFreeze('2026-12-22..2026-12-24, 2026-12-31') };
  assert.deepEqual(at('2026-12-23T13:00', rules).reasons.map((r) => r.rule), ['freeze', 'rahu']);
  assert.equal(at('2026-12-24T23:59', rules).ok, false);
  assert.equal(at('2026-12-25T00:00', rules).ok, true);
  assert.match(clock(at('2026-12-22T09:00', rules).next), /^2026-12-25 00:00$/);
});

test('when no good time comes within 45 days it says so instead of guessing', () => {
  assert.equal(at('2026-12-23T10:00', { freeze: parseFreeze('2026-01-01..2030-01-01') }).next, null);
});

test('clock changes do not confuse it', () => {
  const ny = findPlace('New York');
  const v = verdict(Date.parse('2026-03-07T22:00:00-05:00'), ny, { avoid: ['weekend', 'night'] });
  const t = localTime(v.next, ny.tz);
  assert.equal(`${t.date} ${t.clock}`, '2026-03-09 09:00');
});

test('no rules means always yes; an unknown rule is a mistake', () => {
  assert.equal(at('2026-12-23T13:00', { avoid: [] }).ok, true);
  assert.throws(() => at('2026-12-23T13:00', { avoid: ['mercury'] }), /unknown rule "mercury"/);
});

test('freeze dates are read strictly', () => {
  assert.deepEqual(parseFreeze(''), []);
  assert.deepEqual(parseFreeze('2026-12-31'), [{ from: '2026-12-31', to: '2026-12-31' }]);
  for (const bad of ['tomorrow', '2026-02-30', '2026-12-31..2026-12-01', '2026-1-1', '2026-01-01..2026-01-02..2026-01-03', '..']) assert.throws(() => parseFreeze(bad), RangeError, bad);
});

/** Should you deploy right now, and if not, when? */

import { dayParts } from './day.js';
import { localTime } from './places.js';

/** @typedef {{ avoid?: string[], freeze?: { from: string, to: string }[], hours?: { from: number, to: number } }} Rules */
/** @typedef {{ rule: string, text: string }} Reason */
/** @typedef {{ ok: boolean, reasons: Reason[], abhijit: boolean, next: number | null, day: import('./day.js').Day | null }} Verdict */

const MINUTE = 60_000;
const SEARCH_DAYS = 45;

/** Every rule that can be switched on. */
export const RULES = {
  rahu: 'Rahu Kaal',
  yamaganda: 'Yamaganda',
  gulika: 'Gulika Kaal',
  'friday-evening': 'Friday from 16:00',
  weekend: 'Saturday and Sunday',
  night: 'outside working hours',
};
export const DEFAULT_AVOID = ['rahu', 'friday-evening'];

/**
 * @param {number} now @param {import('./places.js').Place} place @param {Rules} [rules] @returns {Verdict}
 */
export function verdict(now, place, rules = {}) {
  const check = checker(place, rules);
  const reasons = check(now);
  const { date } = localTime(now, place.tz);
  const day = dayParts(date, place);
  const abhijit = Boolean(day?.abhijit && now >= day.abhijit.start && now < day.abhijit.end);
  /** @type {number | null} */
  let next = reasons.length ? null : now;
  if (reasons.length) {
    // Walk forward minute by minute. Slow-looking, but it is right across clock changes.
    const start = Math.ceil((now + 1) / MINUTE) * MINUTE;
    for (let t = start; t < start + SEARCH_DAYS * 1440 * MINUTE; t += MINUTE) {
      if (!check(t).length) {
        next = t;
        break;
      }
    }
  }
  return { ok: !reasons.length, reasons, abhijit, next, day };
}

/** @param {import('./places.js').Place} place @param {Rules} rules @returns {(time: number) => Reason[]} */
function checker(place, { avoid = DEFAULT_AVOID, freeze = [], hours = { from: 9 * 60, to: 18 * 60 } }) {
  const on = new Set(avoid);
  for (const rule of on) if (!Object.hasOwn(RULES, rule)) throw new RangeError(`unknown rule "${rule}", try: ${Object.keys(RULES).join(', ')}`);
  /** @type {Map<string, import('./day.js').Day | null>} */
  const days = new Map();
  return (time) => {
    const { date, weekday, minutes } = localTime(time, place.tz);
    if (!days.has(date)) days.set(date, dayParts(date, place));
    const day = days.get(date);
    /** @type {Reason[]} */
    const reasons = [];
    const until = (/** @type {number} */ end) => localTime(Math.ceil(end / MINUTE) * MINUTE, place.tz).clock;
    const frozen = freeze.find(({ from, to }) => date >= from && date <= to);
    if (frozen) reasons.push({ rule: 'freeze', text: frozen.from === frozen.to ? `Deploys are frozen on ${frozen.from}.` : `Deploys are frozen from ${frozen.from} to ${frozen.to}.` });
    for (const [rule, name] of /** @type {['rahu'|'yamaganda'|'gulika', string][]} */ ([['rahu', 'Rahu Kaal'], ['yamaganda', 'Yamaganda'], ['gulika', 'Gulika Kaal']])) {
      if (on.has(rule) && day && time >= day[rule].start && time < day[rule].end) reasons.push({ rule, text: `${name} until ${until(day[rule].end)}.` });
    }
    if (on.has('friday-evening') && weekday === 5 && minutes >= 16 * 60) reasons.push({ rule: 'friday-evening', text: 'It is Friday evening. Go home.' });
    if (on.has('weekend') && weekday % 6 === 0) reasons.push({ rule: 'weekend', text: 'It is the weekend.' });
    if (on.has('night') && (minutes < hours.from || minutes >= hours.to)) reasons.push({ rule: 'night', text: 'It is outside working hours.' });
    return reasons;
  };
}

/** "rahu, weekend" @param {string} text */
export const parseList = (text) => text.split(/[\s,]+/).filter(Boolean);

/** "2026-12-24..2027-01-02, 2027-01-14" @param {string} text @returns {{ from: string, to: string }[]} */
export function parseFreeze(text) {
  return parseList(text).map((item) => {
    const [from, to = from, extra] = item.split('..');
    const real = (/** @type {string} */ d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(`${d}T00:00:00Z`).toISOString().startsWith(d);
    if (extra !== undefined || !real(from) || !real(to) || from > to) throw new RangeError(`"${item}" is not a date or a range like 2026-12-24..2027-01-02`);
    return { from, to };
  });
}

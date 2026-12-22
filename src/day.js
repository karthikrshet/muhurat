/**
 * The traditional parts of a day.
 *
 * Sunrise to sunset is cut into eight equal parts, and the weekday says which part is which. Abhijit
 * is the eighth of fifteen equal parts, the middle of the day, and is not counted on Wednesdays.
 */

import { sunTimes } from './sun.js';

/** Which eighth, Sunday first. */
const RAHU = [8, 2, 7, 5, 6, 4, 3];
const YAMAGANDA = [5, 4, 3, 2, 1, 7, 6];
const GULIKA = [7, 6, 5, 4, 3, 2, 1];

/** @typedef {{ start: number, end: number }} Span */
/** @typedef {{ date: string, weekday: number, sunrise: number, sunset: number, rahu: Span, yamaganda: Span, gulika: Span, abhijit: Span | null }} Day */

/** @param {string} date @param {import('./places.js').Place} place @returns {Day | null} null when the Sun does not rise or set */
export function dayParts(date, { lat, lon }) {
  const sun = sunTimes(date, lat, lon);
  if (!sun) return null;
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  const length = sun.sunset - sun.sunrise;
  const part = (/** @type {number} */ n, /** @type {number} */ of) => ({ start: sun.sunrise + ((n - 1) * length) / of, end: sun.sunrise + (n * length) / of });
  return {
    date,
    weekday,
    ...sun,
    rahu: part(RAHU[weekday], 8),
    yamaganda: part(YAMAGANDA[weekday], 8),
    gulika: part(GULIKA[weekday], 8),
    abhijit: weekday === 3 ? null : part(8, 15),
  };
}

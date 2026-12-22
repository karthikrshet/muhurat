/** Turn a verdict into plain sentences. */

import { localTime } from './places.js';

/** @param {import('./verdict.js').Verdict} result @param {import('./places.js').Place} place @param {number} now */
export function sentences(result, place, now) {
  if (result.ok) return [result.abhijit ? 'Deploy now. It is Abhijit, the best part of the day.' : 'Good time to deploy.'];
  const lines = ["Don't deploy.", ...result.reasons.map((reason) => reason.text)];
  if (result.next === null) lines.push('No good time in the next 45 days with these rules.');
  else {
    const here = localTime(now, place.tz);
    const then = localTime(result.next, place.tz);
    const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: place.tz }).format(result.next);
    lines.push(`Next good time: ${here.date === then.date ? '' : `${weekday} ${then.date}, `}${then.clock}.`);
  }
  return lines;
}

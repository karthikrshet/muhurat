/** Today's page from a wall calendar, as an SVG for a README. */

import { dayParts } from './day.js';
import { localTime } from './places.js';

/** @param {string} text */
export const escapeXml = (text) => text.replace(/[\u0000-\u001f\u007f]/g, ' ')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const n = (/** @type {number} */ v) => String(Math.round(v * 10) / 10);

/** @param {string} date YYYY-MM-DD @param {import('./places.js').Place} place */
export function card(date, place) {
  const day = dayParts(date, place);
  const when = new Date(`${date}T00:00:00Z`);
  const word = (/** @type {Intl.DateTimeFormatOptions} */ o) => new Intl.DateTimeFormat('en-GB', { ...o, timeZone: 'UTC' }).format(when);
  const clock = (/** @type {number} */ time) => localTime(Math.round(time / 60_000) * 60_000, place.tz).clock;
  const [left, width] = [232, 420];
  const x = (/** @type {number} */ time) => (day ? left + ((time - day.sunrise) / (day.sunset - day.sunrise)) * width : left);
  const block = (/** @type {import('./day.js').Span} */ { start, end }, /** @type {string} */ fill) =>
    `<rect x="${n(x(start))}" y="104" width="${n(x(end) - x(start))}" height="34" fill="${fill}"/>`;
  const key = (/** @type {number} */ at, /** @type {string} */ fill, /** @type {string} */ name, /** @type {import('./day.js').Span} */ span) =>
    `<rect x="${at}" y="171" width="12" height="12" rx="3" fill="${fill}"/><text x="${at + 18}" y="182" class="s">${name}</text><text x="${at + 18}" y="199" class="s b">${clock(span.start)} to ${clock(span.end)}</text>`;

  const friday = when.getUTCDay() === 5;
  const headline = !day ? 'No sunrise today' : `No deploys ${clock(day.rahu.start)} to ${clock(day.rahu.end)}`;
  const label = day ? `${place.name}, ${date}: Rahu Kaal ${clock(day.rahu.start)} to ${clock(day.rahu.end)}` : `${place.name}, ${date}: the Sun does not rise or set`;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 230" width="680" height="230" role="img" aria-labelledby="t">'
    + `<title id="t">${escapeXml(label)}</title>`
    + '<style>text{font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;fill:#2a2320}.s{font-size:12.5px;fill:#6b5f58}.b{font-weight:600;fill:#2a2320}.w{fill:#fff;text-anchor:middle}</style>'
    + '<rect x="4" y="16" width="672" height="210" rx="10" fill="#fffdf6" stroke="#e2d6c2" stroke-width="2"/>'
    // The tear-off leaf: red head, big numeral, wire rings.
    + '<path d="M14 26H194V66H14Z" fill="#c3202b"/>'
    + `<text x="104" y="53" class="w" style="fill:#fff" font-size="20" font-weight="700">${escapeXml(word({ month: 'long' }))}</text>`
    + `<text x="104" y="163" text-anchor="middle" font-size="108" font-weight="800" style="fill:${when.getUTCDay() === 0 ? '#c3202b' : '#2a2320'}">${when.getUTCDate()}</text>`
    + `<text x="104" y="199" text-anchor="middle" font-size="19" font-weight="600">${escapeXml(word({ weekday: 'long' }))}</text>`
    + [44, 84, 124, 164].map((at) => `<circle cx="${at}" cy="26" r="5" fill="#fffdf6"/><path d="M${at} 26V8" stroke="#8d8d8d" stroke-width="4" stroke-linecap="round"/>`).join('')
    + '<path d="M212 36V206" stroke="#e2d6c2" stroke-width="2" stroke-dasharray="4 5"/>'
    + `<text x="${left}" y="56" font-size="25" font-weight="800">${headline}</text>`
    + `<text x="${left}" y="80" class="s" style="font-size:14px">${escapeXml(place.name)}${friday ? '. And it is Friday, so not after 16:00 either.' : ''}</text>`
    + (day ? `<clipPath id="c"><rect x="${left}" y="104" width="${width}" height="34" rx="8"/></clipPath><g clip-path="url(#c)"><rect x="${left}" y="104" width="${width}" height="34" fill="#cfe8c9"/>`
      + `${day.abhijit ? '' : block(day.gulika, '#e9d9a6')}${block(day.yamaganda, '#f2b56b')}${day.abhijit ? block(day.abhijit, '#3f9b52') : ''}${block(day.rahu, '#c3202b')}</g>`
      + `<text x="${left}" y="156" class="s">sunrise ${clock(day.sunrise)}</text><text x="${left + width}" y="156" class="s" text-anchor="end">sunset ${clock(day.sunset)}</text>`
      + key(left, '#c3202b', 'Rahu Kaal', day.rahu) + key(left + 145, '#f2b56b', 'Yamaganda', day.yamaganda)
      + (day.abhijit ? key(left + 290, '#3f9b52', 'Abhijit, the best', day.abhijit) : key(left + 290, '#e9d9a6', 'Gulika Kaal', day.gulika)) : '')
    + '</svg>\n';
}

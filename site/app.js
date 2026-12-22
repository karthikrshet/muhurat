import { CITIES, DEFAULT_AVOID, RULES, card, localTime, verdict } from '../src/index.js';
import { sentences } from '../src/words.js';

const $ = (id) => document.getElementById(id);
for (const [id, { name }] of Object.entries(CITIES)) $('city').add(new Option(name, id));
for (const [rule, name] of Object.entries(RULES)) {
  const box = Object.assign(document.createElement('input'), { type: 'checkbox', value: rule, checked: DEFAULT_AVOID.includes(rule) });
  const label = document.createElement('label');
  label.append(box, name[0].toUpperCase() + name.slice(1));
  $('rules').append(label);
}
// Start in the first listed city that shares the visitor's time zone.
const here = Intl.DateTimeFormat().resolvedOptions().timeZone.replace('Calcutta', 'Kolkata');
const near = Object.entries(CITIES).find(([, place]) => place.tz === here);
if (near) $('city').value = near[0];

let shown = '';
let drawn = '';
function show() {
  const now = Date.now();
  const place = CITIES[$('city').value];
  const avoid = [...$('rules').querySelectorAll('input:checked')].map((box) => box.value);
  const result = verdict(now, place, { avoid });
  const [first, ...rest] = sentences(result, place, now);
  $('answer').textContent = result.ok ? 'Yes.' : 'No.';
  $('answer').className = result.ok ? 'yes' : 'no';
  $('why').textContent = result.ok ? first : rest.join(' ');
  const { date } = localTime(now, place.tz);
  if (drawn === date + place.name) return;
  drawn = date + place.name;
  const next = URL.createObjectURL(new Blob([card(date, place)], { type: 'image/svg+xml' }));
  $('card').src = next;
  $('card').alt = `Calendar page for ${place.name}, ${date}`;
  if (shown) URL.revokeObjectURL(shown);
  shown = next;
}
$('city').addEventListener('change', show);
$('rules').addEventListener('change', show);
setInterval(show, 20_000);
show();

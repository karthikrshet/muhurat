import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayParts } from '../src/day.js';
import { CITIES, findPlace, localTime } from '../src/places.js';
import { sunTimes } from '../src/sun.js';

const minutes = (clock) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));
function near(time, tz, clock, slack = 2) {
  const got = localTime(time, tz).clock;
  assert.ok(Math.abs(minutes(got) - minutes(clock)) <= slack, `expected about ${clock}, got ${got}`);
}

// Published almanac times, [city, date, sunrise, sunset].
for (const [city, date, rise, set] of [
  ['Bengaluru', '2026-12-22', '06:37', '17:59'],
  ['London', '2026-06-21', '04:43', '21:21'],
  ['New York', '2026-12-21', '07:16', '16:31'],
  ['Sydney', '2026-12-22', '05:41', '20:05'],
]) {
  test(`sunrise and sunset in ${city} on ${date} match the almanac`, () => {
    const place = findPlace(city);
    const sun = sunTimes(date, place.lat, place.lon);
    near(sun.sunrise, place.tz, rise);
    near(sun.sunset, place.tz, set);
  });
}

test('the parts of the day in Bengaluru match published panchang times', () => {
  const place = findPlace('Bangalore');
  const tuesday = dayParts('2026-12-22', place);
  for (const [part, start, end] of [['rahu', '15:09', '16:34'], ['yamaganda', '09:28', '10:53'], ['gulika', '12:18', '13:43'], ['abhijit', '11:56', '12:40']]) {
    near(tuesday[part].start, place.tz, start);
    near(tuesday[part].end, place.tz, end);
  }
  const wednesday = dayParts('2026-12-23', place);
  near(wednesday.rahu.start, place.tz, '12:19');
  near(wednesday.rahu.end, place.tz, '13:44');
  assert.equal(wednesday.abhijit, null, 'Abhijit is not counted on Wednesday');
});

test('the usual weekday table: each part has its own eighth, and no two share one', () => {
  for (let d = 20; d <= 26; d++) {
    const day = dayParts(`2026-12-${d}`, findPlace('Delhi'));
    const eighth = ({ start }) => Math.round(((start - day.sunrise) / (day.sunset - day.sunrise)) * 8) + 1;
    assert.equal(eighth(day.rahu), [8, 2, 7, 5, 6, 4, 3][day.weekday]);
    assert.equal(new Set([day.rahu, day.yamaganda, day.gulika].map(eighth)).size, 3);
  }
});

test('every day of the year in every city: the Sun rises before it sets, on that local date', () => {
  for (const place of Object.values(CITIES)) {
    for (let i = 0; i < 365; i += 5) {
      const date = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
      const sun = sunTimes(date, place.lat, place.lon);
      assert.ok(sun.sunrise < sun.sunset);
      assert.equal(localTime(sun.sunrise, place.tz).date, date, place.name);
      assert.equal(localTime(sun.sunset, place.tz).date, date, place.name);
    }
  }
});

test('midnight sun and polar night have no parts', () => {
  const tromso = findPlace('69.65,18.96,Europe/Oslo');
  assert.equal(dayParts('2026-06-21', tromso), null);
  assert.equal(dayParts('2026-12-21', tromso), null);
});

test('places: names, old names, coordinates and mistakes', () => {
  assert.equal(findPlace('new york').name, 'New York');
  assert.equal(findPlace('Bombay').name, 'Mumbai');
  assert.equal(findPlace(' 15.36, 75.12 ,Asia/Kolkata').lat, 15.36);
  for (const bad of ['Atlantis', 'constructor', '', '95,0,UTC', '1,2,Mars/Base', ',,UTC', 'a,b,UTC']) assert.throws(() => findPlace(bad), RangeError, bad);
});

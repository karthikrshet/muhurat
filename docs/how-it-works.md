# How the day is divided

Take the time from sunrise to sunset and cut it into eight equal parts. The weekday decides which part is which:

| | Sun | Mon | Tue | Wed | Thu | Fri | Sat |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Rahu Kaal | 8 | 2 | 7 | 5 | 6 | 4 | 3 |
| Yamaganda | 5 | 4 | 3 | 2 | 1 | 7 | 6 |
| Gulika Kaal | 7 | 6 | 5 | 4 | 3 | 2 | 1 |

*Abhijit* is the middle of the day: the eighth of fifteen equal parts. It is not counted on Wednesdays.

Because it follows the Sun, Rahu Kaal moves through the year and differs between cities. A fixed table such as "Monday 7:30 to 9:00" is only right on a day when the Sun rises at exactly 6 and sets at exactly 6.

## Sunrise

`src/sun.js` finds when the Sun's centre is 90.833 degrees from straight up. That is the moment its top edge touches a flat horizon, allowing for the bending of light by the air. Near the poles there are days with no sunrise or no sunset. Those days have no Rahu Kaal, and the other rules still work.

## The next good time

It walks forward one minute at a time until no rule objects. Local clocks jump twice a year in many countries, and walking real minutes gets that right without special cases. It stops looking after 45 days.

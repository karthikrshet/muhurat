/** Cities, and local time in them. */

/** @typedef {{ name: string, lat: number, lon: number, tz: string }} Place */

/** @type {Record<string, Place>} */
export const CITIES = Object.fromEntries(/** @type {[string, number, number, string][]} */ ([
  ['Bengaluru', 12.9716, 77.5946, 'Asia/Kolkata'], ['Mumbai', 19.076, 72.8777, 'Asia/Kolkata'],
  ['Delhi', 28.6139, 77.209, 'Asia/Kolkata'], ['Chennai', 13.0827, 80.2707, 'Asia/Kolkata'],
  ['Hyderabad', 17.385, 78.4867, 'Asia/Kolkata'], ['Kolkata', 22.5726, 88.3639, 'Asia/Kolkata'],
  ['Pune', 18.5204, 73.8567, 'Asia/Kolkata'], ['Ahmedabad', 23.0225, 72.5714, 'Asia/Kolkata'],
  ['Jaipur', 26.9124, 75.7873, 'Asia/Kolkata'], ['Kochi', 9.9312, 76.2673, 'Asia/Kolkata'],
  ['Lucknow', 26.8467, 80.9462, 'Asia/Kolkata'], ['Chandigarh', 30.7333, 76.7794, 'Asia/Kolkata'],
  ['Indore', 22.7196, 75.8577, 'Asia/Kolkata'], ['Coimbatore', 11.0168, 76.9558, 'Asia/Kolkata'],
  ['Mangaluru', 12.9141, 74.856, 'Asia/Kolkata'], ['Guwahati', 26.1445, 91.7362, 'Asia/Kolkata'],
  ['Kathmandu', 27.7172, 85.324, 'Asia/Kathmandu'], ['Colombo', 6.9271, 79.8612, 'Asia/Colombo'],
  ['Dhaka', 23.8103, 90.4125, 'Asia/Dhaka'], ['Dubai', 25.2048, 55.2708, 'Asia/Dubai'],
  ['Singapore', 1.3521, 103.8198, 'Asia/Singapore'], ['Tokyo', 35.6762, 139.6503, 'Asia/Tokyo'],
  ['Sydney', -33.8688, 151.2093, 'Australia/Sydney'], ['London', 51.5074, -0.1278, 'Europe/London'],
  ['Berlin', 52.52, 13.405, 'Europe/Berlin'], ['Toronto', 43.6532, -79.3832, 'America/Toronto'],
  ['New York', 40.7128, -74.006, 'America/New_York'], ['Austin', 30.2672, -97.7431, 'America/Chicago'],
  ['San Francisco', 37.7749, -122.4194, 'America/Los_Angeles'], ['Seattle', 47.6062, -122.3321, 'America/Los_Angeles'],
]).map(([name, lat, lon, tz]) => [key(name), { name, lat, lon, tz }]));
/** @type {Record<string, string>} */
const ALSO = { bangalore: 'bengaluru', bombay: 'mumbai', madras: 'chennai', calcutta: 'kolkata', newdelhi: 'delhi', cochin: 'kochi', mangalore: 'mangaluru', sf: 'sanfrancisco', nyc: 'newyork' };

/** @param {string} name */
function key(name) {
  return name.toLowerCase().replace(/[^a-z]/g, '');
}

/** A city name, or "lat,lon,Time/Zone". @param {string} text @returns {Place} */
export function findPlace(text) {
  const parts = text.split(',').map((part) => part.trim());
  if (parts.length === 3) {
    const [lat, lon] = parts.map(Number);
    if (parts[0] && parts[1] && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
      try {
        new Intl.DateTimeFormat('en', { timeZone: parts[2] });
        return { name: `${parts[0]}, ${parts[1]}`, lat, lon, tz: parts[2] };
      } catch { /* not a time zone: fall through to the message below */ }
    }
    throw new RangeError(`"${text}" is not latitude,longitude,Time/Zone, for example 15.36,75.12,Asia/Kolkata`);
  }
  const id = ALSO[key(text)] ?? key(text);
  if (!Object.hasOwn(CITIES, id)) {
    throw new RangeError(`"${text}" is not in the city list. Use latitude,longitude,Time/Zone, for example 15.36,75.12,Asia/Kolkata`);
  }
  return CITIES[id];
}

/** @type {Map<string, Intl.DateTimeFormat>} */
const clocks = new Map();
/**
 * What the wall says. @param {number} time @param {string} tz
 * @returns {{ date: string, weekday: number, minutes: number, clock: string }} Sunday is 0
 */
export function localTime(time, tz) {
  let format = clocks.get(tz);
  if (!format) {
    format = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
    clocks.set(tz, format);
  }
  const part = Object.fromEntries(format.formatToParts(time).map(({ type, value }) => [type, value]));
  const date = `${part.year}-${part.month}-${part.day}`;
  return { date, weekday: new Date(`${date}T00:00:00Z`).getUTCDay(), minutes: Number(part.hour) * 60 + Number(part.minute), clock: `${part.hour}:${part.minute}` };
}

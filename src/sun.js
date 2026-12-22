/**
 * Sunrise and sunset, from the NOAA solar equations. Good to about a minute between the polar
 * circles, which is as good as "sunrise" gets: hills and weather move it more than that.
 */

const RAD = Math.PI / 180;
const MINUTE = 60_000;
/** The Sun's centre is this far from straight up when its top edge touches the horizon, with refraction. */
const HORIZON = 90.833;

/** @param {number} time Unix milliseconds @returns {{ declination: number, equation: number }} degrees, minutes */
function sunAt(time) {
  const t = (time / 86_400_000 + 2440587.5 - 2451545) / 36525;
  const mean = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360;
  const anomaly = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  const eccentricity = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const centre = Math.sin(anomaly * RAD) * (1.914602 - t * (0.004817 + 0.000014 * t))
    + Math.sin(2 * anomaly * RAD) * (0.019993 - 0.000101 * t) + Math.sin(3 * anomaly * RAD) * 0.000289;
  const omega = 125.04 - 1934.136 * t;
  const longitude = mean + centre - 0.00569 - 0.00478 * Math.sin(omega * RAD);
  const tilt = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(omega * RAD);
  const y = Math.tan((tilt / 2) * RAD) ** 2;
  return {
    declination: Math.asin(Math.sin(tilt * RAD) * Math.sin(longitude * RAD)) / RAD,
    equation: (4 / RAD) * (y * Math.sin(2 * mean * RAD) - 2 * eccentricity * Math.sin(anomaly * RAD)
      + 4 * eccentricity * y * Math.sin(anomaly * RAD) * Math.cos(2 * mean * RAD)
      - 0.5 * y * y * Math.sin(4 * mean * RAD) - 1.25 * eccentricity ** 2 * Math.sin(2 * anomaly * RAD)),
  };
}

/**
 * @param {string} date YYYY-MM-DD, the local calendar day @param {number} lat @param {number} lon east is positive
 * @returns {{ sunrise: number, sunset: number } | null} Unix milliseconds, or null when the Sun does not rise or set
 */
export function sunTimes(date, lat, lon) {
  const midnight = Date.parse(`${date}T00:00:00Z`);
  const event = (/** @type {-1|1} */ side) => {
    let time = midnight + (720 - 4 * lon) * MINUTE;
    for (let i = 0; i < 3; i++) { // the Sun moves a little between noon and dusk, so refine
      const { declination, equation } = sunAt(time);
      const cos = Math.cos(HORIZON * RAD) / (Math.cos(lat * RAD) * Math.cos(declination * RAD)) - Math.tan(lat * RAD) * Math.tan(declination * RAD);
      if (Math.abs(cos) > 1) return NaN;
      time = midnight + (720 - 4 * lon - equation + (side * 4 * Math.acos(cos)) / RAD) * MINUTE;
    }
    return time;
  };
  const [sunrise, sunset] = [event(-1), event(1)];
  return Number.isNaN(sunrise) || Number.isNaN(sunset) ? null : { sunrise, sunset };
}

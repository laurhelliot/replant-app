// Sun position and shade maths.
const RAD = Math.PI / 180;

// WGS84 to the Dutch national grid (RD New), accurate to about a metre.
function toRD(lat, lng) {
  const p = 0.36 * (lat - 52.15517440), l = 0.36 * (lng - 5.38720621);
  const sum = terms => terms.reduce((s, [i, j, c]) => s + c * p ** i * l ** j, 0);
  return [
    155000 + sum([[0, 1, 190094.945], [1, 1, -11832.228], [2, 1, -114.221], [0, 3, -32.391], [1, 0, -0.705],
                  [3, 1, -2.340], [1, 3, -0.608], [0, 2, -0.008], [2, 3, 0.148]]),
    463000 + sum([[1, 0, 309056.544], [0, 2, 3638.893], [2, 0, 73.077], [1, 2, -157.984], [3, 0, 59.788],
                  [0, 1, 0.433], [2, 2, -6.439], [1, 1, -0.032], [0, 4, 0.092], [1, 4, -0.054]])
  ];
}

// Height of the sun above the horizon and its compass direction, in degrees.
function sunPosition(date, lat, lng) {
  const n = date.getTime() / 86400000 + 2440587.5 - 2451545.0;
  const L = 280.460 + 0.9856474 * n, g = (357.528 + 0.9856003 * n) * RAD;
  const lam = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD, eps = (23.439 - 4e-7 * n) * RAD;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
  const dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  const H = ((18.697374558 + 24.06570982441908 * n) * 15 + lng) * RAD - ra;
  const phi = lat * RAD;
  const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(phi) - Math.sin(phi) * Math.cos(H));
  return { altitude: alt / RAD, azimuth: (az / RAD + 360) % 360 };
}

// Every quarter hour with the sun at least 3 degrees up on a given day.
function sunPath(month, day, lat, lng) {
  const path = [];
  for (let m = 0; m < 24 * 60; m += 15) {
    const s = sunPosition(new Date(Date.UTC(2027, month - 1, day, 0, m)), lat, lng);
    if (s.altitude > 3) path.push(s);
  }
  return path;
}

// Hours of direct sun at ground level. surface(x, y) returns the height in metres, or NaN if unknown.
function sunHours(x, y, ground, surface, path) {
  let lit = 0;
  for (const s of path) {
    const dx = Math.sin(s.azimuth * RAD), dy = Math.cos(s.azimuth * RAD), rise = Math.tan(s.altitude * RAD);
    let blocked = false;
    for (let d = 0.5; d <= 80; d += 0.5) {
      const top = ground + 0.2 + d * rise;
      if (top > ground + 40) break;
      if (surface(x + dx * d, y + dy * d) > top) { blocked = true; break; }
    }
    if (!blocked) lit++;
  }
  return lit / 4;
}

function insidePolygon(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[0] > p[0]) !== (b[0] > p[0]) && p[1] < (b[1] - a[1]) * (p[0] - a[0]) / (b[0] - a[0]) + a[1]) inside = !inside;
  }
  return inside;
}

if (typeof module !== 'undefined') module.exports = { toRD, sunPosition, sunPath, sunHours, insidePolygon };

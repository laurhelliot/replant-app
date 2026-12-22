// Pure geometry helpers. Points are [lat, lng].
const R = 6378137;
function toXY(pts) {
  const lat0 = pts.reduce((s, p) => s + p[0], 0) / pts.length * Math.PI / 180;
  return pts.map(p => [R * (p[1] - pts[0][1]) * Math.PI / 180 * Math.cos(lat0),
                       R * (p[0] - pts[0][0]) * Math.PI / 180]);
}
function area(pts) {
  const q = toXY(pts);
  return Math.abs(q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
}
// Compass bearing the garden faces: away from the house side `i` (edge i to i+1), into the garden.
function facing(pts, i) {
  const q = toXY(pts), a = q[i], b = q[(i + 1) % q.length];
  let signed = 0;
  q.forEach((p, k) => { const n = q[(k + 1) % q.length]; signed += p[0] * n[1] - n[0] * p[1]; });
  const dx = b[0] - a[0], dy = b[1] - a[1], s = signed > 0 ? 1 : -1;
  const nx = -dy * s, ny = dx * s; // inward normal
  return (Math.atan2(nx, ny) * 180 / Math.PI + 360) % 360;
}
// Compass bearing from one point to another.
function bearing(from, to) {
  const q = toXY([from, to]);
  return (Math.atan2(q[1][0], q[1][1]) * 180 / Math.PI + 360) % 360;
}
const compass = d => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(d / 45) % 8];
if (typeof module !== 'undefined') module.exports = { area, facing, compass, bearing };

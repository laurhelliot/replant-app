const assert = require('assert');
const { toRD, sunPosition, sunPath, sunHours, insidePolygon } = require('../src/sun.js');
const near = (a, b, tol) => assert(Math.abs(a - b) <= tol, a + ' is not near ' + b);
// Grid reference point (Amersfoort) and a known Amsterdam landmark
near(toRD(52.15517440, 5.38720621)[0], 155000, 0.01);
near(toRD(52.37453, 4.88352)[0], 120700, 150); near(toRD(52.37453, 4.88352)[1], 487500, 150);
// Noon sun at midsummer and midwinter
const noon = d => sunPosition(new Date(d), 52.09, 5.12);
near(noon('2027-06-21T11:41:00Z').altitude, 61.35, 0.3); near(noon('2027-06-21T11:41:00Z').azimuth, 180, 2);
near(noon('2027-12-21T11:38:00Z').altitude, 14.47, 0.3);
// A 4 m wall just south of the point, running east to west
const wall = (x, y) => (y < -3 && y > -4 ? 4 : 0), open = () => 0;
const june = sunPath(6, 21, 52.09, 5.12), dec = sunPath(12, 21, 52.09, 5.12);
assert(sunHours(0, 0, 0, open, june) > 14 && sunHours(0, 0, 0, open, dec) > 5);
assert(sunHours(0, 0, 0, wall, dec) < 1);
assert(sunHours(0, 0, 0, wall, june) > 8);
assert(insidePolygon([1, 1], [[0, 0], [0, 2], [2, 2], [2, 0]]) && !insidePolygon([3, 1], [[0, 0], [0, 2], [2, 2], [2, 0]]));
console.log('sun ok');

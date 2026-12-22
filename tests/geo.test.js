const assert = require('assert');
const { area, facing, compass } = require('../src/geo.js');
// 10 m x 5 m garden near Utrecht
const lat = 52.09, lng = 5.12, dLat = 5 / 111319.49, dLng = 10 / (111319.49 * Math.cos(lat * Math.PI / 180));
const sq = [[lat, lng], [lat, lng + dLng], [lat + dLat, lng + dLng], [lat + dLat, lng]]; // S, E, N, W edges
assert(Math.abs(area(sq) - 50) < 0.5);
assert.deepStrictEqual([0, 1, 2, 3].map(i => compass(facing(sq, i))), ['north', 'west', 'south', 'east']);
const rev = [...sq].reverse(); // drawing direction must not matter
assert.strictEqual(compass(facing(rev, 2)), 'north');
console.log('geometry ok');
const { bearing } = require('../src/geo.js');
assert.strictEqual(Math.round(bearing(sq[0], sq[1])), 90); // due east
assert.strictEqual(Math.round(bearing(sq[0], sq[3])), 0);  // due north
console.log('bearing ok');

const $ = id => document.getElementById(id);
const map = L.map('map', { zoomControl: true, maxZoom: 22 }).setView([52.16, 5.39], 8);
L.tileLayer('https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/Actueel_orthoHR/EPSG:3857/{z}/{x}/{y}.jpeg', {
  maxZoom: 22, maxNativeZoom: 21,
  attribution: 'Aerial photo: Beeldmateriaal.nl via PDOK, CC BY 4.0'
}).on('tileerror', () => { $('hint').textContent = 'The aerial photo is not loading. Check your connection.'; }).addTo(map);

let pts = [], house = null, closed = false, address = '';
const layer = L.layerGroup().addTo(map);

function draw() {
  layer.clearLayers();
  if (closed) {
    L.polygon(pts, { color: '#fff', weight: 2, fillColor: '#2f5d3a', fillOpacity: 0.3, interactive: false }).addTo(layer);
    pts.forEach((p, i) => {
      const edge = [p, pts[(i + 1) % pts.length]];
      L.polyline(edge, { color: i === house ? '#ffb000' : '#fff', weight: i === house ? 7 : 3, interactive: false }).addTo(layer);
      L.polyline(edge, { weight: 28, opacity: 0 }).on('click', e => { L.DomEvent.stop(e); house = i; draw(); }).addTo(layer);
    });
  } else if (pts.length) {
    L.polyline(pts, { color: '#fff', weight: 3, interactive: false }).addTo(layer);
  }
  pts.forEach(p => L.circleMarker(p, { radius: 6, color: '#2f5d3a', fillColor: '#fff', fillOpacity: 1, interactive: false }).addTo(layer));

  $('done').disabled = closed || pts.length < 3;
  $('undo').disabled = !pts.length;
  $('reset').disabled = !pts.length;
  $('save').disabled = house === null;
  $('hint').textContent = !closed ? 'Zoom in, then tap each corner of your garden.' :
    house === null ? 'Now tap the side of the outline where your house is.' : 'Looks good? Save your garden.';
  $('result').textContent = closed ? 'About ' + Math.round(area(pts)) + ' m²' +
    (house === null ? '' : ', facing ' + compass(facing(pts, house))) : '';
}

map.on('click', e => {
  if (closed) return;
  if (map.getZoom() < 18) { $('hint').textContent = 'Zoom in closer first, or search your address.'; return; }
  pts.push([e.latlng.lat, e.latlng.lng]); draw();
});
$('done').onclick = () => { closed = true; draw(); };
$('undo').onclick = () => { if (closed) { closed = false; house = null; } else pts.pop(); draw(); };
$('reset').onclick = () => { pts = []; house = null; closed = false; draw(); };

$('search').onsubmit = async e => {
  e.preventDefault();
  const q = $('q').value.trim();
  if (!q) return;
  $('hint').textContent = 'Searching…';
  try {
    const res = await fetch('https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?fq=type:adres&rows=1&q=' + encodeURIComponent(q));
    if (!res.ok) throw new Error(res.status);
    const doc = (await res.json()).response.docs[0];
    const m = doc && /POINT\(([\d.]+) ([\d.]+)\)/.exec(doc.centroide_ll);
    if (!m) { $('hint').textContent = 'Address not found. Try street, number and town.'; return; }
    pts = []; house = null; closed = false; address = doc.weergavenaam;
    map.setView([+m[2], +m[1]], 20);
    draw();
  } catch (err) {
    $('hint').textContent = 'The address search did not work. You can also zoom in on the map.';
  }
};

// Saves a small file that the next screens will read.
$('save').onclick = () => {
  const bearing = facing(pts, house);
  const data = { address, outline: pts, houseSide: house, areaM2: Math.round(area(pts)), facingDegrees: Math.round(bearing), facing: compass(bearing) };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = 'my-garden.json';
  a.click();
};
draw();

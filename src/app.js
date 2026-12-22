const $ = id => document.getElementById(id);
const map = L.map('map', { zoomControl: true, maxZoom: 22 }).setView([52.16, 5.39], 8);
L.tileLayer('https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/Actueel_orthoHR/EPSG:3857/{z}/{x}/{y}.jpeg', {
  maxZoom: 22, maxNativeZoom: L.Browser.retina ? 20 : 21, detectRetina: true,
  attribution: 'Aerial photo: Beeldmateriaal.nl via PDOK, CC BY 4.0'
}).on('tileerror', () => { $('hint').textContent = 'The aerial photo is not loading. Check your connection.'; }).addTo(map);

let pts = [], house = null, closed = false, address = '';
const layer = L.layerGroup().addTo(map);

// Keep tap positions right when the bars around the map change height.
new ResizeObserver(() => map.invalidateSize({ pan: false })).observe($('map'));

const KEY = 'replant-garden';
let step = 'outline', photos = [], pending = null;
let season = 'june', shade = null, shadeRun = 0;

function store() {
  try { localStorage.setItem(KEY, JSON.stringify({ address, pts, house, closed, step, photos })); }
  catch (err) { $('hint').textContent = 'Your phone could not keep this. Tap Save to keep a copy.'; }
}

function draw() {
  layer.clearLayers();
  if (closed) {
    L.polygon(pts, { color: '#fff', weight: 2, fillColor: '#2f5d3a', fillOpacity: 0.3, interactive: false }).addTo(layer);
    pts.forEach((p, i) => {
      const edge = [p, pts[(i + 1) % pts.length]];
      L.polyline(edge, { color: i === house ? '#ffb000' : '#fff', weight: i === house ? 7 : 3, interactive: false }).addTo(layer);
      // Wide invisible line for choosing the house side; off in the photo step so it does not swallow taps.
      if (step === 'outline') L.polyline(edge, { weight: 28, opacity: 0 }).on('click', e => { L.DomEvent.stop(e); house = i; draw(); }).addTo(layer);
    });
  } else if (pts.length) {
    L.polyline(pts, { color: '#fff', weight: 3, interactive: false }).addTo(layer);
  }
  pts.forEach(p => L.circleMarker(p, { radius: 6, color: '#2f5d3a', fillColor: '#fff', fillOpacity: 1, interactive: false }).addTo(layer));

  $('done').disabled = closed || pts.length < 3;
  $('undo').disabled = !pts.length;
  $('reset').disabled = !pts.length;
  const photoStep = step === 'photos';
  const sunStep = step === 'sun';
  ['done', 'undo', 'reset', 'next'].forEach(id => $(id).hidden = step !== 'outline');
  ['add', 'sun'].forEach(id => $(id).hidden = !photoStep);
  $('back').hidden = step === 'outline';
  $('save').hidden = !sunStep;
  $('seasons').hidden = !sunStep;
  Object.keys(SEASONS).forEach(s => $(s).setAttribute('aria-pressed', s === season));
  $('thumbs').hidden = !photoStep || !photos.length;
  $('search').hidden = step !== 'outline';
  $('title').textContent = sunStep ? 'Sun and shade' : photoStep ? 'Add your photos' : 'Draw your garden';
  $('next').disabled = house === null;
  $('add').disabled = !!pending;
  if (photoStep) drawPhotos();
  $('hint').textContent = sunStep ? sunText() : photoStep ? (!pending ? (photos.length ? 'Add another photo, or save your garden.' : 'Add a photo of your garden.') :
      !pending.at ? 'Tap the spot where you stood.' : 'Now tap what you were looking at.') :
    !closed ? 'Zoom in, then tap each corner of your garden.' :
    house === null ? 'Now tap the side of the outline where your house is.' : 'Looks good? Go on to photos.';
  $('result').textContent = closed ? 'About ' + Math.round(area(pts)) + ' m²' +
    (house === null ? '' : ', facing ' + compass(facing(pts, house))) : '';
  if (sunStep && shade && !shade.error) L.imageOverlay(shade.image, shade.bounds, { opacity: 0.65 }).addTo(layer);
  store();
}

// A numbered pin with an arrow showing where the camera pointed.
function pin(p, n) {
  const arrow = p.bearing === undefined ? '' : '<div class="arrow" style="transform:rotate(' + p.bearing + 'deg)"></div>';
  L.marker(p.at, { interactive: false, icon: L.divIcon({ className: 'pin', iconSize: [28, 28], html: arrow + '<b>' + n + '</b>' }) }).addTo(layer);
}

// Words under the title in the sun step.
function sunText() {
  if (!shade) return 'Working out the sun. This can take a few seconds.';
  if (shade.error) return shade.error;
  const p = shade.percent;
  return 'Yellow: 6+ hours of sun (' + p.sun + '%). Orange: 3–6 hours (' + p.part + '%). Purple: under 3 (' + p.shade + '%).' +
    (p.covered ? ' Grey: under a roof or tree (' + p.covered + '%).' : '');
}

async function showSun() {
  const run = ++shadeRun;
  shade = null; draw();
  await new Promise(done => setTimeout(done, 50)); // let the screen update first
  let result;
  try { result = await shadeMap(pts, season); }
  catch (err) { result = { error: 'The height map did not load. Tap a month to try again.' }; }
  if (run !== shadeRun || step !== 'sun') return;
  shade = result; draw();
}

function drawPhotos() {
  photos.forEach((p, i) => pin(p, i + 1));
  if (pending && pending.at) pin(pending, photos.length + 1);
  $('thumbs').replaceChildren(...photos.map((p, i) => {
    const b = document.createElement('button');
    b.className = 'thumb';
    b.setAttribute('aria-label', 'Remove photo ' + (i + 1));
    const img = new Image(); img.src = p.image; img.alt = 'Photo ' + (i + 1);
    b.append(img, (i + 1) + ' ✕');
    b.onclick = () => { if (confirm('Remove photo ' + (i + 1) + '?')) { photos.splice(i, 1); draw(); } };
    return b;
  }));
}

// Shrinks a photo so several fit in the phone's storage.
async function shrink(file) {
  const img = new Image(), url = URL.createObjectURL(file);
  img.src = url;
  await img.decode();
  const k = Math.min(1, 1280 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  return c.toDataURL('image/jpeg', 0.75);
}

map.on('click', e => {
  if (step === 'photos') {
    if (!pending) return;
    const here = [e.latlng.lat, e.latlng.lng];
    if (!pending.at) pending.at = here;
    else { pending.bearing = Math.round(bearing(pending.at, here)); photos.push(pending); pending = null; }
    draw();
    return;
  }
  if (closed) return;
  if (map.getZoom() < 18) { $('hint').textContent = 'Zoom in closer first, or search your address.'; return; }
  pts.push([e.latlng.lat, e.latlng.lng]); draw();
});
$('done').onclick = () => { closed = true; draw(); };
$('undo').onclick = () => { if (closed) { closed = false; house = null; } else pts.pop(); draw(); };
$('reset').onclick = () => {
  if (photos.length && !confirm('This also removes your photos. Clear everything?')) return;
  pts = []; house = null; closed = false; photos = []; draw();
};
$('next').onclick = () => { step = 'photos'; draw(); };
$('back').onclick = () => { step = step === 'sun' ? 'photos' : 'outline'; pending = null; draw(); };
$('sun').onclick = () => { step = 'sun'; pending = null; showSun(); };
Object.keys(SEASONS).forEach(s => $(s).onclick = () => { season = s; showSun(); });
$('add').onclick = () => $('file').click();
$('file').onchange = async () => {
  const file = $('file').files[0];
  $('file').value = '';
  if (!file) return;
  try { pending = { image: await shrink(file) }; draw(); }
  catch (err) { $('hint').textContent = 'That photo could not be opened. Try another one.'; }
};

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
    if (photos.length && !confirm('A new address removes your photos. Continue?')) { draw(); return; }
    pts = []; house = null; closed = false; photos = []; address = doc.weergavenaam;
    map.setView([+m[2], +m[1]], 20);
    draw();
  } catch (err) {
    $('hint').textContent = 'The address search did not work. You can also zoom in on the map.';
  }
};

// Saves a copy of the garden as a file.
$('save').onclick = () => {
  const bearing = facing(pts, house);
  const data = { address, photos, sunSeason: season, sunShare: shade && shade.percent, outline: pts, houseSide: house, areaM2: Math.round(area(pts)), facingDegrees: Math.round(bearing), facing: compass(bearing) };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = 'my-garden.json';
  a.click();
};

// Pick up where you left off.
try {
  const kept = JSON.parse(localStorage.getItem(KEY));
  if (kept && kept.pts.length) {
    ({ address, pts, house, closed, step, photos } = kept);
    map.fitBounds(pts, { maxZoom: 20 });
  }
} catch (err) { /* start fresh */ }
if (step === 'sun') showSun(); else draw();

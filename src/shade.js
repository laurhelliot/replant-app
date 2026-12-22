// Loads the national height model (AHN) and draws hours of sun over the garden.
const AHN = 'https://service.pdok.nl/rws/ahn/wcs/v1_0?service=WCS&request=GetCoverage';
const SEASONS = { june: [6, 21], march: [3, 21], december: [12, 21] };
const SHADES = { sun: '#ffd23f', part: '#f07c12', shade: '#4b3f9e', covered: '#8a8a8a' };
let heights = null;

async function readTiff(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(res.status);
  const img = await (await GeoTIFF.fromArrayBuffer(await res.arrayBuffer())).getImage();
  return { data: (await img.readRasters())[0], w: img.getWidth(), h: img.getHeight(), origin: img.getOrigin(), res: img.getResolution() };
}

async function loadHeights(outline) {
  const key = JSON.stringify(outline);
  if (heights && heights.key === key) return heights;
  const rd = outline.map(p => toRD(p[0], p[1]));
  const x0 = Math.floor(Math.min(...rd.map(p => p[0])) - 80), x1 = Math.ceil(Math.max(...rd.map(p => p[0])) + 80);
  const y0 = Math.floor(Math.min(...rd.map(p => p[1])) - 80), y1 = Math.ceil(Math.max(...rd.map(p => p[1])) + 80);
  if (x1 - x0 > 500 || y1 - y0 > 500) throw new Error('too big');
  let tif;
  try {
    tif = await readTiff(AHN + '&version=2.0.1&coverageid=dsm_05m&format=image/tiff&subset=x(' + x0 + ',' + x1 + ')&subset=y(' + y0 + ',' + y1 + ')');
  } catch (err) {
    // Older request style, in case the first one returns a file we cannot read.
    tif = await readTiff(AHN + '&version=1.0.0&coverage=dsm_05m&format=image/tiff&crs=EPSG:28992&bbox=' + [x0, y0, x1, y1].join(',') +
      '&width=' + (x1 - x0) * 2 + '&height=' + (y1 - y0) * 2);
  }
  const surface = (x, y) => {
    const c = Math.floor((x - tif.origin[0]) / tif.res[0]), r = Math.floor((y - tif.origin[1]) / tif.res[1]);
    if (c < 0 || r < 0 || c >= tif.w || r >= tif.h) return NaN;
    const v = tif.data[r * tif.w + c];
    return v > -20 && v < 500 ? v : NaN;
  };
  return (heights = { key, surface });
}

// Returns an image for the map plus the share of the garden in each class.
async function shadeMap(outline, season) {
  const { surface } = await loadHeights(outline);
  const lats = outline.map(p => p[0]), lngs = outline.map(p => p[1]);
  const south = Math.min(...lats), north = Math.max(...lats), west = Math.min(...lngs), east = Math.max(...lngs);
  const h = Math.max(1, Math.ceil((north - south) * 111320 / 0.5));
  const w = Math.max(1, Math.ceil((east - west) * 111320 * Math.cos(south * RAD) / 0.5));
  const cells = [];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    const lat = north - (r + 0.5) * (north - south) / h, lng = west + (c + 0.5) * (east - west) / w;
    if (insidePolygon([lat, lng], outline)) { const [x, y] = toRD(lat, lng); cells.push({ r, c, x, y, z: surface(x, y) }); }
  }
  const known = cells.map(k => k.z).filter(z => !Number.isNaN(z)).sort((a, b) => a - b);
  if (!known.length) throw new Error('no heights');
  const ground = known[Math.floor(known.length * 0.1)];
  const path = sunPath(...SEASONS[season], south, west);
  const canvas = document.createElement('canvas');
  canvas.width = w * 8; canvas.height = h * 8;
  const ctx = canvas.getContext('2d');
  const count = { sun: 0, part: 0, shade: 0, covered: 0 };
  for (const k of cells) {
    let kind = 'covered';
    if (!(k.z > ground + 2)) {
      const hours = sunHours(k.x, k.y, ground, surface, path);
      kind = hours >= 6 ? 'sun' : hours >= 3 ? 'part' : 'shade';
    }
    count[kind]++;
    ctx.fillStyle = SHADES[kind];
    ctx.fillRect(k.c * 8, k.r * 8, 8, 8);
  }
  const percent = {};
  for (const k in count) percent[k] = Math.round(100 * count[k] / cells.length);
  return { image: canvas.toDataURL(), bounds: [[south, west], [north, east]], percent };
}

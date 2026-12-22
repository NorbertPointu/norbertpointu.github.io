// Fichiers GPX : lecture, distance, simplification, aperçu.
// Un point = [latitude, longitude]. « flat » = [lat, lon, lat, lon…] × 100 000, format lu par la montre.

const RAD = Math.PI / 180;

export function parseGpx(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  let nodes = [...doc.getElementsByTagName('trkpt')];
  if (!nodes.length) nodes = [...doc.getElementsByTagName('rtept')];
  const points = nodes.map(n => [Number(n.getAttribute('lat')), Number(n.getAttribute('lon'))])
    .filter(p => isFinite(p[0]) && isFinite(p[1]));
  const name = doc.querySelector('trk > name, rte > name, metadata > name')?.textContent?.trim();
  return {points, name};
}

/** Distance en mètres (haversine). */
export function distance([lat1, lon1], [lat2, lon2]) {
  const h = Math.sin((lat2 - lat1) * RAD / 2) ** 2 +
    Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin((lon2 - lon1) * RAD / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

export const totalDistance = points =>
  points.slice(1).reduce((sum, p, i) => sum + distance(points[i], p), 0);

/** Douglas-Peucker : retire les points à moins de `tolerance` mètres du trait, jusqu'à `max` points. */
export function simplify(points, max, tolerance) {
  const cosLat = Math.cos(points[0][0] * RAD);
  const meters = points.map(p => [p[1] * 111320 * cosLat, p[0] * 110540]);
  let out = keepPoints(points, meters, tolerance);
  while (out.length > max) {
    tolerance *= 1.5;
    out = keepPoints(points, meters, tolerance);
  }
  return out;
}

function keepPoints(points, meters, tolerance) {
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [x1, y1] = meters[a], [x2, y2] = meters[b];
    const dx = x2 - x1, dy = y2 - y1, length = Math.hypot(dx, dy) || 1;
    let far = 0, at = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * meters[i][0] - dx * meters[i][1] + x2 * y1 - y2 * x1) / length;
      if (d > far) { far = d; at = i; }
    }
    if (far > tolerance) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

export const toFlat = points => points.flatMap(p => [Math.round(p[0] * 1e5), Math.round(p[1] * 1e5)]);

function fromFlat(flat) {
  const points = [];
  for (let i = 0; i < flat.length; i += 2) points.push([flat[i] / 1e5, flat[i + 1] / 1e5]);
  return points;
}

/** Dessin de la route dans un carré SVG de 96 × 96. */
export function previewSvg(flat) {
  if (!flat || flat.length < 4) return '';
  let points = fromFlat(flat);
  if (points.length > 300) points = simplify(points, 300, 2);
  const lats = points.map(p => p[0]), lons = points.map(p => p[1]);
  const south = Math.min(...lats), north = Math.max(...lats), west = Math.min(...lons), east = Math.max(...lons);
  const k = Math.cos(south * RAD), scale = 80 / Math.max(north - south, (east - west) * k, 1e-5);
  const path = points.map(([lat, lon]) =>
    (8 + (lon - west) * k * scale).toFixed(1) + ',' + (88 - (lat - south) * scale).toFixed(1)).join(' ');
  return '<polyline points="' + path + '" fill="none" stroke="#3d9bff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>';
}

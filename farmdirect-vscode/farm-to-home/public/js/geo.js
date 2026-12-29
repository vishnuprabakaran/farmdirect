/**
 * Client-side India boundary check and SVG map coordinate projection.
 */

export const INDIA_POLYGON = [
  [35.5, 74.5],
  [37.1, 74.7],
  [35.5, 77.8],
  [34.5, 79.0],
  [32.5, 78.8],
  [31.2, 79.2],
  [30.2, 81.0],
  [28.7, 80.1],
  [27.5, 83.0],
  [27.1, 88.0],
  [28.1, 88.6],
  [27.0, 88.9],
  [27.9, 91.6],
  [29.3, 96.0],
  [27.8, 97.4],
  [25.7, 95.1],
  [23.8, 94.3],
  [21.9, 93.0],
  [23.0, 91.1],
  [24.2, 91.1],
  [24.5, 92.2],
  [25.1, 92.4],
  [25.2, 89.8],
  [26.6, 88.4],
  [25.8, 87.9],
  [25.15, 89.0],
  [24.8, 88.0],
  [24.2, 88.4],
  [23.3, 88.6],
  [22.8, 89.0],
  [21.6, 88.1],
  [19.75, 85.95],
  [17.7, 83.3],
  [17.0, 82.35],
  [16.45, 82.15],
  [15.8, 80.8],
  [13.1, 80.35],
  [10.3, 79.95],
  [8.0, 77.5],
  [8.5, 76.85],
  [8.85, 76.5],
  [9.5, 76.2],
  [11.9, 75.25],
  [12.4, 74.85],
  [13.0, 74.7],
  [15.4, 73.7],
  [17.0, 73.15],
  [18.6, 72.7],
  [19.0, 72.65],
  [19.8, 72.6],
  [20.8, 72.75],
  [21.6, 72.2],
  [20.6, 71.0],
  [20.85, 70.25],
  [21.6, 69.5],
  [22.4, 68.9],
  [23.8, 68.2],
  [24.7, 71.0],
  [26.9, 69.5],
  [28.0, 70.5],
  [30.0, 73.8],
  [32.4, 74.5],
  [34.0, 73.9]
];

export const MAP_BOUNDS = {
  minLat: 5.5,
  maxLat: 38.5,
  minLng: 66.0,
  maxLng: 99.0,
  width: 340,
  height: 320
};

export function latLngToSvg(lat, lng) {
  const x =
    ((lng - MAP_BOUNDS.minLng) / (MAP_BOUNDS.maxLng - MAP_BOUNDS.minLng)) *
    MAP_BOUNDS.width;
  const y =
    ((MAP_BOUNDS.maxLat - lat) / (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat)) *
    MAP_BOUNDS.height;
  return { x, y };
}

export function svgToLatLng(x, y) {
  const lng =
    MAP_BOUNDS.minLng +
    (x / MAP_BOUNDS.width) * (MAP_BOUNDS.maxLng - MAP_BOUNDS.minLng);
  const lat =
    MAP_BOUNDS.maxLat -
    (y / MAP_BOUNDS.height) * (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat);
  return {
    lat: Math.round(lat * 10000) / 10000,
    lng: Math.round(lng * 10000) / 10000
  };
}

function pointInPolygon(lat, lng, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [yi, xi] = polygon[i];
    const [yj, xj] = polygon[j];
    const intersect =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isInsideIndia(lat, lng) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (pointInPolygon(lat, lng, INDIA_POLYGON)) return true;
  if (lat >= 6.7 && lat <= 13.7 && lng >= 92.1 && lng <= 94.0) return true;
  if (lat >= 8.2 && lat <= 12.4 && lng >= 71.6 && lng <= 73.8) return true;
  return false;
}

export function nearestPresetLabel(lat, lng, presets = []) {
  let best = null;
  let bestScore = Infinity;
  for (const loc of presets) {
    const score = (loc.lat - lat) ** 2 + (loc.lng - lng) ** 2;
    if (score < bestScore) {
      bestScore = score;
      best = loc;
    }
  }
  if (!best) return `India (${lat.toFixed(2)}, ${lng.toFixed(2)})`;
  return bestScore < 0.08
    ? best.label
    : `Near ${best.label} (${lat.toFixed(2)}, ${lng.toFixed(2)})`;
}

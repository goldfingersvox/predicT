import type { ShapesGeoJSON } from '@tashboard/shared';

export type LngLat = [number, number];
export type Polyline = LngLat[];

const LNG_SCALE = Math.cos((42.34 * Math.PI) / 180);
const SEARCH_WINDOW = 200;

export function distanceSquared(prevPoint: LngLat, nextPoint: LngLat): number {
  const distanceX = (prevPoint[0] - nextPoint[0]) * LNG_SCALE;
  const distanceY = prevPoint[1] - nextPoint[1];
  return distanceX * distanceX + distanceY * distanceY;
}

export function buildLineIndex(geojson: ShapesGeoJSON): Map<string, Polyline[]> {
  const index = new Map<string, Polyline[]>();
  for (const feature of geojson.features) {
    const line = feature.properties.line;
    const polylines = index.get(line) ?? [];
    polylines.push(feature.geometry.coordinates);
    index.set(line, polylines);
  }
  return index;
}

export function nearestOnRoute(
  point: LngLat,
  polylines: Polyline[]
): { polyline: Polyline; index: number } | null {
  let closest: { polyline: Polyline; index: number } | null = null;
  let closestDistance = Infinity;
  for (const polyline of polylines) {
    for (let cornerIndex = 0; cornerIndex < polyline.length; cornerIndex++) {
      const distance = distanceSquared(point, polyline[cornerIndex]);
      if (distance < closestDistance) {
        closestDistance = distance;
        closest = { polyline, index: cornerIndex };
      }
    }
  }
  return closest;
}

export function snapNearIndex(point: LngLat, polyline: Polyline, previousIndex: number): number {
  const windowStart = Math.max(0, previousIndex - SEARCH_WINDOW);
  const windowEnd = Math.min(polyline.length - 1, previousIndex + SEARCH_WINDOW);

  let closestIndex = previousIndex;
  let closestDistance = Infinity;
  for (let cornerIndex = windowStart; cornerIndex <= windowEnd; cornerIndex++) {
    const distance = distanceSquared(point, polyline[cornerIndex]);
    if (distance < closestDistance) {
      closestDistance = distance;
      closestIndex = cornerIndex;
    }
  }
  return closestIndex;
}

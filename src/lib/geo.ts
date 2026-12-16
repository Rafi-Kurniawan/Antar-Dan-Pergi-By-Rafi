import type { LatLng, TitikSerah, Zona } from '../types/domain';

const EARTH_RADIUS_KM = 6371;
// Urban street grid winding factor vs straight-line distance (approximates OSRM road distance)
const ROAD_FACTOR = 1.32;

export function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function roadDistanceKm(a: LatLng, b: LatLng): number {
  return haversineKm(a, b) * ROAD_FACTOR;
}

/**
 * Ray-casting Point-in-Polygon check (PRD F-S1)
 */
export function isPointInPolygon(point: LatLng, polygon: LatLng[]): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  const x = point.lng;
  const y = point.lat;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].lng;
    const yi = polygon[i].lat;
    const xj = polygon[j].lng;
    const yj = polygon[j].lat;

    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }

  return inside;
}

export function detectZoneForPoint(point: LatLng, zones: Zona[]): Zona | null {
  for (const zona of zones) {
    if (isPointInPolygon(point, zona.area)) {
      return zona;
    }
  }
  return null;
}

export function findNearestTitikSerah(
  point: LatLng,
  titikSerahList: TitikSerah[]
): { titik: TitikSerah; jarakKm: number } | null {
  if (titikSerahList.length === 0) return null;
  let best = titikSerahList[0];
  let bestDist = haversineKm(point, best.lokasi);

  for (let i = 1; i < titikSerahList.length; i++) {
    const d = haversineKm(point, titikSerahList[i].lokasi);
    if (d < bestDist) {
      bestDist = d;
      best = titikSerahList[i];
    }
  }
  return { titik: best, jarakKm: Number((bestDist * ROAD_FACTOR).toFixed(2)) };
}

export function getPolygonCentroid(polygon: LatLng[]): LatLng {
  if (polygon.length === 0) return { lat: -7.6716, lng: 109.6544 };
  let lat = 0;
  let lng = 0;
  for (const p of polygon) {
    lat += p.lat;
    lng += p.lng;
  }
  return { lat: lat / polygon.length, lng: lng / polygon.length };
}

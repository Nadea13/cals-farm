import { sqMetersToSqWah } from "./area";

export interface GeoPoint {
  lat: number;
  lng: number;
}

const EARTH_RADIUS_M = 6378137;
const DEG_TO_RAD = Math.PI / 180;

/**
 * Calculate polygon geodesic area on the WGS84 sphere (m²).
 * Equivalent to standard GIS / Leaflet GeometryUtil geodesic area formula.
 * Order-invariant (clockwise or counter-clockwise).
 */
export function calculateGeodesicAreaSqMeters(points: GeoPoint[]): number {
  if (points.length < 3) return 0;

  let area = 0;
  const len = points.length;
  for (let i = 0; i < len; i++) {
    const p1 = points[i];
    const p2 = points[(i + 1) % len];
    area +=
      (p2.lng - p1.lng) *
      DEG_TO_RAD *
      (2 + Math.sin(p1.lat * DEG_TO_RAD) + Math.sin(p2.lat * DEG_TO_RAD));
  }

  return Math.abs((area * EARTH_RADIUS_M * EARTH_RADIUS_M) / 2);
}

/**
 * Convert polygon points directly to canonical Thai Square Wah (ตร.ว.).
 */
export function calculateGeodesicAreaSqWah(points: GeoPoint[]): number {
  return sqMetersToSqWah(calculateGeodesicAreaSqMeters(points));
}

function haversineDistanceMeters(a: GeoPoint, b: GeoPoint): number {
  const dLat = (b.lat - a.lat) * DEG_TO_RAD;
  const dLng = (b.lng - a.lng) * DEG_TO_RAD;
  const lat1 = a.lat * DEG_TO_RAD;
  const lat2 = b.lat * DEG_TO_RAD;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/**
 * Calculate perimeter (for >= 3 points) or segment length (for 2 points) in meters.
 */
export function calculatePerimeterMeters(points: GeoPoint[]): number {
  if (points.length < 2) return 0;
  if (points.length === 2) {
    return Math.round(haversineDistanceMeters(points[0], points[1]) * 10) / 10;
  }

  let total = 0;
  for (let i = 0; i < points.length; i++) {
    total += haversineDistanceMeters(points[i], points[(i + 1) % points.length]);
  }
  return Math.round(total * 10) / 10;
}

/**
 * Arithmetic centroid of a set of geographic points.
 */
export function calculatePolygonCenter(points: GeoPoint[]): GeoPoint | null {
  if (points.length === 0) return null;
  let latSum = 0;
  let lngSum = 0;
  for (const p of points) {
    latSum += p.lat;
    lngSum += p.lng;
  }
  return {
    lat: latSum / points.length,
    lng: lngSum / points.length,
  };
}

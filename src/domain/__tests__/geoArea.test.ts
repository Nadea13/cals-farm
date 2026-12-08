import { describe, expect, it } from "vitest";
import {
  calculateGeodesicAreaSqMeters,
  calculateGeodesicAreaSqWah,
  calculatePerimeterMeters,
  calculatePolygonCenter,
  type GeoPoint,
} from "../geoArea";

function offsetSquareMeters(
  originLat: number,
  originLng: number,
  widthM: number,
  heightM: number
): GeoPoint[] {
  const metersPerDegLat = 111319.49;
  const metersPerDegLng = 111319.49 * Math.cos((originLat * Math.PI) / 180);
  const dLat = heightM / metersPerDegLat;
  const dLng = widthM / metersPerDegLng;

  return [
    { lat: originLat, lng: originLng },
    { lat: originLat, lng: originLng + dLng },
    { lat: originLat + dLat, lng: originLng + dLng },
    { lat: originLat + dLat, lng: originLng },
  ];
}

describe("geoArea geodesic polygon calculations", () => {
  it("returns 0 area when fewer than 3 vertices exist", () => {
    expect(calculateGeodesicAreaSqMeters([])).toBe(0);
    expect(calculateGeodesicAreaSqMeters([{ lat: 14.4745, lng: 100.1177 }])).toBe(0);
    expect(
      calculateGeodesicAreaSqWah([
        { lat: 14.4745, lng: 100.1177 },
        { lat: 14.4749, lng: 100.1177 },
      ])
    ).toBe(0);
  });

  it("computes ~1,600 sq.m (400 sq.wah / 1 rai) for a 40m x 40m Thai parcel", () => {
    const parcel = offsetSquareMeters(14.4745, 100.1177, 40, 40);
    const sqM = calculateGeodesicAreaSqMeters(parcel);
    const sqWah = calculateGeodesicAreaSqWah(parcel);

    expect(sqM).toBeGreaterThan(1570);
    expect(sqM).toBeLessThan(1630);
    expect(sqWah).toBeGreaterThanOrEqual(392);
    expect(sqWah).toBeLessThanOrEqual(408);
  });

  it("computes ~16,000 sq.m (4,000 sq.wah / 10 rai) for a 160m x 100m parcel", () => {
    const parcel = offsetSquareMeters(14.4745, 100.1177, 160, 100);
    const sqM = calculateGeodesicAreaSqMeters(parcel);
    const sqWah = calculateGeodesicAreaSqWah(parcel);

    expect(sqM).toBeGreaterThan(15700);
    expect(sqM).toBeLessThan(16300);
    expect(sqWah).toBeGreaterThanOrEqual(3920);
    expect(sqWah).toBeLessThanOrEqual(4080);
  });

  it("is invariant to clockwise vs counter-clockwise vertex ordering", () => {
    const cw = offsetSquareMeters(14.4745, 100.1177, 50, 80);
    const ccw = [...cw].reverse();

    expect(calculateGeodesicAreaSqMeters(cw)).toBeCloseTo(
      calculateGeodesicAreaSqMeters(ccw),
      6
    );
  });

  it("calculates perimeter and centroid accurately", () => {
    const square40 = offsetSquareMeters(14.4745, 100.1177, 40, 40);
    const perimeter = calculatePerimeterMeters(square40);
    expect(perimeter).toBeGreaterThan(158);
    expect(perimeter).toBeLessThan(162);

    expect(calculatePerimeterMeters([])).toBe(0);
    expect(calculatePerimeterMeters([square40[0]])).toBe(0);

    const center = calculatePolygonCenter(square40);
    expect(center).not.toBeNull();
    expect(center!.lat).toBeGreaterThan(square40[0].lat);
    expect(center!.lng).toBeGreaterThan(square40[0].lng);
    expect(calculatePolygonCenter([])).toBeNull();
  });
});

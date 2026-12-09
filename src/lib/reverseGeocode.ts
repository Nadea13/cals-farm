import { findNearestThaiProvince, type ThaiPlaceName } from "@/domain/thaiGeocode";

export async function reverseGeocodeThai(lat: number, lng: number): Promise<ThaiPlaceName> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return findNearestThaiProvince(lat, lng);
  }

  try {
    const url = `/api/geocode?lat=${encodeURIComponent(lat.toFixed(4))}&lng=${encodeURIComponent(lng.toFixed(4))}`;
    const res = await fetch(url);
    if (!res.ok) return findNearestThaiProvince(lat, lng);

    const json = (await res.json()) as Partial<ThaiPlaceName>;
    if (typeof json.shortLabel === "string" && typeof json.fullLabel === "string" && json.shortLabel.trim()) {
      return {
        shortLabel: json.shortLabel,
        fullLabel: json.fullLabel,
        ...(json.village ? { village: json.village } : {}),
        ...(json.subdistrict ? { subdistrict: json.subdistrict } : {}),
        ...(json.district ? { district: json.district } : {}),
        ...(json.province ? { province: json.province } : {}),
      };
    }
    return findNearestThaiProvince(lat, lng);
  } catch {
    return findNearestThaiProvince(lat, lng);
  }
}

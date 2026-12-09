import { DEFAULT_THAI_PROVINCE, THAI_PROVINCE_COORDS } from "@/domain/thaiCropBenchmarks";

export interface ThaiPlaceName {
  shortLabel: string;
  fullLabel: string;
  village?: string;
  subdistrict?: string;
  district?: string;
  province?: string;
}

export interface NominatimAddress {
  village?: string;
  hamlet?: string;
  quarter?: string;
  municipality?: string;
  suburb?: string;
  county?: string;
  city_district?: string;
  district?: string;
  town?: string;
  province?: string;
  state?: string;
  city?: string;
}

function normalizeProvinceName(raw?: string): string | undefined {
  const value = raw?.trim();
  if (!value) return undefined;
  if (value === "กรุงเทพ" || value === "กรุงเทพมหานคร" || value === "กทม.") {
    return "กรุงเทพมหานคร";
  }
  if (value.startsWith("จังหวัด")) {
    return `จ.${value.slice("จังหวัด".length).trim()}`;
  }
  if (value.startsWith("จ.")) return value;
  return `จ.${value}`;
}

function normalizeDistrictName(raw?: string): string | undefined {
  const value = raw?.trim();
  if (!value) return undefined;
  if (value.startsWith("เขต") || value.startsWith("อ.")) return value;
  if (value.startsWith("อำเภอ")) {
    return `อ.${value.slice("อำเภอ".length).trim()}`;
  }
  return `อ.${value}`;
}

function normalizeSubdistrictName(raw?: string): string | undefined {
  const value = raw?.trim();
  if (!value) return undefined;
  if (
    value.startsWith("ต.") ||
    value.startsWith("แขวง") ||
    value.startsWith("เทศบาล")
  ) {
    return value;
  }
  if (value.startsWith("ตำบล")) {
    return `ต.${value.slice("ตำบล".length).trim()}`;
  }
  return `ต.${value}`;
}

function stripAdminPrefix(value: string): string {
  return value
    .replace(/^(จังหวัด|จ\.|อำเภอ|อ\.|เขต|ตำบล|ต\.|แขวง)\s*/, "")
    .trim();
}

function dedupeAdminParts(parts: (string | undefined)[]): string[] {
  const out: string[] = [];
  const seenCores = new Set<string>();
  for (const part of parts) {
    if (!part) continue;
    const trimmed = part.trim();
    if (!trimmed) continue;
    const core = stripAdminPrefix(trimmed);
    if (!core || seenCores.has(core)) continue;
    seenCores.add(core);
    out.push(trimmed);
  }
  return out;
}

export function formatNominatimThaiPlace(address?: NominatimAddress | null): ThaiPlaceName | null {
  if (!address) return null;

  const villageRaw = (address.village || address.hamlet)?.trim() || undefined;
  const subdistrictRaw =
    address.quarter ||
    address.municipality ||
    (address.suburb && !address.suburb.startsWith("เขต") ? address.suburb : undefined);
  const districtRaw =
    (address.suburb?.startsWith("เขต") ? address.suburb : undefined) ||
    address.county ||
    address.city_district ||
    address.district ||
    address.town;
  const provinceRaw = address.province || address.state || address.city;

  const province = normalizeProvinceName(provinceRaw);
  const districtCore = districtRaw ? stripAdminPrefix(districtRaw) : "";
  const provinceCore = province ? stripAdminPrefix(province) : "";

  const district =
    districtRaw && districtCore !== provinceCore ? normalizeDistrictName(districtRaw) : undefined;
  const subdistrict = normalizeSubdistrictName(subdistrictRaw);

  const fullParts = dedupeAdminParts([villageRaw, subdistrict, district, province]);
  if (fullParts.length === 0) return null;

  const shortParts = dedupeAdminParts([district ?? subdistrict ?? villageRaw, province]);
  const shortLabel = shortParts.join(" ") || fullParts.join(" ");
  const fullLabel = fullParts.join(" ");

  return {
    shortLabel,
    fullLabel,
    ...(villageRaw ? { village: villageRaw } : {}),
    ...(subdistrict ? { subdistrict } : {}),
    ...(district ? { district } : {}),
    ...(province ? { province } : {}),
  };
}

export function formatBigDataCloudThaiPlace(payload?: {
  locality?: string;
  city?: string;
  principalSubdivision?: string;
} | null): ThaiPlaceName | null {
  if (!payload) return null;
  const province = normalizeProvinceName(payload.principalSubdivision);
  const localityRaw = payload.locality || payload.city;
  const locality = localityRaw
    ? localityRaw.startsWith("ตำบล") || localityRaw.startsWith("ต.") || localityRaw.startsWith("แขวง")
      ? normalizeSubdistrictName(localityRaw)
      : normalizeDistrictName(localityRaw)
    : undefined;

  const parts = dedupeAdminParts([locality, province]);
  if (parts.length === 0) return null;

  const label = parts.join(" ");
  return {
    shortLabel: label,
    fullLabel: label,
    ...(locality ? { district: locality } : {}),
    ...(province ? { province } : {}),
  };
}

export function findNearestThaiProvince(lat: number, lng: number): ThaiPlaceName {
  let nearest = THAI_PROVINCE_COORDS[0];
  let bestDistSq = Number.POSITIVE_INFINITY;

  for (const item of THAI_PROVINCE_COORDS) {
    const dLat = lat - item.latitude;
    const dLng = (lng - item.longitude) * Math.cos((lat * Math.PI) / 180);
    const distSq = dLat * dLat + dLng * dLng;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      nearest = item;
    }
  }

  const provinceName = nearest?.province ?? DEFAULT_THAI_PROVINCE.province;
  const normalizedProvince = normalizeProvinceName(provinceName) ?? DEFAULT_THAI_PROVINCE.province;

  return {
    shortLabel: provinceName,
    fullLabel:
      provinceName === "กรุงเทพมหานคร"
        ? "พื้นที่ใกล้กรุงเทพมหานคร"
        : `พื้นที่ใกล้ ${normalizedProvince}`,
    province: normalizedProvince,
  };
}

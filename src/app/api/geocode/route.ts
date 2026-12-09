import { NextRequest, NextResponse } from "next/server";
import {
  findNearestThaiProvince,
  formatBigDataCloudThaiPlace,
  formatNominatimThaiPlace,
  type NominatimAddress,
} from "@/domain/thaiGeocode";

const CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
};

export async function GET(request: NextRequest) {
  const latParam = request.nextUrl.searchParams.get("lat");
  const lngParam = request.nextUrl.searchParams.get("lng");

  if (latParam === null || lngParam === null || latParam.trim() === "" || lngParam.trim() === "") {
    return NextResponse.json(
      { error: "พิกัดละติจูด/ลองจิจูดไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const lat = Number(latParam);
  const lng = Number(lngParam);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return NextResponse.json(
      { error: "พิกัดละติจูด/ลองจิจูดไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const roundedLat = lat.toFixed(3);
  const roundedLng = lng.toFixed(3);

  try {
    const nominatimUrl = new URL("https://nominatim.openstreetmap.org/reverse");
    nominatimUrl.searchParams.set("format", "jsonv2");
    nominatimUrl.searchParams.set("lat", roundedLat);
    nominatimUrl.searchParams.set("lon", roundedLng);
    nominatimUrl.searchParams.set("accept-language", "th");
    nominatimUrl.searchParams.set("zoom", "18");

    const nomRes = await fetch(nominatimUrl.toString(), {
      next: { revalidate: 86400 },
      headers: {
        "User-Agent": "CalsFarm/1.1 (Thai Farm Costing OS)",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(5000),
    });

    if (nomRes.ok) {
      const nomJson = (await nomRes.json()) as { address?: NominatimAddress };
      const place = formatNominatimThaiPlace(nomJson.address);
      if (place) {
        return NextResponse.json(
          { ...place, source: "OpenStreetMap" },
          { status: 200, headers: CACHE_HEADERS }
        );
      }
    }
  } catch {
    // Fall through to BigDataCloud backup
  }

  try {
    const bdcUrl = new URL("https://api.bigdatacloud.net/data/reverse-geocode-client");
    bdcUrl.searchParams.set("latitude", roundedLat);
    bdcUrl.searchParams.set("longitude", roundedLng);
    bdcUrl.searchParams.set("localityLanguage", "th");

    const bdcRes = await fetch(bdcUrl.toString(), {
      next: { revalidate: 86400 },
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });

    if (bdcRes.ok) {
      const bdcJson = (await bdcRes.json()) as {
        locality?: string;
        city?: string;
        principalSubdivision?: string;
      };
      const place = formatBigDataCloudThaiPlace(bdcJson);
      if (place) {
        return NextResponse.json(
          { ...place, source: "BigDataCloud" },
          { status: 200, headers: CACHE_HEADERS }
        );
      }
    }
  } catch {
    // Fall through to offline nearest-province fallback
  }

  return NextResponse.json(
    { ...findNearestThaiProvince(lat, lng), source: "NearestProvince" },
    { status: 200, headers: CACHE_HEADERS }
  );
}

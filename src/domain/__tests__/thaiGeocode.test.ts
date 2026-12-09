import { describe, expect, it } from "vitest";
import {
  findNearestThaiProvince,
  formatBigDataCloudThaiPlace,
  formatNominatimThaiPlace,
} from "../thaiGeocode";

describe("Thai reverse-geocode place name formatter", () => {
  it("formats rural Sisaket Nominatim address into district + province", () => {
    const place = formatNominatimThaiPlace({
      municipality: "สิ",
      county: "อำเภอขุนหาญ",
      province: "จังหวัดศรีสะเกษ",
    });

    expect(place).not.toBeNull();
    expect(place?.shortLabel).toBe("อ.ขุนหาญ จ.ศรีสะเกษ");
    expect(place?.fullLabel).toBe("ต.สิ อ.ขุนหาญ จ.ศรีสะเกษ");
  });

  it("includes village/hamlet name when provided", () => {
    const place = formatNominatimThaiPlace({
      village: "บ้านหนองบัว",
      municipality: "ตำบลโพธิ์",
      county: "อำเภอเมืองศรีสะเกษ",
      province: "จังหวัดศรีสะเกษ",
    });

    expect(place?.shortLabel).toBe("อ.เมืองศรีสะเกษ จ.ศรีสะเกษ");
    expect(place?.fullLabel).toBe("บ้านหนองบัว ต.โพธิ์ อ.เมืองศรีสะเกษ จ.ศรีสะเกษ");
  });

  it("formats Bangkok address cleanly without adding จ. prefix", () => {
    const place = formatNominatimThaiPlace({
      quarter: "แขวงบวรนิเวศ",
      suburb: "เขตพระนคร",
      city: "กรุงเทพมหานคร",
    });

    expect(place?.shortLabel).toBe("เขตพระนคร กรุงเทพมหานคร");
    expect(place?.fullLabel).toBe("แขวงบวรนิเวศ เขตพระนคร กรุงเทพมหานคร");
  });

  it("formats BigDataCloud fallback payload without duplicate names", () => {
    const place = formatBigDataCloudThaiPlace({
      locality: "อำเภอขุนหาญ",
      city: "อำเภอขุนหาญ",
      principalSubdivision: "จังหวัดศรีสะเกษ",
    });

    expect(place?.shortLabel).toBe("อ.ขุนหาญ จ.ศรีสะเกษ");
    expect(place?.fullLabel).toBe("อ.ขุนหาญ จ.ศรีสะเกษ");
  });

  it("falls back offline to nearest Thai province", () => {
    const place = findNearestThaiProvince(14.54, 104.48);
    expect(place.shortLabel).toBe("ศรีสะเกษ");
    expect(place.fullLabel).toBe("พื้นที่ใกล้ จ.ศรีสะเกษ");
  });
});

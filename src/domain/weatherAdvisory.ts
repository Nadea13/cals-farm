export type AdvisoryLevel = "good" | "caution" | "avoid";

export interface CurrentWeatherSample {
  time: string;
  temperatureC: number;
  humidityPercent: number;
  windSpeedKmh: number;
  precipitationMm: number;
  weatherCode: number;
}

export interface HourlyWeatherSample {
  time: string;
  precipitationProb: number; // %
  precipitationMm: number;   // mm
  windSpeedKmh: number;      // km/h
  temperatureC: number;
}

export function parseBangkokIsoMs(timeStr: string): number {
  if (/(?:Z|[+-]\d{2}:\d{2})$/.test(timeStr)) {
    return new Date(timeStr).getTime();
  }
  return new Date(`${timeStr}+07:00`).getTime();
}

export interface DailyWeatherSample {
  date: string;
  weatherCode: number;
  tempMaxC: number;
  tempMinC: number;
  precipitationSumMm: number;
  precipitationProbMax: number;
  windSpeedMaxKmh: number;
}

export interface SprayAdvisoryResult {
  level: AdvisoryLevel;
  headline: string;
  reason: string;
}

export function evaluateHourlySpraySlot(hour: HourlyWeatherSample): AdvisoryLevel {
  if (hour.precipitationMm >= 1.5 || hour.precipitationProb >= 60) {
    return "avoid";
  }
  if (hour.windSpeedKmh > 15) {
    return "caution";
  }
  return "good";
}

export function evaluateSprayAdvisory(next6Hours: HourlyWeatherSample[]): SprayAdvisoryResult {
  if (next6Hours.length === 0) {
    return {
      level: "caution",
      headline: "ยังไม่มีข้อมูลอากาศรายชั่วโมง",
      reason: "กรุณากดอัปเดตพยากรณ์อากาศเมื่อมีสัญญาณอินเทอร์เน็ต",
    };
  }

  const maxRainMm = Math.max(...next6Hours.map((h) => h.precipitationMm));
  const maxRainProb = Math.max(...next6Hours.map((h) => h.precipitationProb));
  const maxWind = Math.max(...next6Hours.map((h) => h.windSpeedKmh));

  if (maxRainMm >= 1.5 || maxRainProb >= 60) {
    return {
      level: "avoid",
      headline: "ไม่ควรฉีดพ่นยา (เสี่ยงฝนตกใน 6 ชม.)",
      reason: `โอกาสฝนตกสูงสุด ${maxRainProb}% (${maxRainMm.toFixed(1)} มม.) อาจชะล้างยา/ปุ๋ยใบสูญเปล่า`,
    };
  }

  if (maxWind > 15) {
    return {
      level: "caution",
      headline: "ลมค่อนข้างแรง ระวังละอองปลิว",
      reason: `ความเร็วลมสูงสุด ${maxWind.toFixed(0)} กม./ชม. ควรฉีดช่วงเช้าตรู่หรือใช้หัวพ่นเม็ดหยาบ`,
    };
  }

  return {
    level: "good",
    headline: "เหมาะแก่การฉีดพ่นยาและปุ๋ยทางใบ",
    reason: `ลมสงบ (${maxWind.toFixed(0)} กม./ชม.) และโอกาสฝนต่ำ (${maxRainProb}%) ใน 6 ชม. ข้างหน้า`,
  };
}

export function evaluateHarvestDayAdvisory(day: DailyWeatherSample): SprayAdvisoryResult {
  if (day.precipitationSumMm >= 5 || day.precipitationProbMax >= 70) {
    return {
      level: "avoid",
      headline: "เสี่ยงฝนตกหนัก ไม่เหมาะเก็บเกี่ยว/ตากผลผลิต",
      reason: `คาดว่ามีฝน ${day.precipitationSumMm.toFixed(1)} มม. (${day.precipitationProbMax}%)`,
    };
  }
  if (day.precipitationProbMax >= 40) {
    return {
      level: "caution",
      headline: "มีเมฆฝนบางส่วน เตรียมผ้าใบคลุมผลผลิต",
      reason: `โอกาสฝน ${day.precipitationProbMax}%`,
    };
  }
  return {
    level: "good",
    headline: "อากาศโปร่ง เหมาะเก็บเกี่ยว-ขนย้าย",
    reason: `อุณหภูมิ ${day.tempMinC.toFixed(0)}–${day.tempMaxC.toFixed(0)}°C โอกาสฝนต่ำ`,
  };
}

export function describeWmoWeatherCode(code: number): string {
  if (code === 0) return "ท้องฟ้าแจ่มใส";
  if (code <= 3) return "มีเมฆบางส่วน";
  if (code <= 48) return "มีหมอก/ฟ้าหลัว";
  if (code <= 57) return "ฝนปรอย";
  if (code <= 67) return "ฝนตก";
  if (code <= 82) return "ฝนฟ้าคะนอง/ฝนซู่";
  return "พายุฝนฟ้าคะนอง";
}

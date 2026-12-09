import { NextRequest, NextResponse } from "next/server";
import {
  parseBangkokIsoMs,
  type CurrentWeatherSample,
  type DailyWeatherSample,
  type HourlyWeatherSample,
} from "@/domain/weatherAdvisory";

interface OpenMeteoUpstreamResponse {
  current?: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    precipitation: number;
    weather_code: number;
  };
  daily?: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    wind_speed_10m_max: number[];
  };
  hourly?: {
    time: string[];
    temperature_2m: number[];
    precipitation_probability: number[];
    precipitation: number[];
    wind_speed_10m: number[];
  };
}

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

  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", lat.toFixed(4));
  url.searchParams.set("longitude", lng.toFixed(4));
  url.searchParams.set("timezone", "Asia/Bangkok");
  url.searchParams.set("forecast_days", "7");
  url.searchParams.set(
    "current",
    "temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation,weather_code"
  );
  url.searchParams.set(
    "daily",
    "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max"
  );
  url.searchParams.set(
    "hourly",
    "temperature_2m,precipitation_probability,precipitation,wind_speed_10m"
  );

  try {
    const upstream = await fetch(url.toString(), {
      next: { revalidate: 900 },
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: "ไม่สามารถดึงข้อมูลสภาพอากาศจาก Open-Meteo ได้ในขณะนี้" },
        { status: 502 }
      );
    }

    const json = (await upstream.json()) as OpenMeteoUpstreamResponse;

    const current: CurrentWeatherSample | null = json.current
      ? {
          time: json.current.time,
          temperatureC: json.current.temperature_2m ?? 30,
          humidityPercent: json.current.relative_humidity_2m ?? 60,
          windSpeedKmh: json.current.wind_speed_10m ?? 0,
          precipitationMm: json.current.precipitation ?? 0,
          weatherCode: json.current.weather_code ?? 0,
        }
      : null;

    const daily: DailyWeatherSample[] = (json.daily?.time ?? []).map((date, idx) => ({
      date,
      weatherCode: json.daily?.weather_code?.[idx] ?? 0,
      tempMaxC: json.daily?.temperature_2m_max?.[idx] ?? 32,
      tempMinC: json.daily?.temperature_2m_min?.[idx] ?? 24,
      precipitationSumMm: json.daily?.precipitation_sum?.[idx] ?? 0,
      precipitationProbMax: json.daily?.precipitation_probability_max?.[idx] ?? 0,
      windSpeedMaxKmh: json.daily?.wind_speed_10m_max?.[idx] ?? 0,
    }));

    const nowMs = Date.now();
    const hourly: HourlyWeatherSample[] = (json.hourly?.time ?? [])
      .map((time, idx) => ({
        time,
        temperatureC: json.hourly?.temperature_2m?.[idx] ?? 30,
        precipitationProb: json.hourly?.precipitation_probability?.[idx] ?? 0,
        precipitationMm: json.hourly?.precipitation?.[idx] ?? 0,
        windSpeedKmh: json.hourly?.wind_speed_10m?.[idx] ?? 0,
      }))
      .filter((h) => parseBangkokIsoMs(h.time) >= nowMs - 3600000)
      .slice(0, 24);

    return NextResponse.json(
      {
        source: "Open-Meteo",
        fetchedAt: new Date().toISOString(),
        current,
        daily,
        hourly,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "ไม่สามารถดึงข้อมูลสภาพอากาศจาก Open-Meteo ได้ในขณะนี้" },
      { status: 502 }
    );
  }
}

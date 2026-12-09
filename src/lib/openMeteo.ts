import { db } from "@/db/schema";
import type { WeatherCache } from "@/db/types";
import {
  parseBangkokIsoMs,
  type CurrentWeatherSample,
  type DailyWeatherSample,
  type HourlyWeatherSample,
} from "@/domain/weatherAdvisory";

export interface WeatherForecastBundle {
  source: string;
  fetchedAt: string;
  fromCache: boolean;
  current: CurrentWeatherSample | null;
  daily: DailyWeatherSample[];
  hourly: HourlyWeatherSample[];
}

interface WeatherApiResponse {
  source?: string;
  fetchedAt?: string;
  current?: CurrentWeatherSample | null;
  daily?: DailyWeatherSample[];
  hourly?: HourlyWeatherSample[];
}

interface OpenMeteoDirectResponse {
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

function readCachedBundle(cached: WeatherCache): WeatherForecastBundle {
  let current: CurrentWeatherSample | null = null;
  try {
    current = cached.currentJson
      ? (JSON.parse(cached.currentJson) as CurrentWeatherSample | null)
      : null;
  } catch {
    current = null;
  }
  return {
    source: "Open-Meteo",
    fetchedAt: cached.fetchedAt,
    fromCache: true,
    current,
    daily: JSON.parse(cached.dailyJson) as DailyWeatherSample[],
    hourly: JSON.parse(cached.hourlyJson) as HourlyWeatherSample[],
  };
}

async function fetchDirectOpenMeteo(
  latitude: number,
  longitude: number
): Promise<Omit<WeatherForecastBundle, "fromCache">> {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", latitude.toFixed(4));
  url.searchParams.set("longitude", longitude.toFixed(4));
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

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error("Open-Meteo HTTP error");
  const json = (await res.json()) as OpenMeteoDirectResponse;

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

  return {
    source: "Open-Meteo",
    fetchedAt: new Date().toISOString(),
    current,
    daily,
    hourly,
  };
}

export async function fetchOpenMeteoWithCache(
  latitude: number,
  longitude: number,
  forceRefresh = false
): Promise<WeatherForecastBundle | null> {
  const cacheKey = `${latitude.toFixed(2)}_${longitude.toFixed(2)}`;
  const cached = typeof indexedDB !== "undefined" ? await db.weatherCache.get(cacheKey) : undefined;

  const isFresh =
    cached &&
    !forceRefresh &&
    Date.now() - new Date(cached.fetchedAt).getTime() < 30 * 60 * 1000;

  if (isFresh && cached) {
    return readCachedBundle(cached);
  }

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    if (!cached) return null;
    return readCachedBundle(cached);
  }

  try {
    let payload: Omit<WeatherForecastBundle, "fromCache"> | null = null;

    try {
      const apiUrl = `/api/weather?lat=${encodeURIComponent(latitude.toFixed(4))}&lng=${encodeURIComponent(longitude.toFixed(4))}`;
      const apiRes = await fetch(apiUrl, {
        cache: forceRefresh ? "no-store" : "default",
      });
      if (apiRes.ok) {
        const json = (await apiRes.json()) as WeatherApiResponse;
        if (Array.isArray(json.daily) && json.daily.length > 0) {
          payload = {
            source: json.source ?? "Open-Meteo",
            fetchedAt: json.fetchedAt ?? new Date().toISOString(),
            current: json.current ?? null,
            daily: json.daily,
            hourly: json.hourly ?? [],
          };
        }
      }
    } catch {
      payload = null;
    }

    if (!payload) {
      payload = await fetchDirectOpenMeteo(latitude, longitude);
    }

    const cacheRecord: WeatherCache = {
      id: cacheKey,
      latitude,
      longitude,
      fetchedAt: payload.fetchedAt,
      currentJson: JSON.stringify(payload.current),
      dailyJson: JSON.stringify(payload.daily),
      hourlyJson: JSON.stringify(payload.hourly),
    };
    if (typeof indexedDB !== "undefined") {
      await db.weatherCache.put(cacheRecord);
    }

    return { ...payload, fromCache: false };
  } catch {
    if (!cached) return null;
    return readCachedBundle(cached);
  }
}

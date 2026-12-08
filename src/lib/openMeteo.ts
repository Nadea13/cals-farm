import { db } from "@/db/schema";
import type { WeatherCache } from "@/db/types";
import type { DailyWeatherSample, HourlyWeatherSample } from "@/domain/weatherAdvisory";

export interface WeatherForecastBundle {
  fetchedAt: string;
  fromCache: boolean;
  daily: DailyWeatherSample[];
  hourly: HourlyWeatherSample[];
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
    Date.now() - new Date(cached.fetchedAt).getTime() < 2 * 60 * 60 * 1000;

  if (isFresh && cached) {
    return {
      fetchedAt: cached.fetchedAt,
      fromCache: true,
      daily: JSON.parse(cached.dailyJson) as DailyWeatherSample[],
      hourly: JSON.parse(cached.hourlyJson) as HourlyWeatherSample[],
    };
  }

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    if (!cached) return null;
    return {
      fetchedAt: cached.fetchedAt,
      fromCache: true,
      daily: JSON.parse(cached.dailyJson) as DailyWeatherSample[],
      hourly: JSON.parse(cached.hourlyJson) as HourlyWeatherSample[],
    };
  }

  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", String(latitude));
    url.searchParams.set("longitude", String(longitude));
    url.searchParams.set("timezone", "Asia/Bangkok");
    url.searchParams.set("forecast_days", "7");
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
    const json = (await res.json()) as {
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
    };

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
      .filter((h) => new Date(h.time).getTime() >= nowMs - 3600000)
      .slice(0, 24);

    const fetchedAt = new Date().toISOString();
    const cacheRecord: WeatherCache = {
      id: cacheKey,
      latitude,
      longitude,
      fetchedAt,
      dailyJson: JSON.stringify(daily),
      hourlyJson: JSON.stringify(hourly),
    };
    if (typeof indexedDB !== "undefined") {
      await db.weatherCache.put(cacheRecord);
    }

    return { fetchedAt, fromCache: false, daily, hourly };
  } catch {
    if (!cached) return null;
    return {
      fetchedAt: cached.fetchedAt,
      fromCache: true,
      daily: JSON.parse(cached.dailyJson) as DailyWeatherSample[],
      hourly: JSON.parse(cached.hourlyJson) as HourlyWeatherSample[],
    };
  }
}

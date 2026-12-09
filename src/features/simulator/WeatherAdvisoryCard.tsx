"use client";

import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudOff,
  CloudRain,
  CloudSun,
  LocateFixed,
  RefreshCw,
  Sun,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import { DEFAULT_THAI_PROVINCE, THAI_PROVINCE_COORDS } from "@/domain/thaiCropBenchmarks";
import { parseIsoDateParts } from "@/domain/thaiDate";
import { findNearestThaiProvince } from "@/domain/thaiGeocode";
import {
  describeWmoWeatherCode,
  evaluateHarvestDayAdvisory,
  evaluateHourlySpraySlot,
  evaluateSprayAdvisory,
  type AdvisoryLevel,
} from "@/domain/weatherAdvisory";
import { fetchOpenMeteoWithCache, type WeatherForecastBundle } from "@/lib/openMeteo";
import { reverseGeocodeThai } from "@/lib/reverseGeocode";

interface ActiveLocation {
  label: string;
  shortLabel?: string;
  lat: number;
  lng: number;
  isGps?: boolean;
}

const WEATHER_GPS_DISMISSED_KEY = "cals-farm-weather-gps-prompt-dismissed";
const WEATHER_GPS_SAVED_KEY = "cals-farm-weather-gps-location";
const AUTO_REFRESH_INTERVAL_MS = 60_000;

const THAI_MONTHS_SHORT = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
];

const THAI_WEEKDAYS_SHORT = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];

function formatForecastDayLabel(
  isoDate: string,
  index: number
): { primary: string; dateShort: string } {
  const parts = parseIsoDateParts(isoDate);
  if (!parts) return { primary: isoDate, dateShort: "" };
  const dateShort = `${parts.day} ${THAI_MONTHS_SHORT[parts.month - 1] ?? ""}`.trim();
  if (index === 0) return { primary: "วันนี้", dateShort };
  if (index === 1) return { primary: "พรุ่งนี้", dateShort };
  const weekdayIdx = new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay();
  return {
    primary: THAI_WEEKDAYS_SHORT[weekdayIdx] ?? dateShort,
    dateShort,
  };
}

function formatHourSlot(timeStr: string): string {
  const match = /T(\d{2}:\d{2})/.exec(timeStr);
  if (match?.[1]) return match[1];
  return timeStr.slice(11, 16) || timeStr;
}

function statusDotClass(level: AdvisoryLevel): string {
  if (level === "good") return "bg-[var(--semantic-positive)]";
  if (level === "caution") return "bg-[var(--semantic-warning)]";
  return "bg-[var(--semantic-negative)]";
}

function WeatherConditionIcon({
  code,
  className = "h-4 w-4 text-[var(--text-secondary)]",
}: {
  code: number;
  className?: string;
}) {
  if (code === 0) {
    return <Sun aria-hidden="true" strokeWidth={1.5} className={className} />;
  }
  if (code <= 2) {
    return <CloudSun aria-hidden="true" strokeWidth={1.5} className={className} />;
  }
  if (code === 3) {
    return <Cloud aria-hidden="true" strokeWidth={1.5} className={className} />;
  }
  if (code <= 48) {
    return <CloudFog aria-hidden="true" strokeWidth={1.5} className={className} />;
  }
  if (code <= 57) {
    return <CloudDrizzle aria-hidden="true" strokeWidth={1.5} className={className} />;
  }
  if (code <= 82) {
    return <CloudRain aria-hidden="true" strokeWidth={1.5} className={className} />;
  }
  return <CloudLightning aria-hidden="true" strokeWidth={1.5} className={className} />;
}

export function WeatherAdvisoryCard() {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const [location, setLocation] = useState<ActiveLocation>({
    label: DEFAULT_THAI_PROVINCE.province,
    lat: DEFAULT_THAI_PROVINCE.latitude,
    lng: DEFAULT_THAI_PROVINCE.longitude,
  });
  const hasManualLocation = useRef(false);
  const gpsRequestSeq = useRef(0);
  const weatherRequestSeq = useRef(0);
  const lastRefreshAtRef = useRef(0);
  const [bundle, setBundle] = useState<WeatherForecastBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [showMobileGpsHint, setShowMobileGpsHint] = useState(false);

  const resolveAndSaveGpsPlace = useCallback(async (lat: number, lng: number, seq: number) => {
    const place = await reverseGeocodeThai(lat, lng);
    if (seq !== gpsRequestSeq.current) return;
    setLocation({
      label: place.fullLabel,
      shortLabel: place.shortLabel,
      lat,
      lng,
      isGps: true,
    });
    try {
      localStorage.setItem(
        WEATHER_GPS_SAVED_KEY,
        JSON.stringify({
          lat,
          lng,
          label: place.fullLabel,
          shortLabel: place.shortLabel,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const savedRaw = localStorage.getItem(WEATHER_GPS_SAVED_KEY);
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw) as {
          lat?: unknown;
          lng?: unknown;
          label?: unknown;
          shortLabel?: unknown;
        };
        if (
          typeof parsed.lat === "number" &&
          Number.isFinite(parsed.lat) &&
          typeof parsed.lng === "number" &&
          Number.isFinite(parsed.lng)
        ) {
          hasManualLocation.current = true;
          const savedLabel =
            typeof parsed.label === "string" && parsed.label.trim() ? parsed.label.trim() : null;
          const savedShort =
            typeof parsed.shortLabel === "string" && parsed.shortLabel.trim()
              ? parsed.shortLabel.trim()
              : null;

          if (savedLabel && savedShort) {
            setLocation({
              label: savedLabel,
              shortLabel: savedShort,
              lat: parsed.lat,
              lng: parsed.lng,
              isGps: true,
            });
          } else {
            const fallback = findNearestThaiProvince(parsed.lat, parsed.lng);
            setLocation({
              label: fallback.fullLabel,
              shortLabel: fallback.shortLabel,
              lat: parsed.lat,
              lng: parsed.lng,
              isGps: true,
            });
            gpsRequestSeq.current += 1;
            void resolveAndSaveGpsPlace(parsed.lat, parsed.lng, gpsRequestSeq.current);
          }
          return;
        }
      }

      const dismissed = localStorage.getItem(WEATHER_GPS_DISMISSED_KEY) === "1";
      if (!dismissed && "geolocation" in navigator && window.isSecureContext) {
        setShowMobileGpsHint(true);
      }
    } catch {
      // ignore storage access errors
    }
  }, [resolveAndSaveGpsPlace]);

  useEffect(() => {
    if (!profile || hasManualLocation.current) return;
    setLocation({
      label: profile.province || DEFAULT_THAI_PROVINCE.province,
      lat: profile.latitude ?? DEFAULT_THAI_PROVINCE.latitude,
      lng: profile.longitude ?? DEFAULT_THAI_PROVINCE.longitude,
    });
  }, [profile]);

  const loadWeather = useCallback(
    async (lat: number, lng: number, force = false, silent = false) => {
      const seq = ++weatherRequestSeq.current;
      if (!silent) {
        setLoading(true);
      }
      try {
        const res = await fetchOpenMeteoWithCache(lat, lng, force);
        if (seq !== weatherRequestSeq.current) return;
        if (res || !silent) {
          setBundle(res);
          lastRefreshAtRef.current = Date.now();
        }
      } finally {
        if (!silent && seq === weatherRequestSeq.current) {
          setLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    void loadWeather(location.lat, location.lng, false, false);

    if (typeof window === "undefined" || typeof document === "undefined") return;

    const triggerSilentRefresh = () => {
      if (document.visibilityState !== "visible") return;
      if (typeof navigator !== "undefined" && !navigator.onLine) return;
      void loadWeather(location.lat, location.lng, true, true);
    };

    const intervalId = window.setInterval(triggerSilentRefresh, AUTO_REFRESH_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastRefreshAtRef.current >= AUTO_REFRESH_INTERVAL_MS
      ) {
        triggerSilentRefresh();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [location.lat, location.lng, loadWeather]);

  const handleProvinceChange = (provinceName: string) => {
    const found = THAI_PROVINCE_COORDS.find((p) => p.province === provinceName);
    if (!found) return;
    hasManualLocation.current = true;
    gpsRequestSeq.current += 1;
    setGpsError(null);
    try {
      localStorage.removeItem(WEATHER_GPS_SAVED_KEY);
    } catch {
      // ignore storage errors
    }
    setLocation({
      label: found.province,
      lat: found.latitude,
      lng: found.longitude,
    });
  };

  const handleDismissMobileGpsHint = () => {
    setShowMobileGpsHint(false);
    try {
      localStorage.setItem(WEATHER_GPS_DISMISSED_KEY, "1");
    } catch {
      // ignore storage errors
    }
  };

  const handleGpsLocate = () => {
    if (typeof window !== "undefined" && !window.isSecureContext) {
      setGpsError("การขอพิกัด GPS ต้องใช้งานผ่าน HTTPS เท่านั้น โปรดเลือกจังหวัดแทน");
      return;
    }
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsError("เบราว์เซอร์นี้ไม่รองรับการดึงพิกัด GPS");
      return;
    }
    setGpsLoading(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(4));
        const nextLng = Number(pos.coords.longitude.toFixed(4));
        const fallback = findNearestThaiProvince(nextLat, nextLng);
        hasManualLocation.current = true;
        setShowMobileGpsHint(false);
        setLocation({
          label: fallback.fullLabel,
          shortLabel: fallback.shortLabel,
          lat: nextLat,
          lng: nextLng,
          isGps: true,
        });
        setGpsLoading(false);
        gpsRequestSeq.current += 1;
        void resolveAndSaveGpsPlace(nextLat, nextLng, gpsRequestSeq.current);
      },
      (err) => {
        if (err.code === 1) {
          setGpsError(
            "ยังไม่ได้อนุญาตสิทธิ์ตำแหน่ง กรุณาเปิดสิทธิ์ GPS ในตั้งค่าเบราว์เซอร์ หรือเลือกจังหวัดแทน"
          );
        } else if (err.code === 2) {
          setGpsError("ไม่พบสัญญาณตำแหน่ง โปรดเปิดสวิตช์ GPS บนมือถือแล้วลองใหม่");
        } else if (err.code === 3) {
          setGpsError("ใช้เวลาหาพิกัดนานเกินไป โปรดลองใหม่ในที่โล่งหรือเลือกจังหวัดแทน");
        } else {
          setGpsError("ไม่สามารถเข้าถึงพิกัด GPS ได้ โปรดเลือกจังหวัดแทน");
        }
        setGpsLoading(false);
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  };

  const daily = bundle?.daily ?? [];
  const next6Hours = (bundle?.hourly ?? []).slice(0, 6);
  const hasForecast = Boolean(bundle && daily.length > 0);
  const spray = hasForecast && next6Hours.length > 0 ? evaluateSprayAdvisory(next6Hours) : null;

  const today = daily[0];
  const weekMin = daily.length > 0 ? Math.min(...daily.map((d) => d.tempMinC)) : 20;
  const weekMax = daily.length > 0 ? Math.max(...daily.map((d) => d.tempMaxC)) : 35;
  const weekSpan = Math.max(1, weekMax - weekMin);

  const selectValue = location.isGps
    ? "__gps__"
    : THAI_PROVINCE_COORDS.some((p) => p.province === location.label)
    ? location.label
    : DEFAULT_THAI_PROVINCE.province;

  const updatedTimeLabel = bundle?.fetchedAt
    ? new Date(bundle.fetchedAt).toLocaleTimeString("th-TH", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div className="surface-card space-y-4 p-4 sm:space-y-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-medium tracking-tight text-[var(--text-primary)]">
            สภาพอากาศและจังหวะงานแปลง
          </h2>
          <p className="font-mono-num text-xs text-[var(--text-secondary)]">
            {location.isGps ? location.label : `พื้นที่${location.label}`}
            {updatedTimeLabel && (
              <span className="text-[var(--text-muted)]">
                {" "}
                · อัปเดต {updatedTimeLabel} น.{bundle?.fromCache ? " · แคชออฟไลน์" : ""}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SelectDropdown
            ariaLabel="เลือกจังหวัดสำหรับพยากรณ์อากาศ"
            size="sm"
            align="right"
            menuMinWidth={210}
            value={selectValue}
            onChange={(nextVal) => {
              if (nextVal !== "__gps__") {
                handleProvinceChange(nextVal);
              }
            }}
            options={[
              ...(location.isGps
                ? [
                    {
                      value: "__gps__",
                      label: location.shortLabel ?? location.label,
                      description:
                        location.label !== (location.shortLabel ?? location.label)
                          ? location.label
                          : undefined,
                    },
                  ]
                : []),
              ...THAI_PROVINCE_COORDS.map((p) => ({
                value: p.province,
                label: p.province,
              })),
            ]}
          />

          <button
            type="button"
            disabled={gpsLoading || loading}
            onClick={handleGpsLocate}
            aria-label="ใช้พิกัด GPS ปัจจุบัน"
            title="ใช้พิกัด GPS ปัจจุบัน"
            className="btn-field btn-secondary h-9 min-h-0 w-9 rounded-full p-0"
          >
            <LocateFixed aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => loadWeather(location.lat, location.lng, true, false)}
            className="btn-field btn-secondary h-9 min-h-0 px-3 text-xs"
          >
            <RefreshCw
              aria-hidden="true"
              strokeWidth={1.5}
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            <span>{loading ? "กำลังโหลด..." : "อัปเดต"}</span>
          </button>
        </div>
      </div>

      {showMobileGpsHint && !location.isGps && (
        <div className="flex items-center justify-between gap-3 rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/45 px-3 py-2.5 sm:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <LocateFixed
              aria-hidden="true"
              strokeWidth={1.5}
              className="h-4 w-4 shrink-0 text-[var(--text-secondary)]"
            />
            <div className="min-w-0">
              <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                ดูอากาศตรงพิกัดแปลงของคุณ
              </div>
              <div className="truncate text-[11px] text-[var(--text-muted)]">
                เปิด GPS เพื่อพยากรณ์แม่นยำขึ้น
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              disabled={gpsLoading || loading}
              onClick={handleGpsLocate}
              className="btn-field btn-secondary h-8 min-h-0 px-3 text-xs"
            >
              <span>{gpsLoading ? "กำลังหา..." : "เปิดใช้"}</span>
            </button>
            <button
              type="button"
              onClick={handleDismissMobileGpsHint}
              aria-label="ปิดคำแนะนำเปิด GPS"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
            >
              <X aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {gpsError && (
        <div className="rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-raised)] px-3.5 py-2 text-xs text-[var(--semantic-warning)]">
          {gpsError}
        </div>
      )}

      {loading && !bundle ? (
        <div className="space-y-4" aria-busy="true" aria-label="กำลังโหลดข้อมูลสภาพอากาศ">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="h-40 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/50 lg:col-span-5" />
            <div className="h-40 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/50 lg:col-span-7" />
          </div>
          <div className="h-64 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/35" />
        </div>
      ) : !hasForecast ? (
        <div className="flex flex-col items-center gap-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/45 p-6 text-center sm:p-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-muted)]">
            <CloudOff aria-hidden="true" strokeWidth={1.5} className="h-5 w-5" />
          </div>
          <div className="max-w-md space-y-1">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              ยังไม่มีข้อมูลพยากรณ์อากาศในเครื่อง
            </p>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              เชื่อมต่ออินเทอร์เน็ตแล้วกดปุ่มด้านล่างเพื่อดึงสภาพอากาศสดสำหรับพื้นที่{location.label}
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadWeather(location.lat, location.lng, true)}
            className="btn-field btn-primary"
          >
            <RefreshCw aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>อัปเดตพยากรณ์อากาศ</span>
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Left: Current Field Conditions */}
            <div className="flex flex-col justify-between gap-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/50 p-4 sm:p-5 lg:col-span-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-[var(--text-muted)]">สภาพอากาศตอนนี้</div>
                  <div className="font-display-num mt-1.5 text-4xl font-medium leading-none tracking-tight text-[var(--text-primary)] sm:text-5xl">
                    {bundle?.current
                      ? `${bundle.current.temperatureC.toFixed(1)}°`
                      : today
                      ? `${today.tempMaxC.toFixed(0)}°`
                      : "-"}
                  </div>
                </div>

                <div className="text-right">
                  <div className="inline-flex items-center justify-end gap-2 text-sm font-medium text-[var(--text-primary)]">
                    <WeatherConditionIcon
                      code={bundle?.current?.weatherCode ?? today?.weatherCode ?? 0}
                      className="h-5 w-5 text-[var(--text-primary)]"
                    />
                    <span>
                      {describeWmoWeatherCode(bundle?.current?.weatherCode ?? today?.weatherCode ?? 0)}
                    </span>
                  </div>
                  {today && (
                    <div className="font-mono-num mt-1 text-xs text-[var(--text-muted)]">
                      ต่ำ {today.tempMinC.toFixed(0)}° · สูง {today.tempMaxC.toFixed(0)}°
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-[var(--border-hairline)] pt-3">
                <div>
                  <div className="text-xs text-[var(--text-muted)]">ความชื้น</div>
                  <div className="font-mono-num mt-0.5 text-sm font-medium text-[var(--text-primary)]">
                    {bundle?.current ? `${Math.round(bundle.current.humidityPercent)}%` : "-"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--text-muted)]">ความเร็วลม</div>
                  <div className="font-mono-num mt-0.5 text-sm font-medium text-[var(--text-primary)]">
                    {bundle?.current
                      ? `${bundle.current.windSpeedKmh.toFixed(1)} กม./ชม.`
                      : today
                      ? `${today.windSpeedMaxKmh.toFixed(0)} กม./ชม.`
                      : "-"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--text-muted)]">ฝนชั่วโมงนี้</div>
                  <div className="font-mono-num mt-0.5 text-sm font-medium text-[var(--text-primary)]">
                    {bundle?.current ? `${bundle.current.precipitationMm.toFixed(1)} มม.` : "-"}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: 6-Hour Spray Decision & Timeline */}
            <div className="flex flex-col justify-between gap-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-raised)]/50 p-4 sm:p-5 lg:col-span-7">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <span
                    className={`status-dot ${spray ? statusDotClass(spray.level) : "bg-[var(--text-muted)]"}`}
                    aria-hidden="true"
                  />
                  <span>จังหวะฉีดพ่น 6 ชม. ข้างหน้า</span>
                </div>
                <div className="text-sm font-medium text-[var(--text-primary)] sm:text-base">
                  {spray ? spray.headline : "ไม่มีข้อมูลอากาศรายชั่วโมง"}
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {spray
                    ? spray.reason
                    : "กดอัปเดตเพื่อดึงพยากรณ์รายชั่วโมงสำหรับคำนวณลมและโอกาสฝน"}
                </p>
              </div>

              {next6Hours.length > 0 && (
                <div className="grid grid-cols-3 gap-2 border-t border-[var(--border-hairline)] pt-3 sm:grid-cols-6">
                  {next6Hours.map((hour) => {
                    const slotLevel = evaluateHourlySpraySlot(hour);
                    return (
                      <div
                        key={hour.time}
                        className="flex flex-col items-center gap-1 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)] px-2 py-2 text-center"
                      >
                        <span className="font-mono-num text-xs text-[var(--text-secondary)]">
                          {formatHourSlot(hour.time)}
                        </span>
                        <span
                          className={`status-dot my-0.5 ${statusDotClass(slotLevel)}`}
                          aria-hidden="true"
                        />
                        <span className="font-mono-num text-[11px] font-medium text-[var(--text-primary)]">
                          ฝน {hour.precipitationProb}%
                        </span>
                        <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                          {Math.round(hour.windSpeedKmh)} กม./ชม.
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 7-Day Field Forecast List */}
          <div className="overflow-hidden rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-card)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-raised)]/45 px-4 py-2.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                พยากรณ์ 7 วันและจังหวะเก็บเกี่ยว
              </span>
              <span className="font-mono-num text-xs text-[var(--text-muted)]">
                แหล่งข้อมูล {bundle?.source ?? "Open-Meteo"}
              </span>
            </div>

            <div className="divide-y divide-[var(--border-hairline)]">
              {daily.map((day, idx) => {
                const harv = evaluateHarvestDayAdvisory(day);
                const { primary, dateShort } = formatForecastDayLabel(day.date, idx);
                const leftPct = ((day.tempMinC - weekMin) / weekSpan) * 100;
                const widthPct = ((day.tempMaxC - day.tempMinC) / weekSpan) * 100;
                const barWidth = Math.max(12, Math.min(100, widthPct));
                const barLeft = Math.max(0, Math.min(100 - barWidth, leftPct));
                const harvestShortLabel =
                  harv.level === "good"
                    ? "เหมาะเก็บเกี่ยว"
                    : harv.level === "caution"
                    ? "ระวังฝน"
                    : "เลี่ยงตาก/เกี่ยว";

                return (
                  <div
                    key={day.date}
                    className="px-4 py-3 transition-colors duration-150 hover:bg-[var(--bg-raised)]/35"
                  >
                    {/* Desktop Row */}
                    <div className="hidden sm:grid sm:grid-cols-[124px_minmax(0,1fr)_200px_124px] sm:items-center sm:gap-4">
                      <div className="flex items-baseline gap-2">
                        <span
                          className={`text-sm ${
                            idx === 0
                              ? "font-medium text-[var(--text-primary)]"
                              : "font-normal text-[var(--text-primary)]"
                          }`}
                        >
                          {primary}
                        </span>
                        <span className="font-mono-num text-xs text-[var(--text-muted)]">
                          {dateShort}
                        </span>
                      </div>

                      <div className="flex min-w-0 items-center gap-3">
                        <WeatherConditionIcon
                          code={day.weatherCode}
                          className="h-4 w-4 shrink-0 text-[var(--text-secondary)]"
                        />
                        <span className="truncate text-xs text-[var(--text-secondary)]">
                          {describeWmoWeatherCode(day.weatherCode)}
                        </span>
                        <span className="font-mono-num shrink-0 text-xs text-[var(--text-muted)]">
                          ฝน {day.precipitationProbMax}% · ลม {day.windSpeedMaxKmh.toFixed(0)} กม./ชม.
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="font-mono-num w-8 text-right text-xs text-[var(--text-muted)]">
                          {day.tempMinC.toFixed(0)}°
                        </span>
                        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-raised)]">
                          <div
                            className={`absolute inset-y-0 rounded-full ${
                              idx === 0 ? "bg-[var(--accent)]" : "bg-[var(--text-secondary)]/65"
                            }`}
                            style={{
                              left: `${barLeft}%`,
                              width: `${barWidth}%`,
                            }}
                          />
                        </div>
                        <span className="font-mono-num w-8 text-xs font-medium text-[var(--text-primary)]">
                          {day.tempMaxC.toFixed(0)}°
                        </span>
                      </div>

                      <div className="inline-flex items-center justify-end gap-2 text-xs text-[var(--text-secondary)]">
                        <span
                          className={`status-dot ${statusDotClass(harv.level)}`}
                          aria-hidden="true"
                        />
                        <span>{harvestShortLabel}</span>
                      </div>
                    </div>

                    {/* Mobile Compact Row */}
                    <div className="flex flex-col gap-2 sm:hidden">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-[var(--text-primary)]">
                            {primary}
                          </span>
                          <span className="font-mono-num text-xs text-[var(--text-muted)]">
                            {dateShort}
                          </span>
                          <WeatherConditionIcon
                            code={day.weatherCode}
                            className="h-4 w-4 text-[var(--text-secondary)]"
                          />
                        </div>
                        <div className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                          <span
                            className={`status-dot ${statusDotClass(harv.level)}`}
                            aria-hidden="true"
                          />
                          <span>{harvestShortLabel}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <span className="font-mono-num text-xs text-[var(--text-muted)]">
                          ฝน {day.precipitationProbMax}% · ลม {day.windSpeedMaxKmh.toFixed(0)}
                        </span>
                        <div className="flex w-36 items-center gap-2">
                          <span className="font-mono-num w-7 text-right text-xs text-[var(--text-muted)]">
                            {day.tempMinC.toFixed(0)}°
                          </span>
                          <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-raised)]">
                            <div
                              className={`absolute inset-y-0 rounded-full ${
                                idx === 0 ? "bg-[var(--accent)]" : "bg-[var(--text-secondary)]/65"
                              }`}
                              style={{
                                left: `${barLeft}%`,
                                width: `${barWidth}%`,
                              }}
                            />
                          </div>
                          <span className="font-mono-num w-7 text-xs font-medium text-[var(--text-primary)]">
                            {day.tempMaxC.toFixed(0)}°
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

"use client";

import { CloudRain, RefreshCw, Sun, Wind } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import { formatThaiDate } from "@/domain/thaiDate";
import {
  describeWmoWeatherCode,
  evaluateHarvestDayAdvisory,
  evaluateSprayAdvisory,
} from "@/domain/weatherAdvisory";
import { fetchOpenMeteoWithCache, type WeatherForecastBundle } from "@/lib/openMeteo";

export function WeatherAdvisoryCard() {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const [bundle, setBundle] = useState<WeatherForecastBundle | null>(null);
  const [loading, setLoading] = useState(false);

  const lat = profile?.latitude ?? 14.4745;
  const lng = profile?.longitude ?? 100.1177;

  const loadWeather = useCallback(
    async (force = false) => {
      setLoading(true);
      try {
        const res = await fetchOpenMeteoWithCache(lat, lng, force);
        setBundle(res);
      } finally {
        setLoading(false);
      }
    },
    [lat, lng]
  );

  useEffect(() => {
    loadWeather(false);
  }, [loadWeather]);

  const spray = evaluateSprayAdvisory((bundle?.hourly ?? []).slice(0, 6));
  const badgeStyle =
    spray.level === "good"
      ? "bg-[var(--semantic-positive-soft)] text-[var(--semantic-positive)]"
      : spray.level === "caution"
      ? "bg-[var(--semantic-warning-soft)] text-[var(--semantic-warning)]"
      : "bg-[var(--semantic-negative-soft)] text-[var(--semantic-negative)]";

  return (
    <div className="surface-card space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            พยากรณ์อากาศสดและคำแนะนำฉีดพ่นยา ({profile?.province ?? "สุพรรณบุรี"})
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Open-Meteo API พร้อม Cache ดูตอนออฟไลน์กลางไร่ได้
            {bundle?.fetchedAt && (
              <span className="font-mono-num ml-1.5 text-[var(--text-muted)]">
                (อัปเดต {formatThaiDate(bundle.fetchedAt, profile?.calendarMode ?? "BE")} ·{" "}
                {new Date(bundle.fetchedAt).toLocaleTimeString("th-TH", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}{" "}
                น.{bundle.fromCache ? " · Cache" : ""})
              </span>
            )}
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => loadWeather(true)}
          className="btn-field btn-secondary min-h-[36px] px-3 text-xs"
        >
          <RefreshCw aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5" />
          <span>{loading ? "กำลังโหลด..." : "อัปเดตอากาศ"}</span>
        </button>
      </div>

      <div className={`rounded-[12px] border border-[var(--border-hairline)] p-4 ${badgeStyle}`}>
        <div className="flex items-center gap-2 text-sm font-semibold">
          {spray.level === "good" ? (
            <Sun aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
          ) : spray.level === "caution" ? (
            <Wind aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
          ) : (
            <CloudRain aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
          )}
          <span>{spray.headline}</span>
        </div>
        <p className="mt-1 text-xs text-[var(--text-primary)]">{spray.reason}</p>
      </div>

      {bundle && bundle.daily.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {bundle.daily.map((day) => {
            const harv = evaluateHarvestDayAdvisory(day);
            const dotCls =
              harv.level === "good"
                ? "bg-[var(--semantic-positive)]"
                : harv.level === "caution"
                ? "bg-[var(--semantic-warning)]"
                : "bg-[var(--semantic-negative)]";
            return (
              <div
                key={day.date}
                className="surface-raised flex flex-col justify-between p-3.5 text-xs"
              >
                <div>
                  <div className="font-medium text-[var(--text-primary)]">
                    {formatThaiDate(day.date, profile?.calendarMode ?? "BE")}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {describeWmoWeatherCode(day.weatherCode)}
                  </div>
                </div>

                <div className="font-mono-num my-2.5 space-y-0.5 text-[var(--text-secondary)]">
                  <div className="font-medium text-[var(--text-primary)]">
                    {day.tempMinC.toFixed(0)}° – {day.tempMaxC.toFixed(0)}°C
                  </div>
                  <div>
                    ฝน {day.precipitationProbMax}% ({day.precipitationSumMm.toFixed(1)} มม.)
                  </div>
                  <div>ลม {day.windSpeedMaxKmh.toFixed(0)} กม./ชม.</div>
                </div>

                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                  <span className={`status-dot ${dotCls}`} aria-hidden="true" />
                  <span>
                    {harv.level === "good"
                      ? "เหมาะเก็บเกี่ยว"
                      : harv.level === "caution"
                      ? "ระวังฝน"
                      : "เลี่ยงตาก/เกี่ยว"}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="surface-raised p-4 text-center text-sm text-[var(--text-muted)]">
          ยังไม่มีข้อมูลพยากรณ์อากาศในเครื่อง โปรดเชื่อมต่ออินเทอร์เน็ตแล้วกด &ldquo;อัปเดตอากาศ&rdquo;
        </div>
      )}
    </div>
  );
}

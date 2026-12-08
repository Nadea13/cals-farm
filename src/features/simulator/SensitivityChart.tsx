"use client";

import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatBaht } from "@/domain/money";
import type { SensitivityPoint } from "@/domain/whatIf";

export function SensitivityChart({ series }: { series: SensitivityPoint[] }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="surface-card p-4 sm:p-6">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-[var(--text-primary)]">
          กราฟความอ่อนไหวต่อราคาขาย (Safety Margin)
        </h3>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          แสดงกำไรและขาดทุนเมื่อราคาขายเปลี่ยนแปลงตั้งแต่ -40% ถึง +40% (เส้นประคือจุดคุ้มทุน 0 บาท)
        </p>
      </div>

      {!mounted ? (
        <div className="h-64 w-full rounded-lg bg-[var(--bg-raised)]" />
      ) : (
        <div className="h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series} margin={{ top: 8, right: 16, left: 10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
              <XAxis
                dataKey="priceDeltaLabel"
                fontSize={12}
                stroke="var(--text-muted)"
                tickLine={false}
                axisLine={{ stroke: "var(--border-hairline)" }}
              />
              <YAxis
                tickFormatter={(v) => formatBaht(Number(v))}
                fontSize={12}
                stroke="var(--text-muted)"
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                formatter={(value) => [`${formatBaht(Number(value))} บาท`, "กำไรคาดการณ์"]}
                labelFormatter={(lbl, payload) => {
                  const p = payload?.[0]?.payload as SensitivityPoint | undefined;
                  return `ราคาปรับ ${lbl}${p ? ` (${formatBaht(p.pricePerKg, true)} บ./กก.)` : ""}`;
                }}
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid var(--border-strong)",
                  backgroundColor: "var(--bg-card)",
                  color: "var(--text-primary)",
                  fontSize: "13px",
                }}
              />
              <ReferenceLine y={0} stroke="var(--semantic-negative)" strokeDasharray="4 4" />
              <Line
                type="monotone"
                dataKey="profit"
                stroke="var(--accent)"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: "var(--accent)" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

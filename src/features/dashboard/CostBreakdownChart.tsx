"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { COST_CATEGORY_LABELS, type CategoryBreakdownItem } from "@/domain/costing";
import { formatBaht } from "@/domain/money";

export function CostBreakdownChart({ items }: { items: CategoryBreakdownItem[] }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const chartData = items.slice(0, 6).map((item) => ({
    name: COST_CATEGORY_LABELS[item.category],
    amount: item.amount,
    percent: item.percent,
  }));

  return (
    <div className="surface-card p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            สัดส่วนต้นทุนแยกตามหมวดค่าใช้จ่าย
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            หมวดต้นทุนสูงสุดแสดงด้วยสีหลักของฟาร์ม เทียบกับหมวดรองตามลำดับ
          </p>
        </div>
        <span className="font-mono-num text-xs text-[var(--text-muted)]">
          {chartData.length} หมวดหลัก
        </span>
      </div>

      {chartData.length === 0 ? (
        <div className="flex h-72 items-center justify-center rounded-lg bg-[var(--bg-raised)] text-sm text-[var(--text-muted)]">
          ยังไม่มีข้อมูลต้นทุนสำหรับแสดงกราฟ
        </div>
      ) : !mounted ? (
        <div className="h-72 w-full rounded-lg bg-[var(--bg-raised)]" />
      ) : (
        <div className="h-72 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 20, left: 12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" horizontal={false} />
              <XAxis
                type="number"
                tickFormatter={(v) => formatBaht(Number(v))}
                fontSize={12}
                stroke="var(--text-muted)"
                tickLine={false}
                axisLine={{ stroke: "var(--border-hairline)" }}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={176}
                fontSize={12}
                stroke="var(--text-secondary)"
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: "var(--bg-raised)", opacity: 0.5 }}
                formatter={(value) => [`${formatBaht(Number(value))} บาท`, "ต้นทุน"]}
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid var(--border-strong)",
                  backgroundColor: "var(--bg-card)",
                  color: "var(--text-primary)",
                  fontSize: "13px",
                }}
              />
              <Bar dataKey="amount" radius={[0, 4, 4, 0]} barSize={22}>
                {chartData.map((_, idx) => (
                  <Cell
                    key={idx}
                    fill={idx === 0 ? "var(--accent)" : "var(--chart-bar-muted)"}
                    fillOpacity={idx === 0 ? 1 : Math.max(0.45, 1 - idx * 0.1)}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

"use client";

import { ArrowLeft, Printer } from "lucide-react";
import Link from "next/link";
import { BaacPrintReport } from "@/components/share/BaacPrintReport";

export default function PrintReportPage() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="btn-field btn-ghost text-sm">
          <ArrowLeft className="h-4 w-4" />
          <span>กลับหน้าภาพรวม</span>
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="btn-field btn-primary px-5 text-sm"
        >
          <Printer className="h-4 w-4" />
          <span>พิมพ์ / บันทึกเป็น PDF (สำหรับยื่น ธ.ก.ส.)</span>
        </button>
      </div>

      <BaacPrintReport />
    </div>
  );
}

"use client";

import { Check, Copy, Download, Share2 } from "lucide-react";
import { useRef, useState } from "react";
import { copyThaiSummaryText, downloadNodeAsPng, shareNodeImageOrCopy } from "@/lib/lineShare";
import { CalsFarmWordmark } from "../ui/CalsFarmWordmark";
import { Modal } from "../ui/Modal";

export interface LineSummaryRow {
  label: string;
  value: string;
  highlight?: "green" | "red" | "amber";
}

export interface LineCardData {
  badge: string;
  title: string;
  subtitle: string;
  rows: LineSummaryRow[];
  footerNote?: string;
  plainText: string;
  fileName: string;
}

interface LineSummaryCardModalProps {
  open: boolean;
  onClose: () => void;
  data: LineCardData | null;
}

export function LineSummaryCardModal({ open, onClose, data }: LineSummaryCardModalProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!data) return null;

  const handleCopy = async () => {
    const ok = await copyThaiSummaryText(data.plainText);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = async () => {
    if (!cardRef.current) return;
    await downloadNodeAsPng(cardRef.current, data.fileName);
    setStatusMsg("บันทึกรูปการ์ด PNG เรียบร้อย ส่งเข้าแชต LINE ได้ทันที");
  };

  const handleShare = async () => {
    if (!cardRef.current) return;
    const mode = await shareNodeImageOrCopy(cardRef.current, data.fileName, data.plainText);
    setStatusMsg(
      mode === "shared"
        ? "เปิดหน้าต่างแชร์เรียบร้อย"
        : "บันทึกรูป PNG ลงเครื่องแล้ว สามารถแนบส่งเข้า LINE ได้ทันที"
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="การ์ดสรุปส่ง LINE"
      subtitle="เซฟเป็นรูป PNG หรือคัดลอกข้อความสรุปส่งให้ครอบครัว ล้ง หรือคนงาน"
    >
      <div className="space-y-4">
        {/* Exported LINE card intentionally uses crisp warm-paper ledger palette so PNG is always legible */}
        <div
          ref={cardRef}
          className="overflow-hidden rounded-xl border border-[#D4D0C5] bg-[#F7F6F2] p-5 text-[#1B1916]"
        >
          <div className="flex items-center justify-between border-b border-[#E2DED4] pb-3">
            <div>
              <CalsFarmWordmark size="sm" variant="paper" />
              <div className="mt-0.5 text-[11px] text-[#5A554C]">{data.badge}</div>
            </div>
            <span className="rounded-md border border-[#D4D0C5] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#4B6E2E]">
              สรุปรายการฟาร์ม
            </span>
          </div>

          <div className="mt-3.5">
            <h3 className="text-base font-semibold text-[#1B1916]">{data.title}</h3>
            <p className="text-xs text-[#5A554C]">{data.subtitle}</p>
          </div>

          <div className="mt-4 space-y-2 rounded-lg border border-[#E2DED4] bg-white p-3.5">
            {data.rows.map((row, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-2 border-b border-[#F2F0EA] pb-1.5 last:border-none last:pb-0"
              >
                <span className="text-xs text-[#5A554C]">{row.label}</span>
                <span
                  className={`font-mono-num text-sm font-medium ${
                    row.highlight === "green"
                      ? "text-[#2E6F40]"
                      : row.highlight === "red"
                      ? "text-[#B83A2D]"
                      : row.highlight === "amber"
                      ? "text-[#9A5B25]"
                      : "text-[#1B1916]"
                  }`}
                >
                  {row.value}
                </span>
              </div>
            ))}
          </div>

          {data.footerNote && (
            <p className="mt-3 text-center text-[11px] text-[#787268]">{data.footerNote}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button type="button" onClick={handleDownload} className="btn-field btn-primary">
            <Download aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>เซฟรูปส่ง LINE</span>
          </button>
          <button type="button" onClick={handleCopy} className="btn-field btn-secondary">
            {copied ? (
              <Check aria-hidden="true" strokeWidth={1.5} className="h-4 w-4 text-[var(--semantic-positive)]" />
            ) : (
              <Copy aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            )}
            <span>{copied ? "คัดลอกแล้ว" : "คัดลอกข้อความ"}</span>
          </button>
          <button type="button" onClick={handleShare} className="btn-field btn-ghost">
            <Share2 aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>แชร์ทันที</span>
          </button>
        </div>

        {statusMsg && (
          <p className="rounded-lg bg-[var(--semantic-positive-soft)] px-3 py-2 text-center text-xs font-medium text-[var(--semantic-positive)]">
            {statusMsg}
          </p>
        )}
      </div>
    </Modal>
  );
}

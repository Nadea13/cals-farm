"use client";

import { Camera, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import { saveCompressedAttachment } from "@/lib/imageCompress";

interface PhotoAttachmentPickerProps {
  attachmentIds: string[];
  onChange: (ids: string[]) => void;
  label?: string;
}

function AttachmentThumb({ id, onRemove }: { id: string; onRemove: (id: string) => void }) {
  const item = useSafeLiveQuery(() => db.attachments.get(id), [id]);
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!item?.blob) return;
    const objUrl = URL.createObjectURL(item.blob);
    setUrl(objUrl);
    return () => URL.revokeObjectURL(objUrl);
  }, [item]);

  if (!item || !url) return null;

  return (
    <div className="relative overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-raised)]">
      <img src={url} alt={item.caption ?? "รูปแนบ"} className="h-20 w-20 object-cover" />
      <div className="font-mono-num bg-black/70 px-1.5 py-0.5 text-[10px] text-white">
        {Math.round(item.sizeBytes / 1024)} KB
      </div>
      <button
        type="button"
        onClick={() => onRemove(id)}
        className="absolute right-1 top-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-[var(--semantic-negative)] text-white"
        aria-label="ลบรูปแนบ"
      >
        <Trash2 aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function PhotoAttachmentPicker({
  attachmentIds,
  onChange,
  label = "แนบรูปใบเสร็จหรือสภาพแปลง (บีบอัดอัตโนมัติ)",
}: PhotoAttachmentPickerProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const nextIds = [...attachmentIds];
      for (const file of Array.from(files)) {
        const saved = await saveCompressedAttachment(file, file.name);
        nextIds.push(saved.id);
      }
      onChange(nextIds);
    } catch (err) {
      setError(err instanceof Error ? err.message : "แนบรูปไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-[var(--text-primary)]">{label}</label>
      <div className="flex flex-wrap items-center gap-3">
        <label className="btn-field btn-secondary cursor-pointer border-dashed px-4 text-xs">
          <Camera aria-hidden="true" strokeWidth={1.5} className="h-4 w-4 text-[var(--text-secondary)]" />
          <span>{busy ? "กำลังบีบอัดรูป..." : "เลือกรูป / ถ่ายรูป"}</span>
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
        </label>
        {attachmentIds.map((id) => (
          <AttachmentThumb
            key={id}
            id={id}
            onRemove={(remId) => onChange(attachmentIds.filter((x) => x !== remId))}
          />
        ))}
      </div>
      {error && <p className="text-xs font-medium text-[var(--semantic-negative)]">{error}</p>}
    </div>
  );
}

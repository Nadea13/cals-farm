import { createMeta } from "@/db/repositories/meta";
import { db } from "@/db/schema";
import type { Attachment } from "@/db/types";

export interface CompressedImageResult {
  blob: Blob;
  mimeType: "image/webp" | "image/jpeg";
  width: number;
  height: number;
  sizeBytes: number;
}

/**
 * Client-side Canvas API compression (max dimension <= 1200px, quality ~0.72)
 * before storing into IndexedDB attachments.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1200,
  quality = 0.72
): Promise<CompressedImageResult> {
  const imageUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("ไม่สามารถอ่านไฟล์รูปภาพได้"));
      el.src = imageUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    ctx.drawImage(img, 0, 0, targetW, targetH);

    // Prefer WebP with JPEG fallback
    let mimeType: "image/webp" | "image/jpeg" = "image/webp";
    let blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/webp", quality)
    );
    if (!blob || blob.type !== "image/webp") {
      mimeType = "image/jpeg";
      blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/jpeg", quality)
      );
    }
    if (!blob) throw new Error("บีบอัดรูปภาพไม่สำเร็จ");

    return {
      blob,
      mimeType,
      width: targetW,
      height: targetH,
      sizeBytes: blob.size,
    };
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

export async function saveCompressedAttachment(file: File, caption?: string): Promise<Attachment> {
  const compressed = await compressImageFile(file);
  const record: Attachment = {
    ...createMeta(),
    mimeType: compressed.mimeType,
    width: compressed.width,
    height: compressed.height,
    sizeBytes: compressed.sizeBytes,
    blob: compressed.blob,
    caption,
  };
  await db.attachments.put(record);
  return record;
}

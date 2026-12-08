import { toPng } from "html-to-image";

export async function downloadNodeAsPng(node: HTMLElement, fileName: string): Promise<void> {
  const dataUrl = await toPng(node, {
    cacheBust: true,
    pixelRatio: 2,
    backgroundColor: "#F7F6F2",
  });
  const link = document.createElement("a");
  link.download = fileName.endsWith(".png") ? fileName : `${fileName}.png`;
  link.href = dataUrl;
  link.click();
}

export async function shareNodeImageOrCopy(
  node: HTMLElement,
  fileName: string,
  textSummary: string
): Promise<"shared" | "downloaded"> {
  const dataUrl = await toPng(node, {
    cacheBust: true,
    pixelRatio: 2,
    backgroundColor: "#F7F6F2",
  });
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const file = new File([blob], fileName.endsWith(".png") ? fileName : `${fileName}.png`, {
    type: "image/png",
  });

  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] })
  ) {
    await navigator.share({
      title: "สรุปข้อมูลฟาร์ม Cals Farm",
      text: textSummary,
      files: [file],
    });
    return "shared";
  }

  const link = document.createElement("a");
  link.download = file.name;
  link.href = dataUrl;
  link.click();
  return "downloaded";
}

export async function copyThaiSummaryText(text: string): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.clipboard) return false;
  await navigator.clipboard.writeText(text);
  return true;
}

import type { StaticCanvas } from "fabric";
import { jsPDF } from "jspdf";

export type PrintPageSize = "a4" | "a5" | "a3" | "letter";
export type PrintOrientation = "portrait" | "landscape";
export type PrintDpi = 150 | 300;
export type PrintBleed = 0 | 3;

export interface PdfExportSettings {
  pageSize: PrintPageSize;
  orientation: PrintOrientation;
  dpi: PrintDpi;
  bleed: PrintBleed;
}

const pageSizes: Record<PrintPageSize, [number, number]> = {
  a4: [210, 297],
  a5: [148, 210],
  a3: [297, 420],
  letter: [216, 279],
};

function addCropMarks(document: jsPDF, trimWidth: number, trimHeight: number, bleed: number) {
  if (!bleed) return;
  const gap = 0.5;
  const length = Math.min(2, bleed - gap);
  const right = bleed + trimWidth;
  const bottom = bleed + trimHeight;

  document.setDrawColor(0, 0, 0);
  document.setLineWidth(0.2);
  document.line(bleed - length - gap, bleed, bleed - gap, bleed);
  document.line(bleed, bleed - length - gap, bleed, bleed - gap);
  document.line(right + gap, bleed, right + length + gap, bleed);
  document.line(right, bleed - length - gap, right, bleed - gap);
  document.line(bleed - length - gap, bottom, bleed - gap, bottom);
  document.line(bleed, bottom + gap, bleed, bottom + length + gap);
  document.line(right + gap, bottom, right + length + gap, bottom);
  document.line(right, bottom + gap, right, bottom + length + gap);
}

export async function exportToPdf(
  canvasPages: Array<Pick<StaticCanvas, "toDataURL">>,
  settings: PdfExportSettings,
): Promise<Blob> {
  if (!canvasPages.length) throw new Error("At least one canvas page is required.");

  const [shortSide, longSide] = pageSizes[settings.pageSize];
  const trimWidth = settings.orientation === "portrait" ? shortSide : longSide;
  const trimHeight = settings.orientation === "portrait" ? longSide : shortSide;
  const bleed = settings.bleed;
  const pageWidth = trimWidth + bleed * 2;
  const pageHeight = trimHeight + bleed * 2;
  const multiplier = settings.dpi / 96;
  const document = new jsPDF({
    orientation: settings.orientation,
    unit: "mm",
    format: [pageWidth, pageHeight],
    compress: true,
  });

  for (const [index, canvas] of canvasPages.entries()) {
    if (index > 0) {
      document.addPage([pageWidth, pageHeight], settings.orientation);
    }

    const dataUrl = canvas.toDataURL({ format: "png", multiplier });
    document.addImage(dataUrl, "PNG", 0, 0, pageWidth, pageHeight);
    addCropMarks(document, trimWidth, trimHeight, bleed);
  }

  return document.output("blob");
}

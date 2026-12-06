import type { StaticCanvas } from "fabric";
import { toast } from "sonner";

export interface PngExportOptions {
  multiplier: number;
  format: "png";
  warningMessage?: string;
}

export function exportToPng(
  canvas: Pick<StaticCanvas, "toDataURL">,
  options: PngExportOptions,
): string {
  if (!Number.isFinite(options.multiplier) || options.multiplier <= 0) {
    throw new RangeError("PNG multiplier must be a positive number.");
  }

  const multiplier = Math.min(options.multiplier, 3);
  if (options.multiplier > 3) {
    toast.warning(
      options.warningMessage ?? "PNG export is limited to 3x to reduce memory usage.",
    );
  }

  return canvas.toDataURL({ format: options.format, multiplier });
}

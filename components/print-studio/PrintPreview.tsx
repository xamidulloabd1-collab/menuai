"use client";

import Image from "next/image";
import { StaticCanvas } from "fabric";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { MenuPageJSON } from "@/lib/template-engine/objects";

export function PrintPreview({ page }: { page: MenuPageJSON }) {
  const t = useTranslations("printStudio");
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewError, setPreviewError] = useState(false);

  useEffect(() => {
    let active = true;
    const canvas = new StaticCanvas(document.createElement("canvas"), {
      width: page.width,
      height: page.height,
      backgroundColor: page.background,
    });
    setPreviewUrl("");
    setPreviewError(false);

    canvas
      .loadFromJSON({ objects: page.objects })
      .then(() => {
        if (active) {
          canvas.requestRenderAll();
          setPreviewUrl(canvas.toDataURL({ format: "png", multiplier: 1 }));
        }
      })
      .catch(() => {
        if (active) setPreviewError(true);
      });

    return () => {
      active = false;
      void canvas.dispose();
    };
  }, [page]);

  return (
    <div
      className="relative mx-auto w-full max-w-[500px] overflow-hidden border border-zinc-300 bg-white shadow-lg"
      style={{ aspectRatio: `${page.width} / ${page.height}` }}
    >
      {previewUrl ? (
        <Image
          alt={t("firstPagePreview")}
          className="h-full w-full object-contain"
          height={page.height}
          src={previewUrl}
          unoptimized
          width={page.width}
        />
      ) : (
        <p className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-zinc-500">
          {previewError ? t("previewError") : t("loadingPreview")}
        </p>
      )}
    </div>
  );
}

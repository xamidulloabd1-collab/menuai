"use client";

import { useEffect, useMemo, useState } from "react";
import { StaticCanvas } from "fabric";
import { useTranslations } from "next-intl";
import { Toaster, toast } from "sonner";
import { Sidebar } from "@/components/Sidebar";
import { PrintPreview } from "@/components/print-studio/PrintPreview";
import type { Menu } from "@/lib/db";
import { menusRepository } from "@/lib/repos";
import { exportToPdf, type PdfExportSettings, type PrintBleed, type PrintDpi, type PrintOrientation, type PrintPageSize } from "@/lib/export/pdf";
import { exportToPng } from "@/lib/export/png";
import { getMenuPage } from "@/lib/template-engine/objects";

const pageSizes: PrintPageSize[] = ["a4", "a5", "a3", "letter"];
const orientations: PrintOrientation[] = ["portrait", "landscape"];
const dpiOptions: PrintDpi[] = [150, 300];
const bleedOptions: PrintBleed[] = [0, 3];
const pngMultipliers = [1, 2, 3] as const;

interface PrintSettings extends PdfExportSettings {
  pngMultiplier: (typeof pngMultipliers)[number];
}

const defaultSettings: PrintSettings = {
  pageSize: "a4",
  orientation: "portrait",
  dpi: 300,
  bleed: 0,
  pngMultiplier: 3,
};

function pagesForMenu(menu: Menu) {
  if (!menu.pageJson.length) {
    return [getMenuPage([], menu.width, menu.height)];
  }
  return menu.pageJson.map((page) => getMenuPage([page], menu.width, menu.height));
}

function safeFileName(name: string) {
  return name
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/[. ]+$/g, "")
    .slice(0, 100) || "menu";
}

function downloadBlob(blob: Blob, fileName: string) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = fileName;
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
}

function dataUrlToBlob(dataUrl: string) {
  const [metadata, base64] = dataUrl.split(",", 2);
  const mimeType = metadata.match(/^data:([^;]+);base64$/)?.[1];
  if (!mimeType || !base64) throw new Error("PNG export did not return a base64 data URL.");

  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new Blob([bytes], { type: mimeType });
}

async function createStaticCanvases(
  pages: ReturnType<typeof pagesForMenu>,
): Promise<StaticCanvas[]> {
  const canvases: StaticCanvas[] = [];
  try {
    for (const page of pages) {
      const canvas = new StaticCanvas(document.createElement("canvas"), {
        width: page.width,
        height: page.height,
        backgroundColor: page.background,
      });
      canvases.push(canvas);
      await canvas.loadFromJSON({ objects: page.objects });
      canvas.requestRenderAll();
    }
    return canvases;
  } catch (error) {
    await Promise.all(canvases.map((canvas) => canvas.dispose()));
    throw error;
  }
}

export default function PrintStudioPage() {
  const t = useTranslations("printStudio");
  const [menus, setMenus] = useState<Menu[]>([]);
  const [selectedMenuId, setSelectedMenuId] = useState("");
  const [settings, setSettings] = useState<PrintSettings>(defaultSettings);
  const [loadingMenus, setLoadingMenus] = useState(true);
  const [exporting, setExporting] = useState<"pdf" | "png" | null>(null);
  const [pageError, setPageError] = useState("");

  useEffect(() => {
    let active = true;
    menusRepository
      .listAll()
      .then((items) => {
        if (!active) return;
        const requestedId = new URLSearchParams(window.location.search).get("menuId");
        const initialMenu = items.find((item) => item.id === requestedId) ?? items[0];
        setMenus(items);
        setSelectedMenuId(initialMenu?.id ?? "");
      })
      .catch(() => {
        if (active) setPageError(t("loadMenusError"));
      })
      .finally(() => {
        if (active) setLoadingMenus(false);
      });

    return () => {
      active = false;
    };
  }, [t]);

  const selectedMenu = useMemo(
    () => menus.find((menu) => menu.id === selectedMenuId) ?? null,
    [menus, selectedMenuId],
  );
  const pages = useMemo(
    () => selectedMenu ? pagesForMenu(selectedMenu) : [],
    [selectedMenu],
  );

  const updateSetting = <Key extends keyof PrintSettings>(
    key: Key,
    value: PrintSettings[Key],
  ) => {
    setSettings((current) => ({ ...current, [key]: value }));
  };

  const exportPdfFile = async () => {
    if (!selectedMenu || exporting) return;
    setExporting("pdf");
    try {
      const canvases = await createStaticCanvases(pages);
      try {
        const blob = await exportToPdf(canvases, settings);
        downloadBlob(blob, `${safeFileName(selectedMenu.name)}.pdf`);
        toast.success(t("pdfSuccess"));
      } finally {
        await Promise.all(canvases.map((canvas) => canvas.dispose()));
      }
    } catch {
      toast.error(t("pdfError"));
    } finally {
      setExporting(null);
    }
  };

  const exportPngFile = async () => {
    if (!selectedMenu || !pages.length || exporting) return;
    setExporting("png");
    try {
      const [canvas] = await createStaticCanvases([pages[0]]);
      try {
        const dataUrl = exportToPng(canvas, {
          format: "png",
          multiplier: settings.pngMultiplier,
          warningMessage: t("warningMemory"),
        });
        downloadBlob(dataUrlToBlob(dataUrl), `${safeFileName(selectedMenu.name)}.png`);
        toast.success(t("pngSuccess"));
      } finally {
        await canvas.dispose();
      }
    } catch {
      toast.error(t("pngError"));
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 md:flex">
      <Toaster position="top-right" richColors />
      <Sidebar />
      <main className="min-w-0 flex-1 px-4 py-7 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1600px]">
          <header className="mb-6">
            <h1 className="text-3xl font-bold tracking-tight text-zinc-900">{t("title")}</h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-600">{t("description")}</p>
          </header>

          {pageError ? (
            <p className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {pageError}
            </p>
          ) : null}

          <div className="grid items-start gap-5 xl:grid-cols-[230px_minmax(330px,1fr)_280px]">
            <aside className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">
                {t("selectMenu")}
              </h2>
              {loadingMenus ? (
                <p className="text-sm text-zinc-500">{t("loadingMenus")}</p>
              ) : menus.length ? (
                <div className="flex gap-2 overflow-x-auto xl:flex-col xl:overflow-visible">
                  {menus.map((menu) => (
                    <button
                      aria-pressed={selectedMenuId === menu.id}
                      className={`min-w-44 rounded-xl border px-3.5 py-3 text-left text-sm transition xl:min-w-0 ${
                        selectedMenuId === menu.id
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-zinc-200 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50"
                      }`}
                      key={menu.id}
                      onClick={() => setSelectedMenuId(menu.id)}
                      type="button"
                    >
                      <span className="block font-semibold">{menu.name}</span>
                      <span className="mt-1 block text-xs capitalize opacity-70">{menu.status}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm leading-6 text-zinc-500">{t("noMenus")}</p>
              )}
            </aside>

            <section className="flex min-h-[650px] flex-col items-center rounded-2xl border border-zinc-200 bg-zinc-100 p-4 shadow-sm sm:p-6">
              <h2 className="mb-4 self-start text-sm font-semibold uppercase tracking-wide text-zinc-500">
                {t("preview")}
              </h2>
              {selectedMenu && pages.length ? (
                <PrintPreview page={pages[0]} />
              ) : (
                <p className="m-auto max-w-xs text-center text-sm leading-6 text-zinc-500">
                  {loadingMenus ? t("loadingMenus") : t("chooseMenu")}
                </p>
              )}
            </section>

            <aside className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
                {t("settings")}
              </h2>

              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-800" htmlFor="print-page-size">
                  {t("pageSize")}
                </label>
                <select
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm"
                  id="print-page-size"
                  onChange={(event) => updateSetting("pageSize", event.target.value as PrintPageSize)}
                  value={settings.pageSize}
                >
                  {pageSizes.map((size) => (
                    <option key={size} value={size}>{t(`pageSizes.${size}`)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-800" htmlFor="print-orientation">
                  {t("orientation")}
                </label>
                <select
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm"
                  id="print-orientation"
                  onChange={(event) => updateSetting("orientation", event.target.value as PrintOrientation)}
                  value={settings.orientation}
                >
                  {orientations.map((orientation) => (
                    <option key={orientation} value={orientation}>
                      {t(`orientations.${orientation}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-800" htmlFor="print-dpi">
                  {t("dpi")}
                </label>
                <select
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm"
                  id="print-dpi"
                  onChange={(event) => updateSetting("dpi", Number(event.target.value) as PrintDpi)}
                  value={settings.dpi}
                >
                  {dpiOptions.map((dpi) => (
                    <option key={dpi} value={dpi}>{t(`dpiOptions.${dpi}`)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-800" htmlFor="print-bleed">
                  {t("bleed")}
                </label>
                <select
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm"
                  id="print-bleed"
                  onChange={(event) => updateSetting("bleed", Number(event.target.value) as PrintBleed)}
                  value={settings.bleed}
                >
                  {bleedOptions.map((bleed) => (
                    <option key={bleed} value={bleed}>{t(`bleedOptions.${bleed}`)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-800" htmlFor="print-png-scale">
                  {t("pngScale")}
                </label>
                <select
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm"
                  id="print-png-scale"
                  onChange={(event) =>
                    updateSetting("pngMultiplier", Number(event.target.value) as PrintSettings["pngMultiplier"])
                  }
                  value={settings.pngMultiplier}
                >
                  {pngMultipliers.map((multiplier) => (
                    <option key={multiplier} value={multiplier}>{multiplier}x</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2 border-t border-zinc-100 pt-4">
                <button
                  className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={!selectedMenu || exporting !== null}
                  onClick={() => void exportPdfFile()}
                  type="button"
                >
                  {exporting === "pdf" ? t("exportingPdf") : t("exportPdf")}
                </button>
                <button
                  className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={!selectedMenu || exporting !== null}
                  onClick={() => void exportPngFile()}
                  type="button"
                >
                  {exporting === "png" ? t("exportingPng") : t("exportPng")}
                </button>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}

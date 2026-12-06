"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Toaster, toast } from "sonner";
import { Sidebar } from "@/components/Sidebar";
import type { Menu } from "@/lib/db";
import { menusRepository } from "@/lib/repos";
import { generateQrDataUrl } from "@/lib/qr/generate";

export default function QrGeneratorPage() {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("qr");
  const [text, setText] = useState("");
  const [colorDark, setColorDark] = useState("#000000");
  const [colorLight, setColorLight] = useState("#ffffff");
  const [size, setSize] = useState(300);
  const [dataUrl, setDataUrl] = useState("");
  const [menus, setMenus] = useState<Menu[]>([]);
  const [loadingMenus, setLoadingMenus] = useState(true);
  const [menuLoadError, setMenuLoadError] = useState(false);
  const [showMenuPicker, setShowMenuPicker] = useState(false);
  const [selectedMenuId, setSelectedMenuId] = useState("");
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    let active = true;
    menusRepository
      .listAll()
      .then((items) => {
        if (!active) return;
        setMenus(items);
        setSelectedMenuId(items[0]?.id ?? "");
      })
      .catch(() => {
        if (active) setMenuLoadError(true);
      })
      .finally(() => {
        if (active) setLoadingMenus(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const generate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setGenerating(true);
    try {
      setDataUrl(
        await generateQrDataUrl(text, { size, colorDark, colorLight }),
      );
    } catch {
      setDataUrl("");
      toast.error(t("invalidUrl"));
    } finally {
      setGenerating(false);
    }
  };

  const downloadPng = () => {
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = "menu-qr-code.png";
    document.body.appendChild(link);
    try {
      link.click();
    } finally {
      link.remove();
    }
  };

  const openInEditor = () => {
    if (!selectedMenuId || !dataUrl) return;
    const query = new URLSearchParams({ insertQr: "1", qrData: dataUrl });
    router.push(`/${locale}/editor/${encodeURIComponent(selectedMenuId)}?${query.toString()}`);
  };

  return (
    <div className="min-h-screen bg-zinc-50 md:flex">
      <Toaster position="top-right" richColors />
      <Sidebar />
      <main className="min-w-0 flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-6xl">
          <header className="mb-7">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">
              {t("eyebrow")}
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900">
              {t("title")}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-600">{t("description")}</p>
          </header>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]">
            <form
              className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6"
              onSubmit={(event) => void generate(event)}
            >
              <label className="block text-sm font-medium text-zinc-800" htmlFor="qr-text">
                {t("url")}
                <input
                  autoComplete="url"
                  className="mt-2 min-h-11 w-full rounded-xl border border-zinc-300 px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                  id="qr-text"
                  onChange={(event) => setText(event.target.value)}
                  placeholder="https://..."
                  required
                  type="text"
                  value={text}
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex items-center justify-between gap-3 text-sm font-medium text-zinc-800">
                  <span>{t("foreground")}</span>
                  <input
                    aria-label={t("foreground")}
                    className="h-10 w-14 cursor-pointer rounded border border-zinc-300 bg-white p-1"
                    onChange={(event) => setColorDark(event.target.value)}
                    type="color"
                    value={colorDark}
                  />
                </label>
                <label className="flex items-center justify-between gap-3 text-sm font-medium text-zinc-800">
                  <span>{t("background")}</span>
                  <input
                    aria-label={t("background")}
                    className="h-10 w-14 cursor-pointer rounded border border-zinc-300 bg-white p-1"
                    onChange={(event) => setColorLight(event.target.value)}
                    type="color"
                    value={colorLight}
                  />
                </label>
              </div>

              <label className="block text-sm font-medium text-zinc-800" htmlFor="qr-size">
                <span className="flex justify-between">
                  {t("size")}
                  <span className="font-normal text-zinc-500">{size}px</span>
                </span>
                <input
                  className="mt-3 block w-full accent-emerald-600"
                  id="qr-size"
                  max={1000}
                  min={100}
                  onChange={(event) => setSize(Number(event.target.value))}
                  step={10}
                  type="range"
                  value={size}
                />
              </label>

              <button
                className="min-h-11 w-full rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:brightness-95 disabled:cursor-wait disabled:opacity-60"
                disabled={generating}
                type="submit"
              >
                {generating ? t("generating") : t("generate")}
              </button>
            </form>

            <section className="flex flex-col items-center rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="mb-5 self-start text-base font-semibold text-zinc-900">
                {t("preview")}
              </h2>
              <div className="flex h-[240px] w-[240px] items-center justify-center rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
                {dataUrl ? (
                  <Image
                    alt={t("preview")}
                    className="h-[200px] w-[200px] object-contain"
                    height={200}
                    unoptimized
                    src={dataUrl}
                    width={200}
                  />
                ) : (
                  <p className="text-center text-sm text-zinc-500">{t("emptyPreview")}</p>
                )}
              </div>

              <div className="mt-5 grid w-full gap-3">
                <button
                  className="min-h-11 rounded-xl border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
                  disabled={!dataUrl}
                  onClick={downloadPng}
                  type="button"
                >
                  {t("download")}
                </button>

                <button
                  className="min-h-11 rounded-xl bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
                  disabled={!dataUrl || loadingMenus}
                  onClick={() => setShowMenuPicker((isOpen) => !isOpen)}
                  type="button"
                >
                  {t("insertIntoEditor")}
                </button>

                {showMenuPicker ? (
                  <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                    {menuLoadError ? (
                      <p className="text-sm text-red-700" role="alert">{t("menuLoadError")}</p>
                    ) : loadingMenus ? (
                      <p className="text-sm text-zinc-500">{t("loadingMenus")}</p>
                    ) : menus.length === 0 ? (
                      <p className="text-sm text-zinc-500">{t("noMenus")}</p>
                    ) : (
                      <>
                        <label className="block text-sm font-medium text-zinc-800" htmlFor="qr-menu">
                          {t("selectMenu")}
                          <select
                            className="mt-1.5 block min-h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm"
                            id="qr-menu"
                            onChange={(event) => setSelectedMenuId(event.target.value)}
                            value={selectedMenuId}
                          >
                            {menus.map((menu) => (
                              <option key={menu.id} value={menu.id}>{menu.name}</option>
                            ))}
                          </select>
                        </label>
                        <button
                          className="min-h-10 w-full rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:brightness-95"
                          onClick={openInEditor}
                          type="button"
                        >
                          {t("openEditor")}
                        </button>
                      </>
                    )}
                  </div>
                ) : null}
              </div>
              <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
                {t("warning")}
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

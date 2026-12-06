"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Toaster, toast } from "sonner";
import { DigitalMenu } from "@/components/digital-menu/DigitalMenu";
import { Sidebar } from "@/components/Sidebar";
import { categoriesRepository, dishesRepository, menusRepository, restaurantsRepository } from "@/lib/repos";
import { createStandaloneMenuHtml } from "@/lib/digital-menu/export";
import type { Category, Dish, Menu, Restaurant } from "@/lib/db";
import type {
  DigitalMenuConfig,
  DigitalMenuLanguage,
  DigitalMenuTheme,
} from "@/lib/digital-menu/types";

const languages: DigitalMenuLanguage[] = ["uz", "ru", "en"];
const themes: DigitalMenuTheme[] = ["modern", "minimal", "luxury"];

const defaultConfig: DigitalMenuConfig = {
  showImages: true,
  showDescriptions: true,
  showPrices: true,
  theme: "modern",
  language: "uz",
};

export default function DigitalMenuPage() {
  const locale = useLocale();
  const t = useTranslations("pages.digitalMenu");
  const [menus, setMenus] = useState<Menu[]>([]);
  const [selectedMenuId, setSelectedMenuId] = useState("");
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [config, setConfig] = useState<DigitalMenuConfig>({
    ...defaultConfig,
    language: languages.includes(locale as DigitalMenuLanguage)
      ? (locale as DigitalMenuLanguage)
      : "uz",
  });
  const [loadingMenus, setLoadingMenus] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [pageError, setPageError] = useState("");

  useEffect(() => {
    let active = true;
    menusRepository
      .listAll()
      .then((items) => {
        if (!active) return;
        setMenus(items);
        setSelectedMenuId((current) =>
          items.some((item) => item.id === current) ? current : (items[0]?.id ?? ""),
        );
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

  useEffect(() => {
    let active = true;
    setPageError("");
    setRestaurant(null);
    setCategories([]);
    setDishes([]);
    if (!selectedMenu) {
      setLoadingData(false);
      return () => {
        active = false;
      };
    }

    setLoadingData(true);
    Promise.all([
      restaurantsRepository.get(selectedMenu.restaurantId),
      categoriesRepository.listByRestaurant(selectedMenu.restaurantId),
      dishesRepository.listByRestaurant(selectedMenu.restaurantId),
    ])
      .then(([restaurantRecord, categoryRecords, dishRecords]) => {
        if (!active) return;
        if (!restaurantRecord || restaurantRecord.deletedAt) {
          setPageError(t("loadDataError"));
          return;
        }
        setRestaurant(restaurantRecord);
        setCategories(categoryRecords);
        setDishes(dishRecords);
      })
      .catch(() => {
        if (active) setPageError(t("loadDataError"));
      })
      .finally(() => {
        if (active) setLoadingData(false);
      });

    return () => {
      active = false;
    };
  }, [selectedMenu, t]);

  const updateConfig = <Key extends keyof DigitalMenuConfig>(
    key: Key,
    value: DigitalMenuConfig[Key],
  ) => {
    setConfig((current) => ({ ...current, [key]: value }));
  };

  const exportHtml = async () => {
    if (!selectedMenu || exporting) return;
    setExporting(true);
    try {
      const freshMenu = await menusRepository.get(selectedMenu.id);
      if (!freshMenu || freshMenu.deletedAt) throw new Error("The selected menu is unavailable.");
      const [freshRestaurant, freshCategories, freshDishes] = await Promise.all([
        restaurantsRepository.get(freshMenu.restaurantId),
        categoriesRepository.listByRestaurant(freshMenu.restaurantId),
        dishesRepository.listByRestaurant(freshMenu.restaurantId),
      ]);
      if (!freshRestaurant || freshRestaurant.deletedAt) {
        throw new Error("The menu restaurant is unavailable.");
      }

      const html = createStandaloneMenuHtml(
        { restaurant: freshRestaurant, categories: freshCategories, dishes: freshDishes },
        config,
        {
          searchPlaceholder: t("searchPlaceholder"),
          uncategorized: t("uncategorized"),
          noResults: t("noSearchResults"),
          phone: t("phone"),
          address: t("address"),
          hours: t("hours"),
        },
      );
      if (!html.startsWith("<!DOCTYPE html>")) {
        throw new Error("Could not generate a standalone HTML document.");
      }

      const objectUrl = URL.createObjectURL(
        new Blob([html], { type: "text/html;charset=utf-8" }),
      );
      const anchor = document.createElement("a");
      const safeRestaurantName = freshRestaurant.name
        .trim()
        .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .replace(/[. ]+$/g, "")
        .slice(0, 100);
      anchor.href = objectUrl;
      anchor.download = `${safeRestaurantName || "restaurant"}-menu.html`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      toast.success(t("exportSuccess"));
    } catch {
      toast.error(t("exportError"));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 md:flex">
      <Toaster position="top-right" richColors />
      <Sidebar />
      <main className="min-w-0 flex-1 px-4 py-7 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1600px]">
          <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-zinc-900">{t("title")}</h1>
              <p className="mt-2 max-w-2xl text-sm text-zinc-600">{t("description")}</p>
            </div>
            <button
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!selectedMenu || exporting || loadingData}
              onClick={() => void exportHtml()}
              type="button"
            >
              {exporting ? t("exporting") : t("exportHtml")}
            </button>
          </header>

          {pageError ? (
            <p className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {pageError}
            </p>
          ) : null}

          <div className="grid items-start gap-5 xl:grid-cols-[230px_minmax(330px,1fr)_280px]">
            <aside className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">
                {t("savedMenus")}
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
              {loadingData ? (
                <p className="m-auto text-sm text-zinc-500">{t("loadingMenuData")}</p>
              ) : restaurant ? (
                <DigitalMenu
                  categories={categories}
                  config={config}
                  dishes={dishes}
                  restaurant={restaurant}
                />
              ) : (
                <p className="m-auto max-w-xs text-center text-sm leading-6 text-zinc-500">
                  {menus.length ? t("chooseMenu") : t("noMenus")}
                </p>
              )}
            </section>

            <aside className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
                {t("settings")}
              </h2>

              <fieldset className="space-y-3">
                <legend className="sr-only">{t("visibility")}</legend>
                {([
                  ["showImages", config.showImages],
                  ["showDescriptions", config.showDescriptions],
                  ["showPrices", config.showPrices],
                ] as const).map(([key, checked]) => (
                  <label className="flex cursor-pointer items-center justify-between gap-4 text-sm text-zinc-700" key={key}>
                    <span>{t(key)}</span>
                    <input
                      checked={checked}
                      className="h-4 w-4 accent-emerald-700"
                      onChange={(event) => updateConfig(key, event.target.checked)}
                      type="checkbox"
                    />
                  </label>
                ))}
              </fieldset>

              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-800" htmlFor="digital-menu-theme">
                  {t("theme")}
                </label>
                <select
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm"
                  id="digital-menu-theme"
                  onChange={(event) => updateConfig("theme", event.target.value as DigitalMenuTheme)}
                  value={config.theme}
                >
                  {themes.map((theme) => (
                    <option key={theme} value={theme}>{t(`themes.${theme}`)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-800" htmlFor="digital-menu-language">
                  {t("language")}
                </label>
                <select
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm"
                  id="digital-menu-language"
                  onChange={(event) => updateConfig("language", event.target.value as DigitalMenuLanguage)}
                  value={config.language}
                >
                  {languages.map((language) => (
                    <option key={language} value={language}>{t(`languages.${language}`)}</option>
                  ))}
                </select>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}

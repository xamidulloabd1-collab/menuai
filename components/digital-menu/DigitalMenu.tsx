"use client";

import Image from "next/image";
import { useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { Category, Dish, Restaurant } from "@/lib/db";
import type { DigitalMenuConfig } from "@/lib/digital-menu/types";

interface DigitalMenuProps {
  restaurant: Restaurant;
  categories: Category[];
  dishes: Dish[];
  config: DigitalMenuConfig;
}

const isEmbeddedImage = (value: string | undefined) =>
  typeof value === "string" && /^data:image\//i.test(value);

const localizedDescription = (dish: Dish, language: DigitalMenuConfig["language"]) => {
  const description = {
    uz: dish.descUz,
    ru: dish.descRu,
    en: dish.descEn,
  }[language];
  return description || dish.description || "";
};

const themeClasses: Record<DigitalMenuConfig["theme"], string> = {
  modern: "bg-white text-zinc-900 [--menu-accent:#047857] [--menu-soft:#ecfdf5] [--menu-muted:#64748b] [--menu-line:#e2e8f0] [--menu-cover:#064e3b]",
  minimal: "bg-white text-zinc-900 [--menu-accent:#374151] [--menu-soft:#f4f4f5] [--menu-muted:#71717a] [--menu-line:#e4e4e7] [--menu-cover:#f4f4f5]",
  luxury: "bg-[#171614] text-[#f7f4ed] [--menu-accent:#c6a15b] [--menu-soft:#29251d] [--menu-muted:#c9c1b2] [--menu-line:#39352e] [--menu-cover:#0b0b0a]",
};

export function DigitalMenu({
  restaurant,
  categories,
  dishes,
  config,
}: DigitalMenuProps) {
  const t = useTranslations("pages.digitalMenu");
  const [query, setQuery] = useState("");
  const previewRef = useRef<HTMLDivElement>(null);

  const groups = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase(config.language);
    const matches = (dish: Dish) =>
      dish.name.toLocaleLowerCase(config.language).includes(normalizedQuery);
    const sortedCategories = categories.slice().sort((a, b) => a.sortOrder - b.sortOrder);
    const categoryIds = new Set(sortedCategories.map((category) => category.id));
    const result = sortedCategories
      .map((category) => ({
        id: category.id,
        name: category.name,
        dishes: dishes.filter(
          (dish) => dish.categoryId === category.id && matches(dish),
        ),
      }))
      .filter((group) => group.dishes.length > 0);
    const otherDishes = dishes.filter(
      (dish) => !categoryIds.has(dish.categoryId) && matches(dish),
    );
    if (otherDishes.length) {
      result.push({ id: "uncategorized", name: t("uncategorized"), dishes: otherDishes });
    }
    return result;
  }, [categories, config.language, dishes, query, t]);

  return (
    <div
      className={`mx-auto flex h-[min(76vh,820px)] min-h-[560px] w-full max-w-[375px] flex-col overflow-y-auto rounded-[2rem] border border-zinc-200 shadow-2xl ${themeClasses[config.theme]}`}
      ref={previewRef}
    >
      <header
        className="relative flex min-h-44 items-end gap-3 bg-[var(--menu-cover)] p-5 text-white"
        style={config.theme === "minimal" ? { color: "#27272a" } : undefined}
      >
        {isEmbeddedImage(restaurant.logoDataUrl) ? (
          <Image
            alt={restaurant.name}
            className="h-16 w-16 shrink-0 rounded-2xl object-cover"
            height={64}
            src={restaurant.logoDataUrl!}
            unoptimized
            width={64}
          />
        ) : null}
        <div className="min-w-0">
          <h2 className="text-2xl font-bold tracking-tight">{restaurant.name}</h2>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs opacity-80">
            {restaurant.phone ? (
              <span>{t("phone")}: {restaurant.phone}</span>
            ) : null}
            {restaurant.address ? (
              <span>{t("address")}: {restaurant.address}</span>
            ) : null}
            {restaurant.hours ? (
              <span>{t("hours")}: {restaurant.hours}</span>
            ) : null}
          </div>
        </div>
      </header>

      <div className="bg-white px-4 pb-2 pt-4 dark:bg-transparent">
        <label className="sr-only" htmlFor="digital-menu-search">{t("searchPlaceholder")}</label>
        <input
          className="w-full rounded-xl border border-[var(--menu-line)] bg-transparent px-3.5 py-2.5 text-sm text-inherit outline-none placeholder:text-[var(--menu-muted)] focus:border-[var(--menu-accent)] focus:ring-2 focus:ring-[var(--menu-accent)]/20"
          id="digital-menu-search"
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("searchPlaceholder")}
          type="search"
          value={query}
        />
      </div>

      {groups.length ? (
        <nav
          aria-label={t("categories")}
          className="sticky top-0 z-10 flex gap-2 overflow-x-auto border-b border-[var(--menu-line)] bg-white px-4 py-2.5 dark:bg-[#171614]"
        >
          {groups.map((group, index) => (
            <button
              className="shrink-0 rounded-full bg-[var(--menu-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--menu-accent)]"
              key={group.id}
              onClick={() =>
                previewRef.current
                  ?.querySelector<HTMLElement>(`[data-category-index="${index}"]`)
                  ?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
              type="button"
            >
              {group.name}
            </button>
          ))}
        </nav>
      ) : null}

      <main className="flex-1 px-4 pb-6">
        {groups.length ? (
          groups.map((group, index) => (
            <section
              className="scroll-mt-14"
              data-category-index={index}
              key={group.id}
            >
              <h3 className="mb-2 mt-5 text-lg font-semibold">{group.name}</h3>
              <div className="divide-y divide-[var(--menu-line)]">
                {group.dishes.map((dish) => (
                  <article className="flex gap-3 py-3.5" key={dish.id}>
                    {config.showImages && isEmbeddedImage(dish.imageDataUrl) ? (
                      <Image
                        alt={dish.name}
                        className="h-[82px] w-[82px] shrink-0 rounded-2xl object-cover"
                        height={82}
                        src={dish.imageDataUrl!}
                        unoptimized
                        width={82}
                      />
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-semibold">{dish.name}</h4>
                      {config.showDescriptions && localizedDescription(dish, config.language) ? (
                        <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-[var(--menu-muted)]">
                          {localizedDescription(dish, config.language)}
                        </p>
                      ) : null}
                      {config.showPrices ? (
                        <p className="mt-2 text-sm font-bold text-[var(--menu-accent)]">
                          {dish.price.toLocaleString(config.language)} {dish.currency}
                        </p>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))
        ) : (
          <p className="py-12 text-center text-sm text-[var(--menu-muted)]">
            {query.trim() ? t("noSearchResults") : t("noDishes")}
          </p>
        )}
      </main>
    </div>
  );
}

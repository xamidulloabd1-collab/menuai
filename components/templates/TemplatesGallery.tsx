"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { menuTemplates, getTemplateTitle, type TemplateCategory } from "@/content/templates";
import { TemplatePreview } from "@/components/templates/TemplatePreview";

type CategoryFilter = TemplateCategory | "all";

const categoryFilters: { value: CategoryFilter; labelKey: string }[] = [
  { value: "all", labelKey: "allCategories" },
  { value: "uzbek", labelKey: "categoryUzbek" },
  { value: "fastfood", labelKey: "categoryFastfood" },
  { value: "premium", labelKey: "categoryPremium" },
  { value: "cafe", labelKey: "categoryCafe" },
  { value: "special", labelKey: "categorySpecial" },
];

export function TemplatesGallery() {
  const locale = useLocale();
  const t = useTranslations("pages.templates");
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>("all");
  const templates =
    activeCategory === "all"
      ? menuTemplates
      : menuTemplates.filter((template) => template.category === activeCategory);

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
          MenuAI
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mt-3 max-w-2xl text-zinc-600">{t("description")}</p>
      </header>

      <nav aria-label={t("title")} className="mb-8 flex flex-wrap gap-2">
        {categoryFilters.map((filter) => {
          const active = activeCategory === filter.value;
          return (
            <button
              aria-pressed={active}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                active
                  ? "border-primary bg-primary text-white"
                  : "border-zinc-200 bg-white text-zinc-700 hover:border-primary hover:text-primary"
              }`}
              key={filter.value}
              onClick={() => setActiveCategory(filter.value)}
              type="button"
            >
              {t(filter.labelKey)}
            </button>
          );
        })}
      </nav>

      <p className="mb-4 text-sm text-zinc-500">
        {t("templateCount", { count: templates.length })}
      </p>

      <section
        aria-label={t("title")}
        className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4"
      >
        {templates.map((template) => (
          <Link
            aria-label={`${getTemplateTitle(template, locale)} — ${t("preview")}`}
            className="group overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
            href={`/${locale}/templates/${template.id}`}
            key={template.id}
          >
            <TemplatePreview
              className="rounded-t-2xl transition-transform duration-300 group-hover:scale-[1.015]"
              template={template}
            />
            <div className="p-3 sm:p-4">
              <h2 className="line-clamp-2 min-h-10 text-sm font-semibold text-zinc-900 sm:text-base">
                {getTemplateTitle(template, locale)}
              </h2>
              <span className="mt-2 inline-flex text-xs font-medium capitalize text-primary">
                {t(`category${template.category[0].toUpperCase()}${template.category.slice(1)}`)}
              </span>
            </div>
          </Link>
        ))}
      </section>
    </main>
  );
}

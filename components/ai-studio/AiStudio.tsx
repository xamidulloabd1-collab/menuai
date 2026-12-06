"use client";

import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Toaster, toast } from "sonner";
import {
  generateDescription,
  type DescriptionLanguage,
  type DescriptionTone,
  type DescriptionVariations,
} from "@/lib/ai-demo/generator";
import { dishesRepository } from "@/lib/repos";
import type { Dish } from "@/lib/db";

const tones: DescriptionTone[] = [
  "professional",
  "premium",
  "traditional",
  "friendly",
  "minimal",
];
const languages: DescriptionLanguage[] = ["uz", "ru", "en"];
const variationKeys = ["short", "medium", "detailed"] as const;
type VariationKey = (typeof variationKeys)[number];
type LocalizedDescriptionField = "descUz" | "descRu" | "descEn";

const descriptionFields: Record<DescriptionLanguage, LocalizedDescriptionField> = {
  uz: "descUz",
  ru: "descRu",
  en: "descEn",
};

interface SaveDialogState {
  description: string;
  language: DescriptionLanguage;
}

export function AiStudio() {
  const locale = useLocale();
  const t = useTranslations("pages.aiStudio");
  const [dishName, setDishName] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [tone, setTone] = useState<DescriptionTone>("professional");
  const [language, setLanguage] = useState<DescriptionLanguage>(
    languages.includes(locale as DescriptionLanguage)
      ? (locale as DescriptionLanguage)
      : "uz",
  );
  const [variations, setVariations] = useState<DescriptionVariations | null>(null);
  const [dialog, setDialog] = useState<SaveDialogState | null>(null);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [selectedDishId, setSelectedDishId] = useState("");
  const [loadingDishes, setLoadingDishes] = useState(false);
  const [savingDish, setSavingDish] = useState(false);
  const [dialogError, setDialogError] = useState("");

  const handleGenerate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = dishName.trim();
    if (!name) return;

    setVariations(
      generateDescription({
        dishName: name,
        ingredients,
        tone,
        language,
      }),
    );
  };

  const handleLanguageChange = (nextLanguage: DescriptionLanguage) => {
    setLanguage(nextLanguage);
    setVariations(null);
  };

  const copyDescription = async (description: string) => {
    try {
      await navigator.clipboard.writeText(description);
      toast.success(t("copied"));
    } catch {
      toast.error(t("copyError"));
    }
  };

  const openSaveDialog = async (
    description: string,
    descriptionLanguage: DescriptionLanguage,
  ) => {
    setDialog({ description, language: descriptionLanguage });
    setDialogError("");
    setLoadingDishes(true);
    setDishes([]);
    setSelectedDishId("");

    try {
      const availableDishes = await dishesRepository.listAll();
      setDishes(availableDishes);
      setSelectedDishId(availableDishes[0]?.id ?? "");
    } catch {
      setDialogError(t("dishLoadError"));
    } finally {
      setLoadingDishes(false);
    }
  };

  const saveToDish = async () => {
    if (!dialog || !selectedDishId) return;
    const dish = dishes.find((item) => item.id === selectedDishId);
    if (!dish) {
      setDialogError(t("dishSelectError"));
      return;
    }

    setSavingDish(true);
    setDialogError("");
    try {
      await dishesRepository.put({
        ...dish,
        [descriptionFields[dialog.language]]: dialog.description,
      });
      toast.success(t("savedToDish", { name: dish.name }));
      setDialog(null);
    } catch {
      setDialogError(t("dishSaveError"));
    } finally {
      setSavingDish(false);
    }
  };

  return (
    <>
      <Toaster position="top-right" richColors />
      <main className="min-w-0 flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-6xl">
          <header className="mb-8">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">
              {t("demoLabel")}
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
              {t("title")}
            </h1>
            <p className="mt-3 max-w-2xl text-zinc-600">{t("description")}</p>
          </header>

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(300px,0.85fr)_minmax(0,1.15fr)]">
            <form
              className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6"
              onSubmit={handleGenerate}
            >
              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-800" htmlFor="dish-name">
                  {t("dishName")}
                </label>
                <input
                  className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  id="dish-name"
                  onChange={(event) => setDishName(event.target.value)}
                  placeholder={t("dishNamePlaceholder")}
                  required
                  value={dishName}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-800" htmlFor="ingredients">
                  {t("ingredients")}
                </label>
                <textarea
                  className="min-h-28 w-full resize-y rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  id="ingredients"
                  onChange={(event) => setIngredients(event.target.value)}
                  placeholder={t("ingredientsPlaceholder")}
                  value={ingredients}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-zinc-800" htmlFor="tone">
                    {t("tone")}
                  </label>
                  <select
                    className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    id="tone"
                    onChange={(event) => setTone(event.target.value as DescriptionTone)}
                    value={tone}
                  >
                    {tones.map((option) => (
                      <option key={option} value={option}>
                        {t(`tones.${option}`)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-zinc-800" htmlFor="language">
                    {t("language")}
                  </label>
                  <select
                    className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    id="language"
                    onChange={(event) =>
                      handleLanguageChange(event.target.value as DescriptionLanguage)
                    }
                    value={language}
                  >
                    {languages.map((option) => (
                      <option key={option} value={option}>
                        {t(`languages.${option}`)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                type="submit"
              >
                <span aria-hidden="true">✦</span>
                {t("generate")}
              </button>
            </form>

            <section aria-label={t("results")} className="space-y-4">
              {variations ? (
                variationKeys.map((key) => (
                  <article
                    className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6"
                    key={key}
                  >
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <h2 className="font-semibold text-zinc-900">{t(`variations.${key}`)}</h2>
                      <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs uppercase text-zinc-600">
                        {t(`languages.${language}`)}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm leading-6 text-zinc-700">
                      {variations[key as VariationKey]}
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <button
                        className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                        onClick={() => void copyDescription(variations[key])}
                        type="button"
                      >
                        {t("copy")}
                      </button>
                      <button
                        className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:brightness-95"
                        onClick={() => void openSaveDialog(variations[key], language)}
                        type="button"
                      >
                        {t("saveToDish")}
                      </button>
                    </div>
                  </article>
                ))
              ) : (
                <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-white/70 p-8 text-center">
                  <span className="mb-3 text-3xl text-primary" aria-hidden="true">✦</span>
                  <h2 className="font-semibold text-zinc-900">{t("emptyTitle")}</h2>
                  <p className="mt-2 max-w-sm text-sm leading-6 text-zinc-600">{t("emptyDescription")}</p>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      {dialog ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !savingDish) setDialog(null);
          }}
        >
          <section
            aria-labelledby="save-dish-title"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            role="dialog"
          >
            <h2 className="text-xl font-semibold text-zinc-900" id="save-dish-title">
              {t("saveToDish")}
            </h2>
            <p className="mt-2 line-clamp-3 text-sm text-zinc-600">
              {dialog.description}
            </p>
            <label className="mb-2 mt-5 block text-sm font-medium text-zinc-800" htmlFor="dish-select">
              {t("selectDish")}
            </label>
            {loadingDishes ? (
              <p className="rounded-xl bg-zinc-50 px-3.5 py-3 text-sm text-zinc-600">
                {t("loadingDishes")}
              </p>
            ) : dishes.length > 0 ? (
              <select
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                id="dish-select"
                onChange={(event) => setSelectedDishId(event.target.value)}
                value={selectedDishId}
              >
                {dishes.map((dish) => (
                  <option key={dish.id} value={dish.id}>{dish.name}</option>
                ))}
              </select>
            ) : !dialogError ? (
              <p className="rounded-xl bg-zinc-50 px-3.5 py-3 text-sm text-zinc-600">
                {t("noDishes")}
              </p>
            ) : null}
            {dialogError ? (
              <p className="mt-3 text-sm text-red-600" role="alert">{dialogError}</p>
            ) : null}
            <div className="mt-6 flex justify-end gap-3">
              <button
                className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
                disabled={savingDish}
                onClick={() => setDialog(null)}
                type="button"
              >
                {t("cancel")}
              </button>
              <button
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={loadingDishes || savingDish || !selectedDishId}
                onClick={() => void saveToDish()}
                type="button"
              >
                {savingDish ? t("saving") : t("confirmSave")}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </>
  );
}

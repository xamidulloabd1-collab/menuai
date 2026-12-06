"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { MenuTemplate } from "@/content/templates";
import { getTemplateTitle } from "@/content/templates";
import { useTemplateRepository } from "@/components/templates/useTemplateRepository";

interface UseTemplateButtonProps {
  template: MenuTemplate;
}

export function UseTemplateButton({ template }: UseTemplateButtonProps) {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("pages.templates");
  const { listRestaurants, createMenu } = useTemplateRepository();
  const [restaurantIds, setRestaurantIds] = useState<{ id: string; name: string }[]>([]);
  const [restaurantId, setRestaurantId] = useState("");
  const [newRestaurantName, setNewRestaurantName] = useState("");
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    listRestaurants()
      .then((items) => {
        if (active) {
          setRestaurantIds(items.map(({ id, name }) => ({ id, name })));
          setRestaurantId(items[0]?.id ?? "");
        }
      })
      .catch(() => {
        if (active) setLoadError(t("templateError"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [listRestaurants, t]);

  async function handleUseTemplate() {
    setSubmitError("");
    if (!restaurantIds.length && !newRestaurantName.trim()) {
      setSubmitError(t("restaurantRequired"));
      return;
    }

    if (restaurantIds.length && !restaurantId) {
      setSubmitError(t("restaurantRequired"));
      return;
    }

    setSaving(true);
    try {
      const menuId = await createMenu({
        restaurantId: restaurantIds.length ? restaurantId : undefined,
        newRestaurantName: restaurantIds.length ? undefined : newRestaurantName.trim(),
        template,
        name: getTemplateTitle(template, locale),
      });
      router.push(`/${locale}/editor/${menuId}`);
    } catch {
      setSubmitError(t("templateError"));
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      {loading ? (
        <p className="text-sm text-zinc-500" role="status">{t("creating")}</p>
      ) : loadError ? (
        <p className="text-sm text-red-700" role="alert">{loadError}</p>
      ) : (
        <>
          {restaurantIds.length ? (
            <label className="block text-sm font-medium text-zinc-800">
              {t("chooseRestaurant")}
              <select
                className="mt-2 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm"
                onChange={(event) => setRestaurantId(event.target.value)}
                value={restaurantId}
              >
                {restaurantIds.map((restaurant) => (
                  <option key={restaurant.id} value={restaurant.id}>
                    {restaurant.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="block text-sm font-medium text-zinc-800">
              {t("newRestaurant")} · {t("restaurantName")}
              <input
                autoComplete="organization"
                className="mt-2 block w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm"
                maxLength={100}
                onChange={(event) => setNewRestaurantName(event.target.value)}
                placeholder={t("restaurantNamePlaceholder")}
                required
                value={newRestaurantName}
              />
            </label>
          )}

          <button
            className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={saving}
            onClick={handleUseTemplate}
            type="button"
          >
            {saving ? t("creating") : t("useTemplate")}
          </button>
          {submitError ? <p className="mt-3 text-sm text-red-700" role="alert">{submitError}</p> : null}
        </>
      )}
    </div>
  );
}

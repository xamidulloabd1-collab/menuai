"use client";

import Image from "next/image";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Palette, Plus, X } from "lucide-react";
import { Toaster, toast } from "sonner";
import type { BrandKit, Restaurant } from "@/lib/db";
import { brandKits, restaurantsRepository } from "@/lib/repos";

const fontFamilies = [
  "Inter",
  "Playfair Display",
  "Montserrat",
  "Roboto",
  "Georgia",
];

interface BrandKitForm {
  id?: string;
  name: string;
  logoDataUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
  slogan: string;
}

const emptyForm = (): BrandKitForm => ({
  name: "",
  primaryColor: "#047857",
  secondaryColor: "#f4f4f5",
  fontFamily: "Inter",
  slogan: "",
});

function colorValue(value: string | undefined, fallback: string) {
  return value && /^#[\da-f]{6}$/i.test(value) ? value : fallback;
}

export function BrandKitManager() {
  const t = useTranslations("brandKit");
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [restaurantId, setRestaurantId] = useState("");
  const [kits, setKits] = useState<BrandKit[]>([]);
  const [loadingRestaurants, setLoadingRestaurants] = useState(true);
  const [loadingKits, setLoadingKits] = useState(false);
  const [restaurantError, setRestaurantError] = useState("");
  const [form, setForm] = useState<BrandKitForm | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    restaurantsRepository
      .list()
      .then((items) => {
        if (!active) return;
        setRestaurants(items);
        setRestaurantId((current) =>
          items.some((restaurant) => restaurant.id === current)
            ? current
            : (items[0]?.id ?? ""),
        );
      })
      .catch(() => {
        if (active) {
          setRestaurantError(t("restaurantLoadError"));
          toast.error(t("restaurantLoadError"));
        }
      })
      .finally(() => {
        if (active) setLoadingRestaurants(false);
      });

    return () => {
      active = false;
    };
  }, [t]);

  useEffect(() => {
    let active = true;
    setKits([]);
    if (!restaurantId) {
      setLoadingKits(false);
      return () => {
        active = false;
      };
    }

    setLoadingKits(true);
    brandKits
      .listByRestaurant(restaurantId)
      .then((items) => {
        if (active) setKits(items);
      })
      .catch(() => {
        if (active) toast.error(t("loadError"));
      })
      .finally(() => {
        if (active) setLoadingKits(false);
      });

    return () => {
      active = false;
    };
  }, [restaurantId, t]);

  const openCreateForm = () => setForm(emptyForm());

  const openEditForm = (kit: BrandKit) => {
    setForm({
      id: kit.id,
      name: kit.name,
      logoDataUrl: kit.logoDataUrl,
      primaryColor: colorValue(kit.primaryColor, "#047857"),
      secondaryColor: colorValue(kit.secondaryColor, "#f4f4f5"),
      fontFamily: kit.fontFamily || kit.headingFont || "Inter",
      slogan: kit.slogan ?? "",
    });
  };

  const handleLogoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !form) return;
    if (!file.type.startsWith("image/")) {
      toast.error(t("invalidLogo"));
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error(t("logoTooLarge"));
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        toast.error(t("logoReadError"));
        return;
      }
      setForm((current) => current ? { ...current, logoDataUrl: reader.result as string } : current);
    };
    reader.onerror = () => toast.error(t("logoReadError"));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form || !restaurantId || saving) return;
    setSaving(true);
    try {
      const values = {
        name: form.name.trim(),
        logoDataUrl: form.logoDataUrl,
        primaryColor: form.primaryColor,
        secondaryColor: form.secondaryColor,
        accentColors: form.id
          ? kits.find((kit) => kit.id === form.id)?.accentColors ?? []
          : [form.primaryColor, form.secondaryColor],
        headingFont: form.fontFamily,
        bodyFont: form.fontFamily,
        fontFamily: form.fontFamily,
        slogan: form.slogan.trim() || undefined,
      };

      if (form.id) {
        await brandKits.update(form.id, values);
        toast.success(t("updated"));
      } else {
        await brandKits.create({ ...values, restaurantId });
        toast.success(t("created"));
      }

      setKits(await brandKits.listByRestaurant(restaurantId));
      setForm(null);
    } catch {
      toast.error(t("saveError"));
    } finally {
      setSaving(false);
    }
  };

  const deleteKit = async (kit: BrandKit) => {
    if (!window.confirm(t("confirmDelete", { name: kit.name }))) return;
    try {
      await brandKits.remove(kit.id);
      setKits((current) => current.filter((item) => item.id !== kit.id));
      toast.success(t("deleted"));
    } catch {
      toast.error(t("deleteError"));
    }
  };

  return (
    <>
      <Toaster position="top-right" richColors />
      <main className="min-w-0 flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-6xl">
          <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">
                {t("eyebrow")}
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900">
                {t("title")}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-zinc-600">{t("description")}</p>
            </div>
            <button
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!restaurantId || loadingRestaurants}
              onClick={openCreateForm}
              type="button"
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
              {t("create")}
            </button>
          </header>

          <section className="mb-6 max-w-sm">
            <label className="mb-2 block text-sm font-medium text-zinc-800" htmlFor="brand-kit-restaurant">
              {t("restaurant")}
            </label>
            {restaurants.length ? (
              <select
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm"
                id="brand-kit-restaurant"
                onChange={(event) => setRestaurantId(event.target.value)}
                value={restaurantId}
              >
                {restaurants.map((restaurant) => (
                  <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>
                ))}
              </select>
            ) : loadingRestaurants ? (
              <p className="text-sm text-zinc-500">{t("loadingRestaurants")}</p>
            ) : restaurantError ? (
              <p className="text-sm text-red-700" role="alert">{restaurantError}</p>
            ) : (
              <p className="text-sm text-zinc-500">{t("noRestaurants")}</p>
            )}
          </section>

          {loadingKits ? (
            <p className="py-12 text-center text-sm text-zinc-500">{t("loading")}</p>
          ) : kits.length ? (
            <section aria-label={t("title")} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {kits.map((kit) => (
                <article
                  className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm"
                  key={kit.id}
                >
                  <div
                    className="flex min-h-36 items-center gap-4 p-5"
                    style={{ backgroundColor: colorValue(kit.secondaryColor, "#f4f4f5") }}
                  >
                    {kit.logoDataUrl ? (
                      <Image
                        alt={kit.name}
                        className="h-16 w-16 shrink-0 rounded-xl object-contain"
                        height={64}
                        src={kit.logoDataUrl}
                        unoptimized
                        width={64}
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl text-white"
                        style={{ backgroundColor: colorValue(kit.primaryColor, "#047857") }}
                      >
                        <Palette className="h-7 w-7" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-semibold text-zinc-900">{kit.name}</h2>
                      {kit.slogan ? (
                        <p className="mt-1 line-clamp-2 text-sm text-zinc-600">{kit.slogan}</p>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-2" aria-label={t("palettePreview")}>
                      {[kit.primaryColor, kit.secondaryColor].map((color, index) => (
                        <span
                          aria-label={color}
                          className="h-7 w-7 rounded-full border border-black/10"
                          key={`${color}-${index}`}
                          style={{ backgroundColor: color }}
                          title={color}
                        />
                      ))}
                      <span className="ml-1 text-xs text-zinc-500">
                        {kit.fontFamily || kit.headingFont}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                        onClick={() => openEditForm(kit)}
                        type="button"
                      >
                        {t("edit")}
                      </button>
                      <button
                        className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                        onClick={() => void deleteKit(kit)}
                        type="button"
                      >
                        {t("delete")}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </section>
          ) : (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
              <Palette aria-hidden="true" className="mx-auto h-10 w-10 text-primary/70" />
              <h2 className="mt-4 text-lg font-semibold text-zinc-900">{t("empty")}</h2>
              <p className="mt-2 text-sm text-zinc-600">{t("emptyDescription")}</p>
            </div>
          )}
        </div>
      </main>

      {form ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setForm(null);
          }}
        >
          <section
            aria-labelledby="brand-kit-form-title"
            aria-modal="true"
            className="my-auto w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
            role="dialog"
          >
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 className="text-xl font-semibold text-zinc-900" id="brand-kit-form-title">
                {form.id ? t("edit") : t("create")}
              </h2>
              <button
                aria-label={t("close")}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100"
                disabled={saving}
                onClick={() => setForm(null)}
                type="button"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>

            <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
              <label className="block text-sm font-medium text-zinc-800" htmlFor="brand-kit-name">
                {t("name")}
                <input
                  autoComplete="off"
                  className="mt-1.5 block min-h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm"
                  id="brand-kit-name"
                  maxLength={100}
                  onChange={(event) =>
                    setForm((current) => current && { ...current, name: event.target.value })
                  }
                  required
                  value={form.name}
                />
              </label>

              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-800" htmlFor="brand-kit-logo">
                  {t("logo")}
                </label>
                <div className="flex flex-wrap items-center gap-4">
                  <input
                    accept="image/*"
                    className="block w-full text-sm text-zinc-600 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-zinc-700"
                    id="brand-kit-logo"
                    onChange={handleLogoChange}
                    type="file"
                  />
                  {form.logoDataUrl ? (
                    <Image
                      alt={t("logoPreview")}
                      className="h-16 w-16 rounded-xl border border-zinc-200 object-contain p-1"
                      height={64}
                      src={form.logoDataUrl}
                      unoptimized
                      width={64}
                    />
                  ) : null}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex items-center justify-between gap-3 text-sm font-medium text-zinc-800" htmlFor="brand-kit-primary">
                  {t("primaryColor")}
                  <input
                    className="h-10 w-14 cursor-pointer rounded border border-zinc-300 bg-white p-1"
                    id="brand-kit-primary"
                    onChange={(event) =>
                      setForm((current) => current && { ...current, primaryColor: event.target.value })
                    }
                    type="color"
                    value={form.primaryColor}
                  />
                </label>
                <label className="flex items-center justify-between gap-3 text-sm font-medium text-zinc-800" htmlFor="brand-kit-secondary">
                  {t("secondaryColor")}
                  <input
                    className="h-10 w-14 cursor-pointer rounded border border-zinc-300 bg-white p-1"
                    id="brand-kit-secondary"
                    onChange={(event) =>
                      setForm((current) => current && { ...current, secondaryColor: event.target.value })
                    }
                    type="color"
                    value={form.secondaryColor}
                  />
                </label>
              </div>

              <label className="block text-sm font-medium text-zinc-800" htmlFor="brand-kit-font">
                {t("fontFamily")}
                <select
                  className="mt-1.5 block min-h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm"
                  id="brand-kit-font"
                  onChange={(event) =>
                    setForm((current) => current && { ...current, fontFamily: event.target.value })
                  }
                  value={form.fontFamily}
                >
                  {fontFamilies.map((font) => (
                    <option key={font} value={font}>{font}</option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-medium text-zinc-800" htmlFor="brand-kit-slogan">
                {t("slogan")}
                <input
                  className="mt-1.5 block min-h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm"
                  id="brand-kit-slogan"
                  maxLength={200}
                  onChange={(event) =>
                    setForm((current) => current && { ...current, slogan: event.target.value })
                  }
                  value={form.slogan}
                />
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
                  disabled={saving}
                  onClick={() => setForm(null)}
                  type="button"
                >
                  {t("cancel")}
                </button>
                <button
                  className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-50"
                  disabled={saving}
                  type="submit"
                >
                  {saving ? t("saving") : t("save")}
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Toaster, toast } from "sonner";
import { Sidebar } from "@/components/Sidebar";
import type { Category, Dish, PriceHistory, Restaurant } from "@/lib/db";
import {
  categoriesRepository,
  dishesRepository,
  priceHistoryRepository,
  restaurantsRepository,
} from "@/lib/repos";

type BulkAction = "increase" | "decrease" | "fixed";

interface PriceChangePreview {
  dish: Dish;
  newPrice: number;
}

const formatPrice = (price: number, locale: string) =>
  price.toLocaleString(locale, { maximumFractionDigits: 2 });

function calculateNewPrice(price: number, action: BulkAction, value: number) {
  const result =
    action === "increase"
      ? price * (1 + value / 100)
      : action === "decrease"
        ? price * (1 - value / 100)
        : value;
  return Math.round(Math.max(0, result) * 100) / 100;
}

export default function PriceManagerPage() {
  const locale = useLocale();
  const t = useTranslations("priceManager");
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [restaurantId, setRestaurantId] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loadingRestaurants, setLoadingRestaurants] = useState(true);
  const [loadingDishes, setLoadingDishes] = useState(false);
  const [pageError, setPageError] = useState("");
  const [editingDishId, setEditingDishId] = useState<string | null>(null);
  const [draftPrice, setDraftPrice] = useState("");
  const [savingDishId, setSavingDishId] = useState<string | null>(null);
  const savingInlineDishRef = useRef<string | null>(null);
  const [bulkCategoryId, setBulkCategoryId] = useState("all");
  const [bulkAction, setBulkAction] = useState<BulkAction>("increase");
  const [bulkValue, setBulkValue] = useState("10");
  const [previewChanges, setPreviewChanges] = useState<PriceChangePreview[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [applyingBulk, setApplyingBulk] = useState(false);
  const [undoingBulk, setUndoingBulk] = useState(false);
  const [historyDish, setHistoryDish] = useState<Dish | null>(null);
  const [historyRows, setHistoryRows] = useState<PriceHistory[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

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
        if (active) setPageError(t("restaurantLoadError"));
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
    setPageError("");
    setCategories([]);
    setDishes([]);
    if (!restaurantId) {
      setLoadingDishes(false);
      return () => {
        active = false;
      };
    }

    setLoadingDishes(true);
    Promise.all([
      categoriesRepository.listByRestaurant(restaurantId),
      dishesRepository.listByRestaurant(restaurantId),
    ])
      .then(([categoryRows, dishRows]) => {
        if (!active) return;
        setCategories(categoryRows.sort((a, b) => a.sortOrder - b.sortOrder));
        setDishes(dishRows);
      })
      .catch(() => {
        if (active) setPageError(t("loadDishesError"));
      })
      .finally(() => {
        if (active) setLoadingDishes(false);
      });

    return () => {
      active = false;
    };
  }, [restaurantId, t]);

  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );

  const startEditing = (dish: Dish) => {
    setDraftPrice(String(dish.price));
    setEditingDishId(dish.id);
  };

  const saveInlinePrice = async (dish: Dish) => {
    if (savingInlineDishRef.current === dish.id) return;
    const newPrice = Number(draftPrice);
    setEditingDishId(null);
    if (!Number.isFinite(newPrice) || newPrice < 0) {
      toast.error(t("invalidPrice"));
      return;
    }
    if (newPrice === dish.price) return;

    savingInlineDishRef.current = dish.id;
    setSavingDishId(dish.id);
    try {
      const result = await dishesRepository.updatePrice(dish.id, newPrice);
      if (result.changed) {
        setDishes((current) =>
          current.map((item) => item.id === result.dish.id ? result.dish : item),
        );
        toast.success(t("priceSaved"));
      }
    } catch {
      toast.error(t("priceSaveError"));
    } finally {
      savingInlineDishRef.current = null;
      setSavingDishId(null);
    }
  };

  const handlePriceKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
    dish: Dish,
  ) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void saveInlinePrice(dish);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setEditingDishId(null);
    }
  };

  const openHistory = async (dish: Dish) => {
    setHistoryDish(dish);
    setHistoryRows([]);
    setLoadingHistory(true);
    try {
      setHistoryRows(await priceHistoryRepository.listByDish(dish.id));
    } catch {
      toast.error(t("historyLoadError"));
    } finally {
      setLoadingHistory(false);
    }
  };

  const previewBulkChanges = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = Number(bulkValue);
    if (!Number.isFinite(value) || value < 0 || (bulkAction === "decrease" && value > 100)) {
      toast.error(t("invalidBulkValue"));
      return;
    }

    const targets = dishes.filter(
      (dish) => bulkCategoryId === "all" || dish.categoryId === bulkCategoryId,
    );
    setPreviewChanges(
      targets.map((dish) => ({
        dish,
        newPrice: calculateNewPrice(dish.price, bulkAction, value),
      })),
    );
    setPreviewOpen(true);
  };

  const applyBulkChanges = async () => {
    if (applyingBulk || !previewChanges.length) return;
    setApplyingBulk(true);
    try {
      const changedDishes = await dishesRepository.updatePrices(
        previewChanges.map(({ dish, newPrice }) => ({ dishId: dish.id, newPrice })),
      );
      const updatedById = new Map(changedDishes.map((dish) => [dish.id, dish]));
      setDishes((current) => current.map((dish) => updatedById.get(dish.id) ?? dish));
      setPreviewOpen(false);
      toast.success(t("bulkApplied", { count: changedDishes.length }));
    } catch {
      toast.error(t("bulkApplyError"));
    } finally {
      setApplyingBulk(false);
    }
  };

  const undoLastBulkChange = async () => {
    if (undoingBulk) return;
    setUndoingBulk(true);
    try {
      const activeDishIds = new Set(dishes.map((dish) => dish.id));
      const now = Date.now();
      const recentRows = (await priceHistoryRepository.listAll()).filter(
        (row) =>
          activeDishIds.has(row.dishId) &&
          row.batchId &&
          row.revertedAt === undefined &&
          row.changedAt <= now &&
          row.changedAt >= now - 5 * 60 * 1000,
      );
      if (!recentRows.length) {
        toast.info(t("nothingToUndo"));
        return;
      }

      const latestBatchId = recentRows.reduce((latest, row) =>
        row.changedAt > latest.changedAt ? row : latest,
      ).batchId;
      if (!latestBatchId) {
        toast.info(t("nothingToUndo"));
        return;
      }

      const revertedDishes = await dishesRepository.revertPriceBatch(latestBatchId);
      if (!revertedDishes.length) {
        toast.info(t("nothingToUndo"));
        return;
      }
      const updatedById = new Map(revertedDishes.map((dish) => [dish.id, dish]));
      setDishes((current) => current.map((dish) => updatedById.get(dish.id) ?? dish));
      toast.success(t("reverted", { count: revertedDishes.length }));
    } catch {
      toast.error(t("undoError"));
    } finally {
      setUndoingBulk(false);
    }
  };

  const previewSummary = useMemo(() => {
    const unchanged = previewChanges.filter(({ dish, newPrice }) => dish.price === newPrice).length;
    return { changed: previewChanges.length - unchanged, unchanged };
  }, [previewChanges]);

  return (
    <div className="min-h-screen bg-zinc-50 md:flex">
      <Toaster position="top-right" richColors />
      <Sidebar />
      <main className="min-w-0 flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">
                {t("eyebrow")}
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900">
                {t("title")}
              </h1>
              <p className="mt-2 text-sm text-zinc-600">{t("description")}</p>
            </div>
            <button
              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!restaurantId || undoingBulk || loadingDishes}
              onClick={() => void undoLastBulkChange()}
              type="button"
            >
              {undoingBulk ? t("undoing") : t("undoBulk")}
            </button>
          </header>

          {pageError ? (
            <p className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {pageError}
            </p>
          ) : null}

          <section className="mb-6 max-w-sm">
            <label className="mb-2 block text-sm font-medium text-zinc-800" htmlFor="price-restaurant">
              {t("activeRestaurant")}
            </label>
            {loadingRestaurants ? (
              <p className="text-sm text-zinc-500">{t("loading")}</p>
            ) : restaurants.length ? (
              <select
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm"
                id="price-restaurant"
                onChange={(event) => {
                  setRestaurantId(event.target.value);
                  setBulkCategoryId("all");
                }}
                value={restaurantId}
              >
                {restaurants.map((restaurant) => (
                  <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>
                ))}
              </select>
            ) : (
              <p className="text-sm text-zinc-500">{t("noRestaurants")}</p>
            )}
          </section>

          <section className="mb-6 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-zinc-900">{t("bulkActions")}</h2>
            <form
              className="mt-4 grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(160px,1fr)_minmax(170px,1fr)_160px_auto]"
              onSubmit={previewBulkChanges}
            >
              <label className="block text-sm font-medium text-zinc-800">
                {t("category")}
                <select
                  className="mt-1.5 block min-h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm"
                  onChange={(event) => setBulkCategoryId(event.target.value)}
                  value={bulkCategoryId}
                >
                  <option value="all">{t("allCategories")}</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium text-zinc-800">
                {t("action")}
                <select
                  className="mt-1.5 block min-h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm"
                  onChange={(event) => setBulkAction(event.target.value as BulkAction)}
                  value={bulkAction}
                >
                  <option value="increase">{t("increase")}</option>
                  <option value="decrease">{t("decrease")}</option>
                  <option value="fixed">{t("fixed")}</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-zinc-800">
                {t("value")}
                <input
                  className="mt-1.5 block min-h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm"
                  min="0"
                  onChange={(event) => setBulkValue(event.target.value)}
                  step="any"
                  type="number"
                  value={bulkValue}
                />
              </label>
              <button
                className="min-h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-50"
                disabled={!dishes.length || loadingDishes}
                type="submit"
              >
                {t("preview")}
              </button>
            </form>
          </section>

          <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">{t("dishName")}</th>
                    <th className="px-5 py-3.5 font-semibold">{t("category")}</th>
                    <th className="px-5 py-3.5 font-semibold">{t("currentPrice")}</th>
                    <th className="px-5 py-3.5 font-semibold">{t("currency")}</th>
                    <th className="px-5 py-3.5 text-right font-semibold">{t("history")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {loadingDishes ? (
                    <tr><td className="px-5 py-10 text-center text-zinc-500" colSpan={5}>{t("loading")}</td></tr>
                  ) : dishes.length ? (
                    dishes.map((dish) => (
                      <tr className="hover:bg-zinc-50/70" key={dish.id}>
                        <td className="px-5 py-3.5 font-medium text-zinc-900">{dish.name}</td>
                        <td className="px-5 py-3.5 text-zinc-600">
                          {categoryNames.get(dish.categoryId) ?? t("uncategorized")}
                        </td>
                        <td className="px-5 py-3.5">
                          {editingDishId === dish.id ? (
                            <input
                              aria-label={t("editPrice", { name: dish.name })}
                              autoFocus
                              className="w-32 rounded-md border border-primary px-2.5 py-1.5 text-sm outline-none ring-2 ring-primary/15"
                              min="0"
                              onBlur={() => void saveInlinePrice(dish)}
                              onChange={(event) => setDraftPrice(event.target.value)}
                              onKeyDown={(event) => handlePriceKeyDown(event, dish)}
                              step="any"
                              type="number"
                              value={draftPrice}
                            />
                          ) : (
                            <button
                              aria-label={t("editPrice", { name: dish.name })}
                              className="rounded-md px-2 py-1.5 font-semibold text-zinc-900 hover:bg-primary/5 hover:text-primary disabled:opacity-50"
                              disabled={savingDishId === dish.id}
                              onClick={() => startEditing(dish)}
                              type="button"
                            >
                              {savingDishId === dish.id ? t("saving") : formatPrice(dish.price, locale)}
                            </button>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-zinc-600">{dish.currency}</td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                            onClick={() => void openHistory(dish)}
                            type="button"
                          >
                            {t("history")}
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr><td className="px-5 py-12 text-center text-zinc-500" colSpan={5}>{t("noDishes")}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>

      {previewOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !applyingBulk) setPreviewOpen(false);
          }}
        >
          <section
            aria-labelledby="price-preview-title"
            aria-modal="true"
            className="w-full max-w-3xl rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
            role="dialog"
          >
            <h2 className="text-xl font-semibold text-zinc-900" id="price-preview-title">
              {t("previewTitle")}
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              {t("previewCounts", { changed: previewSummary.changed, unchanged: previewSummary.unchanged })}
            </p>
            <div className="mt-4 max-h-[55vh] overflow-auto rounded-xl border border-zinc-200">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="sticky top-0 bg-zinc-50 text-zinc-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">{t("dishName")}</th>
                    <th className="px-4 py-3 font-semibold">{t("oldPrice")}</th>
                    <th className="px-4 py-3 font-semibold">{t("newPrice")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {previewChanges.map(({ dish, newPrice }) => (
                    <tr key={dish.id}>
                      <td className="px-4 py-3">{dish.name}</td>
                      <td className="px-4 py-3 text-zinc-600">
                        {formatPrice(dish.price, locale)} {dish.currency}
                      </td>
                      <td className="px-4 py-3 font-semibold text-primary">
                        {formatPrice(newPrice, locale)} {dish.currency}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button
                className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
                disabled={applyingBulk}
                onClick={() => setPreviewOpen(false)}
                type="button"
              >
                {t("cancel")}
              </button>
              <button
                className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={applyingBulk || previewSummary.changed === 0}
                onClick={() => void applyBulkChanges()}
                type="button"
              >
                {applyingBulk ? t("applying") : t("apply")}
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {historyDish ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setHistoryDish(null);
          }}
        >
          <section
            aria-labelledby="price-history-title"
            aria-modal="true"
            className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
            role="dialog"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-zinc-900" id="price-history-title">
                  {t("history")}
                </h2>
                <p className="mt-1 text-sm text-zinc-600">{historyDish.name}</p>
              </div>
              <button
                aria-label={t("close")}
                className="rounded-lg px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-100"
                onClick={() => setHistoryDish(null)}
                type="button"
              >
                {t("close")}
              </button>
            </div>
            <div className="mt-5 max-h-[55vh] overflow-auto rounded-xl border border-zinc-200">
              {loadingHistory ? (
                <p className="p-8 text-center text-sm text-zinc-500">{t("loading")}</p>
              ) : historyRows.length ? (
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead className="sticky top-0 bg-zinc-50 text-zinc-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">{t("date")}</th>
                      <th className="px-4 py-3 font-semibold">{t("oldPrice")}</th>
                      <th className="px-4 py-3 font-semibold">{t("newPrice")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {historyRows.map((row) => (
                      <tr key={row.id}>
                        <td className="whitespace-nowrap px-4 py-3 text-zinc-600">
                          {new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(row.changedAt))}
                        </td>
                        <td className="px-4 py-3">{formatPrice(row.oldPrice, locale)} {row.currency}</td>
                        <td className="px-4 py-3 font-semibold">{formatPrice(row.newPrice, locale)} {row.currency}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="p-8 text-center text-sm text-zinc-500">{t("noHistory")}</p>
              )}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

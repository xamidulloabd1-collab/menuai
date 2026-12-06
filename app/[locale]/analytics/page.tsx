"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Sidebar } from "@/components/Sidebar";
import type { Category, Dish, Menu, PriceHistory, Restaurant } from "@/lib/db";
import {
  categoriesRepository,
  dishesRepository,
  menusRepository,
  priceHistoryRepository,
  restaurantsRepository,
} from "@/lib/repos";

type DateRange = "7" | "30" | "all";

interface AnalyticsData {
  categories: Category[];
  dishes: Dish[];
  menus: Menu[];
  priceHistory: PriceHistory[];
}

interface PricePoint extends Record<string, string | number | null> {
  timestamp: number;
}

const EMPTY_DATA: AnalyticsData = {
  categories: [],
  dishes: [],
  menus: [],
  priceHistory: [],
};

const chartColors = ["#059669", "#f59e0b", "#6366f1", "#ec4899", "#0ea5e9", "#8b5cf6"];

function formatCurrency(value: number, currency: string, locale: string) {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    const formattedValue = value.toLocaleString(locale, { maximumFractionDigits: 2 });
    return currency ? `${formattedValue} ${currency}` : formattedValue;
  }
}

function ChartEmpty({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-[280px] items-center justify-center px-6 text-center text-sm text-zinc-500">
      {children}
    </div>
  );
}

function ChartCard({
  title,
  summary,
  children,
}: {
  title: string;
  summary: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-zinc-900">{title}</h2>
        <p className="mt-1 text-sm text-zinc-500">{summary}</p>
      </div>
      {children}
    </section>
  );
}

export default function AnalyticsPage() {
  const locale = useLocale();
  const t = useTranslations("analytics");
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [restaurantFilter, setRestaurantFilter] = useState("all");
  const [dateRange, setDateRange] = useState<DateRange>("30");
  const [data, setData] = useState<AnalyticsData>(EMPTY_DATA);
  const [loadingRestaurants, setLoadingRestaurants] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [pageError, setPageError] = useState("");
  const [restaurantLoadError, setRestaurantLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    restaurantsRepository
      .list()
      .then((items) => {
        if (!active) return;
        setRestaurants(items);
        if (items.length === 1) setRestaurantFilter(items[0].id);
      })
      .catch(() => {
        if (active) setRestaurantLoadError(true);
      })
      .finally(() => {
        if (active) setLoadingRestaurants(false);
      });

    return () => {
      active = false;
    };
  }, [t]);

  useEffect(() => {
    if (loadingRestaurants) return;
    if (restaurantLoadError) {
      setLoadingData(false);
      return;
    }
    let active = true;
    setLoadingData(true);
    setPageError("");

    const selectedRestaurants =
      restaurantFilter === "all"
        ? restaurants
        : restaurants.filter((restaurant) => restaurant.id === restaurantFilter);

    Promise.all([
      menusRepository.listAll(),
      priceHistoryRepository.listAll(),
      Promise.all(
        selectedRestaurants.map((restaurant) =>
          Promise.all([
            categoriesRepository.listByRestaurant(restaurant.id),
            dishesRepository.listByRestaurant(restaurant.id),
          ]),
        ),
      ),
    ])
      .then(([allMenus, allHistory, restaurantRows]) => {
        if (!active) return;
        const categories = restaurantRows.flatMap(([rows]) => rows);
        const dishes = restaurantRows.flatMap(([, rows]) => rows);
        const restaurantIds = new Set(selectedRestaurants.map(({ id }) => id));
        const dishIds = new Set(dishes.map(({ id }) => id));
        setData({
          categories,
          dishes,
          menus: allMenus.filter((menu) => restaurantIds.has(menu.restaurantId)),
          priceHistory: allHistory.filter((row) => dishIds.has(row.dishId)),
        });
      })
      .catch(() => {
        if (active) {
          setData(EMPTY_DATA);
          setPageError(t("loadError"));
        }
      })
      .finally(() => {
        if (active) setLoadingData(false);
      });

    return () => {
      active = false;
    };
  }, [loadingRestaurants, restaurantFilter, restaurantLoadError, restaurants, t]);

  const categoryData = useMemo(() => {
    const counts = new Map(data.categories.map((category) => [category.id, 0]));
    let uncategorizedCount = 0;
    for (const dish of data.dishes) {
      if (counts.has(dish.categoryId)) {
        counts.set(dish.categoryId, (counts.get(dish.categoryId) ?? 0) + 1);
      } else {
        uncategorizedCount += 1;
      }
    }
    const rows = data.categories.map((category) => ({
      name: category.name,
      dishes: counts.get(category.id) ?? 0,
    }));
    if (uncategorizedCount) {
      rows.push({ name: t("uncategorized"), dishes: uncategorizedCount });
    }
    return rows;
  }, [data.categories, data.dishes, t]);

  const availabilityData = useMemo(
    () => [
      { name: t("available"), value: data.dishes.filter((dish) => dish.available).length },
      { name: t("unavailable"), value: data.dishes.filter((dish) => !dish.available).length },
    ],
    [data.dishes, t],
  );

  const menuStatusData = useMemo(
    () => [
      { name: t("draft"), menus: data.menus.filter((menu) => menu.status === "draft").length },
      { name: t("completed"), menus: data.menus.filter((menu) => menu.status === "active").length },
      { name: t("archived"), menus: data.menus.filter((menu) => menu.status === "archived").length },
    ],
    [data.menus, t],
  );

  const priceChart = useMemo(() => {
    const now = Date.now();
    const rangeDays = dateRange === "all" ? null : Number(dateRange);
    const filteredRows = data.priceHistory
      .filter(
        (row) =>
          row.changedAt <= now &&
          (rangeDays === null || row.changedAt >= now - rangeDays * 24 * 60 * 60 * 1000),
      )
      .sort((a, b) => a.changedAt - b.changedAt);
    const currencies = Array.from(new Set(filteredRows.map((row) => row.currency)));
    const currencyKeys = new Map(currencies.map((currency, index) => [currency, `price${index}`]));
    const dateFormatter = new Intl.DateTimeFormat(locale, {
      month: "short",
      day: "numeric",
      ...(dateRange === "all" ? { year: "2-digit" as const } : {}),
    });
    const sumsByDate = new Map<number, Map<string, { sum: number; count: number }>>();

    for (const row of filteredRows) {
      const date = new Date(row.changedAt);
      date.setHours(0, 0, 0, 0);
      const timestamp = date.getTime();
      const byCurrency = sumsByDate.get(timestamp) ?? new Map();
      const current = byCurrency.get(row.currency) ?? { sum: 0, count: 0 };
      byCurrency.set(row.currency, {
        sum: current.sum + row.newPrice,
        count: current.count + 1,
      });
      sumsByDate.set(timestamp, byCurrency);
    }

    const points: PricePoint[] = Array.from(sumsByDate.entries())
      .sort(([dateA], [dateB]) => dateA - dateB)
      .map(([timestamp, byCurrency]) => {
        const point: PricePoint = {
          timestamp,
        };
        for (const [currency, average] of byCurrency) {
          const key = currencyKeys.get(currency);
          if (key) point[key] = average.sum / average.count;
        }
        return point;
      });

    return {
      points,
      series: currencies.map((currency, index) => ({
        currency,
        dataKey: currencyKeys.get(currency) ?? `price${index}`,
        color: chartColors[index % chartColors.length],
      })),
      totalChanges: filteredRows.length,
      dateFormatter,
    };
  }, [data.priceHistory, dateRange, locale]);

  const averagePrice = useMemo(() => {
    const groups = new Map<string, { total: number; count: number }>();
    for (const dish of data.dishes) {
      const group = groups.get(dish.currency) ?? { total: 0, count: 0 };
      groups.set(dish.currency, {
        total: group.total + dish.price,
        count: group.count + 1,
      });
    }
    return Array.from(groups.entries())
      .map(([currency, values]) =>
        formatCurrency(values.total / values.count, currency, locale),
      )
      .join(" · ") || "—";
  }, [data.dishes, locale]);

  const hasData =
    data.menus.length > 0 ||
    data.dishes.length > 0 ||
    data.categories.length > 0 ||
    data.priceHistory.length > 0;

  return (
    <div className="min-h-screen bg-zinc-50 md:flex">
      <Sidebar />
      <main className="min-w-0 flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">
                {t("eyebrow")}
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900">
                {t("title")}
              </h1>
              <p className="mt-2 text-sm text-zinc-600">{t("description")}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              {restaurants.length > 1 ? (
                <label className="text-sm font-medium text-zinc-700" htmlFor="analytics-restaurant">
                  {t("restaurant")}
                  <select
                    className="mt-1 block min-h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm"
                    id="analytics-restaurant"
                    onChange={(event) => setRestaurantFilter(event.target.value)}
                    value={restaurantFilter}
                  >
                    <option value="all">{t("allRestaurants")}</option>
                    {restaurants.map((restaurant) => (
                      <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>
                    ))}
                  </select>
                </label>
              ) : null}
              <label className="text-sm font-medium text-zinc-700" htmlFor="analytics-range">
                {t("dateRange")}
                <select
                  className="mt-1 block min-h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm"
                  id="analytics-range"
                  onChange={(event) => setDateRange(event.target.value as DateRange)}
                  value={dateRange}
                >
                  <option value="7">{t("last7Days")}</option>
                  <option value="30">{t("last30Days")}</option>
                  <option value="all">{t("allTime")}</option>
                </select>
              </label>
            </div>
          </header>

          {restaurantLoadError || pageError ? (
            <p className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {restaurantLoadError ? t("loadError") : pageError}
            </p>
          ) : null}

          {loadingRestaurants || loadingData ? (
            <p className="rounded-2xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500">
              {t("loading")}
            </p>
          ) : !hasData ? (
            <section className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
              <h2 className="text-lg font-semibold text-zinc-900">{t("noData")}</h2>
            </section>
          ) : (
            <>
              <section aria-label={t("summary")} className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  [t("totalMenus"), data.menus.length.toLocaleString(locale)],
                  [t("totalDishes"), data.dishes.length.toLocaleString(locale)],
                  [t("totalCategories"), data.categories.length.toLocaleString(locale)],
                  [t("avgPrice"), averagePrice],
                ].map(([label, value]) => (
                  <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm" key={label}>
                    <p className="text-sm font-medium text-zinc-500">{label}</p>
                    <p className="mt-2 break-words text-2xl font-bold tracking-tight text-zinc-900">
                      {value}
                    </p>
                  </article>
                ))}
              </section>

              <section aria-label={t("charts")} className="grid gap-5 md:grid-cols-2">
                <ChartCard
                  title={t("dishesByCategory")}
                  summary={t("dishesSummary", {
                    dishes: data.dishes.length,
                    categories: data.categories.length,
                  })}
                >
                  {data.dishes.length ? (
                    <ResponsiveContainer height={280} width="100%">
                      <BarChart data={categoryData} margin={{ top: 8, right: 12, bottom: 8, left: -16 }}>
                        <CartesianGrid stroke="#e4e4e7" strokeDasharray="3 3" vertical={false} />
                        <XAxis
                          axisLine={false}
                          dataKey="name"
                          tick={{ fontSize: 11 }}
                          tickLine={false}
                        />
                        <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
                        <Tooltip />
                        <Bar dataKey="dishes" fill="#059669" name={t("totalDishes")} radius={[5, 5, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <ChartEmpty>{t("noDishes")}</ChartEmpty>
                  )}
                </ChartCard>

                <ChartCard
                  title={t("availability")}
                  summary={t("availabilitySummary", {
                    available: availabilityData[0].value,
                    unavailable: availabilityData[1].value,
                  })}
                >
                  {data.dishes.length ? (
                    <ResponsiveContainer height={280} width="100%">
                      <PieChart>
                        <Pie
                          cx="50%"
                          cy="48%"
                          data={availabilityData}
                          dataKey="value"
                          innerRadius={66}
                          nameKey="name"
                          outerRadius={100}
                          paddingAngle={3}
                        >
                          <Cell fill="#059669" />
                          <Cell fill="#f59e0b" />
                        </Pie>
                        <Tooltip />
                        <Legend verticalAlign="bottom" />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <ChartEmpty>{t("noDishes")}</ChartEmpty>
                  )}
                </ChartCard>

                <ChartCard
                  title={t("priceHistory")}
                  summary={t("priceSummary", { count: priceChart.totalChanges })}
                >
                  {priceChart.points.length ? (
                    <ResponsiveContainer height={280} width="100%">
                      <LineChart data={priceChart.points} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                        <CartesianGrid stroke="#e4e4e7" strokeDasharray="3 3" />
                        <XAxis
                          axisLine={false}
                          dataKey="timestamp"
                          domain={["dataMin", "dataMax"]}
                          minTickGap={24}
                          scale="time"
                          tick={{ fontSize: 11 }}
                          tickLine={false}
                          tickFormatter={(timestamp: number) =>
                            priceChart.dateFormatter.format(new Date(timestamp))
                          }
                          type="number"
                        />
                        <YAxis
                          axisLine={false}
                          tick={{ fontSize: 11 }}
                          tickLine={false}
                          width={64}
                        />
                        <Tooltip />
                        <Legend />
                        {priceChart.series.map((series) => (
                          <Line
                            activeDot={{ r: 5 }}
                            connectNulls={false}
                            dataKey={series.dataKey}
                            dot={{ r: 3 }}
                            key={series.currency}
                            name={series.currency}
                            stroke={series.color}
                            strokeWidth={2}
                            type="monotone"
                          />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <ChartEmpty>{t("noPriceChanges")}</ChartEmpty>
                  )}
                </ChartCard>

                <ChartCard
                  title={t("menuStatus")}
                  summary={t("menusSummary", { count: data.menus.length })}
                >
                  {data.menus.length ? (
                    <ResponsiveContainer height={280} width="100%">
                      <BarChart data={menuStatusData} margin={{ top: 8, right: 12, bottom: 8, left: -16 }}>
                        <CartesianGrid stroke="#e4e4e7" strokeDasharray="3 3" vertical={false} />
                        <XAxis axisLine={false} dataKey="name" tickLine={false} />
                        <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
                        <Tooltip />
                        <Bar dataKey="menus" fill="#6366f1" name={t("totalMenus")} radius={[5, 5, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <ChartEmpty>{t("noMenus")}</ChartEmpty>
                  )}
                </ChartCard>
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

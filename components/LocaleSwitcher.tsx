"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { locales, type Locale } from "@/i18n";

const localeLabels: Record<Locale, string> = {
  uz: "UZ",
  ru: "RU",
  en: "EN",
};

export function LocaleSwitcher() {
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const t = useTranslations("landing");
  const prefix = `/${locale}`;
  const pathWithoutLocale =
    pathname === prefix
      ? ""
      : pathname.startsWith(`${prefix}/`)
        ? pathname.slice(prefix.length)
        : "";

  return (
    <nav aria-label={t("language")} className="flex items-center rounded-full border border-zinc-200 bg-white p-1 dark:border-zinc-700 dark:bg-zinc-900">
      {locales.map((item) => (
        <Link
          aria-current={locale === item ? "page" : undefined}
          className={`rounded-full px-2.5 py-1.5 text-xs font-semibold transition ${
            locale === item
              ? "bg-emerald-700 text-white"
              : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          }`}
          href={`/${item}${pathWithoutLocale}`}
          key={item}
        >
          {localeLabels[item]}
        </Link>
      ))}
    </nav>
  );
}

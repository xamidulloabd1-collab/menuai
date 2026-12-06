"use client";

import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  FileImage,
  Languages,
  LayoutTemplate,
  PenTool,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";

const features = [
  { icon: PenTool, title: "featureEditorTitle", description: "featureEditorDesc" },
  { icon: LayoutTemplate, title: "featureTemplatesTitle", description: "featureTemplatesDesc" },
  { icon: FileImage, title: "featureExportTitle", description: "featureExportDesc" },
  { icon: Languages, title: "featureLanguagesTitle", description: "featureLanguagesDesc" },
] as const;

export default function LocaleHome() {
  const locale = useLocale();
  const t = useTranslations("landing");

  const navLinks = [
    { href: `/${locale}#top`, label: t("home") },
    { href: `/${locale}/templates`, label: t("templates") },
    { href: `/${locale}#pricing`, label: t("pricing") },
    { href: `/${locale}#help`, label: t("help") },
  ];

  return (
    <main className="landing-page min-h-screen overflow-hidden bg-stone-50 text-zinc-900 transition-colors dark:bg-zinc-950 dark:text-zinc-100">
      <header className="relative z-10 border-b border-zinc-200/80 bg-white/80 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-950/85">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <Link
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-zinc-900 dark:text-white"
            href={`/${locale}#top`}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-800 text-white shadow-sm">
              <UtensilsCrossed aria-hidden="true" className="h-5 w-5" />
            </span>
            <span>Menu<span className="text-emerald-700 dark:text-emerald-400">AI</span></span>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeSwitcher />
            <LocaleSwitcher />
          </div>

          <nav
            aria-label={t("mainNavigation")}
            className="order-3 flex w-full items-center gap-1 overflow-x-auto pb-1 md:order-none md:w-auto md:pb-0"
          >
            {navLinks.map((item, index) => (
              <Link
                className={`shrink-0 rounded-full px-3 py-2 text-sm font-medium transition ${
                  index === 0
                    ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-white"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
                }`}
                href={item.href}
                key={item.href}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <section
        className="relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_75%_20%,rgba(16,185,129,0.16),transparent_38%),linear-gradient(135deg,#f8faf8_0%,#f7f3e9_100%)] dark:bg-[radial-gradient(ellipse_at_75%_20%,rgba(16,185,129,0.18),transparent_38%),linear-gradient(135deg,#09090b_0%,#101b17_100%)]"
        id="top"
      >
        <div aria-hidden="true" className="pointer-events-none absolute -right-32 top-20 h-96 w-96 rounded-full border border-emerald-900/10 dark:border-emerald-100/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 top-36 h-64 w-64 rounded-full border border-emerald-900/10 dark:border-emerald-100/10" />

        <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-28">
          <div className="relative z-10">
            <p className="inline-flex items-center gap-2 rounded-full border border-emerald-800/15 bg-white/70 px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-900 dark:border-emerald-300/20 dark:bg-zinc-900/70 dark:text-emerald-300">
              <Sparkles aria-hidden="true" className="h-4 w-4" />
              {t("heroEyebrow")}
            </p>
            <h1 className="mt-7 max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight text-zinc-950 dark:text-white sm:text-5xl lg:text-6xl">
              {t("heroTitle")}
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-zinc-600 dark:text-zinc-300 sm:text-lg sm:leading-8">
              {t("heroDesc")}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-emerald-800 px-6 text-sm font-semibold text-white shadow-lg shadow-emerald-950/15 transition hover:-translate-y-0.5 hover:bg-emerald-900"
                href={`/${locale}/dashboard`}
              >
                {t("createMenu")}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <Link
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-zinc-300 bg-white/80 px-6 text-sm font-semibold text-zinc-800 transition hover:-translate-y-0.5 hover:border-zinc-400 hover:bg-white dark:border-zinc-700 dark:bg-zinc-900/75 dark:text-zinc-100 dark:hover:bg-zinc-800"
                href={`/${locale}/templates`}
              >
                {t("browseTemplates")}
                <ArrowDownRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-zinc-500 dark:text-zinc-400">
              <span>{t("heroProofTemplates")}</span>
              <span className="hidden h-1 w-1 rounded-full bg-emerald-600 sm:block" />
              <span>{t("heroProofLanguages")}</span>
              <span className="hidden h-1 w-1 rounded-full bg-emerald-600 sm:block" />
              <span>{t("heroProofLocal")}</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[500px]">
            <div aria-hidden="true" className="absolute -left-7 top-16 h-24 w-24 rounded-full bg-amber-300/50 blur-2xl" />
            <div aria-hidden="true" className="absolute -bottom-8 -right-5 h-40 w-40 rounded-full bg-emerald-400/30 blur-3xl" />
            <div className="relative rounded-[2rem] border border-white/80 bg-white/70 p-3 shadow-[0_35px_90px_-40px_rgba(15,50,35,0.5)] backdrop-blur dark:border-zinc-700/80 dark:bg-zinc-900/75">
              <div className="overflow-hidden rounded-[1.5rem] border border-zinc-200 bg-[#fffdf8] dark:border-zinc-700 dark:bg-zinc-950">
                <div className="bg-emerald-950 px-6 py-7 text-center text-white sm:px-8 sm:py-9">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-emerald-200">
                    {t("mockupEyebrow")}
                  </p>
                  <h2 className="mt-3 font-serif text-3xl tracking-wide sm:text-4xl">
                    {t("mockupRestaurant")}
                  </h2>
                  <p className="mt-2 text-xs tracking-[0.18em] text-emerald-100/75">
                    {t("mockupSubtitle")}
                  </p>
                </div>
                <div className="px-6 py-6 sm:px-8 sm:py-7">
                  <div className="mb-5 flex items-center justify-between border-b border-amber-700/20 pb-3">
                    <h3 className="font-serif text-xl text-emerald-950 dark:text-emerald-100">
                      {t("mockupCategory")}
                    </h3>
                    <span className="h-px w-16 bg-amber-600/50" />
                  </div>
                  <div className="space-y-5">
                    {[1, 2, 3].map((item) => (
                      <div className="flex items-center gap-3" key={item}>
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
                          <UtensilsCrossed aria-hidden="true" className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="truncate font-medium text-zinc-800 dark:text-zinc-100">
                              {t(`mockupDish${item}`)}
                            </span>
                            <span className="h-px min-w-5 flex-1 border-b border-dotted border-zinc-300 dark:border-zinc-700" />
                            <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-300">
                              {t("mockupPrice")}
                            </span>
                          </div>
                          <div className="mt-2 h-1.5 w-4/5 rounded-full bg-zinc-100 dark:bg-zinc-800" />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-7 rounded-xl border border-amber-700/15 bg-amber-50/70 px-4 py-3 text-center dark:border-amber-300/10 dark:bg-amber-300/5">
                    <p className="font-serif text-sm italic text-emerald-950 dark:text-amber-100">
                      {t("mockupFooter")}
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-5 -left-4 hidden items-center gap-3 rounded-2xl border border-white bg-white px-4 py-3 shadow-xl dark:border-zinc-700 dark:bg-zinc-900 sm:flex">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-300/10 dark:text-emerald-300">
                <Sparkles aria-hidden="true" className="h-4 w-4" />
              </span>
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                {t("mockupBadge")}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="features-title" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20" id="features">
        <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-800 dark:text-emerald-400">
              {t("featuresEyebrow")}
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-950 dark:text-white" id="features-title">
              {t("featuresTitle")}
            </h2>
          </div>
          <p className="max-w-lg text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            {t("featuresDesc")}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {features.map(({ icon: Icon, title, description }, index) => (
            <article
              className="group rounded-2xl border border-zinc-200 bg-white p-5 transition duration-200 hover:-translate-y-1 hover:border-emerald-800/25 hover:shadow-xl hover:shadow-emerald-950/5 dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-emerald-400/30"
              key={title}
            >
              <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                index % 2 === 0
                  ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-300/10 dark:text-emerald-300"
                  : "bg-amber-100 text-amber-900 dark:bg-amber-300/10 dark:text-amber-300"
              }`}>
                <Icon aria-hidden="true" className="h-5 w-5" />
              </span>
              <h3 className="mt-5 text-base font-semibold text-zinc-900 dark:text-white">
                {t(title)}
              </h3>
              <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                {t(description)}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-2">
          <article className="rounded-3xl border border-emerald-900/10 bg-emerald-950 p-7 text-white sm:p-9" id="pricing">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">
              {t("pricingEyebrow")}
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight">{t("pricingTitle")}</h2>
            <p className="mt-3 max-w-lg text-sm leading-6 text-emerald-100/80">{t("pricingDesc")}</p>
            <Link
              className="mt-6 inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-50"
              href={`/${locale}/templates`}
            >
              {t("browseTemplates")}
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </article>
          <article className="rounded-3xl border border-zinc-200 bg-white p-7 sm:p-9 dark:border-zinc-800 dark:bg-zinc-900/70" id="help">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-300">
              {t("helpEyebrow")}
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white">
              {t("helpTitle")}
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-6 text-zinc-600 dark:text-zinc-400">{t("helpDesc")}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-zinc-300 px-4 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                href={`/${locale}/templates`}
              >
                {t("templates")}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <Link
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-zinc-300 px-4 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                href={`/${locale}/ai-studio`}
              >
                {t("aiStudio")}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>
          </article>
        </div>
      </section>

      <footer className="border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <Link className="text-sm font-bold tracking-tight text-zinc-900 dark:text-white" href={`/${locale}#top`}>
            Menu<span className="text-emerald-700 dark:text-emerald-400">AI</span>
          </Link>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {t("copyright", { year: new Date().getFullYear() })}
          </p>
          <nav aria-label={t("socialLinks")} className="flex items-center gap-4">
            <Link className="text-xs font-medium text-zinc-500 transition hover:text-emerald-800 dark:text-zinc-400 dark:hover:text-emerald-300" href="https://www.instagram.com/" rel="noreferrer" target="_blank">
              Instagram
            </Link>
            <Link className="text-xs font-medium text-zinc-500 transition hover:text-emerald-800 dark:text-zinc-400 dark:hover:text-emerald-300" href="https://t.me/" rel="noreferrer" target="_blank">
              Telegram
            </Link>
            <Link className="text-xs font-medium text-zinc-500 transition hover:text-emerald-800 dark:text-zinc-400 dark:hover:text-emerald-300" href="https://www.youtube.com/" rel="noreferrer" target="_blank">
              YouTube
            </Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { BarChart3, DollarSign, Palette, Printer, QrCode, Smartphone } from "lucide-react";

export function Sidebar() {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations("navigation");
  const nav = useTranslations("nav");

  const links = [
    { href: `/${locale}/templates`, label: t("templates"), activePath: "/templates" },
    { href: `/${locale}/ai-studio`, label: t("aiStudio"), activePath: "/ai-studio" },
    { href: `/${locale}/digital-menu`, label: t("digitalMenu"), activePath: "/digital-menu" },
    { href: `/${locale}/brand-kit`, label: nav("brandKit"), activePath: "/brand-kit" },
    { href: `/${locale}/print-studio`, label: nav("printStudio"), activePath: "/print-studio" },
    { href: `/${locale}/price-manager`, label: nav("priceManager"), activePath: "/price-manager" },
    { href: `/${locale}/qr-generator`, label: nav("qrGenerator"), activePath: "/qr-generator" },
    { href: `/${locale}/analytics`, label: nav("analytics"), activePath: "/analytics" },
  ];

  return (
    <aside className="w-full shrink-0 border-b border-zinc-200 bg-white p-4 md:min-h-screen md:w-60 md:border-b-0 md:border-r md:p-5">
      <Link
        className="mb-6 block text-xl font-bold tracking-tight text-primary"
        href={`/${locale}`}
      >
        MenuAI
      </Link>
      <nav aria-label={t("aiStudio")} className="flex gap-2 md:flex-col">
        {links.map((link) => {
          const active = pathname.includes(link.activePath);
          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-primary/10 text-primary"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
              }`}
              href={link.href}
              key={link.href}
            >
              {link.activePath === "/ai-studio" ? (
                <svg
                  aria-hidden="true"
                  className="h-5 w-5 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <path
                    d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"
                    stroke="currentColor"
                    strokeLinejoin="round"
                    strokeWidth="1.7"
                  />
                  <path
                    d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z"
                    stroke="currentColor"
                    strokeLinejoin="round"
                    strokeWidth="1.5"
                  />
                </svg>
              ) : null}
              {link.activePath === "/digital-menu" ? (
                <Smartphone aria-hidden="true" className="h-5 w-5 shrink-0" />
              ) : null}
              {link.activePath === "/brand-kit" ? (
                <Palette aria-hidden="true" className="h-5 w-5 shrink-0" />
              ) : null}
              {link.activePath === "/print-studio" ? (
                <Printer aria-hidden="true" className="h-5 w-5 shrink-0" />
              ) : null}
              {link.activePath === "/price-manager" ? (
                <DollarSign aria-hidden="true" className="h-5 w-5 shrink-0" />
              ) : null}
              {link.activePath === "/qr-generator" ? (
                <QrCode aria-hidden="true" className="h-5 w-5 shrink-0" />
              ) : null}
              {link.activePath === "/analytics" ? (
                <BarChart3 aria-hidden="true" className="h-5 w-5 shrink-0" />
              ) : null}
              <span>{link.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

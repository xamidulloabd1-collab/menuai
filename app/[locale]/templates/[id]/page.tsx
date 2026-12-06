import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getTemplateTitle, menuTemplates } from "@/content/templates";
import { TemplatePreview } from "@/components/templates/TemplatePreview";
import { UseTemplateButton } from "@/components/templates/UseTemplateButton";

export default async function TemplateDetailPage({
  params,
}: {
  params: { locale: string; id: string };
}) {
  const template = menuTemplates.find((item) => item.id === params.id);
  if (!template) notFound();

  const locale = params.locale === "ru" || params.locale === "en" ? params.locale : "uz";
  const messages = await getTranslations({ locale, namespace: "pages.templates" });

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        href={`/${locale}/templates`}
      >
        <span aria-hidden="true">←</span> {messages("backToTemplates")}
      </Link>

      <div className="mt-7 grid items-start gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
        <section>
          <h1 className="mb-5 text-3xl font-bold tracking-tight text-zinc-900">
            {getTemplateTitle(template, locale)}
          </h1>
          <div className="mx-auto max-w-[560px] overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl">
            <TemplatePreview template={template} />
          </div>
        </section>

        <aside className="lg:pt-14">
          <h2 className="text-xl font-semibold text-zinc-900">
            {messages("detailHeading")}
          </h2>
          <p className="mt-2 text-sm leading-6 text-zinc-600">
            {messages("detailDescription")}
          </p>
          <div className="mt-6">
            <UseTemplateButton template={template} />
          </div>
          <div className="mt-5 flex flex-wrap gap-2" aria-label={messages("paletteLabel")}>
            {template.palette.map((color) => (
              <span
                aria-label={color}
                className="h-8 w-8 rounded-full border border-black/10"
                key={color}
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
          </div>
        </aside>
      </div>
    </main>
  );
}

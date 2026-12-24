import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LookCard } from "@/components/looks/look-card";
import { RoomScene } from "@/components/looks/room-scene";
import { JsonLd } from "@/components/shared/json-ld";
import { Breadcrumbs } from "@/components/store/breadcrumbs";
import { Link } from "@/i18n/client";
import { localizePath, localName } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { getDictionary, getLocale } from "@/i18n/server";
import { imageUrl } from "@/lib/images";
import { formatPrice } from "@/lib/money";
import { itemListJsonLd } from "@/lib/seo";
import { localizedMetadata } from "@/lib/seo-server";
import { truncate } from "@/lib/utils";
import { getLookBySlug, getLooks } from "@/server/queries/looks";
import { getSeoSettings } from "@/server/queries/seo";

export const revalidate = 600;
export function generateStaticParams() {
  return [];
}

type Props = PageProps<"/[lang]/ambiance/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [look, locale, seo] = await Promise.all([getLookBySlug(slug), getLocale(), getSeoSettings()]);
  if (!look) return {};
  const t = await getDictionary(locale);
  const ar = locale === "ar";
  const title = localName(locale, { name: look.title, nameAr: look.titleAr });
  const total = look.hotspots.filter((h) => h.item.inStock).reduce((n, h) => n + h.item.price, 0);
  const list = look.hotspots.map((h) => (h.item.categoryName ? localName(locale, { name: h.item.categoryName, nameAr: h.item.categoryNameAr }) : localName(locale, h.item))).join(ar ? "، " : ", ");
  const first = look.hotspots.find((h) => h.item.image)?.item.image?.key;
  return localizedMetadata({
    title: (ar ? look.metaTitleAr : look.metaTitle) || fmt(t.looks.lookMetaTitle, { title }),
    description: (ar ? look.metaDescriptionAr : look.metaDescription) || truncate(fmt(t.looks.lookMetaDescription, { title, list: locale === "fr" ? list.toLowerCase() : list, total: formatPrice(total, locale) }), 160),
    path: `/ambiance/${look.slug}`,
    image: look.background.kind === "image" ? imageUrl(look.background.key, 1200) : first ? imageUrl(first, 1200) : undefined,
    // A look with fewer than 2 appliances is too thin to be a landing page.
    noIndex: look.hotspots.length < 2,
    seo,
  });
}

export default async function LookPage({ params }: Props) {
  const { slug } = await params;
  const [look, locale, all, seo] = await Promise.all([getLookBySlug(slug), getLocale(), getLooks(), getSeoSettings()]);
  if (!look || !look.hotspots.length) notFound();
  const t = await getDictionary(locale);
  const title = localName(locale, { name: look.title, nameAr: look.titleAr });
  const intro = locale === "ar" ? look.introAr : look.intro;
  const others = all.filter((l) => l.id !== look.id);
  return (
    <>
      {seo.sdItemList ? <JsonLd data={itemListJsonLd(look.hotspots.map((h) => ({ path: localizePath(locale, `/produit/${h.item.slug}`), name: localName(locale, h.item) })), seo)} /> : null}
      <div className="bg-pale">
        <div className="container-page py-5 sm:py-8">
          <Breadcrumbs items={[{ name: t.looks.title, path: "/ambiances" }, { name: title, path: `/ambiance/${look.slug}` }]} />
          <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-12">
            <div className="min-w-0 lg:order-2 lg:pt-2">
              <h1 className="display text-[2.3rem] text-brand-strong sm:text-[3.2rem]">{title}</h1>
              <p className="mt-2 text-[15px] font-medium text-cedar">{fmt(t.looks.style, { style: t.decor.styles[look.style as keyof typeof t.decor.styles] ?? look.style })}{look.finish ? `, ${t.decor.finishes[look.finish as keyof typeof t.decor.finishes] ?? look.finish}` : ""}</p>
              {intro ? <p className="mt-4 max-w-[52ch] text-[17px] leading-7">{intro}</p> : null}
              {look.background.kind === "illustration" ? <p className="mt-4 text-sm text-muted-foreground">{t.looks.illustrationNote}</p> : null}
            </div>
            <RoomScene look={look} mode="full" priority className="lg:order-1" />
          </div>
        </div>
      </div>
      {others.length ? (
        <section className="container-page py-12 sm:py-16" aria-labelledby="other-looks">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="other-looks" className="display text-[1.9rem] sm:text-[2.4rem]">{t.looks.otherLooks}</h2>
            <Link href="/ambiances" className="py-1 text-[15px] font-semibold underline decoration-2 underline-offset-4">{t.home.allLooks}</Link>
          </div>
          <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4">
            {others.slice(0, 4).map((l) => <li key={l.id}><LookCard look={l} count={l.hotspots.length} t={t} locale={locale} /></li>)}
          </ul>
        </section>
      ) : null}
    </>
  );
}

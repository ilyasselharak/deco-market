import type { Metadata } from "next";
import { LookCard } from "@/components/looks/look-card";
import { JsonLd } from "@/components/shared/json-ld";
import { PageBand } from "@/components/store/page-band";
import { localizePath, localName } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/server";
import { itemListJsonLd } from "@/lib/seo";
import { localizedMetadata } from "@/lib/seo-server";
import { getLooks } from "@/server/queries/looks";
import { getSeoSettings } from "@/server/queries/seo";

export const revalidate = 600;

export async function generateMetadata(): Promise<Metadata> {
  const [t, seo, looks] = await Promise.all([getDictionary(), getSeoSettings(), getLooks()]);
  return localizedMetadata({ title: t.looks.metaTitle, description: t.looks.metaDescription, path: "/ambiances", noIndex: looks.length === 0, seo });
}

export default async function LooksPage() {
  const [t, locale, looks, seo] = await Promise.all([getDictionary(), getLocale(), getLooks(), getSeoSettings()]);
  return (
    <>
      {seo.sdItemList && looks.length ? <JsonLd data={itemListJsonLd(looks.map((l) => ({ path: localizePath(locale, `/ambiance/${l.slug}`), name: localName(locale, { name: l.title, nameAr: l.titleAr }) })), seo)} /> : null}
      <PageBand crumbs={[{ name: t.looks.title, path: "/ambiances" }]} title={t.looks.title} text={t.looks.intro} />
      <div className="container-page py-10 sm:py-14">
        <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
          {looks.map((l) => <li key={l.id}><LookCard look={l} count={l.hotspots.length} t={t} locale={locale} headingLevel="h2" /></li>)}
        </ul>
      </div>
    </>
  );
}

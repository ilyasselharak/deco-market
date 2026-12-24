import { LookCard } from "@/components/looks/look-card";
import { LookSwitcher } from "@/components/looks/look-switcher";
import { FinishSwatch } from "@/components/looks/finish-swatch";
import { JsonLd } from "@/components/shared/json-ld";
import { ProductRail } from "@/components/store/product-card";
import { Link } from "@/i18n/client";
import { localizePath, localName } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/server";
import { ALL_SCOPE, FINISHES, landingSlug, MIN_INDEXABLE } from "@convex/lib/decor";
import { imageUrl } from "@/lib/images";
import { itemListJsonLd, keywordList } from "@/lib/seo";
import { localizedMetadata } from "@/lib/seo-server";
import { getHomeCollections, getNavCategories } from "@/server/queries/catalog";
import { landingCopy } from "@/lib/decor-landing";
import { getDecorLandings, getLooks } from "@/server/queries/looks";
import { getSeoSettings } from "@/server/queries/seo";

export const revalidate = 600;

export async function generateMetadata() {
  const [seo, locale] = await Promise.all([getSeoSettings(), getLocale()]);
  const t = await getDictionary(locale);
  const ogKey = seo.homeOgImageKey || seo.ogImageKey;
  // Homepage SEO is edited in Admin → SEO → Page d'accueil (French and Arabic); empty = built-in text.
  const ar = locale === "ar";
  return localizedMetadata({
    title: ar ? seo.homeTitleAr || `${t.home.metaTitle} | ${t.brand.name}` : seo.homeTitle || `${t.home.metaTitle} | ${t.brand.name}`,
    absoluteTitle: true,
    description: ar ? seo.homeDescriptionAr || t.home.metaDescription : seo.homeDescription || t.home.metaDescription,
    path: "/",
    keywords: ar ? keywordList(seo.homeKeywordsAr, seo.defaultKeywordsAr) : keywordList(seo.homeKeywords, seo.defaultKeywords),
    image: ogKey ? imageUrl(ogKey, 1200) : undefined,
    ogTitle: ar ? seo.homeOgTitleAr || seo.ogTitleAr : seo.homeOgTitle || seo.ogTitle,
    ogDescription: ar ? seo.homeOgDescriptionAr || seo.ogDescriptionAr : seo.homeOgDescription || seo.ogDescription,
    seo,
  });
}

export default async function HomePage() {
  const locale = await getLocale();
  const [t, looks, landings, collections, seo, nav] = await Promise.all([getDictionary(locale), getLooks(), getDecorLandings(), getHomeCollections(), getSeoSettings(), getNavCategories()]);
  const kitchen = nav.find((c) => c.slug === "cuisine");
  const ar = locale === "ar";
  const h1 = (ar ? seo.homeH1Ar : seo.homeH1) || t.home.heroTitle;
  const seoText = ar ? seo.homeSeoTextAr : seo.homeSeoText;
  const seoParagraphs = seoText ? seoText.split(/\n{2,}/) : [t.home.seoText1, t.home.seoText2];
  const counts = new Map(landings.map((l) => [l.key, l.count]));
  // Only finishes with enough products get a link (the same rule that makes a landing page indexable).
  const finishLinks = FINISHES.map((finish) => ({ finish, key: landingSlug({ scope: ALL_SCOPE, finish, builtIn: false }) })).filter((f) => (counts.get(f.key) ?? 0) >= MIN_INDEXABLE);
  const kitchenLinks = FINISHES.flatMap((finish) => [false, true].map((builtIn) => ({ finish, builtIn, key: landingSlug({ scope: "cuisine", finish, builtIn }) }))).filter((f) => kitchen && (counts.get(f.key) ?? 0) >= MIN_INDEXABLE);

  const intro = (
    <>
      <h1 id="home-h1" className="display text-[clamp(2.2rem,6.5vw,3.6rem)] text-brand-strong">{h1}</h1>
      <p className="mt-3 max-w-[34rem] text-[17px] leading-7">{t.home.heroText}</p>
    </>
  );

  return (
    <>
      {seo.sdItemList && looks.length ? <JsonLd data={itemListJsonLd(looks.map((l) => ({ path: localizePath(locale, `/ambiance/${l.slug}`), name: localName(locale, { name: l.title, nameAr: l.titleAr }) })), seo)} /> : null}
      <section className="bg-pale pb-10 pt-6 sm:pb-14 sm:pt-10" aria-labelledby="home-h1">
        <div className="container-page">
          {looks.length ? (
            <LookSwitcher looks={looks}>{intro}</LookSwitcher>
          ) : (
            <div className="max-w-2xl py-10">{intro}</div>
          )}
        </div>
      </section>

      {looks.length > 1 ? (
        <section className="container-page py-12 sm:py-16" aria-labelledby="home-looks">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
            <h2 id="home-looks" className="display text-[2rem] sm:text-[2.6rem]">{t.home.looksTitle}</h2>
            <Link href="/ambiances" className="py-1 text-[15px] font-semibold underline decoration-2 underline-offset-4">{t.home.allLooks}</Link>
          </div>
          <p className="mt-2 max-w-[60ch] text-muted-foreground">{t.home.looksText}</p>
          <ul className="mt-7 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
            {looks.map((l) => <li key={l.id}><LookCard look={l} count={l.hotspots.length} t={t} locale={locale} /></li>)}
          </ul>
        </section>
      ) : null}

      {finishLinks.length ? (
        <section className="border-y border-ink/10 bg-white py-12 sm:py-14" aria-labelledby="home-finish">
          <div className="container-page">
            <h2 id="home-finish" className="display text-[2rem] sm:text-[2.6rem]">{t.home.finishTitle}</h2>
            <p className="mt-2 max-w-[60ch] text-muted-foreground">{t.home.finishText}</p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {finishLinks.map((f) => (
                <li key={f.key}>
                  <Link href={`/deco/${f.key}`} className="inline-flex h-12 items-center gap-2.5 rounded-full border-2 border-ink/15 bg-background ps-2 pe-4 text-[15px] font-semibold hover:border-ink">
                    <FinishSwatch finish={f.finish} className="size-8" /> {t.decor.finishes[f.finish]}
                    <span className="price font-normal text-muted-foreground">{counts.get(f.key)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {kitchenLinks.length ? (
              <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1">
                {kitchenLinks.map((f) => (
                  <li key={f.key}>
                    <Link href={`/deco/${f.key}`} className="inline-flex min-h-11 items-center text-[15px] text-brand-strong underline underline-offset-4">
                      {landingCopy(t, locale, { scope: "cuisine", finish: f.finish, builtIn: f.builtIn }, localName(locale, kitchen!), counts.get(f.key) ?? 0).title}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </section>
      ) : null}

      {collections.deals.length ? (
        <section className="container-page py-12 sm:py-16" aria-labelledby="home-deals">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-1">
            <h2 id="home-deals" className="display text-[2rem] sm:text-[2.6rem]">{t.home.dealsTitle}</h2>
            <Link href="/promotions" className="py-1 text-[15px] font-semibold underline decoration-2 underline-offset-4">{t.home.dealsLink}</Link>
            <p className="w-full text-muted-foreground">{t.home.dealsText}</p>
          </div>
          <ProductRail products={collections.deals} />
        </section>
      ) : null}

      <section className="bg-pale" aria-labelledby="home-seo">
        <div className="container-page max-w-3xl py-12">
          <h2 id="home-seo" className="text-2xl font-semibold">{(ar ? seo.homeSeoHeadingAr : seo.homeSeoHeading) || t.home.seoTitle}</h2>
          {seoParagraphs.map((p, i) => <p key={i} className="mt-4 leading-7 text-foreground/85">{p}</p>)}
        </div>
      </section>
    </>
  );
}

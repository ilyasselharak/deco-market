import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FinishSwatch } from "@/components/looks/finish-swatch";
import { PageBand } from "@/components/store/page-band";
import { ProductListing } from "@/components/store/product-listing";
import { Link } from "@/i18n/client";
import { localName, type Locale } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/server";
import { ALL_SCOPE, FINISHES, landingSlug, MIN_INDEXABLE, parseLandingSlug, type LandingKey } from "@convex/lib/decor";
import { landingCopy } from "@/lib/decor-landing";
import { parseListingParams } from "@/lib/listing-params";
import { pagedPath, pagedTitle } from "@/lib/seo";
import { localizedMetadata } from "@/lib/seo-server";
import { getCategoryBySlug, listProducts } from "@/server/queries/catalog";
import { getDecorLandings, getLandingText } from "@/server/queries/looks";
import { getSeoSettings } from "@/server/queries/seo";
import type { Dictionary } from "@/i18n/dictionaries/fr";

type Props = PageProps<"/[lang]/deco/[slug]">;

/** /deco/<scope>-<finish>[-encastrable]: scope is "electromenager" (all) or a category slug. */
async function resolve(slug: string, locale: Locale, t: Dictionary) {
  const key = parseLandingSlug(slug);
  if (!key) return null;
  const category = key.scope === ALL_SCOPE ? null : await getCategoryBySlug(key.scope);
  if (key.scope !== ALL_SCOPE && !category) return null;
  const scopeName = category ? localName(locale, category) : t.decor.all;
  return { key, category, scopeName };
}

const listingFor = (key: LandingKey, category: Awaited<ReturnType<typeof getCategoryBySlug>>) => ({
  finish: key.finish,
  installation: key.builtIn ? "encastrable" : undefined,
  ...(category ? { categoryId: category.id, includeChildCategories: category.children.map((c) => c.id) } : {}),
});

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [locale, seo, t] = await Promise.all([getLocale(), getSeoSettings(), getDictionary()]);
  const r = await resolve(slug, locale, t);
  if (!r) return {};
  const { hasFilters, page } = parseListingParams(await searchParams);
  const [result, custom] = await Promise.all([listProducts(listingFor(r.key, r.category)), getLandingText(slug)]);
  const copy = landingCopy(t, locale, r.key, r.scopeName, result.total);
  const ar = locale === "ar";
  return localizedMetadata({
    title: pagedTitle((ar ? custom?.titleAr : custom?.title) || copy.title, page, t.listing.pageSuffix),
    description: (ar ? custom?.metaDescriptionAr : custom?.metaDescription) || copy.description,
    path: pagedPath(`/deco/${slug}`, page),
    // Indexed only with enough products (and never in a filtered variant).
    noIndex: hasFilters || result.total < MIN_INDEXABLE,
    seo,
  });
}

export default async function DecorLandingPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const [locale, t, landings] = await Promise.all([getLocale(), getDictionary(), getDecorLandings()]);
  const r = await resolve(slug, locale, t);
  if (!r) notFound();
  const { hasFilters: _h, ...listing } = parseListingParams(sp);
  const [result, custom] = await Promise.all([listProducts({ ...listing, ...listingFor(r.key, r.category) }), getLandingText(slug)]);
  if ((listing.page ?? 1) > result.pageCount) notFound();
  const copy = landingCopy(t, locale, r.key, r.scopeName, result.total);
  const ar = locale === "ar";
  const counts = new Map(landings.map((l) => [l.key, l.count]));
  const link = (k: LandingKey) => ({ key: landingSlug(k), count: counts.get(landingSlug(k)) ?? 0 });
  const otherFinishes = FINISHES.filter((f) => f !== r.key.finish).map((f) => ({ finish: f, ...link({ ...r.key, finish: f }) })).filter((l) => l.count >= MIN_INDEXABLE);
  const toggle = link({ ...r.key, builtIn: !r.key.builtIn });
  const crumbs = [
    ...(r.category?.parent ? [{ name: localName(locale, r.category.parent), path: `/categorie/${r.category.parent.slug}` }] : []),
    ...(r.category ? [{ name: localName(locale, r.category), path: `/categorie/${r.category.slug}` }] : []),
    { name: copy.title, path: `/deco/${slug}` },
  ];
  return (
    <>
      <PageBand crumbs={crumbs} title={(ar ? custom?.h1Ar : custom?.h1) || copy.h1} text={(ar ? custom?.introAr : custom?.intro) || copy.intro} photo={result.items.find((p) => p.stock > 0)?.images[0]?.key}>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <FinishSwatch finish={r.key.finish} className="size-7" />
          <span className="font-semibold">{t.decor.finishes[r.key.finish]}</span>
          {toggle.count >= MIN_INDEXABLE ? (
            <Link href={`/deco/${toggle.key}`} className="ms-3 inline-flex h-10 items-center rounded-full bg-white px-4 text-[15px] font-medium hover:bg-pale">
              {r.key.builtIn ? t.decor.allBuiltIn : t.decor.builtInToo}
            </Link>
          ) : null}
        </div>
      </PageBand>
      <div className="container-page pb-12 pt-3">
        {result.total ? (
          <ProductListing result={result} basePath={`/deco/${slug}`} searchParams={sp} lock={{ finish: true, installation: r.key.builtIn }} />
        ) : (
          <p className="py-12 text-lg">{t.decor.landingEmpty}</p>
        )}
        {otherFinishes.length ? (
          <nav aria-label={t.decor.otherFinishes} className="mt-12">
            <h2 className="text-lg font-semibold">{t.decor.otherFinishes}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {otherFinishes.map((f) => (
                <li key={f.key}>
                  <Link href={`/deco/${f.key}`} className="inline-flex h-11 items-center gap-2 rounded-full border-2 border-ink/15 ps-1.5 pe-4 hover:border-ink">
                    <FinishSwatch finish={f.finish} className="size-7" /> {landingCopy(t, locale, { ...r.key, finish: f.finish }, r.scopeName, f.count).title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </div>
    </>
  );
}

import "server-only";
import { unstable_cache } from "next/cache";
import type { FunctionReturnType } from "convex/server";
import { api } from "@convex/_generated/api";
import { buildSafe, isBuilding } from "@/lib/build-safe";
import { publicQuery } from "@/lib/convex";
import { logger } from "@/lib/logger";
import { TAGS } from "@/server/cache";

// Looks and decor landing pages, cached with the catalog (a product change can change a look).
const CACHE = { tags: [TAGS.catalog], revalidate: 600 };
const V = "v1";

export type Look = FunctionReturnType<typeof api.looks.list>[number];
export type LookHotspot = Look["hotspots"][number];
export type LookItem = LookHotspot["item"];
export type LookSummary = FunctionReturnType<typeof api.looks.forProduct>[number];

export const getLooks = buildSafe(
  "getLooks",
  unstable_cache(
    async (): Promise<Look[]> => {
      try {
        return await publicQuery(api.looks.list, {});
      } catch (err) {
        if (isBuilding()) throw err;
        logger.warn("looks unavailable", { err: String(err) });
        return [];
      }
    },
    ["looks", V],
    CACHE,
  ),
);

export const getLookBySlug = buildSafe("getLookBySlug", unstable_cache((slug: string) => publicQuery(api.looks.bySlug, { slug }), ["look-by-slug", V], CACHE));

export const getLooksForProduct = buildSafe("getLooksForProduct", unstable_cache((productId: string) => publicQuery(api.looks.forProduct, { productId }), ["looks-for-product", V], CACHE));

export const getMatching = buildSafe("getMatching", unstable_cache((productId: string) => publicQuery(api.catalog.matching, { productId }), ["matching", V], CACHE));

export type DecorLanding = FunctionReturnType<typeof api.catalog.decorLandings>[number];
export const getDecorLandings = buildSafe("getDecorLandings", unstable_cache(() => publicQuery(api.catalog.decorLandings, {}), ["decor-landings", V], CACHE));

export const getLookSitemap = buildSafe("getLookSitemap", unstable_cache(() => publicQuery(api.looks.sitemap, {}), ["look-sitemap", V], { ...CACHE, revalidate: 3600 }));

/** Texts written in Admin → Pages déco for one landing page (null = generated text). */
export const getLandingText = buildSafe(
  "getLandingText",
  unstable_cache(
    async (key: string) => {
      try {
        return await publicQuery(api.landingTexts.get, { key });
      } catch (err) {
        if (isBuilding()) throw err;
        return null;
      }
    },
    ["landing-text", V],
    { tags: [TAGS.landing], revalidate: 3600 },
  ),
);

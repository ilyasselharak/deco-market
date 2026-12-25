import { v } from "convex/values";
import { CATEGORIES } from "../src/data/categories";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalAction, internalMutation } from "./_generated/server";
import { categorySlugFor } from "./lib/categoryRules";
import { extractDecor } from "./lib/decor";
import { DEMO_LOOKS } from "./lib/demoLooks";
import { buildSearchText } from "./lib/products";
import { slugify } from "./lib/slug";

/**
 * 1. Categories (grouped by room) — safe to run again, never overwrites what was edited in Admin:
 *      npx convex run catalogImport:taxonomy
 * 2. LOCAL demo products only, from Electro Darna's PUBLIC storefront query (read only, no key):
 *      npx convex run catalogImport:demoSeed
 *    Products are marked `demoSeed: true`, keep Electro Darna's photo URLs (hotlinked, fine on a laptop),
 *    and are refused on a deployment whose SITE_URL is not localhost (unless ALLOW_DEMO_SEED=1).
 *    It also creates the demo looks (convex/lib/demoLooks.ts), marked `demoSeed: true` too.
 *    Remove both before going live:  npx convex run catalogImport:removeDemo
 * Real products come from the Electro Darna link instead (convex/electrodarna.ts, Admin → Electro Darna).
 */

const PUBLIC_STOREFRONT = "https://bright-dove-947.convex.cloud/api/query";
const BATCH = 25;

export const taxonomy = internalMutation({
  args: {},
  handler: async (ctx) => {
    const ids = new Map<string, Id<"categories">>();
    let added = 0;
    for (const [position, c] of CATEGORIES.entries()) {
      const existing = await ctx.db.query("categories").withIndex("by_slug", (q) => q.eq("slug", c.slug)).first();
      if (existing) {
        ids.set(c.slug, existing._id);
        continue;
      }
      ids.set(
        c.slug,
        await ctx.db.insert("categories", {
          name: c.fr, nameAr: c.ar, slug: c.slug, icon: c.icon, description: c.introFr, position, isActive: true,
          parentId: c.parent ? ids.get(c.parent) : undefined,
          seo: { metaDescriptionAr: c.introAr, descriptionAr: c.introAr },
          updatedAt: Date.now(),
        }),
      );
      added++;
    }
    return { added, total: CATEGORIES.length };
  },
});

type FeedProduct = {
  _id: string; name: string; nameAr?: string | null; slug: string; price: number; compareAtPrice?: number | null;
  available: boolean; brandName?: string | null; category?: string | null; image?: string | null; imageAlt?: string | null;
  warranty?: string | null; needsChoice?: boolean; multiplePrices?: boolean;
};

const brandLabel = (s: string) => (s === s.toLowerCase() ? s.replace(/(^|\s)\p{L}/gu, (m) => m.toUpperCase()) : s);

export const insertDemo = internalMutation({
  args: { items: v.array(v.any()) },
  handler: async (ctx, { items }) => {
    let added = 0;
    let uncategorized = 0;
    for (const raw of items) {
      const p = raw as FeedProduct;
      const sku = `DEMO-${p._id.slice(-8).toUpperCase()}`;
      if (await ctx.db.query("products").withIndex("by_sku", (q) => q.eq("sku", sku)).first()) continue;
      const catSlug = categorySlugFor(p.name, p.category);
      const category = catSlug ? await ctx.db.query("categories").withIndex("by_slug", (q) => q.eq("slug", catSlug)).first() : null;
      if (!category) uncategorized++;
      let brandId: Id<"brands"> | undefined;
      if (p.brandName?.trim()) {
        const name = brandLabel(p.brandName.trim());
        const slug = slugify(name);
        brandId = (await ctx.db.query("brands").withIndex("by_slug", (q) => q.eq("slug", slug)).first())?._id ?? (await ctx.db.insert("brands", { name, slug, isActive: true, updatedAt: Date.now() }));
      }
      let slug = slugify(p.name).slice(0, 90) || sku.toLowerCase();
      if (await ctx.db.query("products").withIndex("by_slug", (q) => q.eq("slug", slug)).first()) slug = `${slug}-${sku.slice(-4).toLowerCase()}`;
      const price = Math.round(p.price * 100);
      // Finish and built-in from the product's own name only; unknown stays empty.
      const decor = extractDecor({ name: p.name });
      const compare = p.compareAtPrice ? Math.round(p.compareAtPrice * 100) : undefined;
      const fields = {
        name: p.name.trim().slice(0, 160),
        nameAr: p.nameAr?.trim() || undefined,
        slug,
        sku,
        price,
        compareAtPrice: compare && compare > price ? compare : undefined,
        // The public feed only says "available" or not: the number is internal and never shown.
        stock: p.available ? 10 : 0,
        lowStockThreshold: 0,
        status: "ACTIVE" as const,
        isFeatured: false,
        specs: [],
        finishes: decor.finishes.length ? decor.finishes : undefined,
        installation: decor.installation ?? undefined,
        categoryId: category?._id,
        brandId,
        images: p.image ? [{ key: p.image, alt: (p.imageAlt || p.name).slice(0, 160) }] : [],
        salesCount: 0,
        demoSeed: true,
        updatedAt: Date.now(),
      };
      await ctx.db.insert("products", { ...fields, searchText: await buildSearchText(ctx, fields) });
      added++;
    }
    return { added, uncategorized };
  },
});

function demoAllowed() {
  if (process.env.ALLOW_DEMO_SEED === "1") return true;
  const site = process.env.SITE_URL ?? "";
  return !site || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/.test(site);
}

export const demoSeed = internalAction({
  args: {},
  handler: async (ctx): Promise<{ categories: number; fetched: number; skippedVariants: number; added: number; uncategorized: number; looks: number }> => {
    if (!demoAllowed()) throw new Error("Demo seed refused: SITE_URL is not localhost. Real products come from the Electro Darna link.");
    const { added: categories } = await ctx.runMutation(internal.catalogImport.taxonomy, {});
    const res = await fetch(PUBLIC_STOREFRONT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: "storefront:catalog", args: {}, format: "json" }),
    });
    if (!res.ok) throw new Error(`Electro Darna storefront answered ${res.status}`);
    const body = (await res.json()) as { status: string; value?: { products: FeedProduct[] } };
    const all = body.value?.products ?? [];
    // Products with several versions have no single price: left out rather than shown with a wrong one.
    const items = all.filter((p) => !p.needsChoice && !p.multiplePrices && p.price > 0);
    let added = 0;
    let uncategorized = 0;
    for (let i = 0; i < items.length; i += BATCH) {
      const r = await ctx.runMutation(internal.catalogImport.insertDemo, { items: items.slice(i, i + BATCH) });
      added += r.added;
      uncategorized += r.uncategorized;
    }
    const { looks } = await ctx.runMutation(internal.catalogImport.seedLooks, {});
    return { categories, fetched: all.length, skippedVariants: all.length - items.length, added, uncategorized, looks };
  },
});

const plainText = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * Demo looks (LOCAL only): each slot takes an ACTIVE, in-stock demo product of its category,
 * ranked by what its name says (`prefer`, `avoid`, the look's finish). Skips looks that exist.
 */
export const seedLooks = internalMutation({
  // imported: build the looks from real imported products (sourceId) instead of demo ones; the looks are then not demo.
  args: { imported: v.optional(v.boolean()) },
  handler: async (ctx, { imported }) => {
    const categories = new Map((await ctx.db.query("categories").collect()).map((c) => [c.slug, c._id as string]));
    const products = (await ctx.db.query("products").withIndex("by_status", (q) => q.eq("status", "ACTIVE")).collect()).filter((p) => (imported ? !p.demoSeed && !!p.sourceId : p.demoSeed) && p.stock > 0 && p.images.length);
    const used = new Set<string>();
    let looks = 0;
    for (const [position, look] of DEMO_LOOKS.entries()) {
      if (await ctx.db.query("looks").withIndex("by_slug", (q) => q.eq("slug", look.slug)).first()) continue;
      const hotspots: { id: string; productId: Id<"products">; x: number; y: number; w: number }[] = [];
      for (const [i, slot] of look.slots.entries()) {
        const catId = categories.get(slot.category);
        const score = (p: (typeof products)[number]) => {
          const name = plainText(p.name);
          let n = 0;
          if (slot.prefer && new RegExp(slot.prefer).test(name)) n += 4;
          if (slot.avoid && new RegExp(slot.avoid).test(name)) n -= 10;
          if (look.finish && (p.finishes ?? []).includes(look.finish)) n += 3;
          if (used.has(p._id)) n -= 2;
          return n;
        };
        const pick = products
          .filter((p) => p.categoryId === catId && !hotspots.some((h) => h.productId === p._id))
          .sort((a, b) => score(b) - score(a) || a.price - b.price)[0];
        if (!pick) continue;
        used.add(pick._id);
        hotspots.push({ id: `h${i + 1}`, productId: pick._id, x: slot.x, y: slot.y, w: slot.w });
      }
      if (!hotspots.length) continue;
      await ctx.db.insert("looks", {
        slug: look.slug, title: look.title, titleAr: look.titleAr, style: look.style, finish: look.finish,
        intro: look.intro, introAr: look.introAr,
        background: { kind: "illustration", id: look.illustration },
        hotspots, position, isActive: true, demoSeed: !imported, updatedAt: Date.now(),
      });
      looks++;
    }
    return { looks };
  },
});

/** Deletes every demo product (and its stock movements) and every demo look. Run before going live. */
export const removeDemo = internalMutation({
  args: {},
  handler: async (ctx) => {
    let looks = 0;
    for (const l of await ctx.db.query("looks").collect()) {
      if (!l.demoSeed) continue;
      await ctx.db.delete(l._id);
      looks++;
    }
    let removed = 0;
    for (const p of await ctx.db.query("products").collect()) {
      if (!p.demoSeed) continue;
      for (const m of await ctx.db.query("inventoryMovements").withIndex("by_product", (q) => q.eq("productId", p._id)).collect()) await ctx.db.delete(m._id);
      await ctx.db.delete(p._id);
      removed++;
    }
    // A look of the owner that pointed at a demo product keeps its other points.
    for (const l of await ctx.db.query("looks").collect()) {
      const hotspots = [];
      for (const h of l.hotspots) if (await ctx.db.get(h.productId)) hotspots.push(h);
      if (hotspots.length !== l.hotspots.length) await ctx.db.patch(l._id, { hotspots, isActive: hotspots.length ? l.isActive : false, updatedAt: Date.now() });
    }
    return { removed, looks };
  },
});

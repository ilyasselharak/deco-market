import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { requireStaff } from "./lib/auth";
import { cleanFinishes } from "./lib/decor";
import { fail } from "./lib/errors";
import { swapCandidates, validateLook } from "./lib/looks";
import { opt } from "./lib/products";
import { recordSlugRedirect } from "./lib/seo";

// Looks ("ambiances"): public reads (active looks, ACTIVE products only) and the Admin editor.

type Ctx = QueryCtx;

async function catalogMaps(ctx: Ctx) {
  const categories = new Map((await ctx.db.query("categories").collect()).map((c) => [c._id as string, c]));
  const brands = new Map((await ctx.db.query("brands").collect()).map((b) => [b._id as string, b]));
  return { categories, brands };
}

function itemOut(p: Doc<"products">, maps: Awaited<ReturnType<typeof catalogMaps>>) {
  const cat = p.categoryId ? maps.categories.get(p.categoryId) : undefined;
  const img = p.images[0];
  return {
    id: p._id as string,
    slug: p.slug,
    name: p.name,
    nameAr: p.nameAr ?? null,
    price: p.price,
    compareAtPrice: p.compareAtPrice ?? null,
    inStock: p.stock > 0,
    maxQuantity: Math.max(0, Math.min(p.stock, 10)),
    image: img ? { key: img.key, alt: img.alt ?? null, altAr: img.altAr ?? null } : null,
    category: cat?.slug ?? null,
    categoryName: cat?.name ?? null,
    categoryNameAr: cat?.nameAr ?? null,
    brand: p.brandId ? (maps.brands.get(p.brandId)?.name ?? null) : null,
    finishes: cleanFinishes(p.finishes),
    installation: p.installation ?? null,
  };
}
export type LookItem = ReturnType<typeof itemOut>;

function lookMeta(l: Doc<"looks">) {
  return {
    id: l._id as string,
    slug: l.slug,
    title: l.title,
    titleAr: l.titleAr ?? null,
    style: l.style,
    finish: l.finish ?? null,
    intro: l.intro ?? null,
    introAr: l.introAr ?? null,
    metaTitle: l.metaTitle ?? null,
    metaTitleAr: l.metaTitleAr ?? null,
    metaDescription: l.metaDescription ?? null,
    metaDescriptionAr: l.metaDescriptionAr ?? null,
    background: l.background,
    updatedAt: l.updatedAt,
  };
}

/** A look with its hotspots resolved to products (inactive products are left out) and swap options. */
async function resolveLook(ctx: Ctx, l: Doc<"looks">, maps: Awaited<ReturnType<typeof catalogMaps>>, pool: LookItem[]) {
  const hotspots = [];
  for (const h of l.hotspots) {
    const p = await ctx.db.get(h.productId);
    if (!p || p.status !== "ACTIVE") continue;
    const item = itemOut(p, maps);
    hotspots.push({ id: h.id, x: h.x, y: h.y, w: h.w ?? 0, item, alternatives: swapCandidates(item, pool, l.finish ?? null, 6) });
  }
  return { ...lookMeta(l), hotspots };
}

async function swapPool(ctx: Ctx, maps: Awaited<ReturnType<typeof catalogMaps>>) {
  const active = await ctx.db.query("products").withIndex("by_status", (q) => q.eq("status", "ACTIVE")).collect();
  return active.filter((p) => p.stock > 0 && p.price > 0).map((p) => itemOut(p, maps));
}

const activeLooks = async (ctx: Ctx) => (await ctx.db.query("looks").collect()).filter((l) => l.isActive).sort((a, b) => a.position - b.position || a._creationTime - b._creationTime);

export const list = query({
  args: {},
  handler: async (ctx) => {
    const maps = await catalogMaps(ctx);
    const pool = await swapPool(ctx, maps);
    const out = [];
    for (const l of await activeLooks(ctx)) {
      const r = await resolveLook(ctx, l, maps, pool);
      if (r.hotspots.length) out.push(r);
    }
    return out;
  },
});

export const bySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const l = await ctx.db.query("looks").withIndex("by_slug", (q) => q.eq("slug", slug)).first();
    if (!l || !l.isActive) return null;
    const maps = await catalogMaps(ctx);
    return resolveLook(ctx, l, maps, await swapPool(ctx, maps));
  },
});

/** Looks a product appears in ("Dans ces ambiances" on the product page). */
export const forProduct = query({
  args: { productId: v.string() },
  handler: async (ctx, { productId }) =>
    (await activeLooks(ctx))
      .filter((l) => l.hotspots.some((h) => h.productId === productId))
      .map((l) => ({ ...lookMeta(l), count: l.hotspots.length })),
});

/** Slugs for the sitemap. */
export const sitemap = query({
  args: {},
  handler: async (ctx) => (await activeLooks(ctx)).map((l) => ({ slug: l.slug, updatedAt: l.updatedAt })),
});

// ─── Admin ───────────────────────────────────────────────────────────────────────────

export const adminList = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    return (await ctx.db.query("looks").collect())
      .sort((a, b) => a.position - b.position)
      .map((l) => ({ ...lookMeta(l), isActive: l.isActive, position: l.position, count: l.hotspots.length, demoSeed: l.demoSeed ?? false }));
  },
});

export const adminGet = query({
  args: { id: v.string() },
  handler: async (ctx, { id }) => {
    await requireStaff(ctx);
    const nid = ctx.db.normalizeId("looks", id);
    const l = nid ? await ctx.db.get(nid) : null;
    if (!l) return null;
    return { ...lookMeta(l), isActive: l.isActive, position: l.position, hotspots: l.hotspots.map((h) => ({ id: h.id, productId: h.productId as string, x: h.x, y: h.y, w: h.w ?? 0 })) };
  },
});

/** Every product that can be placed in a look (ACTIVE and DRAFT), with what the picker shows. */
export const productOptions = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const maps = await catalogMaps(ctx);
    return (await ctx.db.query("products").collect())
      .filter((p) => p.status !== "ARCHIVED")
      .sort((a, b) => a.name.localeCompare(b.name, "fr"))
      .map((p) => ({ ...itemOut(p, maps), sku: p.sku, status: p.status }));
  },
});

const hotspotInput = v.object({ id: v.string(), productId: v.string(), x: v.number(), y: v.number(), w: v.optional(v.number()) });
const text = (s: string | undefined | null, max: number) => {
  const t = opt(s?.trim());
  if (t && t.length > max) fail(`Texte trop long (${max} caractères au plus).`);
  return t;
};

export const save = mutation({
  args: {
    id: v.union(v.string(), v.null()),
    data: v.object({
      slug: v.string(),
      title: v.string(),
      titleAr: v.optional(v.string()),
      style: v.string(),
      finish: v.optional(v.union(v.string(), v.null())),
      intro: v.optional(v.string()),
      introAr: v.optional(v.string()),
      metaTitle: v.optional(v.string()),
      metaTitleAr: v.optional(v.string()),
      metaDescription: v.optional(v.string()),
      metaDescriptionAr: v.optional(v.string()),
      background: v.union(v.object({ kind: v.literal("illustration"), id: v.string() }), v.object({ kind: v.literal("image"), key: v.string(), alt: v.optional(v.string()) })),
      hotspots: v.array(hotspotInput),
      position: v.number(),
      isActive: v.boolean(),
    }),
  },
  handler: async (ctx, { id, data }) => {
    await requireStaff(ctx);
    const errors = validateLook({ ...data, finish: data.finish ?? null });
    if (errors.length) fail(errors[0]);
    const lid = id ? ctx.db.normalizeId("looks", id) : null;
    if (id && !lid) fail("Ambiance introuvable.");
    const same = await ctx.db.query("looks").withIndex("by_slug", (q) => q.eq("slug", data.slug)).first();
    if (same && same._id !== lid) fail("Cette adresse (slug) est déjà prise par une autre ambiance.");
    const hotspots = [];
    for (const h of data.hotspots) {
      const pid = ctx.db.normalizeId("products", h.productId);
      if (!pid || !(await ctx.db.get(pid))) fail("Un produit de l'ambiance n'existe plus.");
      hotspots.push({ id: h.id.slice(0, 40), productId: pid as Id<"products">, x: Math.round(h.x * 10) / 10, y: Math.round(h.y * 10) / 10, w: h.w ? Math.round(h.w * 10) / 10 : undefined });
    }
    const fields = {
      slug: data.slug,
      title: data.title.trim(),
      titleAr: text(data.titleAr, 80),
      style: data.style,
      finish: opt(data.finish ?? undefined),
      intro: text(data.intro, 1200),
      introAr: text(data.introAr, 1200),
      metaTitle: text(data.metaTitle, 80),
      metaTitleAr: text(data.metaTitleAr, 80),
      metaDescription: text(data.metaDescription, 180),
      metaDescriptionAr: text(data.metaDescriptionAr, 180),
      background: data.background.kind === "image" ? { kind: "image" as const, key: data.background.key.trim(), alt: text(data.background.alt, 160) } : data.background,
      hotspots,
      position: Math.max(0, Math.round(data.position)),
      isActive: data.isActive,
      updatedAt: Date.now(),
    };
    if (!lid) return { id: (await ctx.db.insert("looks", fields)) as string, slug: fields.slug, oldSlug: null as string | null };
    const existing = (await ctx.db.get(lid))!;
    await ctx.db.patch(lid, fields);
    await recordSlugRedirect(ctx, "/ambiance", existing.slug, fields.slug);
    return { id: lid as string, slug: fields.slug, oldSlug: existing.slug };
  },
});

export const remove = mutation({
  args: { id: v.string() },
  handler: async (ctx, { id }) => {
    await requireStaff(ctx);
    const lid = ctx.db.normalizeId("looks", id);
    const l = lid ? await ctx.db.get(lid) : null;
    if (!l) fail("Ambiance introuvable.");
    await ctx.db.delete(l._id);
    return { imageKey: l.background.kind === "image" ? l.background.key : null };
  },
});

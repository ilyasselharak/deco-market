import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";
import { parseLandingSlug } from "./lib/decor";
import { fail } from "./lib/errors";
import { opt } from "./lib/products";

// Texts of the decor landing pages /deco/<key> (Admin → Pages déco). Empty fields = generated text.

type Row = { _id: string; key: string; title?: string; titleAr?: string; metaDescription?: string; metaDescriptionAr?: string; h1?: string; h1Ar?: string; intro?: string; introAr?: string; updatedAt: number };
const out = (d: Row) => ({
  id: d._id as string,
  key: d.key,
  title: d.title ?? null,
  titleAr: d.titleAr ?? null,
  metaDescription: d.metaDescription ?? null,
  metaDescriptionAr: d.metaDescriptionAr ?? null,
  h1: d.h1 ?? null,
  h1Ar: d.h1Ar ?? null,
  intro: d.intro ?? null,
  introAr: d.introAr ?? null,
  updatedAt: d.updatedAt,
});

export const get = query({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const d = await ctx.db.query("landingTexts").withIndex("by_key", (q) => q.eq("key", key)).first();
    return d ? out(d) : null;
  },
});

export const adminList = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return (await ctx.db.query("landingTexts").collect()).map(out);
  },
});

const LIMITS = { title: 80, metaDescription: 180, h1: 120, intro: 1200 } as const;

export const upsert = mutation({
  args: {
    key: v.string(),
    title: v.optional(v.string()),
    titleAr: v.optional(v.string()),
    metaDescription: v.optional(v.string()),
    metaDescriptionAr: v.optional(v.string()),
    h1: v.optional(v.string()),
    h1Ar: v.optional(v.string()),
    intro: v.optional(v.string()),
    introAr: v.optional(v.string()),
  },
  handler: async (ctx, a) => {
    await requireAdmin(ctx);
    if (!parseLandingSlug(a.key)) fail("Page inconnue.");
    for (const [k, max] of Object.entries(LIMITS)) {
      for (const key of [k, `${k}Ar`] as const) {
        const val = (a as Record<string, unknown>)[key];
        if (typeof val === "string" && val.length > max) fail(`Texte trop long (${key}, ${max} caractères au plus).`);
      }
    }
    const fields = {
      title: opt(a.title?.trim()), titleAr: opt(a.titleAr?.trim()),
      metaDescription: opt(a.metaDescription?.trim()), metaDescriptionAr: opt(a.metaDescriptionAr?.trim()),
      h1: opt(a.h1?.trim()), h1Ar: opt(a.h1Ar?.trim()),
      intro: opt(a.intro?.trim()), introAr: opt(a.introAr?.trim()),
      updatedAt: Date.now(),
    };
    const existing = await ctx.db.query("landingTexts").withIndex("by_key", (q) => q.eq("key", a.key)).first();
    if (existing) await ctx.db.patch(existing._id, fields);
    else await ctx.db.insert("landingTexts", { key: a.key, ...fields });
  },
});

export const remove = mutation({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.query("landingTexts").withIndex("by_key", (q) => q.eq("key", key)).first();
    if (existing) await ctx.db.delete(existing._id);
  },
});

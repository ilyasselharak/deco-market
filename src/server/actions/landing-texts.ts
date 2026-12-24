"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { api } from "@convex/_generated/api";
import { parseLandingSlug } from "@convex/lib/decor";
import { fetchAuthMutation } from "@/lib/convex";
import { assertAdmin } from "@/lib/session";
import { invalidate, TAGS } from "@/server/cache";
import { pingIndexNow } from "@/server/indexnow";
import { ok, toActionError, type ActionResult } from "./result";

const text = (max: number) => z.string().trim().max(max).optional();
const keySchema = z.string().refine((k) => parseLandingSlug(k) !== null, "Page inconnue");
const schema = z.object({
  key: keySchema,
  title: text(80),
  titleAr: text(80),
  metaDescription: text(180),
  metaDescriptionAr: text(180),
  h1: text(120),
  h1Ar: text(120),
  intro: text(1200),
  introAr: text(1200),
});

/** Admin → Pages déco: texts of one decor landing page. Empty fields fall back to the generated text. */
export async function saveLandingText(input: z.input<typeof schema>): Promise<ActionResult> {
  try {
    await assertAdmin();
    const data = schema.parse(input);
    await fetchAuthMutation(api.landingTexts.upsert, data);
    invalidate(TAGS.landing);
    revalidatePath("/admin/pages-deco");
    pingIndexNow([`/deco/${data.key}`]);
    return ok(undefined);
  } catch (err) {
    return toActionError(err, "saveLandingText");
  }
}

export async function resetLandingText(key: string): Promise<ActionResult> {
  try {
    await assertAdmin();
    await fetchAuthMutation(api.landingTexts.remove, { key: keySchema.parse(key) });
    invalidate(TAGS.landing);
    revalidatePath("/admin/pages-deco");
    return ok(undefined);
  } catch (err) {
    return toActionError(err, "resetLandingText");
  }
}

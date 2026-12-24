"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { api } from "@convex/_generated/api";
import { deleteImages } from "@convex/lib/cloudinary";
import { FINISHES, STYLES } from "@convex/lib/decor";
import { ILLUSTRATIONS, MAX_HOTSPOTS, validateLook } from "@convex/lib/looks";
import { fetchAuthMutation } from "@/lib/convex";
import { assertStaff } from "@/lib/session";
import { invalidate, TAGS } from "@/server/cache";
import { pingIndexNow } from "@/server/indexnow";
import { ok, toActionError, UserFacingError, type ActionResult } from "./result";

const IMAGE_PREFIX = "deco-casa/looks/";
const text = (max: number) => z.string().trim().max(max).optional();

const lookSchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lettres minuscules, chiffres et tirets"),
  title: z.string().trim().min(2, "Titre requis").max(80),
  titleAr: text(80),
  style: z.enum(STYLES),
  finish: z.enum(FINISHES).nullable().optional(),
  intro: text(1200),
  introAr: text(1200),
  metaTitle: text(80),
  metaTitleAr: text(80),
  metaDescription: text(180),
  metaDescriptionAr: text(180),
  background: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("illustration"), id: z.enum(ILLUSTRATIONS) }),
    z.object({ kind: z.literal("image"), key: z.string().trim().min(1), alt: text(160) }),
  ]),
  hotspots: z.array(z.object({ id: z.string().min(1).max(40), productId: z.string().min(1), x: z.number().min(0).max(100), y: z.number().min(0).max(100), w: z.number().min(0).max(60).optional() })).max(MAX_HOTSPOTS),
  position: z.number().int().min(0).max(9999),
  isActive: z.boolean(),
});
export type LookFormValues = z.input<typeof lookSchema>;

/** Admin → Ambiances: create or update a look. */
export async function saveLook(id: string | null, input: LookFormValues): Promise<ActionResult<{ id: string; slug: string }>> {
  try {
    await assertStaff();
    const data = lookSchema.parse(input);
    const problems = validateLook(data);
    if (problems.length) throw new UserFacingError(problems[0]);
    if (data.background.kind === "image" && !data.background.key.startsWith(IMAGE_PREFIX)) throw new UserFacingError("Photo invalide.");
    const res = await fetchAuthMutation(api.looks.save, { id, data: { ...data, finish: data.finish ?? null } });
    invalidate(TAGS.catalog);
    revalidatePath("/admin/ambiances");
    if (data.isActive) pingIndexNow([`/ambiance/${res.slug}`]);
    return ok({ id: res.id, slug: res.slug });
  } catch (err) {
    return toActionError(err, "saveLook");
  }
}

export async function deleteLook(id: string): Promise<ActionResult> {
  try {
    await assertStaff();
    const { imageKey } = await fetchAuthMutation(api.looks.remove, { id });
    if (imageKey && imageKey.startsWith(IMAGE_PREFIX)) await deleteImages([imageKey]);
    invalidate(TAGS.catalog);
    revalidatePath("/admin/ambiances");
    return ok(undefined);
  } catch (err) {
    return toActionError(err, "deleteLook");
  }
}

import { notFound } from "next/navigation";
import { api } from "@convex/_generated/api";
import { PageHeader } from "@/components/admin/page-header";
import { cleanFinishes, isFinish, isStyle } from "@convex/lib/decor";
import { ILLUSTRATIONS, type Illustration } from "@convex/lib/looks";
import { fetchAuthQuery } from "@/lib/convex";
import { requireStaffPage } from "@/lib/session";
import { LookEditor } from "../look-editor";

export const metadata = { title: "Modifier l'ambiance" };

export default async function EditLookPage({ params }: PageProps<"/[lang]/admin/ambiances/[id]">) {
  await requireStaffPage();
  const { id } = await params;
  const [look, products] = await Promise.all([fetchAuthQuery(api.looks.adminGet, { id }), fetchAuthQuery(api.looks.productOptions, {})]);
  if (!look) notFound();
  const bg = look.background;
  return (
    <>
      <PageHeader title={look.title} description={`/ambiance/${look.slug}`} />
      <LookEditor
        key={String(look.updatedAt)}
        lookId={look.id}
        products={products.map((p) => ({ ...p, finishes: cleanFinishes(p.finishes) }))}
        initial={{
          slug: look.slug,
          title: look.title,
          titleAr: look.titleAr ?? "",
          style: isStyle(look.style) ? look.style : "moderne",
          finish: isFinish(look.finish) ? look.finish : null,
          intro: look.intro ?? "",
          introAr: look.introAr ?? "",
          metaTitle: look.metaTitle ?? "",
          metaTitleAr: look.metaTitleAr ?? "",
          metaDescription: look.metaDescription ?? "",
          metaDescriptionAr: look.metaDescriptionAr ?? "",
          background: bg.kind === "illustration" ? { kind: "illustration", id: (ILLUSTRATIONS as readonly string[]).includes(bg.id) ? (bg.id as Illustration) : "cuisine-moderne" } : { kind: "image", key: bg.key, alt: bg.alt ?? "" },
          hotspots: look.hotspots,
          position: look.position,
          isActive: look.isActive,
        }}
      />
    </>
  );
}

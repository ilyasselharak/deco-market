import { api } from "@convex/_generated/api";
import { PageHeader } from "@/components/admin/page-header";
import { fetchAuthQuery } from "@/lib/convex";
import { requireStaffPage } from "@/lib/session";
import { LookEditor } from "../look-editor";

export const metadata = { title: "Nouvelle ambiance" };

export default async function NewLookPage() {
  await requireStaffPage();
  const products = await fetchAuthQuery(api.looks.productOptions, {});
  return (
    <>
      <PageHeader title="Nouvelle ambiance" />
      <LookEditor
        lookId={null}
        products={products}
        initial={{ slug: "", title: "", titleAr: "", style: "moderne", finish: null, intro: "", introAr: "", metaTitle: "", metaTitleAr: "", metaDescription: "", metaDescriptionAr: "", background: { kind: "illustration", id: "cuisine-moderne" }, hotspots: [], position: 0, isActive: false }}
      />
    </>
  );
}

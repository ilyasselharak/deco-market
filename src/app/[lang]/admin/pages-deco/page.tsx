import { redirect } from "next/navigation";
import { api } from "@convex/_generated/api";
import { PageHeader } from "@/components/admin/page-header";
import { fetchAuthQuery, publicQuery } from "@/lib/convex";
import { isAdmin, requireStaffPage } from "@/lib/session";
import { LandingTextsManager } from "./landing-texts-manager";

export const metadata = { title: "Pages déco" };

export default async function LandingTextsAdmin() {
  const user = await requireStaffPage();
  if (!isAdmin(user)) redirect("/admin");
  const [texts, landings, nav] = await Promise.all([fetchAuthQuery(api.landingTexts.adminList, {}), publicQuery(api.catalog.decorLandings, {}), publicQuery(api.catalog.navCategories, {})]);
  const names: Record<string, { fr: string; ar: string }> = {};
  for (const c of nav) {
    names[c.slug] = { fr: c.name, ar: c.nameAr || c.name };
    for (const ch of c.children) names[ch.slug] = { fr: ch.name, ar: ch.nameAr || ch.name };
  }
  return (
    <>
      <PageHeader
        title="Pages déco"
        description="Textes des pages /deco/<catégorie>-<finition> (ex. /deco/cuisine-inox). Un champ vide garde le texte généré, affiché en gris. Une page est indexée par Google à partir de 2 produits."
      />
      <LandingTextsManager texts={texts} landings={landings} names={names} />
    </>
  );
}

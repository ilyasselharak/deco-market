import Link from "next/link";
import { Plus } from "lucide-react";
import { api } from "@convex/_generated/api";
import { PageHeader } from "@/components/admin/page-header";
import { RoomIllustration } from "@/components/looks/rooms";
import { StoreImage } from "@/components/shared/store-image";
import { Button } from "@/components/ui/button";
import { fr } from "@/i18n/dictionaries/fr";
import { fetchAuthQuery } from "@/lib/convex";
import { requireStaffPage } from "@/lib/session";

export const metadata = { title: "Ambiances / Looks" };

export default async function LooksAdmin() {
  await requireStaffPage();
  const looks = await fetchAuthQuery(api.looks.adminList, {});
  return (
    <>
      <PageHeader
        title="Ambiances / Looks"
        description="Des pièces avec des points sur les appareils. Chaque point ouvre la fiche du produit ; « Ajouter tout le look » met toute la pièce au panier."
        actions={<Button asChild><Link href="/admin/ambiances/new"><Plus /> Nouvelle ambiance</Link></Button>}
      />
      {looks.length === 0 ? <p className="text-muted-foreground">Aucune ambiance pour le moment.</p> : null}
      <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {looks.map((l) => (
          <li key={l.id}>
            <Link href={`/admin/ambiances/${l.id}`} className="group block overflow-hidden rounded-lg border bg-card hover:border-primary">
              <div className="relative aspect-[4/3] bg-muted">
                {l.background.kind === "illustration" ? <RoomIllustration id={l.background.id} className="absolute inset-0 size-full" /> : <StoreImage imageKey={l.background.key} alt="" fill sizes="400px" className="object-cover" />}
              </div>
              <div className="p-3">
                <p className="font-semibold group-hover:underline">{l.title}</p>
                <p className="text-sm text-muted-foreground">
                  {fr.decor.styles[l.style as keyof typeof fr.decor.styles] ?? l.style} · {l.count} point(s) · {l.isActive ? "visible" : "masquée"}{l.demoSeed ? " · démo" : ""}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

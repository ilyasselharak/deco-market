import { StoreImage } from "@/components/shared/store-image";
import { RoomIllustration } from "@/components/looks/rooms";
import { Link } from "@/i18n/client";
import { localName, type Locale } from "@/i18n/config";
import { plural } from "@/i18n/fmt";
import type { Dictionary } from "@/i18n/dictionaries/fr";
import { cn } from "@/lib/utils";

type LookLike = { slug: string; title: string; titleAr: string | null; style: string; background: { kind: "illustration"; id: string } | { kind: "image"; key: string; alt?: string } };

/** A look as a thumbnail in an arch (the shape of a Moroccan door), with its title and style. */
export function LookCard({ look, count, t, locale, className, headingLevel = "h3" }: { look: LookLike; count: number; t: Dictionary; locale: Locale; className?: string; headingLevel?: "h2" | "h3" }) {
  const H = headingLevel;
  const title = localName(locale, { name: look.title, nameAr: look.titleAr });
  return (
    <Link href={`/ambiance/${look.slug}`} className={cn("group block", className)}>
      <div className="arch relative aspect-[3/4] bg-pale ring-1 ring-ink/10">
        {look.background.kind === "illustration" ? (
          <RoomIllustration id={look.background.id} className="absolute inset-0 size-full transition-transform duration-500 group-hover:scale-[1.03]" />
        ) : (
          <StoreImage imageKey={look.background.key} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
        )}
      </div>
      <H className="mt-3 text-[1.1rem] font-semibold leading-6 group-hover:underline decoration-2 underline-offset-4">{title}</H>
      <p className="text-sm text-muted-foreground">
        {t.decor.styles[look.style as keyof Dictionary["decor"]["styles"]] ?? look.style}, {plural(locale, count, t.looks.itemCount)}
      </p>
    </Link>
  );
}

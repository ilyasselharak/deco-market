"use client";

import { useState } from "react";
import { RoomScene } from "@/components/looks/room-scene";
import { Link, useI18n } from "@/i18n/client";
import { localName } from "@/i18n/config";
import { cn } from "@/lib/utils";
import type { Look } from "@/server/queries/looks";

/** Home hero: the rooms as a row of choices, and the chosen room with its appliances. */
export function LookSwitcher({ looks, children }: { looks: Look[]; children?: React.ReactNode }) {
  const { t, locale } = useI18n();
  const [index, setIndex] = useState(0);
  const look = looks[index];
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,21rem)] lg:gap-12">
      <div className="order-2 min-w-0 lg:order-1">
        <RoomScene key={look.id} look={look} mode="preview" priority={index === 0} />
        <Link href={`/ambiance/${look.slug}`} className="mt-4 inline-flex min-h-11 items-center text-[15px] font-semibold text-brand-strong underline decoration-2 underline-offset-4">
          {t.looks.seeLook} : {localName(locale, { name: look.title, nameAr: look.titleAr })}
        </Link>
      </div>
      <div className="order-1 min-w-0 lg:order-2 lg:sticky lg:top-28">
        {children}
        <div role="group" aria-label={t.home.looksTitle} className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
          {looks.map((l, i) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
              className={cn(
                "inline-flex min-h-11 shrink-0 items-center justify-between gap-3 rounded-full border-2 px-4 text-[15px] font-semibold transition-colors lg:rounded-md lg:py-3 lg:text-start",
                i === index ? "border-ink bg-ink text-ink-foreground" : "border-ink/15 bg-white hover:border-ink",
              )}
            >
              <span>{localName(locale, { name: l.title, nameAr: l.titleAr })}</span>
              <span className={cn("hidden text-sm font-normal lg:inline", i === index ? "text-ink-foreground/75" : "text-muted-foreground")}>{t.decor.styles[l.style as keyof typeof t.decor.styles] ?? l.style}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

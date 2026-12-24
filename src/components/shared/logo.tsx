"use client";

import { Link, useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** The mark: a Moroccan arch (khoukha) in zellige green, with the brass dot that marks an appliance in a room. Same drawing as /icon.svg. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn("size-9 shrink-0", className)}>
      <path d="M12 58V30a20 20 0 0 1 40 0v28z" fill="var(--brand)" />
      <path d="M20 58V31a12 12 0 0 1 24 0v27" fill="none" stroke="var(--lilas)" strokeWidth="3" />
      <circle cx="32" cy="40" r="6.5" fill="var(--fluo)" stroke="#fff" strokeWidth="2.5" />
    </svg>
  );
}

export function Logo({ className, href = "/", compact }: { className?: string; href?: string; compact?: boolean }) {
  const { t } = useI18n();
  return (
    <Link href={href} className={cn("flex items-center gap-2", className)} aria-label={t.brand.homeLabel}>
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span dir="ltr" className={cn("display whitespace-nowrap text-[24px] leading-none text-brand-strong", compact && "max-[380px]:text-[21px]")}>Deco Casa</span>
        {compact ? null : <span dir="ltr" className="mt-1 text-[11px] font-medium text-muted-foreground">by DECOR STYLE</span>}
      </span>
    </Link>
  );
}

"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftRight, Check, ChevronLeft, ChevronRight, ShoppingBag, Undo2, X } from "lucide-react";
import { StoreImage } from "@/components/shared/store-image";
import { RoomIllustration } from "@/components/looks/rooms";
import { useCart } from "@/hooks/use-cart";
import { Link, useI18n } from "@/i18n/client";
import { localName } from "@/i18n/config";
import { fmt, plural } from "@/i18n/fmt";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";
import { spreadHotspots, SCENE_ASPECT } from "@convex/lib/looks";
import type { Look, LookItem } from "@/server/queries/looks";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Width of the scene in px, measured in the browser (null until measured: stored positions are used). */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState<number | null>(null);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    setWidth(Math.round(el.getBoundingClientRect().width));
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

type Props = {
  look: Look;
  /** "full" (look page): items list with swap. "preview" (home): scene, list and add-all, no swap. */
  mode?: "full" | "preview";
  headingLevel?: "h2" | "h3";
  className?: string;
  /** Show the look's title above the scene. */
  showTitle?: boolean;
  priority?: boolean;
};

/**
 * A room with its appliances. Each appliance has a brass dot (a real <button>, 44 px, labelled with
 * its name and price) that opens a card with the price, "add to cart" and a link to the product.
 * Dots are pushed apart so they never cover each other, even on a 390 px phone. Under the scene,
 * the same appliances as a plain list (works without the picture), with swap and "add the whole look".
 */
export function RoomScene({ look, mode = "full", headingLevel = "h2", className, showTitle = false, priority = false }: Props) {
  const { t, locale } = useI18n();
  const uid = useId();
  const [sceneRef, width] = useWidth<HTMLDivElement>();
  const [open, setOpen] = useState<string | null>(null);
  const [swaps, setSwaps] = useState<Record<string, LookItem>>({});
  const [flash, setFlash] = useState<string | null>(null);
  const [lookAdded, setLookAdded] = useState(false);
  const [addedId, setAddedId] = useState<string | null>(null);
  const dotRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const cardRef = useRef<HTMLDivElement>(null);
  const add = useCart((s) => s.add);
  const addAll = useCart((s) => s.addAll);

  const price = (c: number) => formatPrice(c, locale);
  const title = localName(locale, { name: look.title, nameAr: look.titleAr });
  const H = headingLevel;
  const items = look.hotspots.map((h) => ({ ...h, current: swaps[h.id] ?? h.item }));
  const available = items.filter((h) => h.current.inStock);
  const total = available.reduce((n, h) => n + h.current.price, 0);
  const mobile = width !== null && width < 640;
  // Dots spread apart for the measured width (44 px targets + a little air).
  const dots = useMemo(() => (width ? spreadHotspots(look.hotspots, width, 48) : look.hotspots.map((h) => ({ x: h.x, y: h.y }))), [look.hotspots, width]);
  const openIndex = items.findIndex((h) => h.id === open);
  const openItem = openIndex >= 0 ? items[openIndex] : null;

  const close = (focusDot = true) => {
    const id = open;
    setOpen(null);
    if (focusDot && id) dotRefs.current[id]?.focus();
  };
  const step = (dir: 1 | -1) => setOpen(items[(openIndex + dir + items.length) % items.length].id);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (cardRef.current?.contains(target) || Object.values(dotRefs.current).some((d) => d?.contains(target))) return;
      setOpen(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const line = (it: LookItem) => ({ productId: it.id, slug: it.slug, name: localName(locale, it), price: it.price, imageKey: it.image?.key ?? null, maxQuantity: it.maxQuantity });
  const addOne = (it: LookItem) => {
    add(line(it));
    setAddedId(it.id);
    setTimeout(() => setAddedId(null), 1500);
  };
  const addLook = () => {
    addAll(available.map((h) => line(h.current)));
    setLookAdded(true);
    setTimeout(() => setLookAdded(false), 2000);
  };
  const choose = (hotspotId: string, it: LookItem | null) => {
    setSwaps((s) => {
      const next = { ...s };
      if (it) next[hotspotId] = it;
      else delete next[hotspotId];
      return next;
    });
    setFlash(hotspotId);
    setTimeout(() => setFlash(null), 800);
  };

  // Desktop card beside its dot (never on top of it); on phones it sits under the scene.
  const cardStyle = (() => {
    if (!openItem || mobile) return undefined;
    const d = dots[openIndex];
    const right = d.x > 55;
    return {
      top: `clamp(12px, calc(${d.y}% - 110px), calc(100% - 252px))`,
      ...(right ? { insetInlineStart: `calc(${d.x}% - 320px - 30px)` } : { insetInlineStart: `calc(${d.x}% + 30px)` }),
    } as React.CSSProperties;
  })();
  // Physical left/right is used for dots and cut-outs: a room does not mirror in Arabic.
  const card = openItem ? (
    <div
      ref={cardRef}
      id={`${uid}-card`}
      role="dialog"
      aria-modal="false"
      aria-label={localName(locale, openItem.current)}
      className={cn(
        "z-20 w-full bg-white text-foreground shadow-lift ring-1 ring-ink/10",
        mobile ? "relative mt-3 rounded-md p-4" : "absolute w-[320px] rounded-md p-4",
      )}
      style={cardStyle}
    >
      <div className="flex gap-3">
        <div className="relative size-20 shrink-0 overflow-hidden rounded bg-pale">
          <StoreImage imageKey={openItem.current.image?.key} alt={(locale === "ar" && openItem.current.image?.altAr) || openItem.current.image?.alt || localName(locale, openItem.current)} fill sizes="80px" className="object-contain p-1" />
        </div>
        <div className="min-w-0 flex-1">
          {openItem.current.categoryName ? <p className="text-[13px] text-muted-foreground">{localName(locale, { name: openItem.current.categoryName, nameAr: openItem.current.categoryNameAr })}</p> : null}
          <p className="line-clamp-3 text-[15px] font-semibold leading-5">{localName(locale, openItem.current)}</p>
          <p className="price mt-1 text-lg font-semibold">{price(openItem.current.price)}</p>
        </div>
        <button type="button" onClick={() => close()} className="-me-2 -mt-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-pale" aria-label={t.looks.close}>
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          disabled={!openItem.current.inStock}
          onClick={() => addOne(openItem.current)}
          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-4 text-[15px] font-semibold text-primary-foreground hover:bg-brand-strong disabled:bg-muted disabled:text-muted-foreground"
        >
          {addedId === openItem.current.id ? <Check className="size-4.5" aria-hidden /> : <ShoppingBag className="size-4.5" aria-hidden />}
          {!openItem.current.inStock ? t.looks.unavailable : addedId === openItem.current.id ? t.product.added : t.product.addToCart}
        </button>
        <Link href={`/produit/${openItem.current.slug}`} className="inline-flex h-11 items-center rounded-full px-3 text-[15px] font-semibold text-brand-strong underline decoration-2 underline-offset-4">
          {t.looks.seeProduct}
        </Link>
      </div>
      {items.length > 1 ? (
        <div className="mt-2 flex justify-between border-t pt-2">
          <button type="button" onClick={() => step(-1)} className="grid size-11 place-items-center rounded-full hover:bg-pale" aria-label={t.looks.prevItem}><ChevronLeft className="size-5 rtl:rotate-180" aria-hidden /></button>
          <span className="price self-center text-sm text-muted-foreground" dir="ltr">{openIndex + 1} / {items.length}</span>
          <button type="button" onClick={() => step(1)} className="grid size-11 place-items-center rounded-full hover:bg-pale" aria-label={t.looks.nextItem}><ChevronRight className="size-5 rtl:rotate-180" aria-hidden /></button>
        </div>
      ) : null}
    </div>
  ) : null;

  return (
    <section className={cn("min-w-0", className)} aria-label={showTitle ? undefined : title} aria-labelledby={showTitle ? `${uid}-title` : undefined}>
      {showTitle ? (
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <H id={`${uid}-title`} className="display text-[1.7rem] sm:text-[2.2rem]">
            <Link href={`/ambiance/${look.slug}`} className="hover:underline decoration-2 underline-offset-4">{title}</Link>
          </H>
          <span className="text-[15px] text-muted-foreground">{fmt(t.looks.style, { style: t.decor.styles[look.style as keyof typeof t.decor.styles] ?? look.style })}</span>
        </div>
      ) : null}

      <div className="relative">
        <div
          ref={sceneRef}
          dir="ltr"
          className="relative w-full overflow-hidden rounded-md bg-pale"
          style={{ aspectRatio: String(SCENE_ASPECT) }}
          role="group"
          aria-label={plural(locale, items.length, t.looks.sceneLabel, { title })}
        >
          {look.background.kind === "illustration" ? (
            <RoomIllustration id={look.background.id} className="absolute inset-0 size-full" />
          ) : (
            <StoreImage imageKey={look.background.key} alt={look.background.alt ?? ""} fill priority={priority} sizes="(min-width: 1024px) 66vw, 100vw" className="object-cover" />
          )}
          {/* Product photos placed in the room (multiply blend removes their white background). */}
          {items.map((h) =>
            h.w > 0 && h.current.image ? (
              <div
                key={`img-${h.id}`}
                className={cn("pointer-events-none absolute aspect-square transition-opacity", flash === h.id && "animate-in fade-in duration-500")}
                style={{ left: `${h.x - h.w / 2}%`, top: `${h.y - (h.w * SCENE_ASPECT) / 2}%`, width: `${h.w}%` }}
                aria-hidden
              >
                <StoreImage imageKey={h.current.image.key} alt="" fill sizes={`${Math.round(h.w * 12)}px`} cutout className="object-contain" priority={priority} />
              </div>
            ) : null,
          )}
          {items.map((h, i) => (
            <button
              key={h.id}
              ref={(el) => {
                dotRefs.current[h.id] = el;
              }}
              type="button"
              className={cn("hotspot z-10", i === 0 && !open && "hotspot-ring")}
              style={{ left: `${dots[i].x}%`, top: `${dots[i].y}%` }}
              aria-expanded={open === h.id}
              aria-controls={open === h.id ? `${uid}-card` : undefined}
              aria-label={fmt(t.looks.pointLabel, { name: localName(locale, h.current), price: price(h.current.price) })}
              onClick={() => setOpen(open === h.id ? null : h.id)}
            />
          ))}
        </div>
        {!mobile ? card : null}
      </div>
      {mobile ? card : null}
      <p className="mt-2 text-sm text-muted-foreground">{t.looks.tapHint}</p>

      {/* Same appliances as a list: the fallback for the picture, and where swapping happens. */}
      <div className="mt-5">
        <h3 className="sr-only">{t.looks.itemsTitle}</h3>
        <ul className="divide-y divide-dashed divide-input border-y border-ink/15">
          {items.map((h) => (
            <LookLine
              key={h.id}
              item={h.current}
              original={h.item}
              alternatives={mode === "full" ? h.alternatives : []}
              flash={flash === h.id}
              onChoose={(it) => choose(h.id, it)}
            />
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[15px]">
            <span className="text-muted-foreground">{t.looks.total}</span>{" "}
            <span className="price text-xl font-semibold">{price(total)}</span>
          </p>
          <button
            type="button"
            onClick={addLook}
            disabled={!available.length}
            className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-base font-semibold text-ink-foreground hover:bg-brand-strong disabled:opacity-50"
          >
            {lookAdded ? <Check className="size-5" aria-hidden /> : <ShoppingBag className="size-5" aria-hidden />}
            {lookAdded ? t.looks.added : fmt(t.looks.addAllCount, { count: available.length })}
          </button>
        </div>
        {available.length < items.length ? <p className="mt-2 text-sm text-muted-foreground">{plural(locale, items.length - available.length, t.looks.unavailableNote)}</p> : null}
        <p aria-live="polite" className="sr-only">{lookAdded ? t.looks.added : ""}</p>
      </div>
    </section>
  );
}

function LookLine({ item, original, alternatives, flash, onChoose }: { item: LookItem; original: LookItem; alternatives: LookItem[]; flash: boolean; onChoose: (it: LookItem | null) => void }) {
  const { t, locale } = useI18n();
  const [swapOpen, setSwapOpen] = useState(false);
  const panel = useId();
  const swapped = item.id !== original.id;
  const options = [original, ...alternatives].filter((a) => a.id !== item.id);
  const name = localName(locale, item);
  return (
    <li className={cn("py-3", flash && "line-marked")}>
      <div className="flex items-center gap-3">
        <div className="relative size-16 shrink-0 overflow-hidden rounded bg-pale">
          <StoreImage imageKey={item.image?.key} alt="" fill sizes="64px" className="object-contain p-1" />
        </div>
        <div className="min-w-0 flex-1">
          {item.categoryName ? <p className="text-[13px] text-muted-foreground">{localName(locale, { name: item.categoryName, nameAr: item.categoryNameAr })}</p> : null}
          <Link href={`/produit/${item.slug}`} className="line-clamp-2 text-[15px] font-medium leading-5 hover:underline">{name}</Link>
          {!item.inStock ? <p className="text-sm text-destructive">{t.looks.unavailable}</p> : null}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="price font-semibold">{formatPrice(item.price, locale)}</span>
          {options.length && (alternatives.length || swapped) ? (
            <button
              type="button"
              onClick={() => setSwapOpen((o) => !o)}
              aria-expanded={swapOpen}
              aria-controls={panel}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-input px-3 text-sm font-medium hover:bg-pale"
            >
              <ArrowLeftRight className="size-3.5" aria-hidden /> {t.looks.swap}
              <span className="sr-only">{name}</span>
            </button>
          ) : null}
        </div>
      </div>
      {swapOpen ? (
        <div id={panel} className="mt-3 rounded-md bg-pale p-3">
          <p className="text-sm font-semibold">{fmt(t.looks.swapTitle, { name })}</p>
          <p className="text-sm text-muted-foreground">{t.looks.swapHint}</p>
          {alternatives.filter((a) => a.id !== item.id).length === 0 && !swapped ? <p className="mt-2 text-sm">{t.looks.swapNone}</p> : null}
          <ul className="mt-2 space-y-2">
            {options.map((a) => (
              <li key={a.id} className="flex items-center gap-3 rounded bg-white p-2">
                <div className="relative size-12 shrink-0 overflow-hidden rounded bg-pale">
                  <StoreImage imageKey={a.image?.key} alt="" fill sizes="48px" className="object-contain p-1" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm leading-5">{localName(locale, a)}</p>
                  <p className="price text-sm font-semibold">{formatPrice(a.price, locale)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onChoose(a.id === original.id ? null : a);
                    setSwapOpen(false);
                  }}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-brand-strong"
                >
                  {a.id === original.id ? <><Undo2 className="size-3.5" aria-hidden /> {t.looks.swapRestore}</> : t.looks.swapChoose}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </li>
  );
}

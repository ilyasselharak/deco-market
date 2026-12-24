"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2, MousePointerClick, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { SingleImageField } from "@/components/admin/image-manager";
import { StoreImage } from "@/components/shared/store-image";
import { ILLUSTRATION_LABELS, RoomIllustration } from "@/components/looks/rooms";
import { FINISHES, STYLES } from "@convex/lib/decor";
import { ILLUSTRATIONS, MAX_HOTSPOTS, minDistancePx, SCENE_ASPECT, validateLook } from "@convex/lib/looks";
import { fr } from "@/i18n/dictionaries/fr";
import { formatPrice } from "@/lib/money";
import { cn, slugify } from "@/lib/utils";
import { deleteLook, saveLook, type LookFormValues } from "@/server/actions/looks";

export type ProductOption = { id: string; name: string; sku: string; status: string; price: number; categoryName: string | null; finishes: string[]; image: { key: string } | null };
type Hotspot = LookFormValues["hotspots"][number];

const round = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number) => Math.min(100, Math.max(0, n));

function Field({ label, hint, children, htmlFor }: { label: string; hint?: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

/**
 * Admin → Ambiances: the room picture with its points. Click the picture to add a point, drag a
 * point to move it (or use the arrow keys), then link it to a product. Positions are stored in % of
 * the 4:3 picture, so they fit any screen; the shop pushes points apart on small phones.
 */
export function LookEditor({ lookId, initial, products }: { lookId: string | null; initial: LookFormValues; products: ProductOption[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [v, setV] = useState<LookFormValues>(initial);
  const [selected, setSelected] = useState<string | null>(initial.hotspots[0]?.id ?? null);
  const [query, setQuery] = useState("");
  const [slugTouched, setSlugTouched] = useState(Boolean(lookId));
  const sceneRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; moved: boolean } | null>(null);
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const set = <K extends keyof LookFormValues>(k: K, value: LookFormValues[K]) => setV((s) => ({ ...s, [k]: value }));
  const setSpot = (id: string, patch: Partial<Hotspot>) => setV((s) => ({ ...s, hotspots: s.hotspots.map((h) => (h.id === id ? { ...h, ...patch } : h)) }));
  const spot = v.hotspots.find((h) => h.id === selected) ?? null;
  const problems = validateLook({ ...v, finish: v.finish ?? null });
  const tight = v.hotspots.length > 1 && minDistancePx(v.hotspots, 390) < 44;

  const posFromEvent = (e: { clientX: number; clientY: number }) => {
    const r = sceneRef.current!.getBoundingClientRect();
    return { x: round(clamp(((e.clientX - r.left) / r.width) * 100)), y: round(clamp(((e.clientY - r.top) / r.height) * 100)) };
  };
  const addAt = (e: React.MouseEvent) => {
    if (drag.current) return;
    if (v.hotspots.length >= MAX_HOTSPOTS) return toast.error(`${MAX_HOTSPOTS} points au plus.`);
    const id = `h${Date.now().toString(36)}`;
    setV((s) => ({ ...s, hotspots: [...s.hotspots, { id, productId: "", ...posFromEvent(e), w: 0 }] }));
    setSelected(id);
    setQuery("");
  };
  const remove = (id: string) => {
    setV((s) => ({ ...s, hotspots: s.hotspots.filter((h) => h.id !== id) }));
    setSelected(null);
  };

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const used = new Set(v.hotspots.map((h) => h.productId));
    return products.filter((p) => !used.has(p.id) && (!q || `${p.name} ${p.sku} ${p.categoryName ?? ""}`.toLowerCase().includes(q))).slice(0, 40);
  }, [products, query, v.hotspots]);

  const save = () =>
    start(async () => {
      const res = await saveLook(lookId, v);
      if (!res.ok) return void toast.error(res.error);
      toast.success(lookId ? "Ambiance enregistrée" : "Ambiance créée");
      if (!lookId) router.replace(`/admin/ambiances/${res.data.id}`);
      else router.refresh();
    });
  const destroy = () => {
    if (!lookId || !confirm("Supprimer cette ambiance ?")) return;
    start(async () => {
      const res = await deleteLook(lookId);
      if (!res.ok) return void toast.error(res.error);
      toast.success("Ambiance supprimée");
      router.replace("/admin/ambiances");
    });
  };

  return (
    <div className="pb-24">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card>
          <CardHeader>
            <CardTitle>Image et points</CardTitle>
            <CardDescription className="flex items-center gap-1.5"><MousePointerClick className="size-4" /> Cliquez sur l&apos;image pour ajouter un point, glissez un point pour le déplacer (ou flèches du clavier).</CardDescription>
          </CardHeader>
          <CardContent>
            <div
              ref={sceneRef}
              className="relative w-full cursor-crosshair select-none overflow-hidden rounded-md bg-muted"
              style={{ aspectRatio: String(SCENE_ASPECT) }}
              onClick={addAt}
              data-testid="look-canvas"
            >
              {v.background.kind === "illustration" ? (
                <RoomIllustration id={v.background.id} className="pointer-events-none absolute inset-0 size-full" />
              ) : v.background.key ? (
                <StoreImage imageKey={v.background.key} alt="" fill sizes="800px" className="pointer-events-none object-cover" />
              ) : (
                <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Ajoutez la photo de la pièce ci-dessous.</p>
              )}
              {v.hotspots.map((h) => {
                const p = byId.get(h.productId);
                return h.w && p?.image ? (
                  <div key={`img-${h.id}`} className="pointer-events-none absolute aspect-square" style={{ left: `${h.x - h.w / 2}%`, top: `${h.y - (h.w * SCENE_ASPECT) / 2}%`, width: `${h.w}%` }}>
                    <StoreImage imageKey={p.image.key} alt="" fill sizes="300px" cutout className="object-contain" />
                  </div>
                ) : null;
              })}
              {v.hotspots.map((h, i) => (
                <button
                  key={h.id}
                  type="button"
                  aria-label={`Point ${i + 1}${byId.get(h.productId) ? ` : ${byId.get(h.productId)!.name}` : " (sans produit)"}`}
                  aria-pressed={selected === h.id}
                  className={cn("absolute z-10 grid size-9 -translate-x-1/2 -translate-y-1/2 touch-none place-items-center rounded-full border-2 border-white text-sm font-bold shadow-lg", selected === h.id ? "bg-ink text-white ring-4 ring-fluo" : h.productId ? "bg-fluo text-ink" : "bg-destructive text-white")}
                  style={{ left: `${h.x}%`, top: `${h.y}%` }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelected(h.id);
                  }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    (e.target as HTMLElement).setPointerCapture(e.pointerId);
                    drag.current = { id: h.id, moved: false };
                    setSelected(h.id);
                  }}
                  onPointerMove={(e) => {
                    if (drag.current?.id !== h.id) return;
                    drag.current.moved = true;
                    setSpot(h.id, posFromEvent(e));
                  }}
                  onPointerUp={() => {
                    setTimeout(() => (drag.current = null), 0);
                  }}
                  onKeyDown={(e) => {
                    const d = e.shiftKey ? 2 : 0.5;
                    const moves: Record<string, [number, number]> = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] };
                    const m = moves[e.key];
                    if (m) {
                      e.preventDefault();
                      setSpot(h.id, { x: round(clamp(h.x + m[0])), y: round(clamp(h.y + m[1])) });
                    } else if (e.key === "Delete" || e.key === "Backspace") remove(h.id);
                  }}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            {tight ? <p className="mt-2 text-sm text-muted-foreground">Certains points sont proches : sur un téléphone de 390 px, la boutique les écarte automatiquement pour qu&apos;ils ne se couvrent pas.</p> : null}
            <ol className="mt-4 space-y-1">
              {v.hotspots.map((h, i) => (
                <li key={h.id}>
                  <button type="button" onClick={() => setSelected(h.id)} className={cn("flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-start text-sm hover:bg-muted", selected === h.id && "bg-muted font-medium")}>
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-fluo text-xs font-bold">{i + 1}</span>
                    <span className="flex-1 truncate">{byId.get(h.productId)?.name ?? <span className="text-destructive">Choisissez un produit</span>}</span>
                    <span className="text-xs text-muted-foreground" dir="ltr">{h.x} % · {h.y} %</span>
                  </button>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{spot ? `Point ${v.hotspots.indexOf(spot) + 1}` : "Point"}</CardTitle>
              <CardDescription>{spot ? "Le produit, la position et la taille de sa photo dans la pièce." : "Sélectionnez un point ou cliquez sur l'image pour en ajouter un."}</CardDescription>
            </CardHeader>
            {spot ? (
              <CardContent className="space-y-4">
                {byId.get(spot.productId) ? (
                  <div className="flex items-center gap-3 rounded-md border p-2">
                    <div className="relative size-14 shrink-0 overflow-hidden rounded bg-muted"><StoreImage imageKey={byId.get(spot.productId)!.image?.key} alt="" fill sizes="56px" className="object-contain p-1" /></div>
                    <div className="min-w-0 text-sm">
                      <p className="line-clamp-2 font-medium">{byId.get(spot.productId)!.name}</p>
                      <p className="text-muted-foreground">{formatPrice(byId.get(spot.productId)!.price)}{byId.get(spot.productId)!.status !== "ACTIVE" ? " · brouillon (non visible)" : ""}</p>
                    </div>
                  </div>
                ) : null}
                <Field label={spot.productId ? "Changer de produit" : "Produit"} htmlFor="look-product-search">
                  <Input id="look-product-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nom, référence ou catégorie" />
                  <ul className="mt-2 max-h-64 divide-y overflow-y-auto rounded-md border">
                    {matches.map((p) => (
                      <li key={p.id}>
                        <button type="button" onClick={() => { setSpot(spot.id, { productId: p.id, w: spot.w || 18 }); setQuery(""); }} className="flex w-full items-center gap-2 px-2 py-1.5 text-start text-sm hover:bg-muted">
                          <div className="relative size-9 shrink-0 overflow-hidden rounded bg-muted"><StoreImage imageKey={p.image?.key} alt="" fill sizes="36px" className="object-contain" /></div>
                          <span className="min-w-0 flex-1"><span className="line-clamp-1">{p.name}</span><span className="text-xs text-muted-foreground">{p.categoryName ?? "Sans catégorie"}{p.finishes.length ? ` · ${p.finishes.map((f) => fr.decor.finishes[f as keyof typeof fr.decor.finishes] ?? f).join(", ")}` : ""}</span></span>
                        </button>
                      </li>
                    ))}
                    {matches.length === 0 ? <li className="px-2 py-3 text-sm text-muted-foreground">Aucun produit.</li> : null}
                  </ul>
                </Field>
                <Field label={`Photo du produit dans la pièce : ${spot.w ?? 0} % de la largeur`} hint="0 = seulement le point (pour une photo de pièce qui montre déjà l'appareil)." htmlFor="look-w">
                  <input id="look-w" type="range" min={0} max={40} step={0.5} value={spot.w ?? 0} onChange={(e) => setSpot(spot.id, { w: Number(e.target.value) })} className="w-full accent-[var(--brand)]" />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Position x (%)" htmlFor="look-x"><Input id="look-x" type="number" min={0} max={100} step={0.5} value={spot.x} onChange={(e) => setSpot(spot.id, { x: round(clamp(Number(e.target.value))) })} /></Field>
                  <Field label="Position y (%)" htmlFor="look-y"><Input id="look-y" type="number" min={0} max={100} step={0.5} value={spot.y} onChange={(e) => setSpot(spot.id, { y: round(clamp(Number(e.target.value))) })} /></Field>
                </div>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setSelected(null)}><Plus /> Nouveau point</Button>
                  <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => remove(spot.id)}><Trash2 /> Supprimer le point</Button>
                </div>
              </CardContent>
            ) : null}
          </Card>

          <Card>
            <CardHeader><CardTitle>Publication</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <label className="flex items-center justify-between gap-3 text-sm"><span>Visible en boutique</span><Switch checked={v.isActive} onCheckedChange={(c) => set("isActive", c)} /></label>
              <Field label="Ordre d'affichage" htmlFor="look-pos" hint="0 = en premier (l'accueil montre la première ambiance)."><Input id="look-pos" type="number" min={0} value={v.position} onChange={(e) => set("position", Math.max(0, Math.round(Number(e.target.value) || 0)))} /></Field>
              {lookId && initial.isActive ? <Link href={`/ambiance/${initial.slug}`} target="_blank" className="flex items-center gap-1.5 text-sm text-brand-strong hover:underline">Voir en boutique <ExternalLink className="size-3.5" /></Link> : null}
              {problems.length ? <ul className="list-disc space-y-1 ps-5 text-sm text-destructive">{problems.slice(0, 4).map((p) => <li key={p}>{p}</li>)}</ul> : <p className="text-sm text-success-strong">Prête à être enregistrée.</p>}
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Titre, style et décor</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Field label="Titre (français) *" htmlFor="look-title">
              <Input id="look-title" value={v.title} maxLength={80} onChange={(e) => { set("title", e.target.value); if (!slugTouched) set("slug", slugify(e.target.value)); }} placeholder="Cuisine moderne inox" />
            </Field>
            <Field label="Titre (arabe)" htmlFor="look-title-ar"><Input id="look-title-ar" dir="rtl" lang="ar" value={v.titleAr ?? ""} maxLength={80} onChange={(e) => set("titleAr", e.target.value)} /></Field>
            <Field label="Adresse" htmlFor="look-slug" hint={`/ambiance/${v.slug || "…"}`}><Input id="look-slug" value={v.slug} onChange={(e) => { setSlugTouched(true); set("slug", e.target.value); }} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Style *" htmlFor="look-style">
                <select id="look-style" value={v.style} onChange={(e) => set("style", e.target.value as LookFormValues["style"])} className="h-9 w-full rounded-md border bg-background px-2 text-sm">
                  {STYLES.map((s) => <option key={s} value={s}>{fr.decor.styles[s]}</option>)}
                </select>
              </Field>
              <Field label="Finition dominante" htmlFor="look-finish" hint="Les échanges gardent cette finition.">
                <select id="look-finish" value={v.finish ?? ""} onChange={(e) => set("finish", (e.target.value || null) as LookFormValues["finish"])} className="h-9 w-full rounded-md border bg-background px-2 text-sm">
                  <option value="">Aucune</option>
                  {FINISHES.map((f) => <option key={f} value={f}>{fr.decor.finishes[f]}</option>)}
                </select>
              </Field>
            </div>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Image de la pièce</legend>
              <label className="flex items-center gap-2 text-sm"><input type="radio" checked={v.background.kind === "illustration"} onChange={() => set("background", { kind: "illustration", id: "cuisine-moderne" })} /> Pièce illustrée fournie</label>
              {v.background.kind === "illustration" ? (
                <select aria-label="Pièce illustrée" value={v.background.id} onChange={(e) => set("background", { kind: "illustration", id: e.target.value as (typeof ILLUSTRATIONS)[number] })} className="ms-6 h-9 rounded-md border bg-background px-2 text-sm">
                  {ILLUSTRATIONS.map((id) => <option key={id} value={id}>{ILLUSTRATION_LABELS[id]}</option>)}
                </select>
              ) : null}
              <label className="flex items-center gap-2 text-sm"><input type="radio" checked={v.background.kind === "image"} onChange={() => set("background", { kind: "image", key: "", alt: "" })} /> Ma photo (format paysage, recadrée en 4:3)</label>
              {v.background.kind === "image" ? (
                <div className="ms-6 space-y-2">
                  <SingleImageField scope="looks" value={v.background.key || null} onChange={(key) => set("background", { kind: "image", key: key ?? "", alt: v.background.kind === "image" ? v.background.alt : "" })} />
                  <Input aria-label="Texte alternatif de la photo" placeholder="Texte alternatif (ce que montre la photo)" value={v.background.alt ?? ""} onChange={(e) => v.background.kind === "image" && set("background", { ...v.background, alt: e.target.value })} />
                </div>
              ) : null}
            </fieldset>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Textes (FR / AR)</CardTitle><CardDescription>Vide = texte généré automatiquement. Décrivez la pièce, sans promesse sur les produits.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <Field label="Introduction (français)" htmlFor="look-intro"><Textarea id="look-intro" rows={3} maxLength={1200} value={v.intro ?? ""} onChange={(e) => set("intro", e.target.value)} /></Field>
            <Field label="Introduction (arabe)" htmlFor="look-intro-ar"><Textarea id="look-intro-ar" dir="rtl" lang="ar" rows={3} maxLength={1200} value={v.introAr ?? ""} onChange={(e) => set("introAr", e.target.value)} /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Titre Google (FR)" htmlFor="look-mt"><Input id="look-mt" maxLength={80} value={v.metaTitle ?? ""} onChange={(e) => set("metaTitle", e.target.value)} /></Field>
              <Field label="Titre Google (AR)" htmlFor="look-mt-ar"><Input id="look-mt-ar" dir="rtl" maxLength={80} value={v.metaTitleAr ?? ""} onChange={(e) => set("metaTitleAr", e.target.value)} /></Field>
              <Field label="Description Google (FR)" htmlFor="look-md"><Textarea id="look-md" rows={2} maxLength={180} value={v.metaDescription ?? ""} onChange={(e) => set("metaDescription", e.target.value)} /></Field>
              <Field label="Description Google (AR)" htmlFor="look-md-ar"><Textarea id="look-md-ar" dir="rtl" rows={2} maxLength={180} value={v.metaDescriptionAr ?? ""} onChange={(e) => set("metaDescriptionAr", e.target.value)} /></Field>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 backdrop-blur lg:start-64">
        <div className="flex items-center justify-end gap-3 px-4 py-3 sm:px-6 lg:px-8">
          {lookId ? <Button type="button" variant="ghost" className="me-auto text-destructive" onClick={destroy} disabled={pending}><Trash2 /> Supprimer</Button> : null}
          <Button type="button" variant="outline" asChild><Link href="/admin/ambiances">Annuler</Link></Button>
          <Button type="button" onClick={save} disabled={pending || problems.length > 0} className="min-w-32">{pending ? <Loader2 className="animate-spin" /> : null} Enregistrer</Button>
        </div>
      </div>
    </div>
  );
}

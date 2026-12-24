"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ar } from "@/i18n/dictionaries/ar";
import { fr } from "@/i18n/dictionaries/fr";
import { ALL_SCOPE, MIN_INDEXABLE, parseLandingSlug } from "@convex/lib/decor";
import { landingCopy } from "@/lib/decor-landing";
import { resetLandingText, saveLandingText } from "@/server/actions/landing-texts";

type Text = { id: string; key: string; title: string | null; titleAr: string | null; metaDescription: string | null; metaDescriptionAr: string | null; h1: string | null; h1Ar: string | null; intro: string | null; introAr: string | null };
const FIELDS = [
  { key: "title", label: "Titre Google", max: 80, area: false },
  { key: "metaDescription", label: "Description Google", max: 180, area: true },
  { key: "h1", label: "Titre de la page", max: 120, area: false },
  { key: "intro", label: "Introduction", max: 1200, area: true },
] as const;
type Key = (typeof FIELDS)[number]["key"];
type Values = Record<Key | `${Key}Ar`, string>;
const empty = (): Values => ({ title: "", titleAr: "", metaDescription: "", metaDescriptionAr: "", h1: "", h1Ar: "", intro: "", introAr: "" });
function fill(p?: Text): Values {
  const v = empty();
  if (!p) return v;
  for (const k of Object.keys(v) as (keyof Values)[]) v[k] = p[k] ?? "";
  return v;
}

export function LandingTextsManager({ texts, landings, names }: { texts: Text[]; landings: { key: string; count: number }[]; names: Record<string, { fr: string; ar: string }> }) {
  const [key, setKey] = useState(landings[0]?.key ?? "electromenager-inox");
  const [values, setValues] = useState<Values>(() => fill(texts.find((x) => x.key === key)));
  const [pending, start] = useTransition();
  const parsed = parseLandingSlug(key);
  const count = landings.find((l) => l.key === key)?.count ?? 0;
  const defaults = useMemo(() => {
    if (!parsed) return null;
    const n = parsed.scope === ALL_SCOPE ? { fr: fr.decor.all, ar: ar.decor.all } : (names[parsed.scope] ?? { fr: parsed.scope, ar: parsed.scope });
    return { fr: landingCopy(fr, "fr", parsed, n.fr, count), ar: landingCopy(ar, "ar", parsed, n.ar, count) };
  }, [parsed, names, count]);
  const placeholder = (k: Key, lang: "fr" | "ar") => (defaults ? defaults[lang][k === "metaDescription" ? "description" : k] : "");
  const select = (k: string) => {
    setKey(k);
    setValues(fill(texts.find((x) => x.key === k)));
  };
  const current = texts.find((x) => x.key === key);

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6 rounded-lg border p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <Label htmlFor="lp-key">Page</Label>
            <select id="lp-key" value={key} onChange={(e) => select(e.target.value)} className="mt-1 block h-9 rounded-md border bg-background px-3 text-sm">
              {landings.map((l) => <option key={l.key} value={l.key}>/deco/{l.key} ({l.count})</option>)}
            </select>
          </div>
          <a href={`/deco/${key}`} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 text-sm text-primary underline">Voir la page <ExternalLink className="size-3.5" /></a>
          <span className="text-xs text-muted-foreground">{count >= MIN_INDEXABLE ? "Indexée par Google" : `Non indexée (moins de ${MIN_INDEXABLE} produits)`}</span>
        </div>
        {FIELDS.map(({ key: f, label, max, area }) => (
          <div key={f} className="grid gap-4 md:grid-cols-2">
            {(["fr", "ar"] as const).map((lang) => {
              const k = (lang === "fr" ? f : `${f}Ar`) as keyof Values;
              const Field = area ? Textarea : Input;
              return (
                <div key={lang}>
                  <Label htmlFor={`lp-${k}`}>{label} {lang === "ar" ? "(arabe)" : "(français)"}</Label>
                  <Field id={`lp-${k}`} dir={lang === "ar" ? "rtl" : "ltr"} maxLength={max} value={values[k]} placeholder={placeholder(f, lang)} onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValues((v) => ({ ...v, [k]: e.target.value }))} className="mt-1" rows={f === "intro" ? 4 : 2} />
                  <p className="mt-1 text-end text-xs text-muted-foreground">{values[k].length}/{max}</p>
                </div>
              );
            })}
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => start(async () => { const r = await saveLandingText({ key, ...values }); if (r.ok) toast.success("Page enregistrée"); else toast.error(r.error); })} disabled={pending}>
            {pending ? <Loader2 className="animate-spin" /> : null} Enregistrer
          </Button>
          {current ? <Button variant="outline" disabled={pending} onClick={() => start(async () => { const r = await resetLandingText(key); if (r.ok) { setValues(empty()); toast.success("Textes générés rétablis"); } else toast.error(r.error); })}>Revenir aux textes générés</Button> : null}
        </div>
      </div>
      <aside className="space-y-3">
        <h2 className="text-sm font-semibold">Pages personnalisées ({texts.length})</h2>
        {texts.length === 0 ? <p className="text-sm text-muted-foreground">Aucune : toutes les pages utilisent les textes générés.</p> : null}
        <ul className="space-y-1">
          {texts.map((p) => <li key={p.id}><button type="button" onClick={() => select(p.key)} className="w-full rounded-md px-2 py-1.5 text-start text-sm hover:bg-muted">/deco/{p.key}</button></li>)}
        </ul>
      </aside>
    </div>
  );
}

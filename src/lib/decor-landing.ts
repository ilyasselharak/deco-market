import { ALL_SCOPE, landingSlug, type Finish, type LandingKey } from "@convex/lib/decor";
import type { Locale } from "@/i18n/config";
import { fmt, plural } from "@/i18n/fmt";
import type { Dictionary } from "@/i18n/dictionaries/fr";

/**
 * Generated texts of a decor landing page (/deco/cuisine-inox). French adjectives agree with the
 * category name when its gender is known ("Cuisine noire encastrable", "Réfrigérateurs blancs");
 * otherwise the page says "coloris noir". Arabic says "<scope> بلون <finish>", which needs no agreement.
 */
type Grammar = { f: boolean; pl: boolean };
const GRAMMAR: Record<string, Grammar> = {
  [ALL_SCOPE]: { f: false, pl: false },
  cuisine: { f: true, pl: false },
  refrigerateurs: { f: false, pl: true },
  congelateurs: { f: false, pl: true },
  fours: { f: false, pl: true },
  "plaques-de-cuisson": { f: true, pl: true },
  "micro-ondes": { f: false, pl: true },
  "lave-vaisselle": { f: false, pl: true },
  "fontaines-a-eau": { f: true, pl: true },
  linge: { f: false, pl: false },
  "machines-a-laver": { f: true, pl: true },
  aspirateurs: { f: false, pl: true },
  "fers-a-repasser": { f: false, pl: true },
  "salon-tv": { f: false, pl: false },
  televiseurs: { f: false, pl: true },
  "climatisation-chauffage": { f: true, pl: false },
  climatiseurs: { f: false, pl: true },
  ventilateurs: { f: false, pl: true },
  chauffages: { f: false, pl: true },
  "chauffe-eau": { f: false, pl: true },
  "petit-electromenager": { f: false, pl: false },
  "blenders-mixeurs": { f: false, pl: true },
  "petrins-robots": { f: false, pl: true },
  moulins: { f: false, pl: true },
  "paninis-grills": { f: false, pl: true },
  "friteuses-sans-huile": { f: true, pl: true },
  "cafe-jus": { f: false, pl: false },
  "cocottes-poeles": { f: true, pl: true },
  "petits-appareils": { f: false, pl: true },
};

const FORMS: Partial<Record<Finish, [string, string, string, string]>> = {
  // m s, f s, m pl, f pl
  blanc: ["blanc", "blanche", "blancs", "blanches"],
  noir: ["noir", "noire", "noirs", "noires"],
  gris: ["gris", "grise", "gris", "grises"],
  rouge: ["rouge", "rouge", "rouges", "rouges"],
};

/** "noire", "blancs", "inox"… or null when the gender of the scope is unknown and the finish varies. */
export function frenchFinish(finish: Finish, scope: string): string | null {
  const forms = FORMS[finish];
  if (!forms) return finish; // inox, silver, chrome: invariable
  const g = GRAMMAR[scope];
  if (!g) return null;
  return forms[(g.f ? 1 : 0) + (g.pl ? 2 : 0)];
}

export function landingCopy(t: Dictionary, locale: Locale, key: LandingKey, scopeName: string, count: number) {
  const finishLabel = t.decor.finishes[key.finish];
  let title: string;
  let finishWord: string;
  if (locale === "fr") {
    const agreed = frenchFinish(key.finish, key.scope);
    finishWord = agreed ?? `coloris ${finishLabel.toLowerCase()}`;
    const built = key.builtIn ? (GRAMMAR[key.scope]?.pl ? " encastrables" : " encastrable") : "";
    title = `${scopeName} ${finishWord}${built}`;
  } else {
    finishWord = finishLabel;
    title = `${scopeName} بلون ${finishLabel}${key.builtIn ? "، مدمج" : ""}`;
  }
  const builtIn = key.builtIn ? t.decor.builtInSuffix : "";
  return {
    key: landingSlug(key),
    title,
    h1: title,
    description: plural(locale, count, t.decor.landingMetaDescription, { scope: scopeName, finish: locale === "fr" ? finishWord : `بلون ${finishLabel}`, builtIn }),
    intro: fmt(t.decor.landingIntro, { finish: locale === "fr" ? finishLabel.toLowerCase() : finishLabel, builtIn }),
  };
}

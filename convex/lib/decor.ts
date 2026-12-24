/**
 * Decor fields of a product: finish/colour, installation (built-in or free-standing) and style.
 *
 * Finish and installation are READ from the product's own words (name, colour/installation specs).
 * Nothing is guessed: a product whose name says nothing about its colour keeps an empty finish,
 * and the owner can fill it in Admin. Style is never read from a product: it is the owner's choice
 * (on the product or on a look). Pure functions, unit-tested in tests/decor.test.ts.
 */

export const FINISHES = ["inox", "blanc", "noir", "silver", "gris", "rouge", "chrome"] as const;
export type Finish = (typeof FINISHES)[number];

export const STYLES = ["moderne", "classique", "beldi", "minimal"] as const;
export type Style = (typeof STYLES)[number];

export const INSTALLATIONS = ["encastrable", "pose-libre"] as const;
export type Installation = (typeof INSTALLATIONS)[number];

export const isFinish = (v: unknown): v is Finish => typeof v === "string" && (FINISHES as readonly string[]).includes(v);
export const isStyle = (v: unknown): v is Style => typeof v === "string" && (STYLES as readonly string[]).includes(v);
export const isInstallation = (v: unknown): v is Installation => typeof v === "string" && (INSTALLATIONS as readonly string[]).includes(v);

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** A part made of steel is not the finish of the appliance ("filtre inox", "6 lames inoxydables"). */
const PART_STEEL = /\b(filtres?|lames?|cuve|tambour|bol|panier|grilles?|resistances?|axe|couteaux?)\s+(en\s+)?(acier\s+)?inox\w*/g;

const FINISH_RULES: [Finish, RegExp][] = [
  ["inox", /\binox(ydable)?s?\b/],
  ["blanc", /\bblanc(he)?s?\b|\bwhite\b/],
  ["noir", /\bnoir(e)?s?\b|\bblack\b/],
  ["silver", /\bsilver\b|\bargente?e?s?\b/],
  ["gris", /\bgris(e|es)?\b|\bgr[ae]y\b/],
  ["rouge", /\brouges?\b/],
  ["chrome", /\bchrom(e|ee|es)?\b/],
];

type Spec = { label: string; value: string };

function finishesIn(text: string): Finish[] {
  const t = plain(text).replace(PART_STEEL, " ");
  return FINISH_RULES.filter(([, re]) => re.test(t)).map(([f]) => f);
}

function installationIn(text: string): Installation | null {
  const t = plain(text);
  const built = /\b(encastrables?|built[- ]?in|integrables?)\b/.test(t);
  const free = /\b(pose libre|posables?|free[- ]?standing)\b/.test(t);
  if (built === free) return null; // nothing said, or both said: unknown
  return built ? "encastrable" : "pose-libre";
}

/** Finish(es) and installation written in the product name or its colour/installation specs. */
export function extractDecor({ name, specs }: { name: string; specs?: unknown }): { finishes: Finish[]; installation: Installation | null } {
  const list = (Array.isArray(specs) ? specs : []) as Spec[];
  const colourSpecs = list.filter((s) => /couleur|coloris|finition|color/.test(plain(String(s?.label ?? "")))).map((s) => String(s.value ?? ""));
  const installSpecs = list.filter((s) => /installation|type de pose|^pose\b|montage/.test(plain(String(s?.label ?? "")))).map((s) => String(s.value ?? ""));
  const finishes = [...new Set([...finishesIn(name), ...colourSpecs.flatMap(finishesIn)])];
  const installation = installationIn([name, ...installSpecs].join(" "));
  return { finishes, installation };
}

/** Cleans what Admin sends: known values only, no duplicates, stable order. */
export function cleanFinishes(v: unknown): Finish[] {
  const arr = Array.isArray(v) ? v : [];
  return FINISHES.filter((f) => arr.includes(f));
}
export function cleanStyles(v: unknown): Style[] {
  const arr = Array.isArray(v) ? v : [];
  return STYLES.filter((s) => arr.includes(s));
}

// ─── Decor landing pages: /deco/<scope>-<finish>[-encastrable] ────────────────────────
// scope = "electromenager" (every category) or a category slug. Examples:
//   /deco/cuisine-inox, /deco/electromenager-blanc, /deco/cuisine-noir-encastrable

export const ALL_SCOPE = "electromenager";
/** A landing page is indexed only with at least this many products. */
export const MIN_INDEXABLE = 2;

export type LandingKey = { scope: string; finish: Finish; builtIn: boolean };

export function landingSlug({ scope, finish, builtIn }: LandingKey) {
  return `${scope}-${finish}${builtIn ? "-encastrable" : ""}`;
}

export function parseLandingSlug(slug: string): LandingKey | null {
  const m = /^([a-z0-9]+(?:-[a-z0-9]+)*?)-(inox|blanc|noir|silver|gris|rouge|chrome)(-encastrable)?$/.exec(slug);
  if (!m) return null;
  return { scope: m[1], finish: m[2] as Finish, builtIn: Boolean(m[3]) };
}

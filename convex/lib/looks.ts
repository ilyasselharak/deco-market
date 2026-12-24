/**
 * Looks ("ambiances"): a room picture with hotspots, each hotspot pointing at a product.
 * Pure helpers shared by Convex (validation before saving) and the storefront (hotspot layout,
 * swapping an item). Unit-tested in tests/looks.test.ts.
 */
import { isFinish, isStyle, type Finish } from "./decor";

/** Built-in illustrated rooms (drawn in src/components/looks/rooms.tsx). Scenes are 4:3. */
export const ILLUSTRATIONS = ["cuisine-moderne", "cuisine-beldi", "buanderie", "salon", "chambre"] as const;
export type Illustration = (typeof ILLUSTRATIONS)[number];
export const SCENE_ASPECT = 4 / 3;
export const MAX_HOTSPOTS = 12;

export type HotspotInput = { id: string; productId: string; x: number; y: number; w?: number | null };
export type LookInput = {
  slug: string;
  title: string;
  style: string;
  finish?: string | null;
  background: { kind: "illustration"; id: string } | { kind: "image"; key: string };
  hotspots: HotspotInput[];
};

/** Returns the problems in French (empty = the look can be saved). */
export function validateLook(l: LookInput): string[] {
  const errors: string[] = [];
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(l.slug) || l.slug.length > 80) errors.push("Adresse (slug) invalide : lettres minuscules, chiffres et tirets.");
  const title = l.title.trim();
  if (title.length < 2 || title.length > 80) errors.push("Le titre doit faire entre 2 et 80 caractères.");
  if (!isStyle(l.style)) errors.push("Style inconnu.");
  if (l.finish != null && l.finish !== "" && !isFinish(l.finish)) errors.push("Finition inconnue.");
  if (l.background.kind === "illustration" && !(ILLUSTRATIONS as readonly string[]).includes(l.background.id)) errors.push("Décor illustré inconnu.");
  if (l.background.kind === "image" && !l.background.key.trim()) errors.push("Photo de la pièce manquante.");
  if (l.hotspots.length === 0) errors.push("Placez au moins un point sur l'image.");
  if (l.hotspots.length > MAX_HOTSPOTS) errors.push(`${MAX_HOTSPOTS} points au plus par ambiance.`);
  const ids = new Set<string>();
  const products = new Set<string>();
  l.hotspots.forEach((h, i) => {
    const n = i + 1;
    if (!h.id || ids.has(h.id)) errors.push(`Point ${n} : identifiant en double.`);
    ids.add(h.id);
    if (!h.productId) errors.push(`Point ${n} : choisissez un produit.`);
    else if (products.has(h.productId)) errors.push(`Point ${n} : ce produit est déjà dans l'ambiance.`);
    products.add(h.productId);
    for (const [k, v] of [["x", h.x], ["y", h.y]] as const) if (!Number.isFinite(v) || v < 0 || v > 100) errors.push(`Point ${n} : position ${k} hors de l'image.`);
    if (h.w != null && (!Number.isFinite(h.w) || h.w < 0 || h.w > 60)) errors.push(`Point ${n} : largeur de l'image produit entre 0 et 60 %.`);
  });
  return errors;
}

/**
 * Display positions of the dots: pushes dots apart so that no two are closer than `minPx`
 * on a scene of `widthPx` (the stored positions are not changed). Deterministic, kept inside
 * the picture. Used for 390 px phones where 44 px targets must never cover each other.
 */
export function spreadHotspots(points: { x: number; y: number }[], widthPx: number, minPx = 44, aspect = SCENE_ASPECT): { x: number; y: number }[] {
  const heightPx = widthPx / aspect;
  const pad = minPx / 2 + 2;
  const clampX = (v: number) => Math.min(widthPx - pad, Math.max(pad, v));
  const clampY = (v: number) => Math.min(heightPx - pad, Math.max(pad, v));
  const pts = points.map((p) => ({ x: clampX((p.x / 100) * widthPx), y: clampY((p.y / 100) * heightPx) }));
  for (let iter = 0; iter < 200; iter++) {
    let moved = false;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        let dx = pts[j].x - pts[i].x;
        let dy = pts[j].y - pts[i].y;
        let d = Math.hypot(dx, dy);
        if (d >= minPx) continue;
        if (d < 0.01) {
          // Same spot: separate along a fixed direction that depends on the pair (deterministic).
          const a = ((i * 7 + j * 13) % 12) * (Math.PI / 6);
          dx = Math.cos(a);
          dy = Math.sin(a);
          d = 1;
        }
        const push = (minPx - d) / 2 + 0.5;
        const ux = dx / d;
        const uy = dy / d;
        pts[i] = { x: clampX(pts[i].x - ux * push), y: clampY(pts[i].y - uy * push) };
        pts[j] = { x: clampX(pts[j].x + ux * push), y: clampY(pts[j].y + uy * push) };
        moved = true;
      }
    }
    if (!moved) break;
  }
  return pts.map((p) => ({ x: (p.x / widthPx) * 100, y: (p.y / heightPx) * 100 }));
}

/** Smallest distance in px between two dots (for tests and the admin warning). */
export function minDistancePx(points: { x: number; y: number }[], widthPx: number, aspect = SCENE_ASPECT) {
  const h = widthPx / aspect;
  let min = Infinity;
  for (let i = 0; i < points.length; i++)
    for (let j = i + 1; j < points.length; j++) min = Math.min(min, Math.hypot(((points[i].x - points[j].x) / 100) * widthPx, ((points[i].y - points[j].y) / 100) * h));
  return min;
}

export type SwapItem = { id: string; category: string | null; finishes: string[]; price: number; inStock: boolean };

/**
 * Other products that can take an item's place in a look: same category, in stock, and matching
 * the look — the look's finish when it has one, else a finish shared with the original item.
 * When the original item has no known finish, any product of the category matches.
 * Nearest price first.
 */
export function swapCandidates<T extends SwapItem>(current: SwapItem, pool: T[], lookFinish?: Finish | string | null, limit = 6): T[] {
  if (!current.category) return [];
  const wanted = lookFinish ? [lookFinish] : current.finishes;
  return pool
    .filter((p) => p.id !== current.id && p.inStock && p.category === current.category)
    .filter((p) => !wanted.length || p.finishes.some((f) => wanted.includes(f)))
    .sort((a, b) => Math.abs(a.price - current.price) - Math.abs(b.price - current.price) || a.price - b.price)
    .slice(0, limit);
}

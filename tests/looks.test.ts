import { describe, expect, it } from "vitest";
import { minDistancePx, spreadHotspots, swapCandidates, validateLook, type LookInput } from "../convex/lib/looks";

const base: LookInput = {
  slug: "cuisine-moderne-inox",
  title: "Cuisine moderne",
  style: "moderne",
  finish: "inox",
  background: { kind: "illustration", id: "cuisine-moderne" },
  hotspots: [
    { id: "a", productId: "p1", x: 20, y: 40, w: 18 },
    { id: "b", productId: "p2", x: 70, y: 55 },
  ],
};

describe("validateLook", () => {
  it("accepts a valid look", () => {
    expect(validateLook(base)).toEqual([]);
  });
  it("refuses positions outside the picture", () => {
    expect(validateLook({ ...base, hotspots: [{ id: "a", productId: "p1", x: 120, y: 40 }] }).join()).toMatch(/position x/);
    expect(validateLook({ ...base, hotspots: [{ id: "a", productId: "p1", x: 10, y: Number.NaN }] }).join()).toMatch(/position y/);
  });
  it("refuses the same product twice, duplicate ids and a missing product", () => {
    const errs = validateLook({ ...base, hotspots: [{ id: "a", productId: "p1", x: 1, y: 1 }, { id: "a", productId: "p1", x: 2, y: 2 }, { id: "c", productId: "", x: 3, y: 3 }] });
    expect(errs.some((e) => /double/.test(e))).toBe(true);
    expect(errs.some((e) => /déjà/.test(e))).toBe(true);
    expect(errs.some((e) => /choisissez un produit/.test(e))).toBe(true);
  });
  it("refuses unknown style, finish or illustration, an empty photo, and no hotspot", () => {
    expect(validateLook({ ...base, style: "baroque" }).length).toBe(1);
    expect(validateLook({ ...base, finish: "violet" }).length).toBe(1);
    expect(validateLook({ ...base, background: { kind: "illustration", id: "garage" } }).length).toBe(1);
    expect(validateLook({ ...base, background: { kind: "image", key: " " } }).length).toBe(1);
    expect(validateLook({ ...base, hotspots: [] }).length).toBe(1);
    expect(validateLook({ ...base, slug: "Pas Bon" }).length).toBe(1);
  });
  it("caps the number of hotspots", () => {
    const many = Array.from({ length: 13 }, (_, i) => ({ id: `h${i}`, productId: `p${i}`, x: i * 7, y: 50 }));
    expect(validateLook({ ...base, hotspots: many }).join()).toMatch(/12 points/);
  });
});

describe("spreadHotspots", () => {
  it("never lets two 44 px dots overlap on a 390 px phone", () => {
    const crowded = [{ x: 50, y: 50 }, { x: 52, y: 51 }, { x: 50, y: 50 }, { x: 55, y: 48 }, { x: 48, y: 53 }];
    const out = spreadHotspots(crowded, 390, 44);
    expect(minDistancePx(out, 390)).toBeGreaterThanOrEqual(43.5);
    for (const p of out) {
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(100);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(100);
    }
  });
  it("leaves dots that are already apart where they are", () => {
    const apart = [{ x: 20, y: 30 }, { x: 70, y: 70 }];
    expect(spreadHotspots(apart, 1280, 44)).toEqual(apart);
  });
  it("is deterministic", () => {
    const pts = [{ x: 10, y: 10 }, { x: 10, y: 10 }, { x: 11, y: 12 }];
    expect(spreadHotspots(pts, 390)).toEqual(spreadHotspots(pts, 390));
  });
});

describe("swapCandidates", () => {
  const fridge = { id: "f1", category: "refrigerateurs", finishes: ["inox"], price: 300000, inStock: true };
  const pool = [
    fridge,
    { id: "f2", category: "refrigerateurs", finishes: ["inox"], price: 320000, inStock: true },
    { id: "f3", category: "refrigerateurs", finishes: ["blanc"], price: 299000, inStock: true },
    { id: "f4", category: "refrigerateurs", finishes: ["inox"], price: 200000, inStock: false },
    { id: "f5", category: "refrigerateurs", finishes: ["inox", "noir"], price: 500000, inStock: true },
    { id: "o1", category: "fours", finishes: ["inox"], price: 300000, inStock: true },
  ];
  it("keeps the same category, in stock, matching the look's finish, nearest price first", () => {
    expect(swapCandidates(fridge, pool, "inox").map((p) => p.id)).toEqual(["f2", "f5"]);
  });
  it("without a look finish, matches the item's own finish", () => {
    expect(swapCandidates(fridge, pool, null).map((p) => p.id)).toEqual(["f2", "f5"]);
  });
  it("an item without a known finish can be swapped for any model of its category", () => {
    expect(swapCandidates({ ...fridge, finishes: [] }, pool).map((p) => p.id)).toEqual(["f3", "f2", "f5"]);
  });
  it("returns nothing without a category", () => {
    expect(swapCandidates({ ...fridge, category: null }, pool)).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import { frenchFinish, landingCopy } from "../src/lib/decor-landing";
import { fr } from "../src/i18n/dictionaries/fr";
import { ar } from "../src/i18n/dictionaries/ar";

describe("frenchFinish", () => {
  it("agrees with gender and number", () => {
    expect(frenchFinish("noir", "cuisine")).toBe("noire");
    expect(frenchFinish("blanc", "refrigerateurs")).toBe("blancs");
    expect(frenchFinish("blanc", "machines-a-laver")).toBe("blanches");
    expect(frenchFinish("gris", "fours")).toBe("gris");
  });
  it("keeps invariable finishes", () => {
    expect(frenchFinish("inox", "plaques-de-cuisson")).toBe("inox");
  });
  it("returns null when the gender is unknown", () => {
    expect(frenchFinish("noir", "categorie-inconnue")).toBeNull();
  });
});

describe("landingCopy", () => {
  it("builds the French title with built-in agreement", () => {
    expect(landingCopy(fr, "fr", { scope: "cuisine", finish: "noir", builtIn: true }, "Cuisine", 3).title).toBe("Cuisine noire encastrable");
    expect(landingCopy(fr, "fr", { scope: "fours", finish: "inox", builtIn: true }, "Fours", 3).title).toBe("Fours inox encastrables");
  });
  it("falls back to 'coloris' for unknown categories", () => {
    expect(landingCopy(fr, "fr", { scope: "autre", finish: "blanc", builtIn: false }, "Autre", 2).title).toBe("Autre coloris blanc");
  });
  it("gives distinct keys and Arabic titles", () => {
    const a = landingCopy(ar, "ar", { scope: "cuisine", finish: "inox", builtIn: false }, "المطبخ", 4);
    expect(a.key).toBe("cuisine-inox");
    expect(a.title).toContain("بلون");
  });
});

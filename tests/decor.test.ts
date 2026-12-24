import { describe, expect, it } from "vitest";
import { cleanFinishes, cleanStyles, extractDecor, landingSlug, parseLandingSlug } from "../convex/lib/decor";

const d = (name: string, specs?: { label: string; value: string }[]) => extractDecor({ name, specs });

describe("extractDecor: finish read from the name", () => {
  it("reads one finish", () => {
    expect(d("Plaque de cuisson à gaz encastrable Active Chef 5 feux 70 cm Inox – H5-70BD3S").finishes).toEqual(["inox"]);
    expect(d("Mini Réfrigérateur ROCH 85L Double Porte Silver – RFR-110D-B").finishes).toEqual(["silver"]);
    expect(d("Fitco Inverter blanc 24000 BTU").finishes).toEqual(["blanc"]);
    expect(d("Panini 2800W Sandwich Maker JMK2032 - Black").finishes).toEqual(["noir"]);
    expect(d("Congélateur coffre Goldenstar 290 L Gris Foncé avec vitre coulissante").finishes).toEqual(["gris"]);
    expect(d("Moulin à épices électrique Damai 500 g – acier inoxydable").finishes).toEqual(["inox"]);
  });
  it("keeps every colour written, in a stable order", () => {
    expect(d("Machine à laver LG 13 kg semi-automatique double bac Roller Jet – Blanc et Gris").finishes).toEqual(["blanc", "gris"]);
    expect(d("Pétrin électrique PRIMA Cuisine 12L 2000W – Noir et Inox").finishes).toEqual(["inox", "noir"]);
  });
  it("does not take a steel part for the finish", () => {
    expect(d("Presse-agrumes électrique KENZ DR-7802 avec levier et filtre inox – Noir").finishes).toEqual(["noir"]);
    expect(d("Blender KENZ Moulin 3 en 1 2 litres 2000W - 6 lames inoxydables").finishes).toEqual([]);
  });
  it("guesses nothing when the name says nothing", () => {
    expect(d("Machine à laver automatique Golden Star 9KG – Chargement par le haut").finishes).toEqual([]);
    expect(d("Chauffe-Eau à Gaz KOLN 6 Litres").finishes).toEqual([]);
    expect(d("Xiaomi TV A 50 2026").finishes).toEqual([]);
  });
  it("reads the colour spec, not other specs", () => {
    expect(d("Réfrigérateur 300 L", [{ label: "Couleur", value: "Blanc" }]).finishes).toEqual(["blanc"]);
    expect(d("Réfrigérateur 300 L", [{ label: "Compartiment", value: "Bac à légumes blanc" }]).finishes).toEqual([]);
  });
});

describe("extractDecor: built-in or free-standing", () => {
  it("reads encastrable", () => {
    expect(d("Four électrique encastrable VENEZIA Inox Digital Multifonction").installation).toBe("encastrable");
  });
  it("reads free-standing words", () => {
    expect(d("Lave-vaisselle 12 couverts pose libre").installation).toBe("pose-libre");
    expect(d("Four", [{ label: "Type d'installation", value: "Posable" }]).installation).toBe("pose-libre");
  });
  it("stays unknown when nothing or both are written", () => {
    expect(d("Four électrique ITIMAT 50L – Double vitrage").installation).toBeNull();
    expect(d("Four encastrable ou posable").installation).toBeNull();
  });
});

describe("clean helpers", () => {
  it("keeps known values only", () => {
    expect(cleanFinishes(["noir", "violet", "inox", "noir"])).toEqual(["inox", "noir"]);
    expect(cleanStyles(["beldi", "baroque"])).toEqual(["beldi"]);
    expect(cleanFinishes("inox")).toEqual([]);
  });
});

describe("landing slugs", () => {
  it("round-trips", () => {
    for (const k of [{ scope: "cuisine", finish: "inox", builtIn: false }, { scope: "electromenager", finish: "blanc", builtIn: false }, { scope: "plaques-de-cuisson", finish: "noir", builtIn: true }] as const) {
      expect(parseLandingSlug(landingSlug(k))).toEqual(k);
    }
  });
  it("refuses unknown finishes and odd input", () => {
    expect(parseLandingSlug("cuisine-violet")).toBeNull();
    expect(parseLandingSlug("inox")).toBeNull();
    expect(parseLandingSlug("Cuisine-Inox")).toBeNull();
  });
});

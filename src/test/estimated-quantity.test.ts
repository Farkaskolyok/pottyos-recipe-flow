import { describe, expect, it } from "vitest";
import { buildDocs, packagingWeight } from "@/lib/recipe/documents";
import { buildDataset, DEFAULT_SETTINGS } from "@/lib/recipe/engine";
import { demoPackageProduct } from "@/lib/recipe/demo";
import { DEMO_DICTIONARY } from "@/lib/recipe/dictionary";

describe("demo estimated quantity", () => {
  it("adds only the estimated-quantity symbol to demo weight", () => {
    expect(packagingWeight("30 g", true)).toBe("30 g ℮");
    expect(packagingWeight("", true)).toBe("℮");
  });
  it("does not add a quantity symbol to real products", () => {
    expect(packagingWeight("30 g", false)).toBe("30 g");
    expect(packagingWeight("", false)).toBe("—");
  });
  it("shares the demo marking across preview and Word without a plant identifier", () => {
    const p = demoPackageProduct(DEMO_DICTIONARY, "Teszt");
    const ds = buildDataset(p, DEMO_DICTIONARY, DEFAULT_SETTINGS);
    const docs = buildDocs(p, ds, DEMO_DICTIONARY, DEFAULT_SETTINGS);
    const weight = docs.pack.blocks.find((b) => b.type === "para" && b.field === "productWeight");
    if (weight?.type !== "para") throw new Error("Weight missing");
    expect(weight.text).toBe(docs.pack.fields.productWeight);
    expect(weight.text).toContain("℮");
    expect(docs.pack.fields.healthMarkNo).toBe("");
  });
});

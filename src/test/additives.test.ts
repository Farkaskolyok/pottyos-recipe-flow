import { describe, expect, it } from "vitest";
import { isAdditive } from "@/lib/recipe/additives";
import type { ResolvedIngredient } from "@/lib/recipe/types";

const ing = (name: string, code = ""): ResolvedIngredient => ({
  raw: { row: 1, name, code } as ResolvedIngredient["raw"],
  status: "recognized",
  entryId: null,
  percentage: 1,
});

describe("adalékanyagok külön csoportban", () => {
  it("E-szám alapján adalék", () => expect(isAdditive(ing("Pektin E440"))).toBe(true));
  it("funkciónév alapján adalék", () =>
    expect(isAdditive(ing("Emulgeálószer (napraforgó lecitin)"))).toBe(true));
  it("alapanyag nem adalék", () => expect(isAdditive(ing("Sovány túró"))).toBe(false));
  it("cukor nem adalék", () => expect(isAdditive(ing("Kristálycukor"))).toBe(false));
});

import { riPercent } from "@/lib/recipe/documents";
describe("tápértékjelölő ovál", () => {
  it("RI% = kJ / 8400", () => expect(riPercent(420)).toBe("5%"));
});

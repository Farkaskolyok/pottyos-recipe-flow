import { beforeAll, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import JSZip from "jszip";
import { parseWorkbook } from "@/lib/recipe/parse";
import { buildDemoWorkbook, DEMO_RECIPES, newProduct } from "@/lib/recipe/demo";
import { DEMO_DICTIONARY } from "@/lib/recipe/dictionary";
import { buildDataset, DEFAULT_SETTINGS } from "@/lib/recipe/engine";
import { buildDocs, crossCheck, packDocs } from "@/lib/recipe/documents";
import { fillMaster, MASTER_FILES } from "@/lib/recipe/docxTemplate";
import {
  addPack,
  packFileName,
  packsMissingWeight,
  removePack,
  setPrimary,
  updatePack,
} from "@/lib/recipe/packs";
import {
  intendedDiffLabels,
  listDocOverrides,
  removeDocOverride,
  setDocOverride,
} from "@/lib/recipe/docOverrides";
import { compareValues, makeSnapshot, snapshotValues } from "@/lib/recipe/versions";
import { fixTarget } from "@/lib/recipe/fixes";
import { withAdminAudit } from "@/lib/recipe/adminAudit";
import type { Product } from "@/lib/recipe/types";

beforeAll(() => {
  vi.stubGlobal("fetch", async (url: string) => {
    const f = Object.values(MASTER_FILES).find((x) => String(url).endsWith(x.file));
    if (!f) return new Response("", { status: 404 });
    const b = readFileSync(resolve(__dirname, "../../public/templates", f.file));
    return new Response(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  });
});

const dict = DEMO_DICTIONARY;
const S = DEFAULT_SETTINGS;
const mk = (i = 0): Product => {
  const p = newProduct(
    parseWorkbook(buildDemoWorkbook(DEMO_RECIPES[i]!), "t.xlsx", 1),
    dict,
    "Gergely",
  );
  return { ...p, isDemo: false };
};
const withPacks = () => {
  let list = addPack([], { label: "30 g", netWeightG: 30 });
  list = addPack(list, {
    label: "10 × 30 g",
    netWeightG: 30,
    pieces: 10,
    barcode: "5990000000001",
  });
  return { ...mk(), packSizes: list };
};
const build = (p: Product) => {
  const ds = buildDataset(p, dict, S);
  return { ds, docs: buildDocs(p, ds, dict, S) };
};

describe("multiple pack sizes", () => {
  it("first pack becomes primary; set/remove keep exactly one primary", () => {
    let l = addPack([], { label: "30 g", netWeightG: 30 });
    l = addPack(l, { label: "50 g", netWeightG: 50 });
    expect(l.filter((k) => k.primary).map((k) => k.label)).toEqual(["30 g"]);
    l = setPrimary(l, l[1]!.id);
    expect(l.filter((k) => k.primary).map((k) => k.label)).toEqual(["50 g"]);
    l = removePack(l, l[1]!.id);
    expect(l[0]!.primary).toBe(true);
    l = updatePack(l, l[0]!.id, { barcode: "123" });
    expect(l[0]!.barcode).toBe("123");
  });
  it("Késztermék specifikáció: one document with all pack sizes", () => {
    const { docs } = build(withPacks());
    expect(docs.spec.fields.weightValue).toBe("30 g / 10 × 30");
  });
  it("Szövegterv: one document per pack size with its own file name", () => {
    const p = withPacks();
    const { docs } = build(p);
    const per = packDocs(docs.pack, p, "Pottyos Rudi");
    expect(per.map((x) => x.doc.fileName)).toEqual([
      "Pottyos_Rudi_30g_Szovegterv.docx",
      "Pottyos_Rudi_10x30g_Szovegterv.docx",
    ]);
    expect(per[1]!.doc.fields.productWeight).toBe("10 × 30 g");
    expect(per[1]!.doc.fields.barcode).toBe("5990000000001");
  });
  it("missing net weight is never invented and is reported", () => {
    const p = { ...mk(), packSizes: addPack([], { label: "Családi" }) };
    expect(packsMissingWeight(p).length).toBe(1);
    expect(packDocs(build(p).docs.pack, p, "X")[0]!.doc.fields.productWeight).toBe("Családi");
    expect(fixTarget({ id: "pack-weight", level: "error", text: "" })).toMatchObject({
      step: "Adatok",
      anchor: "packs",
    });
  });
  it("pack Word export has no unresolved placeholders", async () => {
    const p = withPacks();
    const { docs } = build(p);
    const d = packDocs(docs.pack, p, "Pottyos Rudi")[1]!.doc;
    const blob = await fillMaster("pack", d.fields, d.rich, { draft: true });
    const xml = await (
      await JSZip.loadAsync(await blob.arrayBuffer())
    )
      .file("word/document.xml")!
      .async("string");
    expect(xml).not.toContain("{{");
    expect(xml.replace(/<[^>]+>/g, "")).toContain("10 × 30 g");
  });
  it("file name is ASCII-safe", () => {
    expect(packFileName("Pöttyös Túró Rudi", { id: "a", label: "30 g", netWeightG: 30 })).toBe(
      "Pottyos_Turo_Rudi_30g_Szovegterv.docx",
    );
  });
});

describe("document-specific overrides", () => {
  it("reason is required", () => {
    expect(() => setDocOverride(mk(), "pack", "productName", "A", "B", "U", " ")).toThrow();
  });
  it("only the chosen document changes; master, user, time, reason are stored", () => {
    const p = setDocOverride(
      mk(),
      "pack",
      "productName",
      "Master",
      "Csak csomagolásra",
      "Anna",
      "Marketing",
      "2026-11-29T10:00:00.000Z",
    );
    const o = listDocOverrides(p)[0]!;
    expect(o).toEqual({
      doc: "pack",
      field: "productName",
      master: "Master",
      value: "Csak csomagolásra",
      by: "Anna",
      at: "2026-11-29T10:00:00.000Z",
      reason: "Marketing",
    });
    const { docs } = build(p);
    expect(docs.pack.used["Terméknév"]).toBe("Csak csomagolásra");
    expect(docs.spec.used["Terméknév"]).not.toBe("Csak csomagolásra");
    expect(docs.spec.fields.productName).not.toBe("Csak csomagolásra");
    const diffs = crossCheck(docs).filter((d) => !intendedDiffLabels(p).has(d.field));
    expect(diffs.find((d) => d.field === "Terméknév")).toBeUndefined();
    expect(listDocOverrides(removeDocOverride(p, "pack", "productName"))).toEqual([]);
  });
});

describe("version comparison", () => {
  it("shows only changed fields, grouped", () => {
    const p = mk();
    const snap = makeSnapshot(p, buildDataset(p, dict, S), "Gergely");
    const q: Product = {
      ...p,
      overrides: {
        ...p.overrides,
        storage: {
          value: "Hűvös helyen",
          previous: "",
          by: "Anna",
          at: "2026-11-29T10:00:00.000Z",
        },
      },
      packSizes: addPack([], { label: "30 g", netWeightG: 30 }),
    };
    const ch = compareValues(snap.values, snapshotValues(q, buildDataset(q, dict, S)));
    expect(ch.length).toBe(2);
    expect(ch.map((c) => c.group)).toEqual(["Termékadatok", "Csomagolás"]);
    expect(ch[0]!.next).toContain("Hűvös helyen");
    expect(compareValues(snap.values, snap.values)).toEqual([]);
  });
});

describe("sugar-free flag", () => {
  it("does not change nutrition (no invented calculation)", () => {
    const p = mk();
    const a = buildDataset(p, dict, S).nutrition.map((n) => n.per100.display);
    const b = buildDataset({ ...p, sugarFree: true }, dict, S).nutrition.map(
      (n) => n.per100.display,
    );
    expect(b).toEqual(a);
  });
});

describe("smart navigation: no dead JAVÍTÁS", () => {
  it("every open issue of every demo product points to a real section", () => {
    for (let i = 0; i < DEMO_RECIPES.length; i++) {
      const p = mk(i);
      p.overrides.productWeight = { value: "", previous: "", by: "T", at: "" };
      for (const c of buildDataset(p, dict, S).checks.filter((x) => x.level !== "ok")) {
        const t = fixTarget(c);
        expect(t.anchor, c.id).toBeTruthy();
        expect(t.step, c.id).not.toBe("Ellenőrzés");
      }
    }
  });
});

describe("admin audit", () => {
  it("logs who changed what", () => {
    const s = withAdminAudit(
      { ...S, userName: "Admin" },
      "Szótár módosítva: Cukor",
      "2026-11-29T10:00:00.000Z",
    );
    expect(s.adminAudit).toEqual([
      { at: "2026-11-29T10:00:00.000Z", by: "Admin", text: "Szótár módosítva: Cukor" },
    ]);
  });
});

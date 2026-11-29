import type { Dataset } from "./engine";
import type { Product } from "./types";
import { huNumber } from "./format";
import { packList, packText } from "./packs";

export const CHANGE_GROUPS = [
  "Termékadatok",
  "Alapanyagok",
  "Tápérték",
  "Allergének",
  "Csomagolás",
  "Dokumentumadatok",
] as const;
export type ChangeGroup = (typeof CHANGE_GROUPS)[number];

export interface VersionSnapshot {
  version: string;
  at: string;
  by: string;
  /** "Group|Label" → displayed value */
  values: Record<string, string>;
}

export interface Change {
  group: ChangeGroup;
  field: string;
  previous: string;
  next: string;
  at?: string;
  by?: string;
}

const PACK_KEYS = new Set(["packaging", "storageMode", "productWeight", "servingSize"]);

/** Flatten the product + dataset into comparable displayed values. */
export function snapshotValues(p: Product, ds: Dataset): Record<string, string> {
  const v: Record<string, string> = {};
  const put = (g: ChangeGroup, label: string, val: string) => {
    v[`${g}|${label}`] = val ?? "";
  };
  for (const [k, b] of Object.entries(ds.basics)) {
    if (k === "allergenList") continue;
    put(PACK_KEYS.has(k) ? "Csomagolás" : "Termékadatok", b.label, String(b.display ?? ""));
  }
  put("Termékadatok", "Összetevők", ds.ingredientText);
  put("Termékadatok", "Cukormentes termék", p.sugarFree ? "igen" : "nem");
  for (const i of p.ingredients) put("Alapanyagok", i.raw.name, `${huNumber(i.percentage, 2)} %`);
  for (const n of ds.nutrition) put("Tápérték", n.per100.label, String(n.per100.display ?? ""));
  put("Allergének", "Allergének", ds.allergens.join(", "));
  for (const k of packList(p))
    put(
      "Csomagolás",
      `Kiszerelés: ${k.label}`,
      [packText(k), k.barcode, k.primary ? "elsődleges" : ""].filter(Boolean).join(" · "),
    );
  for (const [k, o] of Object.entries(p.overrides))
    if (k.startsWith("doc.")) put("Dokumentumadatok", k.slice(4), o.value);
  return v;
}

export function makeSnapshot(p: Product, ds: Dataset, by: string, at = new Date().toISOString()) {
  return { version: p.docVersion, at, by, values: snapshotValues(p, ds) } satisfies VersionSnapshot;
}

export const lastSnapshot = (p: Product) => p.snapshots?.[p.snapshots.length - 1];

/** Only changed fields between the previous snapshot and the current values. */
export function compareValues(
  prev: Record<string, string>,
  cur: Record<string, string>,
  meta: (group: ChangeGroup, field: string) => { at?: string; by?: string } = () => ({}),
): Change[] {
  const keys = [...new Set([...Object.keys(prev), ...Object.keys(cur)])];
  const out: Change[] = [];
  for (const key of keys) {
    const a = prev[key] ?? "";
    const b = cur[key] ?? "";
    if (a === b) continue;
    const [group, ...rest] = key.split("|");
    const field = rest.join("|");
    out.push({
      group: group as ChangeGroup,
      field,
      previous: a,
      next: b,
      ...meta(group as ChangeGroup, field),
    });
  }
  return out.sort(
    (x, y) =>
      CHANGE_GROUPS.indexOf(x.group) - CHANGE_GROUPS.indexOf(y.group) ||
      x.field.localeCompare(y.field),
  );
}

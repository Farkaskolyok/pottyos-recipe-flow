import type { Destination } from "./engine";
import type { Product } from "./types";

/** Fields that may get an explicit document-specific value. Label = used-key in documents. */
export const OVERRIDABLE: { key: string; label: string; used: string }[] = [
  { key: "productName", label: "Terméknév", used: "Terméknév" },
  { key: "description", label: "Termékleírás", used: "Termékleírás" },
  { key: "productWeight", label: "Tömeg", used: "Tömeg" },
  { key: "storage", label: "Tárolás", used: "Tárolás" },
  { key: "shelfLife", label: "Minőségmegőrzés", used: "Minőségmegőrzés" },
  { key: "manufacturer", label: "Gyártó", used: "Gyártó" },
];

export interface DocOverride {
  doc: Destination;
  field: string;
  master: string;
  value: string;
  by: string;
  at: string;
  reason: string;
}

export const docKey = (d: Destination, field: string) => `doc.${d}.${field}`;

export function listDocOverrides(p: Product): DocOverride[] {
  return Object.entries(p.overrides)
    .filter(([k]) => /^doc\.(sheet|spec|pack)\./.test(k))
    .map(([k, o]) => {
      const [, doc, field] = k.split(".");
      return {
        doc: doc as Destination,
        field: field!,
        master: o.previous,
        value: o.value,
        by: o.by,
        at: o.at,
        reason: o.note ?? "",
      };
    });
}

/** Explicit override. Reason is required – differences are never created silently. */
export function setDocOverride(
  p: Product,
  d: Destination,
  field: string,
  master: string,
  value: string,
  by: string,
  reason: string,
  at = new Date().toISOString(),
): Product {
  if (!reason.trim()) throw new Error("Az eltérés oka kötelező.");
  if (!value.trim()) throw new Error("Az eltérő érték nem lehet üres.");
  return {
    ...p,
    overrides: {
      ...p.overrides,
      [docKey(d, field)]: { value, previous: master, by, at, note: reason },
    },
  };
}

export function removeDocOverride(p: Product, d: Destination, field: string): Product {
  const { [docKey(d, field)]: _, ...rest } = p.overrides;
  return { ...p, overrides: rest };
}

/** Used-labels that differ on purpose (explicit override) – not reported as cross-document diffs. */
export function intendedDiffLabels(p: Product): Set<string> {
  const keys = new Set(listDocOverrides(p).map((o) => o.field));
  return new Set(OVERRIDABLE.filter((o) => keys.has(o.key)).map((o) => o.used));
}

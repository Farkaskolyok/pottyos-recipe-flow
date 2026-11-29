import type { Product } from "./types";
import { huNumber, uid } from "./format";

/** One pack size (kiszerelés). Values are only what the user / recipe gave – never invented. */
export interface PackSize {
  id: string;
  /** free label, e.g. "30 g" or "10 × 30 g" */
  label: string;
  /** net weight of one piece in grams */
  netWeightG?: number;
  /** pieces in the pack (multipack), e.g. 10 */
  pieces?: number;
  barcode?: string;
  primary?: boolean;
}

export const packList = (p: Pick<Product, "packSizes">): PackSize[] => p.packSizes ?? [];

/** Human text of the pack: "10 × 30 g", "30 g" or the label when the weight is missing. */
export function packText(k: PackSize): string {
  if (k.netWeightG == null) return k.label.trim();
  const w = `${huNumber(k.netWeightG, k.netWeightG % 1 ? 1 : 0)} g`;
  return k.pieces && k.pieces > 1 ? `${k.pieces} × ${w}` : w;
}

/** File-name-safe pack token: "10x30g", "30g". */
export function packToken(k: PackSize): string {
  return packText(k)
    .replace(/\s*×\s*/g, "x")
    .replace(/,/g, ".")
    .replace(/\s+/g, "")
    .replace(/[^\p{L}\p{N}.x]+/gu, "_");
}

export function packFileName(productName: string, k: PackSize): string {
  const safe = (productName || "termek")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "_")
    .replace(/^_+|_+$/g, "");
  return `${safe}_${packToken(k)}_Szovegterv.docx`;
}

export function addPack(list: PackSize[], data: Omit<PackSize, "id">): PackSize[] {
  const next = [...list, { ...data, id: uid() }];
  return ensurePrimary(data.primary ? setPrimary(next, next[next.length - 1]!.id) : next);
}

export function updatePack(list: PackSize[], id: string, patch: Partial<PackSize>): PackSize[] {
  const next = list.map((k) => (k.id === id ? { ...k, ...patch, id } : k));
  return patch.primary ? setPrimary(next, id) : ensurePrimary(next);
}

export function removePack(list: PackSize[], id: string): PackSize[] {
  return ensurePrimary(list.filter((k) => k.id !== id));
}

export function setPrimary(list: PackSize[], id: string): PackSize[] {
  return list.map((k) => ({ ...k, primary: k.id === id }));
}

function ensurePrimary(list: PackSize[]): PackSize[] {
  if (!list.length || list.some((k) => k.primary)) return list;
  return list.map((k, i) => ({ ...k, primary: i === 0 }));
}

/** Pack sizes with problems (missing net weight). Used for validation. */
export const packsMissingWeight = (p: Pick<Product, "packSizes">) =>
  packList(p).filter((k) => k.netWeightG == null);

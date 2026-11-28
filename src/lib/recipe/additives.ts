import type { DictionaryEntry, ResolvedIngredient } from "./types";
import { norm } from "./format";

const E_NUMBER = /\bE[\s-]?\d{3,4}[a-z]?\b/i;
const ADDITIVE_WORDS = [
  "adalek",
  "additive",
  "emulgealo",
  "emulsifier",
  "surito",
  "thickener",
  "stabilizalo",
  "stabiliser",
  "stabilizer",
  "tartositoszer",
  "preservative",
  "savanyusagot szabalyozo",
  "acidity regulator",
  "edesitoszer",
  "sweetener",
  "szinezek",
  "colour",
  "color",
  "antioxidans",
  "antioxidant",
  "zseleszito",
  "gelling",
  "aroma",
  "flavouring",
  "flavoring",
];

/** Deterministic: dictionary group, E-number or additive function word in name/code. */
export function isAdditive(i: ResolvedIngredient, e?: DictionaryEntry): boolean {
  const texts = [i.raw.name, i.raw.code ?? "", e?.packagingName ?? "", e?.canonicalName ?? ""];
  if (e?.group && /adal[eé]k|additive/i.test(e.group)) return true;
  if (texts.some((t) => E_NUMBER.test(t))) return true;
  const n = norm(texts.join(" "));
  return ADDITIVE_WORDS.some((w) => new RegExp(`\\b${w}`).test(n));
}

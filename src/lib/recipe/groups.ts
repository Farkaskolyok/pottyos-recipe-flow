export interface ProductGroup {
  id: string;
  name: string;
  parent?: string;
}

export const DEFAULT_GROUPS: ProductGroup[] = [
  { id: "szendvicskrem", name: "Szendvicskrém" },
  { id: "rudi", name: "Rudi" },
  { id: "rudi-plb", name: "PLB", parent: "rudi" },
  { id: "rudi-ptr", name: "PTR", parent: "rudi" },
  { id: "kremturo", name: "Krémtúró" },
];

export function allGroups(custom: ProductGroup[] | undefined): ProductGroup[] {
  const ids = new Set(DEFAULT_GROUPS.map((g) => g.id));
  return [...DEFAULT_GROUPS, ...(custom ?? []).filter((g) => !ids.has(g.id))];
}

export function groupLabel(groups: ProductGroup[], id: string | undefined): string {
  const g = groups.find((x) => x.id === id);
  if (!g) return "";
  const p = g.parent ? groups.find((x) => x.id === g.parent) : undefined;
  return p ? `${p.name} – ${g.name}` : g.name;
}

/** Products in the group or any of its subgroups */
export function inGroup(groups: ProductGroup[], productGroup: string | undefined, id: string) {
  if (!productGroup) return false;
  if (productGroup === id) return true;
  return groups.find((g) => g.id === productGroup)?.parent === id;
}

export function slugGroup(name: string): string {
  return (
    "g-" +
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
  );
}

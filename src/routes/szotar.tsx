import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Pencil, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { withAdminAudit } from "@/lib/recipe/adminAudit";
import type { DictionaryEntry } from "@/lib/recipe/types";
import { AdminAuditList } from "@/components/rf/AdminAuditList";
import { Input } from "@/components/ui/input";
import { useStore } from "@/lib/store";
import { norm } from "@/lib/recipe/format";
import { DesktopHint, PageHeader } from "@/components/rf/ui";

export const Route = createFileRoute("/szotar")({
  head: () => ({
    meta: [
      { title: "Alapanyag szótár – PÖTTYÖS RecipeFlow" },
      {
        name: "description",
        content: "Technikai alapanyagnevek, aliasok és jóváhagyott csomagolási megnevezések.",
      },
      { property: "og:title", content: "Alapanyag szótár – PÖTTYÖS RecipeFlow" },
      { property: "og:description", content: "Jóváhagyott alapanyag terminológia." },
    ],
  }),
  component: Dictionary,
});

function Dictionary() {
  const { dictionary, admin, upsertEntry, settings, setSettings } = useStore();
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<string | null>(null);
  const n = norm(q);
  const list = dictionary.filter(
    (d) =>
      !n ||
      norm([d.technicalName, d.packagingName, d.materialCode, ...d.aliases].join(" ")).includes(n),
  );
  return (
    <div>
      <PageHeader title="Alapanyag szótár" />
      <DesktopHint />
      <div className="relative mb-5">
        <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Keresés név, alias vagy anyagkód szerint"
          className="h-11 rounded-full pl-10"
        />
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {list.map((d) => (
          <li key={d.id} className="rounded-2xl border p-4">
            {edit === d.id ? (
              <EntryForm
                d={d}
                onCancel={() => setEdit(null)}
                onSave={(next, what) => {
                  upsertEntry(next);
                  setSettings(
                    withAdminAudit(settings, `Szótár módosítva: ${d.technicalName} – ${what}`),
                  );
                  setEdit(null);
                }}
              />
            ) : (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold">{d.technicalName}</div>
                    <div className="text-sm">
                      Csomagoláson: <b>{d.packagingName}</b>
                    </div>
                  </div>
                  <span className="flex items-center gap-1">
                    <span className="rounded-md bg-muted px-2 py-0.5 text-xs">
                      {d.materialCode ?? "—"}
                    </span>
                    {admin && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-7"
                        aria-label={`${d.technicalName} szerkesztése`}
                        onClick={() => setEdit(d.id)}
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                    )}
                  </span>
                </div>
                {d.aliases.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {d.aliases.map((a) => (
                      <span
                        key={a}
                        className="rounded-full border px-2 py-0.5 text-xs text-muted-foreground"
                      >
                        {a}
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  {d.group && <span>Csoport: {d.group}</span>}
                  {d.allergen && (
                    <span className="font-semibold text-primary">Allergén: {d.allergen}</span>
                  )}
                  <span>Százalék: {d.showPercentage ? "igen" : "nem"}</span>
                  {d.subIngredients && <span>Összetevői: {d.subIngredients}</span>}
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
      <AdminAuditList filter="Szótár" />
    </div>
  );
}

function EntryForm({
  d,
  onSave,
  onCancel,
}: {
  d: DictionaryEntry;
  onSave: (next: DictionaryEntry, what: string) => void;
  onCancel: () => void;
}) {
  const [pack, setPack] = useState(d.packagingName);
  const [aliases, setAliases] = useState(d.aliases.join(", "));
  const [allergen, setAllergen] = useState(d.allergen ?? "");
  const [group, setGroup] = useState(d.group ?? "");
  return (
    <form
      className="grid gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const next: DictionaryEntry = {
          ...d,
          packagingName: pack.trim() || d.packagingName,
          aliases: aliases
            .split(",")
            .map((a) => a.trim())
            .filter(Boolean),
        };
        if (allergen.trim()) next.allergen = allergen.trim();
        else delete next.allergen;
        if (group.trim()) next.group = group.trim();
        else delete next.group;
        const what = [
          pack !== d.packagingName && `csomagoláson: ${d.packagingName} → ${pack}`,
          aliases !== d.aliases.join(", ") && "aliasok",
          allergen !== (d.allergen ?? "") && `allergén: ${allergen || "—"}`,
          group !== (d.group ?? "") && `csoport: ${group || "—"}`,
        ]
          .filter(Boolean)
          .join(", ");
        if (!what) return onCancel();
        onSave(next, what);
      }}
    >
      <div className="font-semibold">{d.technicalName}</div>
      <Input
        aria-label="Csomagoláson"
        value={pack}
        onChange={(e) => setPack(e.target.value)}
        placeholder="Csomagoláson"
      />
      <Input
        aria-label="Aliasok"
        value={aliases}
        onChange={(e) => setAliases(e.target.value)}
        placeholder="Aliasok, vesszővel"
      />
      <Input
        aria-label="Allergén"
        value={allergen}
        onChange={(e) => setAllergen(e.target.value)}
        placeholder="Allergén"
      />
      <Input
        aria-label="Csoport"
        value={group}
        onChange={(e) => setGroup(e.target.value)}
        placeholder="Csoport"
      />
      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          Mégse
        </Button>
        <Button type="submit" size="sm" className="rounded-full">
          Mentés
        </Button>
      </div>
    </form>
  );
}

import { DemoBadge, ModeSwitch } from "@/components/rf/ModeSwitch";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, ChevronRight, ArrowLeft, Bell, FolderPlus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { allGroups, groupLabel, inGroup, slugGroup } from "@/lib/recipe/groups";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { buildDataset } from "@/lib/recipe/engine";
import { huDate } from "@/lib/recipe/format";
import { StatusPill } from "@/components/rf/ui";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PÖTTYÖS RecipeFlow – Főoldal" },
      {
        name: "description",
        content: "Gyártmánylap, termékspecifikáció és csomagolási szöveg egy receptből.",
      },
      { property: "og:title", content: "PÖTTYÖS RecipeFlow" },
      {
        property: "og:description",
        content: "Egy recept. Egy ellenőrzött adatforrás. Minden szükséges dokumentum.",
      },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { group?: string } =>
    typeof s["group"] === "string" ? { group: s["group"] } : {},
  component: Home,
});

function Home() {
  const {
    products: allProducts,
    dictionary,
    settings,
    rawSettings,
    setSettings,
    ready,
  } = useStore();
  const { group } = Route.useSearch();
  const groups = useMemo(() => allGroups(rawSettings.productGroups), [rawSettings.productGroups]);
  const products = useMemo(
    () => (group ? allProducts.filter((p) => inGroup(groups, p.productGroup, group)) : allProducts),
    [allProducts, group, groups],
  );
  const waiting = allProducts.filter(
    (p) => p.status !== "approved" && p.checkedBy && p.checkedBy !== settings.userName,
  );
  const stats = useMemo(() => {
    const s = { draft: 0, review: 0, approved: 0, error: 0 };
    for (const p of products) {
      if (p.status === "approved") s.approved++;
      else if (buildDataset(p, dictionary, settings).counts.error) s.error++;
      else if (p.status === "review") s.review++;
      else s.draft++;
    }
    return s;
  }, [products, dictionary, settings]);

  if (!group)
    return (
      <GroupPicker
        groups={groups}
        counts={(id) => allProducts.filter((p) => inGroup(groups, p.productGroup, id)).length}
        waiting={waiting.length}
        onAdd={(name, parent) => {
          const id = slugGroup(name + (parent ? "-" + parent : ""));
          if (groups.some((g) => g.id === id)) {
            toast.error("Ilyen termékcsoport már van");
            return;
          }
          setSettings({
            ...rawSettings,
            productGroups: [
              ...(rawSettings.productGroups ?? []),
              { id, name, ...(parent ? { parent } : {}) },
            ],
          });
          toast.success("Termékcsoport létrehozva");
        }}
      />
    );

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <Link
          to="/"
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Termékcsoportok
        </Link>
        <ModeSwitch />
      </div>
      <section className="mb-10">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          <span className="text-primary">PÖTTYÖS</span> RecipeFlow
        </h1>
        <p className="mt-1 text-lg font-semibold">{groupLabel(groups, group)}</p>
      </section>
      <WaitingNotice count={waiting.length} />

      <section className="mb-10 flex flex-col items-start gap-6 rounded-3xl bg-accent p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <h2 className="text-xl font-bold">Új termék</h2>
        <Button asChild size="lg" className="h-12 rounded-full px-6 text-base">
          <Link to="/uj" search={{ group }}>
            <Plus className="size-5" /> Új termék feldolgozása
          </Link>
        </Button>
      </section>

      <section className="mb-10 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Feldolgozás alatt", stats.draft, "text-foreground"],
          ["Ellenőrzésre vár", stats.review, "text-warning"],
          ["Jóváhagyva", stats.approved, "text-success"],
          ["Hibás / hiányos", stats.error, "text-destructive"],
        ].map(([l, v, c]) => (
          <div key={l as string} className="rounded-2xl border p-4">
            <div className={`text-3xl font-bold ${c}`}>{ready ? v : "–"}</div>
            <div className="mt-1 text-sm text-muted-foreground">{l}</div>
          </div>
        ))}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">Legutóbbi termékek</h2>
        {ready && products.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-10 text-center">
            <p className="text-muted-foreground">Még nincs feldolgozott termék.</p>
            <Button asChild className="mt-4 rounded-full">
              <Link to="/uj" search={{ group }}>
                <Plus className="size-4" /> Új termék
              </Link>
            </Button>
          </div>
        ) : (
          <ul className="divide-y rounded-2xl border">
            {products.slice(0, 6).map((p) => (
              <li key={p.id}>
                <Link
                  to="/termekek/$id"
                  params={{ id: p.id }}
                  className="flex items-center gap-4 px-4 py-3.5 hover:bg-muted/60"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 truncate font-semibold">
                      {p.isDemo && <DemoBadge />}
                      {String(
                        p.overrides.productName?.value ??
                          p.raw.meta.productName?.value ??
                          p.raw.fileName,
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {p.docVersion} · {huDate(p.updatedAt)}
                    </div>
                  </div>
                  <StatusPill status={p.status} />
                  <ChevronRight className="size-4 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function WaitingNotice({ count }: { count: number }) {
  if (!count) return null;
  return (
    <Link
      to="/termekek"
      className="mb-6 flex items-center gap-3 rounded-2xl border border-warning bg-warning/10 px-4 py-3 font-semibold"
    >
      <Bell className="size-5 text-warning" />
      {count} termék jóváhagyásra vár
      <ChevronRight className="ml-auto size-4" />
    </Link>
  );
}

function GroupPicker({
  groups,
  counts,
  waiting,
  onAdd,
}: {
  groups: import("@/lib/recipe/groups").ProductGroup[];
  counts: (id: string) => number;
  waiting: number;
  onAdd: (name: string, parent?: string) => void;
}) {
  const [name, setName] = useState("");
  const [parent, setParent] = useState("");
  const top = groups.filter((g) => !g.parent);
  return (
    <div>
      <div className="mb-4 flex justify-end">
        <ModeSwitch />
      </div>
      <section className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          <span className="text-primary">PÖTTYÖS</span> RecipeFlow
        </h1>
      </section>
      <WaitingNotice count={waiting} />
      <h2 className="mb-3 text-lg font-bold">Termékcsoportok</h2>
      <div className="mb-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {top.map((g) => {
          const subs = groups.filter((x) => x.parent === g.id);
          return (
            <div key={g.id} className="rounded-2xl border p-4">
              <Link
                to="/"
                search={{ group: g.id }}
                className="flex items-center justify-between text-xl font-bold hover:text-primary"
              >
                {g.name}
                <span className="text-sm font-normal text-muted-foreground">
                  {counts(g.id)} termék
                </span>
              </Link>
              {subs.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {subs.map((s) => (
                    <Link
                      key={s.id}
                      to="/"
                      search={{ group: s.id }}
                      className="rounded-full bg-accent px-4 py-1.5 font-semibold hover:bg-primary hover:text-primary-foreground"
                    >
                      {s.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <form
        className="flex flex-wrap items-center gap-2 rounded-2xl border border-dashed p-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          onAdd(name.trim(), parent || undefined);
          setName("");
          setParent("");
        }}
      >
        <FolderPlus className="size-5 text-muted-foreground" />
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Új termékcsoport neve"
          className="h-10 max-w-xs"
        />
        <select
          value={parent}
          onChange={(e) => setParent(e.target.value)}
          className="h-10 rounded-md border bg-background px-3 text-sm"
          aria-label="Főcsoport"
        >
          <option value="">Önálló csoport</option>
          {top.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name} alcsoportja
            </option>
          ))}
        </select>
        <Button type="submit" className="rounded-full">
          Létrehozás
        </Button>
      </form>
      <Link
        to="/termekek"
        className="mt-6 inline-block text-sm text-muted-foreground hover:text-foreground"
      >
        Összes termék →
      </Link>
    </div>
  );
}

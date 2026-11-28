import { Link } from "@tanstack/react-router";
import { useStore } from "@/lib/store";
import { huDate } from "@/lib/recipe/format";
import { PageHeader, StatusPill } from "@/components/rf/ui";
import { DemoBadge } from "@/components/rf/ModeSwitch";

export const DOC_TYPES = {
  specifikaciok: "Specifikációk",
  szovegtervek: "Szövegtervek",
  gyartmanylapok: "Gyártmánylapok",
  egyeb: "Egyéb",
} as const;
export type Tipus = keyof typeof DOC_TYPES;

export function docHead(t: Tipus) {
  const n = DOC_TYPES[t];
  return {
    meta: [
      { title: `${n} – PÖTTYÖS RecipeFlow` },
      { name: "description", content: `${n} termékenként.` },
      { property: "og:title", content: `${n} – PÖTTYÖS RecipeFlow` },
      { property: "og:description", content: `${n} termékenként.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}

export function DocList({ t }: { t: Tipus }) {
  const { products } = useStore();
  const name = (p: (typeof products)[number]) =>
    String(p.overrides.productName?.value ?? p.raw.meta.productName?.value ?? p.raw.fileName);

  if (t === "egyeb") {
    const rows = products.flatMap((p) =>
      (p.files ?? [])
        .filter(
          (f) => f.sourceType === "HISTORICAL_REFERENCE" || f.sourceType === "REGULATORY_SOURCE",
        )
        .map((f) => ({ p, f })),
    );
    return (
      <div>
        <PageHeader title={DOC_TYPES[t]} />
        {rows.length === 0 ? (
          <Empty />
        ) : (
          <ul className="divide-y rounded-2xl border">
            {rows.map(({ p, f }) => (
              <li key={f.id}>
                <Link
                  to="/termekek/$id"
                  params={{ id: p.id }}
                  search={{ lepes: "Források" }}
                  className="flex flex-col gap-0.5 px-4 py-3.5 hover:bg-muted/60"
                >
                  <span className="font-semibold">{f.name}</span>
                  <span className="text-sm text-muted-foreground">{name(p)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div>
      <PageHeader title={DOC_TYPES[t]} />
      {products.length === 0 ? (
        <Empty />
      ) : (
        <ul className="divide-y rounded-2xl border">
          {products.map((p) => (
            <li key={p.id}>
              <Link
                to="/termekek/$id"
                params={{ id: p.id }}
                search={{ lepes: "Dokumentumok" }}
                className="flex flex-wrap items-center gap-3 px-4 py-3.5 hover:bg-muted/60"
              >
                <span className="flex min-w-0 flex-1 items-center gap-2 font-semibold">
                  {p.isDemo && <DemoBadge />}
                  {name(p)}
                </span>
                <span className="text-sm text-muted-foreground">{p.docVersion}</span>
                <StatusPill status={p.status} />
                <span className="text-sm text-muted-foreground">{huDate(p.updatedAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Empty() {
  return (
    <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
      Nincs találat.
    </p>
  );
}

import { useStore } from "@/lib/store";
import { huDate } from "@/lib/recipe/format";
import { Panel } from "@/components/rf/ui";

/** Admin change log for one area. Hidden when there is nothing to show. */
export function AdminAuditList({ filter }: { filter: string }) {
  const { settings, admin } = useStore();
  const rows = (settings.adminAudit ?? [])
    .filter((a) => a.text.startsWith(filter))
    .slice(-20)
    .reverse();
  return (
    <Panel className="mt-6">
      <h2 className="mb-2 font-bold">Módosítási napló</h2>
      {!admin && (
        <p className="mb-2 text-xs text-muted-foreground">
          Módosítani csak admin jogosultsággal lehet.
        </p>
      )}
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nincs módosítás.</p>
      ) : (
        <ul className="divide-y text-sm">
          {rows.map((r, i) => (
            <li key={i} className="flex flex-wrap gap-x-4 py-1.5">
              <span className="w-24 text-muted-foreground">{huDate(r.at)}</span>
              <span className="w-32 font-medium">{r.by}</span>
              <span>{r.text}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

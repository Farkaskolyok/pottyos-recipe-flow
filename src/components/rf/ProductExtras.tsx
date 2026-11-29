import { useState } from "react";
import { Pencil, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Panel } from "@/components/rf/ui";
import type { Product } from "@/lib/recipe/types";
import type { Destination } from "@/lib/recipe/engine";
import { DOC_TITLES } from "@/lib/recipe/documents";
import { huDate } from "@/lib/recipe/format";
import {
  addPack,
  packList,
  packText,
  removePack,
  setPrimary,
  updatePack,
  type PackSize,
} from "@/lib/recipe/packs";
import {
  listDocOverrides,
  OVERRIDABLE,
  removeDocOverride,
  setDocOverride,
} from "@/lib/recipe/docOverrides";
import { CHANGE_GROUPS, type Change } from "@/lib/recipe/versions";

const num = (s: string) => {
  const n = Number(s.replace(",", ".").replace(/[^0-9.]/g, ""));
  return s.trim() && Number.isFinite(n) && n > 0 ? n : undefined;
};

/* ---------------- Kiszerelések ---------------- */

export function PackSizes({
  p,
  onChange,
}: {
  p: Product;
  onChange: (next: Product, note: string) => void;
}) {
  const list = packList(p);
  const [edit, setEdit] = useState<string | "new" | null>(null);
  const save = (packSizes: PackSize[], note: string) => onChange({ ...p, packSizes }, note);
  return (
    <Panel>
      <div data-anchor="packs" className="rounded-xl">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Kiszerelések</h2>
          <Button
            size="sm"
            variant="outline"
            className="rounded-full"
            onClick={() => setEdit("new")}
          >
            + Kiszerelés
          </Button>
        </div>
        {list.length === 0 && edit !== "new" && (
          <p className="text-sm text-muted-foreground">Nincs külön kiszerelés megadva.</p>
        )}
        <ul className="divide-y text-sm">
          {list.map((k) =>
            edit === k.id ? (
              <li key={k.id} className="py-2">
                <PackForm
                  init={k}
                  onCancel={() => setEdit(null)}
                  onSave={(d) => {
                    save(updatePack(list, k.id, d), `Kiszerelés módosítva: ${d.label}`);
                    setEdit(null);
                  }}
                />
              </li>
            ) : (
              <li
                key={k.id}
                data-anchor={`pack:${k.id}`}
                className="flex flex-wrap items-center gap-3 py-2"
              >
                <span className="min-w-24 font-semibold">{k.label}</span>
                <span className={k.netWeightG == null ? "font-semibold text-warning" : ""}>
                  {k.netWeightG == null ? "! nettó tömeg hiányzik" : packText(k)}
                </span>
                <span className="text-muted-foreground">{k.barcode || "vonalkód: —"}</span>
                {k.primary ? (
                  <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold">
                    Elsődleges
                  </span>
                ) : (
                  <button
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                    onClick={() =>
                      save(setPrimary(list, k.id), `Elsődleges kiszerelés: ${k.label}`)
                    }
                  >
                    <Star className="size-3.5" /> Elsődleges
                  </button>
                )}
                <span className="ml-auto flex gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`${k.label} szerkesztése`}
                    onClick={() => setEdit(k.id)}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`${k.label} törlése`}
                    onClick={() =>
                      window.confirm(`Törlöd a(z) ${k.label} kiszerelést?`) &&
                      save(removePack(list, k.id), `Kiszerelés törölve: ${k.label}`)
                    }
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </span>
              </li>
            ),
          )}
        </ul>
        {edit === "new" && (
          <PackForm
            onCancel={() => setEdit(null)}
            onSave={(d) => {
              save(addPack(list, d), `Kiszerelés hozzáadva: ${d.label}`);
              setEdit(null);
            }}
          />
        )}
      </div>
    </Panel>
  );
}

function PackForm({
  init,
  onSave,
  onCancel,
}: {
  init?: PackSize;
  onSave: (d: Omit<PackSize, "id">) => void;
  onCancel: () => void;
}) {
  const [label, setLabel] = useState(init?.label ?? "");
  const [net, setNet] = useState(init?.netWeightG != null ? String(init.netWeightG) : "");
  const [pcs, setPcs] = useState(init?.pieces != null ? String(init.pieces) : "");
  const [bar, setBar] = useState(init?.barcode ?? "");
  const [primary, setPrim] = useState(!!init?.primary);
  return (
    <form
      className="mt-2 grid gap-2 rounded-xl border p-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!label.trim()) return;
        const d: Omit<PackSize, "id"> = { label: label.trim(), primary };
        const n = num(net);
        const pc = num(pcs);
        if (n != null) d.netWeightG = n;
        if (pc != null) d.pieces = Math.round(pc);
        if (bar.trim()) d.barcode = bar.trim();
        onSave(d);
      }}
    >
      <Input
        aria-label="Megnevezés"
        placeholder="Megnevezés, pl. 10 × 30 g"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
      />
      <Input
        aria-label="Nettó tömeg (g)"
        placeholder="Nettó tömeg / db (g)"
        value={net}
        onChange={(e) => setNet(e.target.value)}
        inputMode="decimal"
      />
      <Input
        aria-label="Darab / csomag"
        placeholder="Darab / csomag (ha több)"
        value={pcs}
        onChange={(e) => setPcs(e.target.value)}
        inputMode="numeric"
      />
      <Input
        aria-label="Vonalkód"
        placeholder="Vonalkód (ha van)"
        value={bar}
        onChange={(e) => setBar(e.target.value)}
      />
      <label className="flex items-center gap-2 text-sm">
        <Checkbox checked={primary} onCheckedChange={(v) => setPrim(!!v)} /> Elsődleges kiszerelés
      </label>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Mégse
        </Button>
        <Button type="submit" size="sm" className="rounded-full">
          Mentés
        </Button>
      </div>
    </form>
  );
}

/* ---------------- Cukormentes ---------------- */

export const SUGAR_FREE_NOTE =
  "A cukormentes tápérték-számítás külön vállalati számítási szabályt igényel. A számítási minta még nincs betöltve.";

// TODO: REQUIRES APPROVED SUGAR-FREE EXCEL BUSINESS RULE – no calculation until then.
export function SugarFree({
  p,
  onChange,
}: {
  p: Product;
  onChange: (next: Product, note: string) => void;
}) {
  return (
    <Panel>
      <label className="flex items-center gap-2 font-semibold">
        <Checkbox
          checked={!!p.sugarFree}
          onCheckedChange={(v) =>
            onChange(
              { ...p, sugarFree: !!v },
              v ? "Cukormentes termék jelölve" : "Cukormentes jelölés törölve",
            )
          }
        />
        Cukormentes termék
      </label>
      {p.sugarFree && <p className="mt-2 text-sm font-medium text-warning">{SUGAR_FREE_NOTE}</p>}
    </Panel>
  );
}

/* ---------------- Dokumentumspecifikus eltérés ---------------- */

export function DocOverrides({
  p,
  master,
  user,
  onChange,
}: {
  p: Product;
  master: (field: string) => string;
  user: string;
  onChange: (next: Product, note: string) => void;
}) {
  const list = listDocOverrides(p);
  const [doc, setDoc] = useState<Destination>("pack");
  const [field, setField] = useState(OVERRIDABLE[0]!.key);
  const [value, setValue] = useState("");
  const [reason, setReason] = useState("");
  const label = (k: string) => OVERRIDABLE.find((o) => o.key === k)?.label ?? k;
  return (
    <Panel>
      <div data-anchor="doc-overrides" className="rounded-xl">
        <h2 className="mb-1 font-bold">Dokumentumspecifikus eltérés</h2>
        <p className="mb-3 text-xs text-muted-foreground">
          Alapból egy érték kerül minden dokumentumba.
        </p>
        {list.length > 0 && (
          <ul className="mb-4 divide-y rounded-xl border text-sm">
            {list.map((o) => (
              <li
                key={`${o.doc}.${o.field}`}
                className="flex flex-wrap items-start gap-x-4 gap-y-1 p-3"
              >
                <span className="w-full text-xs font-bold tracking-wide text-warning">
                  DOKUMENTUMSPECIFIKUS ELTÉRÉS · {DOC_TITLES[o.doc]} · {label(o.field)}
                </span>
                <span>
                  Közös érték: <b>{o.master || "—"}</b>
                </span>
                <span>
                  Eltérő érték: <b>{o.value}</b>
                </span>
                <span className="text-muted-foreground">
                  {o.by} · {huDate(o.at)} · Ok: {o.reason}
                </span>
                <button
                  className="ml-auto text-xs text-muted-foreground underline"
                  onClick={() =>
                    onChange(
                      removeDocOverride(p, o.doc, o.field),
                      `Dokumentumspecifikus eltérés törölve: ${label(o.field)}`,
                    )
                  }
                >
                  Eltérés törlése
                </button>
              </li>
            ))}
          </ul>
        )}
        <form
          className="grid gap-2 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!value.trim() || !reason.trim()) return;
            onChange(
              setDocOverride(p, doc, field, master(field), value.trim(), user, reason.trim()),
              `Dokumentumspecifikus eltérés: ${DOC_TITLES[doc]} · ${label(field)}`,
            );
            setValue("");
            setReason("");
          }}
        >
          <select
            aria-label="Dokumentum"
            className="h-9 rounded-md border bg-background px-2 text-sm"
            value={doc}
            onChange={(e) => setDoc(e.target.value as Destination)}
          >
            {(Object.keys(DOC_TITLES) as Destination[]).map((d) => (
              <option key={d} value={d}>
                {DOC_TITLES[d]}
              </option>
            ))}
          </select>
          <select
            aria-label="Mező"
            className="h-9 rounded-md border bg-background px-2 text-sm"
            value={field}
            onChange={(e) => setField(e.target.value)}
          >
            {OVERRIDABLE.map((o) => (
              <option key={o.key} value={o.key}>
                {o.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground sm:col-span-2">
            Közös érték: {master(field) || "—"}
          </p>
          <Input
            aria-label="Eltérő érték"
            placeholder="Eltérő érték"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <Input
            aria-label="Eltérés oka"
            placeholder="Eltérés oka (kötelező)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="sm:col-span-2 flex justify-end">
            <Button
              type="submit"
              size="sm"
              className="rounded-full"
              disabled={!value.trim() || !reason.trim()}
            >
              Eltérés mentése
            </Button>
          </div>
        </form>
      </div>
    </Panel>
  );
}

/* ---------------- Változások ---------------- */

export function VersionChanges({
  changes,
  base,
  onRecord,
}: {
  changes: Change[];
  base?: { version: string; at: string; by: string };
  onRecord: () => void;
}) {
  return (
    <Panel className="mt-8">
      <div data-anchor="version-changes" className="rounded-xl">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">Változások az előző verzióhoz képest</h2>
          <Button size="sm" variant="outline" className="rounded-full" onClick={onRecord}>
            Verzió rögzítése
          </Button>
        </div>
        {!base ? (
          <p className="text-sm text-muted-foreground">Még nincs rögzített előző verzió.</p>
        ) : (
          <>
            <p className="mb-3 text-xs text-muted-foreground">
              Előző verzió: {base.version} · {huDate(base.at)} · {base.by}
            </p>
            {changes.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nincs változás.</p>
            ) : (
              CHANGE_GROUPS.filter((g) => changes.some((c) => c.group === g)).map((g) => (
                <div key={g} className="mb-4">
                  <h3 className="mb-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    {g}
                  </h3>
                  <table className="w-full text-sm">
                    <tbody className="divide-y">
                      {changes
                        .filter((c) => c.group === g)
                        .map((c) => (
                          <tr key={c.field}>
                            <td className="w-1/4 py-1.5 font-medium">{c.field}</td>
                            <td className="w-1/4 text-muted-foreground line-through">
                              {c.previous || "—"}
                            </td>
                            <td className="w-1/4 font-semibold">{c.next || "—"}</td>
                            <td className="text-xs text-muted-foreground">
                              {c.at ? huDate(c.at) : ""} {c.by ?? ""}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              ))
            )}
          </>
        )}
      </div>
    </Panel>
  );
}

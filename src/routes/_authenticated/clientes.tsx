import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, type FormEvent } from "react";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Upload, Users, Search, Pencil, Trash2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LunesShell } from "@/components/lunes-shell";
import { lunesQuery, pageHead } from "@/lib/lunes-query";
import { parseCustomers } from "@/lib/lunes-rules";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
export const Route = createFileRoute("/_authenticated/clientes")({
  head: () => pageHead("Clientes", "Conoce a tus clientes y reúne tus contactos en Lunes."),
  loader: ({ context }) => context.queryClient.ensureQueryData(lunesQuery),
  component: CustomersPage,
});
function CustomersPage() {
  const { data } = useSuspenseQuery(lunesQuery);
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["lunes"] });
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Tables<"customers"> | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [purchase, setPurchase] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const customers = data.customers.filter((c) =>
    `${c.name} ${c.phone}`.toLowerCase().includes(search.toLowerCase()),
  );
  function edit(c: Tables<"customers"> | null) {
    setEditing(c);
    setName(c?.name ?? "");
    setPhone(c?.phone ?? "");
    setPurchase(c?.last_purchase ?? "");
    setOpen(true);
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const values = { name, phone, last_purchase: purchase, business_id: data.business.id };
      const r = editing
        ? await supabase.from("customers").update(values).eq("id", editing.id)
        : await supabase.from("customers").insert(values);
      if (r.error) throw r.error;
      await refresh();
      setOpen(false);
      toast.success("Cliente guardado.");
    } catch {
      toast.error("No se pudo guardar el cliente.");
    } finally {
      setBusy(false);
    }
  }
  async function importCsv(f: File) {
    setBusy(true);
    try {
      const rows = parseCustomers(await f.text());
      if (!rows.length) throw new Error("El archivo está vacío.");
      for (let i = 0; i < rows.length; i += 100) {
        const r = await supabase
          .from("customers")
          .insert(rows.slice(i, i + 100).map((r) => ({ ...r, business_id: data.business.id })));
        if (r.error) throw new Error("No se pudo completar la importación.");
      }
      await refresh();
      toast.success(`${rows.length} clientes importados.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo importar el CSV.");
    } finally {
      setBusy(false);
    }
  }
  async function remove(c: Tables<"customers">) {
    if (!window.confirm(`¿Eliminar a ${c.name}?`)) return;
    const r = await supabase.from("customers").delete().eq("id", c.id);
    if (r.error) toast.error("No se pudo eliminar.");
    else await refresh();
  }
  return (
    <LunesShell>
      <div className="heading-row flex items-center justify-between gap-5">
        <div>
          <p className="eyebrow mb-3">LAS PERSONAS DETRÁS DE CADA VENTA</p>
          <h1 className="page-heading">
            Clientes<span className="text-primary">.</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Que una primera compra sea el inicio de muchas.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" disabled={busy} onClick={() => input.current?.click()}>
            <Upload />
            Importar CSV
          </Button>
          <Button onClick={() => edit(null)}>
            <Plus />
            Agregar cliente
          </Button>
          <input
            ref={input}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void importCsv(f);
              e.target.value = "";
            }}
          />
        </div>
      </div>
      <div className="mt-9 flex flex-wrap items-center justify-between gap-4">
        <h2 className="flex items-center gap-2 text-sm font-bold">
          <Users size={18} className="text-primary" />
          Todos tus clientes{" "}
          <span className="ml-1 rounded-full bg-secondary px-2 py-1 text-xs text-muted-foreground">
            {data.customers.length}
          </span>
        </h2>
        <label className="field max-w-xs">
          <span className="sr-only">Buscar clientes</span>
          <input
            placeholder="Buscar por nombre o teléfono"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>
      <div className="panel table-scroll mt-5">
        <table className="data-table">
          <thead>
            <tr>
              <th>NOMBRE</th>
              <th>TELÉFONO</th>
              <th>ÚLTIMA COMPRA</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id}>
                <td>
                  <div className="flex items-center gap-3">
                    <div className="avatar">
                      {c.name
                        .split(" ")
                        .slice(0, 2)
                        .map((w) => w[0])
                        .join("")}
                    </div>
                    <span className="whitespace-nowrap font-semibold">{c.name}</span>
                  </div>
                </td>
                <td className="whitespace-nowrap text-muted-foreground">{c.phone}</td>
                <td>
                  <p>{c.last_purchase || "Sin registro"}</p>
                  {c.last_purchase_at && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {new Date(c.last_purchase_at).toLocaleDateString("es-MX")}
                    </p>
                  )}
                </td>
                <td>
                  <div className="flex">
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Editar cliente"
                      aria-label={`Editar ${c.name}`}
                      onClick={() => edit(c)}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Eliminar cliente"
                      aria-label={`Eliminar ${c.name}`}
                      onClick={() => void remove(c)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!customers.length && (
          <div className="empty">
            {search
              ? "No encontramos clientes con esa búsqueda."
              : "Tu próximo cliente favorito está por llegar."}
          </div>
        )}
      </div>
      <p className="mt-4 text-[11px] text-muted-foreground">CSV: nombre, telefono, ultima_compra</p>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Editar cliente" : "Agregar cliente"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => void save(e)} className="space-y-4">
            <label className="field">
              Nombre
              <input required value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="field">
              Teléfono
              <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </label>
            <label className="field">
              Última compra
              <input value={purchase} onChange={(e) => setPurchase(e.target.value)} />
            </label>
            <Button type="submit" disabled={busy} className="w-full">
              <Save />
              Guardar cliente
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </LunesShell>
  );
}

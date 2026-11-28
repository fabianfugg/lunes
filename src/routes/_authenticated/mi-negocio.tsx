import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useRef, type FormEvent } from "react";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import {
  Store,
  Save,
  Plus,
  Pencil,
  Trash2,
  Upload,
  Link as LinkIcon,
  Image as ImageIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LunesShell } from "@/components/lunes-shell";
import { lunesQuery, pageHead } from "@/lib/lunes-query";
import { money } from "@/lib/lunes-rules";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
export const Route = createFileRoute("/_authenticated/mi-negocio")({
  head: () => pageHead("Mi negocio", "Configura tu negocio, menú y productos en Lunes."),
  loader: ({ context }) => context.queryClient.ensureQueryData(lunesQuery),
  component: BusinessPage,
});
function BusinessPage() {
  const { data } = useSuspenseQuery(lunesQuery);
  const qc = useQueryClient();
  const [name, setName] = useState(data.business.name);
  const [description, setDescription] = useState(data.business.description ?? "");
  const [tone, setTone] = useState(data.business.tone ?? "cercano");
  const [phone, setPhone] = useState(data.business.phone ?? "");
  const [menu, setMenu] = useState(data.business.menu_url ?? "");
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const [dialog, setDialog] = useState(false);
  const [editing, setEditing] = useState<Tables<"products"> | null>(null);
  const [productName, setProductName] = useState("");
  const [price, setPrice] = useState("");
  const [productDescription, setProductDescription] = useState("");
  const refresh = () => qc.invalidateQueries({ queryKey: ["lunes"] });
  useEffect(() => {
    let current = true;
    if (menu.startsWith("storage:")) {
      void supabase.storage
        .from("menus")
        .createSignedUrl(menu.slice(8), 3600)
        .then(({ data }) => {
          if (current) setPreview(data?.signedUrl ?? "");
        });
    } else setPreview("");
    return () => {
      current = false;
    };
  }, [menu]);
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase
        .from("businesses")
        .update({ name, description, tone, phone, menu_url: menu })
        .eq("id", data.business.id);
      if (error) throw error;
      await refresh();
      toast.success("Tu negocio está guardado.");
    } catch {
      toast.error("No se pudo guardar tu negocio.");
    } finally {
      setBusy(false);
    }
  }
  async function upload(f: File) {
    setBusy(true);
    try {
      const path = `${data.business.id}/${crypto.randomUUID()}.${f.name.split(".").pop()}`;
      const { error } = await supabase.storage.from("menus").upload(path, f);
      if (error) throw error;
      const value = `storage:${path}`;
      const result = await supabase
        .from("businesses")
        .update({ menu_url: value })
        .eq("id", data.business.id);
      if (result.error) throw result.error;
      setMenu(value);
      await refresh();
      toast.success("Foto del menú guardada.");
    } catch {
      toast.error("No se pudo subir la foto. Elige JPG, PNG o WebP de hasta 10 MB.");
    } finally {
      setBusy(false);
    }
  }
  function openProduct(p: Tables<"products"> | null) {
    setEditing(p);
    setProductName(p?.name ?? "");
    setPrice(p ? String(p.price) : "");
    setProductDescription(p?.description ?? "");
    setDialog(true);
  }
  async function saveProduct(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const values = {
        name: productName,
        price: Number(price),
        description: productDescription,
        business_id: data.business.id,
      };
      const r = editing
        ? await supabase.from("products").update(values).eq("id", editing.id)
        : await supabase.from("products").insert(values);
      if (r.error) throw r.error;
      await refresh();
      setDialog(false);
      toast.success("Producto guardado.");
    } catch {
      toast.error("No se pudo guardar el producto.");
    } finally {
      setBusy(false);
    }
  }
  async function remove(p: Tables<"products">) {
    if (!window.confirm(`¿Eliminar ${p.name}?`)) return;
    const r = await supabase.from("products").delete().eq("id", p.id);
    if (r.error) toast.error("No se pudo eliminar.");
    else {
      await refresh();
      toast.success("Producto eliminado.");
    }
  }
  return (
    <LunesShell>
      <div className="mb-8">
        <p className="eyebrow mb-3">EL CORAZÓN DE LUNES</p>
        <h1 className="page-heading">
          Mi negocio<span className="text-primary">.</span>
        </h1>
        <p className="text-sm text-muted-foreground">
          Tu esencia, tus productos, tu manera de vender.
        </p>
      </div>
      <form onSubmit={(e) => void save(e)}>
        <section className="border-b pb-8">
          <h2 className="mb-5 flex items-center gap-2 text-lg font-bold">
            <Store size={19} className="text-primary" />
            Así es tu negocio
          </h2>
          <div className="form-grid">
            <label className="field">
              Nombre del negocio
              <input required value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="field">
              Teléfono
              <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" />
            </label>
            <label className="field">
              Descripción
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <label className="field">
              Tono de tus mensajes
              <select value={tone} onChange={(e) => setTone(e.target.value)}>
                <option value="cercano">Cercano y cálido</option>
                <option value="divertido">Divertido y casual</option>
                <option value="profesional">Profesional y directo</option>
                <option value="elegante">Elegante y cuidado</option>
              </select>
            </label>
          </div>
        </section>
        <section className="py-8">
          <h2 className="mb-5 text-lg font-bold">Tu menú</h2>
          <div className="form-grid">
            <div className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed bg-secondary p-5">
              <ImageIcon className="mb-3 text-primary" />
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => file.current?.click()}
              >
                <Upload />
                Subir foto del menú
              </Button>
              <span className="mt-3 text-[10px] text-muted-foreground">
                JPG, PNG o WebP · Máximo 10 MB
              </span>
              <input
                ref={file}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void upload(f);
                  e.target.value = "";
                }}
              />
            </div>
            <div>
              <label className="field">
                O pega un enlace
                <input
                  type="url"
                  value={menu.startsWith("storage:") ? "" : menu}
                  placeholder="https://tusitio.com/menu"
                  onChange={(e) => setMenu(e.target.value)}
                />
              </label>
              {preview && (
                <img
                  className="mt-4 h-36 w-full rounded-lg object-contain"
                  src={preview}
                  alt="Menú de tu negocio"
                />
              )}
              {menu.startsWith("storage:") && (
                <p className="mt-2 text-xs text-success">Foto del menú guardada</p>
              )}
            </div>
          </div>
          <div className="mt-6 flex justify-end">
            <Button type="submit" disabled={busy}>
              <Save />
              {busy ? "Guardando…" : "Guardar negocio"}
            </Button>
          </div>
        </section>
      </form>
      <section className="border-t pt-8">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold">
            Tus productos{" "}
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              {data.products.length}
            </span>
          </h2>
          <Button onClick={() => openProduct(null)}>
            <Plus />
            Agregar producto
          </Button>
        </div>
        <div className="panel table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>PRODUCTO</th>
                <th>PRECIO</th>
                <th>ACTIVO</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data.products.map((p) => (
                <tr key={p.id}>
                  <td>
                    <p className="font-semibold">{p.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{p.description}</p>
                  </td>
                  <td className="whitespace-nowrap">{money(p.price)} MXN</td>
                  <td>
                    <Switch
                      checked={p.active}
                      aria-label={`Activar ${p.name}`}
                      onCheckedChange={async (active) => {
                        const r = await supabase.from("products").update({ active }).eq("id", p.id);
                        if (r.error) toast.error("No se pudo cambiar el estado.");
                        else await refresh();
                      }}
                    />
                  </td>
                  <td>
                    <div className="flex">
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Editar producto"
                        aria-label={`Editar ${p.name}`}
                        onClick={() => openProduct(p)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Eliminar producto"
                        aria-label={`Eliminar ${p.name}`}
                        onClick={() => void remove(p)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data.products.length && <div className="empty">Todavía no tienes productos.</div>}
        </div>
      </section>
      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Editar producto" : "Agregar producto"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => void saveProduct(e)} className="space-y-4">
            <label className="field">
              Nombre
              <input
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
              />
            </label>
            <label className="field">
              Precio (MXN)
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </label>
            <label className="field">
              Descripción
              <textarea
                value={productDescription}
                onChange={(e) => setProductDescription(e.target.value)}
              />
            </label>
            <Button type="submit" disabled={busy} className="w-full">
              <Save />
              Guardar producto
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </LunesShell>
  );
}

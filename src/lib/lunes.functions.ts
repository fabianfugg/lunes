import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
export const getLunes = createServerFn({ method: "GET" }).handler(async () => {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const url = process.env["SUPABASE_URL"];
  if (!key || !url) throw new Error("No se pudo conectar con Lunes.");
  const client = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
          headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
  const b = await client.from("businesses").select("*").order("created_at").limit(1).single();
  if (b.error) throw new Error("No se pudo cargar tu negocio.");
  const id = b.data.id;
  const [products, customers, drops, orders] = await Promise.all([
    client.from("products").select("*").eq("business_id", id).order("name").limit(500),
    client.from("customers").select("*").eq("business_id", id).order("name").limit(500),
    client
      .from("drops")
      .select("*")
      .eq("business_id", id)
      .order("created_at", { ascending: false })
      .limit(1),
    client
      .from("orders")
      .select("*")
      .eq("business_id", id)
      .order("created_at", { ascending: false })
      .limit(500),
  ]);
  if (products.error || customers.error || drops.error || orders.error)
    throw new Error("No se pudieron cargar tus datos.");
  const drop = drops.data?.[0] ?? null;
  const targets = drop
    ? await client.from("drop_targets").select("*").eq("drop_id", drop.id).order("id").limit(500)
    : { data: [], error: null };
  if (targets.error) throw new Error("No se pudieron cargar los mensajes.");
  return {
    business: b.data,
    products: products.data ?? [],
    customers: customers.data ?? [],
    drop,
    orders: orders.data ?? [],
    targets: targets.data ?? [],
  };
});

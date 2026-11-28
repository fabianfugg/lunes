import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
export const getLunes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const client = context.supabase;
    const b = await client
      .from("businesses")
      .select("*")
      .eq("owner_id", context.userId)
      .order("created_at")
      .limit(1)
      .single();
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

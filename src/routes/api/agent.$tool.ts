// Webhooks para las herramientas del agente de voz de ElevenLabs.
// POST /api/agent/get_customer | get_catalog | create_order | call_ended
// Header obligatorio: x-agent-secret = AGENT_TOOLS_SECRET (secret en Lovable).
import { createFileRoute } from "@tanstack/react-router";

type Item = { name: string; quantity: number; unit_price?: number };

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

async function paymentLink(title: string, total: number, orderId: string): Promise<string | null> {
  const key = process.env["STRIPE_SECRET_KEY"];
  if (!key || total <= 0) return null;
  const params = new URLSearchParams({
    mode: "payment",
    success_url: process.env["PAYMENT_SUCCESS_URL"] ?? "https://lovable.dev",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "mxn",
    "line_items[0][price_data][unit_amount]": String(Math.round(total * 100)),
    "line_items[0][price_data][product_data][name]": title,
    "metadata[order_id]": orderId,
  });
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params,
  });
  if (!res.ok) {
    console.error("Stripe", res.status, await res.text());
    return null;
  }
  return ((await res.json()) as { url: string }).url;
}

export const Route = createFileRoute("/api/agent/$tool")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const secret = process.env["AGENT_TOOLS_SECRET"];
        if (!secret || request.headers.get("x-agent-secret") !== secret)
          return json({ error: "no autorizado" }, 401);

        const { supabaseAdmin: s } = await import("@/integrations/supabase/client.server");
        const body = (await request.json().catch(() => ({}))) as any;

        try {
          switch (params.tool) {
            case "get_customer": {
              const { data: c } = await s
                .from("customers")
                .select("*")
                .eq("id", body.customer_id)
                .maybeSingle();
              if (!c) return json({ error: "cliente no encontrado" });
              const { data: orders } = await s
                .from("orders")
                .select("items,total,created_at")
                .eq("customer_id", c.id)
                .order("created_at", { ascending: false })
                .limit(5);
              return json({
                name: c.name,
                last_purchase: c.last_purchase,
                notes: c.notes,
                previous_orders: orders ?? [],
              });
            }

            case "get_catalog": {
              let businessId: string | undefined;
              if (body.customer_id) {
                const { data } = await s
                  .from("customers")
                  .select("business_id")
                  .eq("id", body.customer_id)
                  .maybeSingle();
                businessId = data?.business_id;
              }
              if (!businessId) {
                const { data } = await s
                  .from("businesses")
                  .select("id")
                  .order("created_at")
                  .limit(1)
                  .single();
                businessId = data?.id;
              }
              const { data } = await s
                .from("products")
                .select("name,price,description")
                .eq("business_id", businessId!)
                .eq("active", true);
              return json({ products: data ?? [] });
            }

            case "create_order": {
              const { data: c } = await s
                .from("customers")
                .select("*")
                .eq("id", body.customer_id)
                .maybeSingle();
              if (!c) return json({ ok: false, error: "cliente no encontrado" });
              const { data: catalog } = await s
                .from("products")
                .select("name,price")
                .eq("business_id", c.business_id);
              const { data: drop } = body.drop_id
                ? await s.from("drops").select("title,price").eq("id", body.drop_id).maybeSingle()
                : { data: null };

              const items: Item[] = (Array.isArray(body.items) ? body.items : []).map((i: Item) => {
                const qty = Number(i.quantity) || 1;
                let price = Number(i.unit_price);
                if (!price) {
                  const n = String(i.name ?? "").toLowerCase();
                  const p = catalog?.find(
                    (p) => n.includes(p.name.toLowerCase()) || p.name.toLowerCase().includes(n),
                  );
                  price = p ? Number(p.price) : Number(drop?.price ?? 0);
                }
                return { name: i.name, quantity: qty, unit_price: price };
              });
              if (!items.length && drop)
                items.push({
                  name: drop.title ?? "Combo de la semana",
                  quantity: 1,
                  unit_price: Number(drop.price),
                });
              const total = items.reduce((sum, i) => sum + i.quantity * (i.unit_price ?? 0), 0);

              const { data: order, error } = await s
                .from("orders")
                .insert({
                  business_id: c.business_id,
                  customer_id: c.id,
                  drop_id: body.drop_id || null,
                  items: [
                    ...items,
                    ...(body.delivery || body.notes
                      ? [{ delivery: body.delivery, notes: body.notes }]
                      : []),
                  ],
                  total,
                  status: "pendiente",
                  channel: "Llamada",
                })
                .select()
                .single();
              if (error || !order) throw error ?? new Error("no se creó el pedido");

              const link = await paymentLink(drop?.title ?? `Pedido de ${c.name}`, total, order.id);
              if (link) await s.from("orders").update({ payment_link: link }).eq("id", order.id);
              if (body.drop_id)
                await s
                  .from("drop_targets")
                  .update({ outcome: "vendido", call_status: "completada" })
                  .eq("drop_id", body.drop_id)
                  .eq("customer_id", c.id);
              return json({
                ok: true,
                total,
                message: "Pedido creado. El link de pago aparece en pantalla.",
              });
            }

            case "call_ended": {
              const conversationId = body.conversation_id ?? body.data?.conversation_id;
              const customerId =
                body.customer_id ??
                body.data?.conversation_initiation_client_data?.dynamic_variables?.customer_id;
              const dropId =
                body.drop_id ??
                body.data?.conversation_initiation_client_data?.dynamic_variables?.drop_id;
              if (customerId && dropId) {
                const { data: t } = await s
                  .from("drop_targets")
                  .select("id,outcome")
                  .eq("drop_id", dropId)
                  .eq("customer_id", customerId)
                  .maybeSingle();
                if (t)
                  await s
                    .from("drop_targets")
                    .update({
                      call_status: "completada",
                      conversation_id: conversationId ?? null,
                      outcome: t.outcome === "vendido" ? "vendido" : (body.outcome ?? "sin_venta"),
                    })
                    .eq("id", t.id);
              }
              return json({ ok: true });
            }

            default:
              return json({ error: `herramienta desconocida: ${params.tool}` }, 400);
          }
        } catch (e) {
          console.error(e);
          return json({ ok: false, error: String(e) }, 500);
        }
      },
    },
  },
});

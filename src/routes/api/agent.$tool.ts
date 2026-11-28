import { publicSessionActive } from "@/lib/public-offer.server";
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
        const body = (await request.json().catch(() => ({}))) as {
          customer_id?: unknown;
          drop_id?: unknown;
          items?: Item[];
          delivery?: unknown;
          notes?: unknown;
          conversation_id?: unknown;
          outcome?: string;
          data?: {
            conversation_id?: unknown;
            conversation_initiation_client_data?: {
              dynamic_variables?: { customer_id?: unknown; drop_id?: unknown };
            };
          };
        };
        const vars = body?.data?.conversation_initiation_client_data?.dynamic_variables ?? {};
        const customerId = body?.customer_id ?? vars.customer_id;
        const dropId = body?.drop_id ?? vars.drop_id;
        const uuid = /^[0-9a-f-]{36}$/i;
        if (
          typeof customerId !== "string" ||
          typeof dropId !== "string" ||
          !uuid.test(customerId) ||
          !uuid.test(dropId)
        )
          return json({ error: "sesión de demo inválida" }, 403);

        // Sesión de demo válida: el cliente tiene un mensaje en ese drop y ambos son del mismo negocio.
        const [{ data: c }, { data: drop }, { data: target }] = await Promise.all([
          s.from("customers").select("*").eq("id", customerId).maybeSingle(),
          s
            .from("drops")
            .select("id,business_id,title,price,status")
            .eq("id", dropId)
            .maybeSingle(),
          s
            .from("drop_targets")
            .select("id,outcome")
            .eq("drop_id", dropId)
            .eq("customer_id", customerId)
            .maybeSingle(),
        ]);
        if (!c || !drop || !target || c.business_id !== drop.business_id)
          return json({ error: "sesión de demo inválida" }, 403);
        const isPublic = c.notes?.startsWith("public-session:") ?? false;
        if (isPublic && (!publicSessionActive(c.notes) || drop.status !== "lanzado"))
          return json({ error: "La sesión venció o la oferta se cerró." }, 403);
        const businessId = c.business_id;

        try {
          switch (params.tool) {
            case "get_customer": {
              const { data: orders } = await s
                .from("orders")
                .select("items,total,created_at")
                .eq("customer_id", c.id)
                .eq("business_id", businessId)
                .order("created_at", { ascending: false })
                .limit(5);
              return json({
                name: c.name,
                last_purchase: c.last_purchase,
                notes: isPublic ? "Cliente nuevo desde oferta pública" : c.notes,
                previous_orders: orders ?? [],
              });
            }

            case "get_catalog": {
              const { data } = await s
                .from("products")
                .select("name,price,description")
                .eq("business_id", businessId)
                .eq("active", true);
              return json({ products: data ?? [] });
            }

            case "create_order": {
              if (isPublic) {
                const { data: existing } = await s
                  .from("orders")
                  .select("total")
                  .eq("customer_id", c.id)
                  .eq("drop_id", drop.id)
                  .limit(1)
                  .maybeSingle();
                if (existing)
                  return json({
                    ok: true,
                    total: existing.total,
                    message: "Tu pedido ya quedó registrado.",
                  });
                const { data: reserved } = await s
                  .from("drop_targets")
                  .update({ outcome: "registrando" })
                  .eq("id", target.id)
                  .is("outcome", null)
                  .select("id")
                  .maybeSingle();
                if (!reserved)
                  return json(
                    { ok: false, error: "El pedido está siendo registrado. No lo repitas." },
                    409,
                  );
              }
              const { data: catalog } = await s
                .from("products")
                .select("name,price")
                .eq("business_id", businessId)
                .eq("active", true);
              const raw: Item[] = (Array.isArray(body.items) ? body.items : []).slice(0, 20);
              const items: Item[] = raw.map((i) => {
                const qty = Math.min(Math.max(Math.round(Number(i?.quantity) || 1), 1), 50);
                const n = String(i?.name ?? "")
                  .toLowerCase()
                  .slice(0, 120);
                const p = catalog?.find(
                  (p) => n.includes(p.name.toLowerCase()) || p.name.toLowerCase().includes(n),
                );
                // El precio siempre sale del catálogo o del drop, nunca de lo que mande el agente.
                return {
                  name: p?.name ?? String(i?.name ?? "").slice(0, 120),
                  quantity: qty,
                  unit_price: p ? Number(p.price) : Number(drop.price ?? 0),
                };
              });
              if (!items.length)
                items.push({
                  name: drop.title ?? "Combo de la semana",
                  quantity: 1,
                  unit_price: Number(drop.price ?? 0),
                });
              const total = items.reduce((sum, i) => sum + i.quantity * (i.unit_price ?? 0), 0);
              const extra =
                body.delivery || body.notes
                  ? [
                      {
                        delivery: String(body.delivery ?? "").slice(0, 300),
                        notes: String(body.notes ?? "").slice(0, 300),
                      },
                    ]
                  : [];

              const { data: order, error } = await s
                .from("orders")
                .insert({
                  business_id: businessId,
                  customer_id: c.id,
                  drop_id: drop.id,
                  items: [...items, ...extra],
                  total,
                  status: "pendiente",
                  channel: isPublic ? "Voz web" : "Llamada",
                })
                .select()
                .single();
              if (error || !order) throw error ?? new Error("no se creó el pedido");

              const link = isPublic
                ? null
                : await paymentLink(drop.title ?? `Pedido de ${c.name}`, total, order.id);
              if (link)
                await s
                  .from("orders")
                  .update({ payment_link: link })
                  .eq("id", order.id)
                  .eq("business_id", businessId);
              await s
                .from("drop_targets")
                .update({ outcome: "vendido", call_status: "completada" })
                .eq("id", target.id);
              return json({
                ok: true,
                total,
                message: isPublic
                  ? "Pedido registrado. El negocio coordinará el pago y la entrega contigo."
                  : "Pedido creado.",
              });
            }

            case "call_ended": {
              const conversationId = body.conversation_id ?? body.data?.conversation_id;
              const outcome = ["vendido", "sin_venta", "interesado"].includes(body.outcome ?? "")
                ? (body.outcome ?? "sin_venta")
                : "sin_venta";
              await s
                .from("drop_targets")
                .update({
                  call_status: "completada",
                  conversation_id:
                    typeof conversationId === "string" ? conversationId.slice(0, 200) : null,
                  outcome: target.outcome === "vendido" ? "vendido" : outcome,
                })
                .eq("id", target.id);
              return json({ ok: true });
            }

            default:
              return json({ error: "herramienta desconocida" }, 400);
          }
        } catch (e) {
          console.error(e);
          return json({ ok: false, error: "No se pudo completar la acción." }, 500);
        }
      },
    },
  },
});

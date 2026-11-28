import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isUuid, publicSlotId, signOffer, verifyOffer } from "./public-offer.server";
const secret = () => process.env["AGENT_TOOLS_SECRET"] ?? "";
async function db() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin;
}
async function loadOffer(token: string, kind: "offer" | "session") {
  const claims = await verifyOffer(token, secret(), kind);
  const s = await db();
  const { data: drop } = await s
    .from("drops")
    .select("id,business_id,title,offer_text,price,status")
    .eq("id", claims.dropId)
    .eq("status", "lanzado")
    .maybeSingle();
  if (!drop) throw new Error("Esta oferta ya no está disponible.");
  const { data: business } = await s
    .from("businesses")
    .select("id,name")
    .eq("id", drop.business_id)
    .eq("owner_id", claims.ownerId)
    .maybeSingle();
  if (!business) throw new Error("Esta oferta ya no está disponible.");
  return { claims, drop, business, s };
}
export const createOfferLinkFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { dropId: string }) => {
    if (!isUuid(data?.dropId)) throw new Error("Oferta inválida.");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { data: drop } = await context.supabase
      .from("drops")
      .select("id,business_id,status")
      .eq("id", data.dropId)
      .eq("status", "lanzado")
      .maybeSingle();
    if (!drop) throw new Error("Aprueba la oferta antes de compartirla.");
    const { data: business } = await context.supabase
      .from("businesses")
      .select("id")
      .eq("id", drop.business_id)
      .eq("owner_id", context.userId)
      .maybeSingle();
    if (!business) throw new Error("No tienes acceso a esta oferta.");
    const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
    return {
      token: await signOffer(
        { kind: "offer", dropId: drop.id, ownerId: context.userId, exp },
        secret(),
      ),
      expiresAt: exp,
    };
  });
export const disableOfferLinkFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { dropId: string }) => {
    if (!isUuid(data?.dropId)) throw new Error("Oferta inválida.");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { data: drop } = await context.supabase
      .from("drops")
      .select("business_id")
      .eq("id", data.dropId)
      .maybeSingle();
    if (!drop) throw new Error("Oferta inválida.");
    const { data: business } = await context.supabase
      .from("businesses")
      .select("id")
      .eq("id", drop.business_id)
      .eq("owner_id", context.userId)
      .maybeSingle();
    if (!business) throw new Error("No autorizado.");
    // A separate state prevents old links being revived by the normal launch action.
    const { error } = await context.supabase
      .from("drops")
      .update({ status: "cerrado" })
      .eq("id", data.dropId);
    if (error) throw new Error("No se pudo cerrar la oferta.");
    return { ok: true };
  });
export const getPublicOfferFn = createServerFn({ method: "GET" })
  .inputValidator((data: { token: string }) => data)
  .handler(async ({ data }) => {
    const { drop, business } = await loadOffer(data.token, "offer");
    return {
      businessName: business.name,
      title: drop.title,
      description: drop.offer_text,
      price: Number(drop.price ?? 0),
    };
  });
export const startPublicOfferFn = createServerFn({ method: "POST" })
  .inputValidator((data: { token: string; name: string; nonce: string; consent: boolean }) => {
    if (data?.consent !== true || !isUuid(data.nonce))
      throw new Error("Acepta iniciar la conversación.");
    const name = String(data.name ?? "")
      .trim()
      .slice(0, 60);
    if (!name) throw new Error("Escribe tu nombre.");
    return { ...data, name };
  })
  .handler(async ({ data }) => {
    const { s, claims, drop, business } = await loadOffer(data.token, "offer");
    // Each drop has at most 30 guest slots, enforced by the customers primary key.
    const { data: existing } = await s
      .from("customers")
      .select("id,notes,name")
      .eq("business_id", business.id)
      .like("notes", `public-session:%:${drop.id}:${data.nonce}`)
      .maybeSingle();
    let customerId = existing?.id;
    let expires = existing ? Number(existing.notes?.split(":")[1]) : Date.now() + 30 * 60 * 1000;
    if (existing && expires <= Date.now())
      throw new Error("Tu conversación venció. Solicita una nueva oferta al negocio.");
    if (!customerId) {
      for (let slot = 0; slot < 30; slot++) {
        const id = await publicSlotId(drop.id, slot);
        const { error } = await s.from("customers").insert({
          id,
          business_id: business.id,
          name: data.name,
          phone: "",
          last_purchase: "sin compra previa registrada",
          notes: `public-session:${expires}:${drop.id}:${data.nonce}`,
        });
        if (!error) {
          customerId = id;
          break;
        }
        if (error.code !== "23505") throw new Error("No se pudo iniciar la conversación.");
        const { data: occupied } = await s
          .from("customers")
          .select("id,notes")
          .eq("id", id)
          .maybeSingle();
        if (occupied?.notes?.endsWith(`:${drop.id}:${data.nonce}`)) {
          customerId = occupied.id;
          expires = Number(occupied.notes.split(":")[1]);
          break;
        }
      }
    }
    if (!customerId)
      throw new Error(
        "Esta oferta llegó al límite de conversaciones de prueba. Contacta al negocio.",
      );
    const { data: target } = await s
      .from("drop_targets")
      .select("id")
      .eq("id", customerId)
      .maybeSingle();
    if (!target) {
      const { error } = await s.from("drop_targets").insert({
        id: customerId,
        drop_id: drop.id,
        customer_id: customerId,
        message: drop.offer_text,
        sms_status: "no_enviado",
        call_status: "en_llamada",
      });
      if (error && error.code !== "23505") throw new Error("No se pudo preparar la conversación.");
    }
    return {
      sessionToken: await signOffer(
        { kind: "session", dropId: drop.id, ownerId: claims.ownerId, customerId, exp: expires },
        secret(),
      ),
      variables: {
        customer_name: existing?.name ?? data.name,
        last_purchase: "sin compra previa registrada",
        business_name: business.name,
        offer_title: drop.title ?? "",
        offer_text: drop.offer_text ?? "",
        offer_price: String(drop.price ?? 0),
        drop_id: drop.id,
        customer_id: customerId,
      },
    };
  });
export const getPublicReceiptFn = createServerFn({ method: "GET" })
  .inputValidator((data: { token: string }) => data)
  .handler(async ({ data }) => {
    const { s, claims, business, drop } = await loadOffer(data.token, "session");
    const { data: order } = await s
      .from("orders")
      .select("total,status")
      .eq("business_id", business.id)
      .eq("drop_id", drop.id)
      .eq("customer_id", claims.customerId!)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return order ? { total: Number(order.total), status: order.status } : null;
  });

// Acciones de Lunes que corren en el servidor: generar drop, lanzar, demo de llamada y menú.
// No envían SMS ni hacen llamadas telefónicas (sin Twilio): la venta ocurre con el agente de voz.
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const NO_AI_WORDS = 'Nunca uses las palabras "IA", "AI" ni "inteligencia artificial".';

async function db() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}
async function ai() {
  return (await import("./lunes-ai.server")).askJSON;
}
async function firstBusiness(userId: string) {
  const s = await db();
  const { data, error } = await s
    .from("businesses")
    .select("*")
    .eq("owner_id", userId)
    .order("created_at")
    .limit(1)
    .single();
  if (error || !data) throw new Error("No se encontró tu negocio.");
  return data;
}

type DropAI = {
  title: string;
  offer_text: string;
  price: number;
  product_names: string[];
  insight: string;
  messages: { customer_id: string; message: string }[];
};

export const generateDropFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const s = await db();
    const askJSON = await ai();
    const business = await firstBusiness(context.userId);
    const [{ data: products }, { data: customers }] = await Promise.all([
      s
        .from("products")
        .select("id,name,price,description")
        .eq("business_id", business.id)
        .eq("active", true),
      s
        .from("customers")
        .select("id,name,last_purchase,last_purchase_at,notes")
        .eq("business_id", business.id),
    ]);
    if (!products?.length) throw new Error("Agrega productos en Mi negocio primero.");
    if (!customers?.length) throw new Error("Agrega clientes primero.");

    const system = `Eres Lunes, el vendedor de super intelligence de una PyME mexicana. Cada semana creas una oferta que haga que los clientes que ya compraron vuelvan a comprar.
Responde SOLO JSON con este esquema:
{"title": string (máx 6 palabras, emotivo), "offer_text": string (1-2 frases, concreta, con urgencia "solo esta semana"), "price": number (MXN), "product_names": string[], "insight": string (1 frase: por qué funcionará con estos clientes), "messages": [{"customer_id": string, "message": string}]}
Cada mensaje: máx 300 caracteres, español mexicano, cálido como el dueño, usa el nombre del cliente y lo que compró antes, firma con el nombre del negocio, y termina invitando a responder o a hablar con Lunes. Un mensaje por cliente con su customer_id exacto.
Usa solo productos del catálogo; precio atractivo pero realista. Tono del negocio: ${business.tone ?? "cercano"}. ${NO_AI_WORDS}`;

    const input = {
      negocio: { nombre: business.name, descripcion: business.description },
      catalogo: products.map((p) => ({
        nombre: p.name,
        precio: Number(p.price),
        descripcion: p.description,
      })),
      clientes: customers.map((c) => ({
        customer_id: c.id,
        nombre: c.name,
        ultima_compra: c.last_purchase,
        fecha: c.last_purchase_at,
        notas: c.notes,
      })),
    };
    const drop = await askJSON<DropAI>(
      system,
      `Crea el drop de esta semana:\n${JSON.stringify(input)}`,
    );

    const names = (drop.product_names ?? []).map((n) => n.toLowerCase().trim());
    const productIds = products
      .filter((p) => names.includes(p.name.toLowerCase().trim()))
      .map((p) => p.id);
    const { data: row, error } = await s
      .from("drops")
      .insert({
        business_id: business.id,
        week_of: new Date().toISOString().slice(0, 10),
        title: drop.title,
        offer_text: drop.offer_text,
        price: Number(drop.price) || 0,
        product_ids: productIds,
        insight: drop.insight,
        status: "draft",
      })
      .select()
      .single();
    if (error || !row) throw new Error("No se pudo guardar el drop.");

    const valid = new Set(customers.map((c) => c.id));
    const targets = (drop.messages ?? [])
      .filter((m) => valid.has(m.customer_id))
      .map((m) => ({
        drop_id: row.id,
        customer_id: m.customer_id,
        message: m.message,
        sms_status: "pendiente",
        call_status: "pendiente",
      }));
    if (targets.length) await s.from("drop_targets").insert(targets);
    return { dropId: row.id };
  });

export const launchDropFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { dropId: string }) => {
    if (typeof d?.dropId !== "string" || !/^[0-9a-f-]{36}$/i.test(d.dropId))
      throw new Error("Drop inválido.");
    return { dropId: d.dropId };
  })
  .handler(async ({ data, context }) => {
    const s = await db();
    const business = await firstBusiness(context.userId);
    const { data: own } = await s
      .from("drops")
      .select("id,status")
      .eq("id", data.dropId)
      .eq("business_id", business.id)
      .maybeSingle();
    if (!own) throw new Error("No encontramos ese drop.");
    if (own.status === "cerrado") throw new Error("Esta oferta está cerrada. Genera una nueva.");
    await s.from("drops").update({ status: "lanzado" }).eq("id", data.dropId);
    await s.from("drop_targets").update({ call_status: "lista" }).eq("drop_id", data.dropId);
    return { ok: true };
  });

/** Crea un cliente de demo (el juez) y regresa las variables para el agente de voz. */
export const startDemoCallFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { dropId: string; name: string; phone?: string }) => {
    if (typeof d?.dropId !== "string" || !/^[0-9a-f-]{36}$/i.test(d.dropId))
      throw new Error("Drop inválido.");
    return {
      dropId: d.dropId,
      name: String(d.name ?? "").slice(0, 80),
      ...(d.phone ? { phone: String(d.phone).slice(0, 30) } : {}),
    };
  })
  .handler(async ({ data, context }) => {
    const s = await db();
    const business = await firstBusiness(context.userId);
    const { data: drop } = await s
      .from("drops")
      .select("*")
      .eq("id", data.dropId)
      .eq("business_id", business.id)
      .single();
    if (!drop) throw new Error("No hay drop para esta semana.");
    const name = data.name.trim() || "amigo";
    const { data: customer, error } = await s
      .from("customers")
      .insert({
        business_id: business.id,
        name,
        phone: data.phone ?? "",
        last_purchase: "pan dulce de la casa",
        notes: "demo en vivo",
      })
      .select()
      .single();
    if (error || !customer) throw new Error("No se pudo crear el cliente de demo.");
    await s.from("drop_targets").insert({
      drop_id: drop.id,
      customer_id: customer.id,
      message: `¡Hola ${name}! ${drop.title}: ${drop.offer_text} Solo ${drop.price} MXN.`,
      sms_status: "pendiente",
      call_status: "en_llamada",
    });
    return {
      customer_name: name,
      last_purchase: customer.last_purchase ?? "",
      business_name: business.name,
      offer_title: drop.title ?? "",
      offer_text: drop.offer_text ?? "",
      offer_price: String(drop.price ?? ""),
      drop_id: drop.id,
      customer_id: customer.id,
    };
  });

/** Foto del menú (data URL) o link → productos. */
export const extractMenuFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { imageDataUrl?: string; url?: string; text?: string }) => d)
  .handler(async ({ data, context }) => {
    const s = await db();
    const askJSON = await ai();
    const business = await firstBusiness(context.userId);
    let pageText = data.text ?? "";
    if (data.url) {
      try {
        const html = await (await fetch(data.url)).text();
        pageText +=
          "\n" +
          html
            .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "")
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .slice(0, 15000);
      } catch {
        /* sigue con lo que haya */
      }
    }
    const parts: (
      { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }
    )[] = [];
    if (data.imageDataUrl) parts.push({ type: "image_url", image_url: { url: data.imageDataUrl } });
    parts.push({ type: "text", text: `Extrae el catálogo.\n${pageText}`.trim() });

    const out = await askJSON<{
      description?: string;
      products: { name: string; price: number; description: string }[];
    }>(
      `Extraes el catálogo de un negocio pequeño en México a partir de una foto de su menú, su página o un texto.
Responde SOLO JSON: {"description": string (1 frase), "products": [{"name": string, "price": number (MXN), "description": string (máx 12 palabras)}]}
Si un precio no se ve, estima uno razonable. Máximo 20 productos. ${NO_AI_WORDS}`,
      parts,
    );
    const rows = (out.products ?? []).map((p) => ({
      business_id: business.id,
      name: p.name,
      price: Number(p.price) || 0,
      description: p.description ?? "",
    }));
    if (rows.length) await s.from("products").insert(rows);
    if (out.description && !business.description)
      await s.from("businesses").update({ description: out.description }).eq("id", business.id);
    return { added: rows.length };
  });

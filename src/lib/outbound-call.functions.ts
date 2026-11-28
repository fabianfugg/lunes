import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  RESERVABLE_CALL_STATUSES,
  assertOutboundCallRelations,
  getOutboundCallConfigStatus,
  normalizeE164Phone,
  validateOutboundCallInput,
  type OutboundCallContext,
} from "./outbound-call";
import { executeReservedOutboundCall, requestElevenLabsOutboundCall } from "./outbound-call.server";

export const getOutboundCallConfigFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => getOutboundCallConfigStatus(process.env));

export const startOutboundCallFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(validateOutboundCallInput)
  .handler(async ({ data, context }) => {
    const config = getOutboundCallConfigStatus(process.env);
    if (!config.canCall) {
      throw new Error(`Falta configurar: ${config.missingRequired.join(", ")}.`);
    }

    const client = context.supabase;
    const { data: target, error: targetError } = await client
      .from("drop_targets")
      .select("id,drop_id,customer_id,call_status")
      .eq("id", data.targetId)
      .maybeSingle();
    if (targetError || !target) throw new Error("No encontramos ese cliente en tu drop.");

    const [{ data: drop, error: dropError }, { data: customer, error: customerError }] =
      await Promise.all([
        client
          .from("drops")
          .select("id,business_id,title,offer_text,price")
          .eq("id", target.drop_id)
          .maybeSingle(),
        client
          .from("customers")
          .select("id,business_id,name,last_purchase,phone")
          .eq("id", target.customer_id)
          .maybeSingle(),
      ]);
    if (dropError || customerError || !drop || !customer) {
      throw new Error("No se pudo validar el cliente y el drop.");
    }

    const { data: business, error: businessError } = await client
      .from("businesses")
      .select("id,name")
      .eq("id", drop.business_id)
      .eq("owner_id", context.userId)
      .maybeSingle();
    if (businessError || !business) throw new Error("No tienes acceso a este negocio.");

    const callContext: OutboundCallContext = { target, drop, customer, business };
    assertOutboundCallRelations(callContext);
    const toNumber = normalizeE164Phone(customer.phone);
    if (!toNumber) {
      throw new Error("El cliente necesita un teléfono válido en formato E.164 o de diez dígitos.");
    }

    return executeReservedOutboundCall({
      env: process.env,
      toNumber,
      context: callContext,
      reserve: async (now) => {
        const { data: reserved, error } = await client
          .from("drop_targets")
          .update({
            call_status: "iniciando",
            call_requested_at: now,
            call_consent_at: now,
            call_error: null,
          })
          .eq("id", target.id)
          .eq("drop_id", drop.id)
          .eq("customer_id", customer.id)
          .in("call_status", [...RESERVABLE_CALL_STATUSES])
          .select("id")
          .maybeSingle();
        if (error) throw new Error("No se pudo reservar la llamada. Intenta de nuevo.");
        if (!reserved) {
          throw new Error(
            "Este cliente ya tiene una llamada iniciada, en curso o por confirmar. No se repitió.",
          );
        }
      },
      update: async (update) => {
        const { error } = await client
          .from("drop_targets")
          .update(update)
          .eq("id", target.id)
          .eq("call_status", "iniciando");
        if (error) throw new Error("No se pudo guardar el resultado de la llamada.");
      },
      requestCall: () =>
        requestElevenLabsOutboundCall({
          env: process.env,
          toNumber,
          context: callContext,
        }),
    });
  });

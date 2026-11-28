export const DEFAULT_ELEVENLABS_AGENT_ID = "agent_8401m8hxnqbqen1b2tr54g2f6gdy";

export const OUTBOUND_CALL_ENV_NAMES = [
  "ELEVENLABS_API_KEY",
  "ELEVENLABS_PHONE_NUMBER_ID",
  "ELEVENLABS_AGENT_ID",
] as const;

export type OutboundCallEnvName = (typeof OUTBOUND_CALL_ENV_NAMES)[number];
export type OutboundCallEnv = Partial<Record<OutboundCallEnvName, string | undefined>>;

export type OutboundCallConfigStatus = {
  missing: OutboundCallEnvName[];
  missingRequired: OutboundCallEnvName[];
  canCall: boolean;
  usingDefaultAgent: boolean;
};

export function getOutboundCallConfigStatus(env: OutboundCallEnv): OutboundCallConfigStatus {
  const missing = OUTBOUND_CALL_ENV_NAMES.filter((name) => !env[name]?.trim());
  const missingRequired = missing.filter((name) => name !== "ELEVENLABS_AGENT_ID");
  return {
    missing,
    missingRequired,
    canCall: missingRequired.length === 0,
    usingDefaultAgent: !env.ELEVENLABS_AGENT_ID?.trim(),
  };
}

/** Acepta E.164, diez dígitos mexicanos o doce dígitos con prefijo 52. */
export function normalizeE164Phone(raw: string | null | undefined): string | null {
  const value = raw?.trim() ?? "";
  if (
    (value.match(/\+/g)?.length ?? 0) > 1 ||
    !value ||
    /[^+\d\s().-]/.test(value) ||
    (value.includes("+") && !value.startsWith("+"))
  ) {
    return null;
  }
  const digits = value.replace(/\D/g, "");
  let normalized: string;
  if (value.startsWith("+")) normalized = `+${digits}`;
  else if (digits.length === 10) normalized = `+52${digits}`;
  else if (digits.length === 12 && digits.startsWith("52")) normalized = `+${digits}`;
  else return null;
  return /^\+[1-9]\d{7,14}$/.test(normalized) ? normalized : null;
}

export type OutboundCallInput = { targetId: string; consentConfirmed: true };

export function validateOutboundCallInput(input: unknown): OutboundCallInput {
  const value = input as { targetId?: unknown; consentConfirmed?: unknown } | null;
  if (
    typeof value?.targetId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value.targetId,
    )
  ) {
    throw new Error("Selecciona un cliente válido para llamar.");
  }
  if (value.consentConfirmed !== true) {
    throw new Error("Confirma que el cliente autorizó recibir esta llamada.");
  }
  return { targetId: value.targetId, consentConfirmed: true };
}

export type OutboundCallContext = {
  target: { id: string; drop_id: string; customer_id: string; call_status: string | null };
  drop: {
    id: string;
    business_id: string;
    title: string | null;
    offer_text: string | null;
    price: number | string | null;
  };
  customer: {
    id: string;
    business_id: string;
    name: string;
    last_purchase: string | null;
  };
  business: { id: string; name: string };
};

export function assertOutboundCallRelations(context: OutboundCallContext): void {
  const { target, drop, customer, business } = context;
  if (
    target.drop_id !== drop.id ||
    target.customer_id !== customer.id ||
    drop.business_id !== business.id ||
    customer.business_id !== business.id
  ) {
    throw new Error("El cliente, el drop y el negocio no coinciden.");
  }
}

export function outboundDynamicVariables(context: OutboundCallContext): Record<string, string> {
  assertOutboundCallRelations(context);
  return {
    customer_name: context.customer.name,
    last_purchase: context.customer.last_purchase ?? "",
    business_name: context.business.name,
    offer_title: context.drop.title ?? "",
    offer_text: context.drop.offer_text ?? "",
    offer_price: String(context.drop.price ?? ""),
    drop_id: context.drop.id,
    customer_id: context.customer.id,
  };
}

export const RESERVABLE_CALL_STATUSES = ["pendiente", "lista", "error"] as const;

export function canReserveCallStatus(status: string | null): boolean {
  return RESERVABLE_CALL_STATUSES.includes(status as (typeof RESERVABLE_CALL_STATUSES)[number]);
}

export function callStatusLabel(status: string | null): string {
  const labels: Record<string, string> = {
    pendiente: "Pendiente",
    lista: "Lista para llamar",
    iniciando: "Iniciando",
    iniciada: "Iniciada; sin venta confirmada",
    en_llamada: "En llamada",
    completada: "Completada",
    contestada: "Contestada",
    sin_respuesta: "Sin respuesta",
    por_confirmar: "Resultado por confirmar",
    error: "No iniciada",
  };
  return status ? (labels[status] ?? status) : "Pendiente";
}

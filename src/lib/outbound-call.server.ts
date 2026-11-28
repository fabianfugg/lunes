import {
  DEFAULT_ELEVENLABS_AGENT_ID,
  assertOutboundCallRelations,
  getOutboundCallConfigStatus,
  outboundDynamicVariables,
  type OutboundCallContext,
  type OutboundCallEnv,
} from "./outbound-call";

export const ELEVENLABS_OUTBOUND_CALL_URL =
  "https://api.elevenlabs.io/v1/convai/twilio/outbound-call";

export class OutboundProviderError extends Error {
  readonly ambiguous: boolean;
  readonly status: number | undefined;

  constructor(message: string, ambiguous: boolean, status?: number) {
    super(message);
    this.name = "OutboundProviderError";
    this.ambiguous = ambiguous;
    this.status = status;
  }
}

type ProviderResult = { conversationId: string | null };
type FetchImplementation = typeof fetch;

export async function requestElevenLabsOutboundCall(options: {
  env: OutboundCallEnv;
  toNumber: string;
  context: OutboundCallContext;
  fetchImpl?: FetchImplementation;
  timeoutMs?: number;
}): Promise<ProviderResult> {
  const { env, toNumber, context } = options;
  const config = getOutboundCallConfigStatus(env);
  if (!config.canCall) {
    throw new Error(`Falta configurar: ${config.missingRequired.join(", ")}.`);
  }
  const fetchImpl = options.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 20_000);
  let response: Response;
  try {
    response = await fetchImpl(ELEVENLABS_OUTBOUND_CALL_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "xi-api-key": env.ELEVENLABS_API_KEY!,
      },
      body: JSON.stringify({
        agent_id: env.ELEVENLABS_AGENT_ID?.trim() || DEFAULT_ELEVENLABS_AGENT_ID,
        agent_phone_number_id: env.ELEVENLABS_PHONE_NUMBER_ID!,
        to_number: toNumber,
        conversation_initiation_client_data: {
          dynamic_variables: outboundDynamicVariables(context),
        },
      }),
      signal: controller.signal,
    });
  } catch (error) {
    const timedOut = controller.signal.aborted;
    throw new OutboundProviderError(
      timedOut
        ? "La llamada tardó demasiado en confirmarse. Revisa ElevenLabs antes de intentar otra."
        : "No se pudo confirmar la llamada con ElevenLabs. Revisa su actividad antes de intentar otra.",
      true,
    );
  } finally {
    clearTimeout(timeout);
  }

  const responseText = await response.text();
  if (!response.ok) {
    console.error(`ElevenLabs outbound call failed [${response.status}]`);
    throw new OutboundProviderError(
      `ElevenLabs rechazó la llamada (HTTP ${response.status}). No se marcó como iniciada.`,
      response.status >= 500,
      response.status,
    );
  }

  let payload: { success?: boolean; conversation_id?: unknown };
  try {
    payload = JSON.parse(responseText) as { success?: boolean; conversation_id?: unknown };
  } catch {
    throw new OutboundProviderError(
      "ElevenLabs respondió de forma inesperada. Revisa su actividad antes de intentar otra llamada.",
      true,
      response.status,
    );
  }
  if (payload.success !== true) {
    throw new OutboundProviderError(
      "ElevenLabs no inició la llamada. Revisa la configuración telefónica.",
      false,
      response.status,
    );
  }
  return {
    conversationId:
      typeof payload.conversation_id === "string" ? payload.conversation_id.slice(0, 200) : null,
  };
}

export type OutboundTargetUpdate = {
  call_status: "iniciada" | "error" | "por_confirmar";
  call_error: string | null;
  conversation_id?: string | null;
};

/** La reserva ocurre antes del proveedor; ninguna rama reintenta automáticamente. */
export async function executeReservedOutboundCall(options: {
  env: OutboundCallEnv;
  toNumber: string;
  context: OutboundCallContext;
  reserve: (now: string) => Promise<void>;
  update: (update: OutboundTargetUpdate) => Promise<void>;
  requestCall: () => Promise<ProviderResult>;
}): Promise<{ ok: true; status: "iniciada"; conversationId: string | null }> {
  const config = getOutboundCallConfigStatus(options.env);
  if (!config.canCall) {
    throw new Error(`Falta configurar: ${config.missingRequired.join(", ")}.`);
  }
  assertOutboundCallRelations(options.context);
  await options.reserve(new Date().toISOString());
  try {
    const result = await options.requestCall();
    await options.update({
      call_status: "iniciada",
      call_error: null,
      conversation_id: result.conversationId,
    });
    return { ok: true, status: "iniciada", conversationId: result.conversationId };
  } catch (error) {
    const providerError =
      error instanceof OutboundProviderError
        ? error
        : new OutboundProviderError(
            "No se pudo confirmar el resultado. Revisa ElevenLabs antes de intentar otra llamada.",
            true,
          );
    await options.update({
      call_status: providerError.ambiguous ? "por_confirmar" : "error",
      call_error: providerError.message,
    });
    throw providerError;
  }
}

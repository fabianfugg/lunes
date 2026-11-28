import { describe, expect, it, vi } from "vitest";
import {
  assertOutboundCallRelations,
  canReserveCallStatus,
  getOutboundCallConfigStatus,
  normalizeE164Phone,
  validateOutboundCallInput,
  type OutboundCallContext,
} from "../lib/outbound-call";
import {
  executeReservedOutboundCall,
  OutboundProviderError,
  requestElevenLabsOutboundCall,
} from "../lib/outbound-call.server";
const context: OutboundCallContext = {
  target: { id: "target", drop_id: "drop", customer_id: "customer", call_status: "lista" },
  drop: { id: "drop", business_id: "business", title: "Combo", offer_text: "Pan", price: 149 },
  customer: { id: "customer", business_id: "business", name: "Prueba", last_purchase: null },
  business: { id: "business", name: "Tienda" },
};
const env = { ELEVENLABS_API_KEY: "mock-only", ELEVENLABS_PHONE_NUMBER_ID: "mock-number" };
describe("llamada individual", () => {
  it("normaliza México y rechaza entradas ambiguas", () => {
    expect(normalizeE164Phone("614 123 4567")).toBe("+526141234567");
    for (const value of ["++526141234567", "abc", "+01234", "123"])
      expect(normalizeE164Phone(value)).toBeNull();
  });
  it("exige consentimiento explícito", () => {
    const targetId = "00000000-0000-4000-8000-000000000001";
    expect(() => validateOutboundCallInput({ targetId })).toThrow(/autorizó/);
    expect(validateOutboundCallInput({ targetId, consentConfirmed: true })).toEqual({
      targetId,
      consentConfirmed: true,
    });
  });
  it("no expone valores de configuración", () => {
    expect(getOutboundCallConfigStatus({}).canCall).toBe(false);
    expect(getOutboundCallConfigStatus(env).canCall).toBe(true);
    expect(JSON.stringify(getOutboundCallConfigStatus(env))).not.toContain("mock-only");
  });
  it("rechaza relaciones de otro negocio", () => {
    expect(() =>
      assertOutboundCallRelations({
        ...context,
        customer: { ...context.customer, business_id: "other" },
      }),
    ).toThrow(/no coinciden/);
  });
  it("bloquea estados iniciados o ambiguos", () => {
    for (const status of ["iniciando", "iniciada", "por_confirmar", "completada"])
      expect(canReserveCallStatus(status)).toBe(false);
  });
  it("envía ids y oferta al proveedor simulado", async () => {
    const fetchImpl = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        new Response(JSON.stringify({ success: true, conversation_id: "conv_mock" })),
    );
    expect(
      await requestElevenLabsOutboundCall({ env, toNumber: "+526141234567", context, fetchImpl }),
    ).toEqual({ conversationId: "conv_mock" });
    const body = JSON.parse(String(fetchImpl.mock.calls[0]?.[1]?.body));
    expect(body.conversation_initiation_client_data.dynamic_variables.customer_id).toBe("customer");
  });
  it("no acepta una respuesta sin éxito explícito", async () => {
    await expect(
      requestElevenLabsOutboundCall({
        env,
        toNumber: "+526141234567",
        context,
        fetchImpl: async () => new Response("{} "),
      }),
    ).rejects.toThrow();
  });
  it("reserva antes de llamar y no duplica ante una segunda reserva", async () => {
    let reserved = false;
    const requestCall = vi.fn(async () => ({ conversationId: "conv_mock" }));
    const update = vi.fn(async () => {});
    const reserve = async () => {
      if (reserved) throw new Error("duplicate");
      reserved = true;
    };
    const options = { env, toNumber: "+526141234567", context, reserve, update, requestCall };
    await executeReservedOutboundCall(options);
    await expect(executeReservedOutboundCall(options)).rejects.toThrow("duplicate");
    expect(requestCall).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledWith({
      call_status: "iniciada",
      call_error: null,
      conversation_id: "conv_mock",
    });
  });
  it("conserva resultado ambiguo sin reintentar", async () => {
    const update = vi.fn(async () => {});
    const requestCall = vi.fn(async () => {
      throw new OutboundProviderError("timeout", true);
    });
    await expect(
      executeReservedOutboundCall({
        env,
        toNumber: "+526141234567",
        context,
        reserve: async () => {},
        update,
        requestCall,
      }),
    ).rejects.toThrow("timeout");
    expect(requestCall).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledWith({ call_status: "por_confirmar", call_error: "timeout" });
  });
});

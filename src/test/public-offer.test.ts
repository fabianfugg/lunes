import { describe, expect, it } from "vitest";
import {
  publicSlotId,
  publicSessionActive,
  signOffer,
  verifyOffer,
} from "../lib/public-offer.server";
const secret = "test-only-not-a-real-key";
const dropId = "00000000-0000-4000-8000-000000000001";
const ownerId = "00000000-0000-4000-8000-000000000002";
const claims = { kind: "offer" as const, dropId, ownerId, exp: Date.now() + 60000 };
describe("acceso público limitado a una oferta", () => {
  it("valida un enlace firmado", async () => {
    const token = await signOffer(claims, secret);
    expect(await verifyOffer(token, secret, "offer")).toEqual(claims);
  });
  it("rechaza tokens modificados o firmados por otra clave", async () => {
    const token = await signOffer(claims, secret);
    await expect(verifyOffer(token + "a", secret, "offer")).rejects.toThrow();
    await expect(verifyOffer(token, "other-key", "offer")).rejects.toThrow();
  });
  it("no permite convertir un enlace de oferta en recibo de otro cliente", async () => {
    await expect(verifyOffer(await signOffer(claims, secret), secret, "session")).rejects.toThrow();
  });
  it("exige identificador de cliente en sesiones", async () => {
    await expect(
      verifyOffer(await signOffer({ ...claims, kind: "session" }, secret), secret, "session"),
    ).rejects.toThrow();
  });
  it("rechaza enlaces vencidos y no funciona sin clave", async () => {
    await expect(
      verifyOffer(await signOffer({ ...claims, exp: 1 }, secret), secret, "offer"),
    ).rejects.toThrow();
    await expect(signOffer(claims, "")).rejects.toThrow();
  });
  it("separa clientes, ofertas y firmas", async () => {
    const first = await publicSlotId(dropId, 0);
    expect(first).toBe(await publicSlotId(dropId, 0));
    expect(first).not.toBe(await publicSlotId(dropId, 1));
    expect(first).not.toBe(await publicSlotId(ownerId, 0));
    const token = await signOffer({ ...claims, kind: "session", customerId: first }, secret);
    expect((await verifyOffer(token, secret, "session")).customerId).toBe(first);
  });
  it("expira las herramientas públicas sin bloquear sesiones privadas", () => {
    expect(publicSessionActive("demo en vivo")).toBe(true);
    expect(publicSessionActive("public-session:1:drop:nonce")).toBe(false);
    expect(publicSessionActive("public-session:invalid:drop:nonce")).toBe(false);
    expect(publicSessionActive(`public-session:${Date.now() + 10000}:drop:nonce`)).toBe(true);
  });
  it("genera 30 claves de slot únicas", async () => {
    const ids = await Promise.all(Array.from({ length: 30 }, (_, i) => publicSlotId(dropId, i)));
    expect(new Set(ids).size).toBe(30);
  });
});

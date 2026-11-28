// Only imported by server handlers. Reuses the existing server secret with domain separation.
type Claims = {
  kind: "offer" | "session";
  dropId: string;
  ownerId: string;
  exp: number;
  customerId?: string;
};
const encoder = new TextEncoder();
const hex = (bytes: ArrayBuffer) =>
  Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
async function key(secret: string) {
  if (!secret) throw new Error("Compartir ofertas todavía no está disponible.");
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(`lunes-public-offer-v1:${secret}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}
export async function signOffer(claims: Claims, secret: string): Promise<string> {
  const payload = btoa(JSON.stringify(claims))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
  return `${payload}.${hex(await crypto.subtle.sign("HMAC", await key(secret), encoder.encode(payload)))}`;
}
export async function verifyOffer(
  token: string,
  secret: string,
  kind: Claims["kind"],
  now = Date.now(),
): Promise<Claims> {
  try {
    if (typeof token !== "string" || token.length > 1500) throw new Error();
    const [payload, signature, extra] = token.split(".");
    if (extra || !payload || !signature || !/^[a-f0-9]{64}$/.test(signature)) throw new Error();
    const bytes = Uint8Array.from(signature.match(/../g)!, (x) => parseInt(x, 16));
    if (!(await crypto.subtle.verify("HMAC", await key(secret), bytes, encoder.encode(payload))))
      throw new Error();
    const claims = JSON.parse(atob(payload.replaceAll("-", "+").replaceAll("_", "/"))) as Claims;
    if (
      claims.kind !== kind ||
      !Number.isFinite(claims.exp) ||
      claims.exp <= now ||
      !isUuid(claims.dropId) ||
      !isUuid(claims.ownerId) ||
      (kind === "session" && !isUuid(claims.customerId))
    )
      throw new Error();
    return claims;
  } catch {
    throw new Error("Este enlace no está disponible o venció.");
  }
}
export function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
}
export async function publicSlotId(dropId: string, slot: number): Promise<string> {
  const value = hex(
    await crypto.subtle.digest("SHA-256", encoder.encode(`lunes-public-slot:${dropId}:${slot}`)),
  ).slice(0, 32);
  return `${value.slice(0, 8)}-${value.slice(8, 12)}-4${value.slice(13, 16)}-8${value.slice(17, 20)}-${value.slice(20)}`;
}
export function publicSessionActive(notes: string | null, now = Date.now()): boolean {
  if (!notes?.startsWith("public-session:")) return true;
  const expires = Number(notes.split(":")[1]);
  return Number.isFinite(expires) && expires > now;
}

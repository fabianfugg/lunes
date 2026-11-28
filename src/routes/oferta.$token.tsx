import { createElement, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  getPublicOfferFn,
  getPublicReceiptFn,
  startPublicOfferFn,
} from "@/lib/public-offer.functions";
import { ELEVENLABS_AGENT_ID } from "@/lib/lunes-config";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/lunes-rules";
export const Route = createFileRoute("/oferta/$token")({
  head: () => ({
    meta: [
      { title: "Oferta · Lunes" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: PublicOffer,
});
function PublicOffer() {
  const { token } = Route.useParams();
  const offer = useQuery({
    queryKey: ["public-offer", token],
    queryFn: () => getPublicOfferFn({ data: { token } }),
    retry: false,
  });
  const [name, setName] = useState("");
  const [consent, setConsent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [session, setSession] = useState<Awaited<ReturnType<typeof startPublicOfferFn>> | null>(
    null,
  );
  const [expired, setExpired] = useState(false);
  const receipt = useQuery({
    queryKey: ["public-receipt", session?.sessionToken],
    queryFn: () => getPublicReceiptFn({ data: { token: session!.sessionToken } }),
    enabled: !!session && !expired,
    refetchInterval: 5000,
    retry: false,
  });
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(() => setExpired(true), 30 * 60 * 1000);
    return () => clearTimeout(timer);
  }, [session]);
  useEffect(() => {
    if (!session) return;
    const src = "https://unpkg.com/@elevenlabs/convai-widget-embed";
    if (document.querySelector(`script[src="${src}"]`)) return;
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.referrerPolicy = "no-referrer";
    document.body.appendChild(script);
  }, [session]);
  async function start() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const storageKey = `lunes-offer:${token}`;
      let nonce = sessionStorage.getItem(storageKey);
      if (!nonce) {
        nonce = crypto.randomUUID();
        sessionStorage.setItem(storageKey, nonce);
      }
      setSession(await startPublicOfferFn({ data: { token, name, nonce, consent } }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo iniciar la conversación.");
    } finally {
      setPending(false);
    }
  }
  return (
    <main className="mx-auto min-h-screen max-w-xl px-5 py-10">
      <p className="font-display text-2xl font-extrabold text-primary">Lunes ✳</p>
      {offer.isPending ? (
        <p className="mt-8">Cargando oferta…</p>
      ) : offer.isError ? (
        <div className="panel mt-8 p-6">
          <h1 className="text-xl font-bold">Oferta no disponible</h1>
          <p className="mt-3">
            El enlace venció o el negocio cerró esta oferta. Solicita uno nuevo.
          </p>
        </div>
      ) : (
        <>
          <p className="mt-8 text-sm text-muted-foreground">{offer.data.businessName}</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold">{offer.data.title}</h1>
          <p className="mt-5 leading-7 text-muted-foreground">{offer.data.description}</p>
          <p className="mt-5 text-3xl font-extrabold">{money(offer.data.price)} MXN</p>
          <section className="panel mt-8 p-6">
            <h2 className="text-xl font-bold">Habla con Lunes</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              Tu vendedor de super intelligence. Pregunta por la oferta y confirma tu pedido por voz
              o texto. No necesitas crear una cuenta.
            </p>
            {!session ? (
              <div className="mt-5 space-y-4">
                <label className="block text-sm">
                  Tu nombre
                  <input
                    className="mt-2 w-full rounded-lg border bg-card p-3"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={60}
                    autoComplete="given-name"
                  />
                </label>
                <label className="flex items-start gap-3 text-xs leading-5">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                  />
                  Acepto iniciar una conversación con ElevenLabs. Mi nombre y lo que comparta se
                  procesan para atender y registrar mi pedido. Puedo usar texto o permitir el
                  micrófono para hablar.
                </label>
                <Button disabled={pending || !name.trim() || !consent} onClick={() => void start()}>
                  {pending ? "Preparando…" : "Iniciar conversación"}
                </Button>
              </div>
            ) : expired || receipt.isError ? (
              <p className="mt-5">
                La sesión terminó o la oferta se cerró. Contacta al negocio si necesitas ayuda.
              </p>
            ) : (
              <div className="mt-5">
                {createElement("elevenlabs-convai", {
                  "agent-id": ELEVENLABS_AGENT_ID,
                  "dynamic-variables": JSON.stringify(session.variables),
                  variant: "expanded",
                })}
              </div>
            )}
            {error && (
              <p role="alert" className="mt-4 text-sm text-destructive">
                {error}
              </p>
            )}
            {receipt.data && (
              <div role="status" className="mt-5 rounded-lg border p-4">
                <h3 className="font-bold">Pedido registrado</h3>
                <p>
                  Total: {money(receipt.data.total)} MXN · {receipt.data.status}
                </p>
                <p className="mt-2 text-xs">
                  El negocio ya puede ver tu pedido. El pago y la entrega se coordinan con el
                  negocio.
                </p>
              </div>
            )}
          </section>
        </>
      )}
      <p className="mt-8 text-xs text-muted-foreground">
        Sin llamadas telefónicas ni SMS. Solo se registra un pedido cuando lo confirmas durante la
        conversación.
      </p>
    </main>
  );
}

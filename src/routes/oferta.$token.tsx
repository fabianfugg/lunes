import { createElement, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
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
  const reduce = useReducedMotion();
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
  const ready = !!name.trim() && consent;
  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-xl items-center justify-between px-5 pt-6">
        <span className="font-display text-xl font-extrabold tracking-tight">
          <span className="text-primary">✳</span> lunes<span className="text-primary">.</span>
        </span>
        {offer.data && (
          <span className="rounded-full border bg-card px-3 py-1 text-[11px] font-medium text-muted-foreground">
            {offer.data.businessName}
          </span>
        )}
      </header>

      {offer.isPending ? (
        <div className="mx-auto max-w-xl px-5 pt-10" aria-busy="true">
          <div className="h-64 motion-safe:animate-pulse rounded-[28px] bg-muted" />
          <div className="mt-6 h-40 motion-safe:animate-pulse rounded-[24px] bg-muted" />
        </div>
      ) : offer.isError ? (
        <div className="mx-auto max-w-xl px-5 pt-10">
          <div className="panel p-7">
            <h1 className="font-display text-2xl font-extrabold tracking-tight">
              Oferta no disponible
            </h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              El enlace venció o el negocio cerró esta oferta. Solicita uno nuevo.
            </p>
          </div>
        </div>
      ) : (
        <>
          <motion.section
            className="mx-auto mt-6 max-w-xl px-3 sm:px-5"
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <div
              className="relative overflow-hidden rounded-[28px] px-6 pb-8 pt-9 sm:px-9"
              style={{ background: "oklch(0.2 0.012 50)", color: "oklch(0.96 0.012 80)" }}
            >
              <div
                aria-hidden
                className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full opacity-40 blur-3xl"
                style={{ background: "var(--primary)" }}
              />
              <p
                className="relative text-[11px] font-semibold uppercase tracking-[0.14em]"
                style={{ color: "oklch(0.8 0.1 45)" }}
              >
                La oferta de {offer.data.businessName}
              </p>
              <h1 className="relative mt-4 text-balance font-display text-[2.4rem] font-extrabold leading-[1.02] tracking-[-0.03em] sm:text-[3.2rem]">
                {offer.data.title}
              </h1>
              <p
                className="relative mt-5 max-w-[46ch] text-pretty text-[15px] leading-7"
                style={{ color: "oklch(0.84 0.015 80)" }}
              >
                {offer.data.description}
              </p>
              <div
                className="relative mt-8 flex items-end justify-between gap-4 border-t pt-6"
                style={{ borderColor: "oklch(1 0 0 / 0.12)" }}
              >
                <div>
                  <span className="text-[11px]" style={{ color: "oklch(0.75 0.015 80)" }}>
                    Precio de la oferta
                  </span>
                  <p className="mt-1 font-display text-5xl font-extrabold tracking-[-0.03em]">
                    {money(offer.data.price)}
                    <span
                      className="ml-2 text-sm font-medium"
                      style={{ color: "oklch(0.75 0.015 80)" }}
                    >
                      MXN
                    </span>
                  </p>
                </div>
                <span
                  className="mb-1 rounded-full px-3 py-1.5 text-[11px] font-bold"
                  style={{ background: "var(--primary)", color: "var(--primary-foreground)" }}
                >
                  ✳ Oferta del negocio
                </span>
              </div>
            </div>
          </motion.section>

          <ol className="mx-auto mt-8 grid max-w-xl grid-cols-3 gap-2 px-5 text-center text-[11px] leading-4 text-muted-foreground">
            {["Escribe tu nombre", "Habla o escribe con Lunes", "Tu pedido llega al negocio"].map(
              (step, i) => (
                <li key={step} className="flex flex-col items-center gap-2">
                  <span className="grid size-7 place-items-center rounded-full border bg-card font-display text-xs font-bold text-foreground">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ),
            )}
          </ol>

          <motion.section
            className="mx-auto mt-8 max-w-xl px-3 sm:px-5"
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="panel p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <span className="relative grid size-11 place-items-center rounded-full bg-accent text-lg">
                  {!reduce && !session && (
                    <span
                      aria-hidden
                      className="absolute inset-0 animate-ping rounded-full opacity-30"
                      style={{ background: "var(--primary)" }}
                    />
                  )}
                  <span className="relative">🎙️</span>
                </span>
                <div>
                  <h2 className="font-display text-xl font-extrabold tracking-tight">
                    Habla con Lunes
                  </h2>
                  <p className="text-xs text-muted-foreground">Tu vendedor de super intelligence</p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                Pregunta lo que quieras de la oferta y confirma tu pedido por voz o texto. No
                necesitas crear una cuenta.
              </p>

              {!session ? (
                <div className="mt-6 space-y-5">
                  <label className="block text-sm font-medium">
                    ¿Cómo te llamas?
                    <input
                      className="mt-2 h-12 w-full rounded-xl border bg-card px-4 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/25"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && ready && void start()}
                      maxLength={60}
                      autoComplete="given-name"
                      placeholder="Tu nombre"
                    />
                  </label>
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-muted/60 p-3 text-xs leading-5 text-muted-foreground">
                    <input
                      type="checkbox"
                      className="mt-0.5 size-4 accent-[var(--primary)]"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                    />
                    Acepto iniciar una conversación con ElevenLabs. Mi nombre y lo que comparta se
                    procesan para atender y registrar mi pedido. Puedo usar texto o permitir el
                    micrófono para hablar.
                  </label>
                  <Button
                    variant="launch"
                    size="launch"
                    className="w-full"
                    disabled={pending || !ready}
                    onClick={() => void start()}
                  >
                    {pending ? "Preparando…" : "Hablar con Lunes →"}
                  </Button>
                </div>
              ) : expired || receipt.isError ? (
                <p className="mt-6 rounded-xl bg-muted/60 p-4 text-sm">
                  La sesión terminó o la oferta se cerró. Contacta al negocio si necesitas ayuda.
                </p>
              ) : (
                <div className="mt-6 flex justify-center">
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
                <motion.div
                  role="status"
                  className="mt-6 rounded-2xl border-2 p-5"
                  style={{ borderColor: "var(--primary)" }}
                  initial={reduce ? false : { opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 260, damping: 22 }}
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                    ✓ Pedido registrado
                  </p>
                  <p className="mt-2 font-display text-3xl font-extrabold tracking-tight">
                    {money(receipt.data.total)} <span className="text-sm font-medium">MXN</span>
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Estado: {receipt.data.status}
                  </p>
                  <p className="mt-3 text-xs leading-5 text-muted-foreground">
                    El negocio ya puede ver tu pedido. El pago y la entrega se coordinan con el
                    negocio.
                  </p>
                </motion.div>
              )}
            </div>
          </motion.section>
        </>
      )}
      <p className="mx-auto max-w-xl px-5 pb-10 pt-8 text-center text-[11px] leading-5 text-muted-foreground">
        Sin llamadas telefónicas ni SMS. Solo se registra un pedido cuando lo confirmas durante la
        conversación.
      </p>
    </main>
  );
}

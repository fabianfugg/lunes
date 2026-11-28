// Momento "wow" del dashboard: cuando entra un pedido nuevo en vivo,
// aparece una tarjeta grande con un sonido corto de caja registradora.
// No hace nada en la primera carga; solo reacciona a pedidos nuevos.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { money } from "@/lib/lunes-rules";

type Order = { id: string; total: number | string; customer_id: string | null };
type Customer = { id: string; name: string };

function chime(ctx: AudioContext) {
  if (ctx.state !== "running") return;
  [880, 1318.5].forEach((frequency, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const time = ctx.currentTime + i * 0.12;
    osc.type = "sine";
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.15, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.5);
    osc.connect(gain).connect(ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(time);
    osc.stop(time + 0.55);
  });
}

export function NewOrderCelebration({
  orders,
  customers,
}: {
  orders: Order[];
  customers: Customer[];
}) {
  const reduce = useReducedMotion();
  const seen = useRef<Set<string> | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [soundMessage, setSoundMessage] = useState("");
  const [current, setCurrent] = useState<Order | null>(null);

  useEffect(() => {
    if (!seen.current) {
      seen.current = new Set(orders.map((o) => o.id));
      return;
    }
    const fresh = orders.find((o) => !seen.current!.has(o.id));
    orders.forEach((o) => seen.current!.add(o.id));
    if (!fresh) return;
    setCurrent(fresh);
    try {
      if (audio.current) chime(audio.current);
    } catch {
      /* Visual notice remains available. */
    }
  }, [orders]);

  // Keep dismissal independent from query refreshes and updates to existing orders.
  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setCurrent(null), 6000);
    return () => clearTimeout(timer);
  }, [current]);

  useEffect(
    () => () => {
      const ctx = audio.current;
      audio.current = null;
      if (ctx && ctx.state !== "closed") void ctx.close().catch(() => {});
    },
    [],
  );

  async function toggleSound() {
    setSoundMessage("");
    try {
      if (soundEnabled) {
        await audio.current?.suspend();
        setSoundEnabled(false);
        return;
      }
      const Ctx =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) throw new Error("Audio unavailable");
      const ctx = audio.current ?? new Ctx();
      audio.current = ctx;
      await ctx.resume();
      if (ctx.state !== "running") throw new Error("Audio blocked");
      setSoundEnabled(true);
      chime(ctx);
    } catch {
      setSoundEnabled(false);
      setSoundMessage("El sonido no está disponible. Los avisos visuales siguen activos.");
    }
  }

  const name = current
    ? (customers.find((c) => c.id === current.customer_id)?.name ?? "un cliente")
    : "";

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <button
          type="button"
          onClick={() => void toggleSound()}
          aria-pressed={soundEnabled}
          className="rounded-lg border bg-card px-3 py-2 font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          {soundEnabled ? "Silenciar avisos" : "Activar sonido de pedidos"}
        </button>
        <span>
          {soundEnabled ? "Sonido activo en esta pestaña" : "El aviso visual funciona sin sonido"}
        </span>
        {soundMessage && <span role="status">{soundMessage}</span>}
      </div>
      <AnimatePresence>
        {current && (
          <motion.div
            role="status"
            aria-live="polite"
            className="fixed inset-x-0 top-6 z-50 flex justify-center px-4"
            initial={reduce ? false : { opacity: 0, y: -40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -20 }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 22 }}
          >
            <div
              className="flex w-full max-w-xl items-center gap-3 rounded-[24px] px-4 py-5 shadow-2xl sm:gap-5 sm:px-7"
              style={{ background: "oklch(0.2 0.012 50)", color: "oklch(0.96 0.012 80)" }}
            >
              <span
                className="grid size-12 shrink-0 place-items-center rounded-full text-2xl"
                style={{ background: "var(--primary)" }}
              >
                💰
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className="text-[11px] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: "oklch(0.8 0.1 45)" }}
                >
                  Nuevo pedido · Registrado por Lunes
                </p>
                <p className="mt-1 break-words font-display text-xl font-extrabold tracking-tight sm:text-3xl">
                  {name} — {money(Number(current.total))}
                </p>
              </div>
              <button
                type="button"
                aria-label="Cerrar aviso de pedido"
                onClick={() => setCurrent(null)}
                className="shrink-0 rounded-lg p-2 focus-visible:outline focus-visible:outline-2"
              >
                ✕
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

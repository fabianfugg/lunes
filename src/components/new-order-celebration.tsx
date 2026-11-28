// Momento "wow" del dashboard: cuando entra un pedido nuevo en vivo,
// aparece una tarjeta grande con un sonido corto de caja registradora.
// No hace nada en la primera carga; solo reacciona a pedidos nuevos.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { money } from "@/lib/lunes-rules";

type Order = { id: string; total: number | string; customer_id: string | null };
type Customer = { id: string; name: string };

function chime() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const notes = [880, 1318.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const t = ctx.currentTime + i * 0.12;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.55);
    });
    setTimeout(() => void ctx.close(), 1200);
  } catch {
    /* sin sonido si el navegador lo bloquea */
  }
}

export function NewOrderCelebration({ orders, customers }: { orders: Order[]; customers: Customer[] }) {
  const reduce = useReducedMotion();
  const seen = useRef<Set<string> | null>(null);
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
    chime();
    const timer = setTimeout(() => setCurrent(null), 6000);
    return () => clearTimeout(timer);
  }, [orders]);

  const name = current ? (customers.find((c) => c.id === current.customer_id)?.name ?? "un cliente") : "";

  return (
    <AnimatePresence>
      {current && (
        <motion.div
          role="status"
          aria-live="polite"
          className="fixed inset-x-0 top-6 z-50 flex justify-center px-4"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: -40, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ type: "spring", stiffness: 300, damping: 22 }}
          onClick={() => setCurrent(null)}
        >
          <div
            className="flex items-center gap-5 rounded-[24px] px-7 py-5 shadow-2xl"
            style={{ background: "oklch(0.2 0.012 50)", color: "oklch(0.96 0.012 80)" }}
          >
            <span
              className="grid size-14 place-items-center rounded-full text-3xl"
              style={{ background: "var(--primary)" }}
            >
              💰
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: "oklch(0.8 0.1 45)" }}>
                Nuevo pedido · Lunes acaba de vender
              </p>
              <p className="mt-1 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                {name} — {money(Number(current.total))}
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

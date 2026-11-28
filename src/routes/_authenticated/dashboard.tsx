import { callStatusLabel } from "@/lib/outbound-call";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  Banknote,
  ShoppingBag,
  Users,
  Phone,
  MessageSquare,
  Activity,
  ArrowUpRight,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { lunesQuery, pageHead } from "@/lib/lunes-query";
import { weeklyMetrics, money } from "@/lib/lunes-rules";
import { LunesShell } from "@/components/lunes-shell";
import { NewOrderCelebration } from "@/components/new-order-celebration";
export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () =>
    pageHead(
      "Dashboard",
      "Ventas de la semana, pedidos y contacto con tus clientes en vivo en Lunes.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(lunesQuery),
  component: DashboardPage,
});
function DashboardPage() {
  const { data } = useSuspenseQuery(lunesQuery);
  const reduce = useReducedMotion();
  const metrics = weeklyMetrics(data.orders, data.customers, data.targets);
  const kpis = [
    { label: "Valor de pedidos", value: money(metrics.sales), suffix: "MXN", icon: Banknote },
    { label: "Pedidos", value: metrics.orders, suffix: "esta semana", icon: ShoppingBag },
    {
      label: "Clientes que recompraron",
      value: metrics.repeat,
      suffix: "esta semana",
      icon: Users,
    },
    {
      label: "Conversaciones completadas",
      value: metrics.calls,
      suffix: "drop actual",
      icon: Phone,
    },
  ];
  return (
    <LunesShell>
      <NewOrderCelebration orders={data.orders} customers={data.customers} />
      <div className="heading-row flex items-center justify-between">
        <div>
          <p className="eyebrow mb-3">ACTIVIDAD DEL NEGOCIO</p>
          <h1 className="page-heading">
            Tus pedidos, al día<span className="text-primary">.</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Revisa los pedidos registrados y el estado de cada conversación.
          </p>
        </div>
        <span className="flex items-center gap-2 rounded-full bg-success-soft px-3 py-2 text-xs text-success">
          <span className="size-1.5 rounded-full bg-success" />
          En vivo
        </span>
      </div>
      <div className="kpi-grid">
        {kpis.map((k, i) => (
          <motion.article
            className="panel p-6"
            key={k.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduce ? 0 : 0.2, delay: reduce ? 0 : i * 0.04 }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{k.label}</span>
              <k.icon size={18} className="text-primary" />
            </div>
            <div className="kpi-number">{k.value}</div>
            <span className="text-xs text-muted-foreground">{k.suffix}</span>
          </motion.article>
        ))}
      </div>
      <p className="mb-7 text-xs text-muted-foreground">
        Datos de demostración · Importes de pedidos, no cobros confirmados · Semana actual.
      </p>
      <div className="form-grid">
        <section>
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold">
            <ShoppingBag size={18} className="text-primary" />
            Pedidos recientes
          </h2>
          <div className="panel">
            {data.orders.length ? (
              data.orders.slice(0, 20).map((o) => (
                <div key={o.id} className="flex items-center gap-3 border-b p-5 last:border-0">
                  <div className="avatar">
                    <ShoppingBag size={17} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">
                      {data.customers.find((c) => c.id === o.customer_id)?.name ?? "Cliente"}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {o.channel ?? "Pedido"} ·{" "}
                      {new Date(o.created_at).toLocaleString("es-MX", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">{money(o.total)}</p>
                    <span className="mt-1 block text-[10px] text-success">{o.status}</span>
                    {o.payment_link && (
                      <a
                        href={o.payment_link}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 block text-[10px] font-bold text-primary underline"
                      >
                        Link de pago
                      </a>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="empty">
                Todavía no hay pedidos. Aquí empieza tu próxima buena semana.
              </div>
            )}
          </div>
        </section>
        <section>
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold">
            <Activity size={18} className="text-primary" />
            Estado de conversaciones
          </h2>
          <div className="panel">
            {data.targets.length ? (
              data.targets.map((t) => (
                <div key={t.id} className="border-b p-5 last:border-0">
                  <p className="text-sm font-bold">
                    {data.customers.find((c) => c.id === t.customer_id)?.name ?? "Cliente"}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-5 text-xs text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <MessageSquare size={14} />
                      Envío automático: no disponible
                    </span>
                    <span className="flex items-center gap-2">
                      <Phone size={14} />
                      Conversación: {callStatusLabel(t.call_status)}
                    </span>
                  </div>
                  {t.call_error && <p className="mt-3 text-xs text-destructive">{t.call_error}</p>}
                  {t.conversation_id && (
                    <p className="mt-2 break-all text-xs text-muted-foreground">
                      Conversación: {t.conversation_id}
                    </p>
                  )}
                  {t.outcome && <p className="mt-3 text-xs text-success">{t.outcome}</p>}
                </div>
              ))
            ) : (
              <div className="empty">Todavía no hay conversaciones.</div>
            )}
          </div>
        </section>
      </div>
    </LunesShell>
  );
}

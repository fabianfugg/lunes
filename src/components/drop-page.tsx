import { useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  Sparkles,
  ArrowUpRight,
  ArrowRight,
  Check,
  Pencil,
  ShieldCheck,
  MessageSquare,
  Lightbulb,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { lunesQuery } from "@/lib/lunes-query";
import { money } from "@/lib/lunes-rules";
import { generateDropFn, launchDropFn } from "@/lib/lunes-actions.functions";
import { OfferEconomicsCard } from "./offer-economics-card";
import { ShareOfferCard } from "./share-offer-card";
import { TalkToLunes } from "./talk-to-lunes";
import bakery from "@/assets/panaderia.jpg";
import { LunesShell } from "./lunes-shell";
import { toast } from "sonner";
export function DropPage() {
  const { data } = useSuspenseQuery(lunesQuery);
  const [expanded, setExpanded] = useState(false);
  const targets = expanded ? data.targets : data.targets.slice(0, 3);
  const [pending, setPending] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const action = async (kind: "generate" | "launch") => {
    setPending(true);
    try {
      if (kind === "generate") {
        toast("Lunes está preparando el drop de la semana…");
        await generateDropFn();
        toast.success("¡Tu drop está listo!");
      } else if (data.drop) {
        await launchDropFn({ data: { dropId: data.drop.id } });
        toast.success("Oferta aprobada. Comparte el enlace para conversar con tus clientes.");
      }
      await queryClient.invalidateQueries({ queryKey: lunesQuery.queryKey });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Algo salió mal, intenta de nuevo.");
    } finally {
      setPending(false);
    }
  };
  const launched = data.drop?.status === "lanzado";
  const closed = data.drop?.status === "cerrado";
  return (
    <LunesShell>
      <div className="heading-row flex items-center justify-between gap-5">
        <div>
          <div className="mb-3 flex items-center gap-2 text-xs font-medium text-primary">
            <Sparkles size={14} /> UNA NUEVA SEMANA, NUEVAS VENTAS
          </div>
          <h1 className="page-heading">
            Drop de la semana<span className="text-primary">.</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Un buen motivo para que tus clientes vuelvan.
          </p>
        </div>
        <Button
          variant="outline"
          className="h-11 rounded-lg text-xs"
          disabled={pending}
          onClick={() => void action("generate")}
        >
          <Sparkles />
          Generar drop
          <RefreshCw className="ml-2 size-3" />
        </Button>
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-b pb-6">
        <div className="steps w-full">
          <div className="step">
            <span className="step-number">
              <Check size={12} />
            </span>
            Tu negocio
          </div>
          <span className="step-line" />
          <div className="step step-current">
            <span className="step-number">2</span>Revisa tu drop
          </div>
          <span className="step-line" />
          <div className="step">
            <span className="step-number">3</span>A vender
          </div>
        </div>
        <span className="text-[11px] text-muted-foreground">
          {data.drop?.week_of
            ? new Date(data.drop.week_of + "T12:00:00").toLocaleDateString("es-MX", {
                day: "numeric",
                month: "long",
              })
            : "Esta semana"}{" "}
          · {launched ? "Lanzado" : "Borrador"}
        </span>
      </div>
      <div className="drop-grid">
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold">Tu oferta de la semana</h2>
            <span className="rounded-full bg-accent px-3 py-1 text-[10px] font-medium text-primary">
              Lista para revisar
            </span>
          </div>
          <motion.article
            className="panel"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="relative">
              <img
                src={bakery}
                alt="Caja de conchas artesanales y café de olla"
                width={1200}
                height={800}
                className="drop-photo"
              />
              <span className="absolute bottom-4 left-5 rounded-full bg-card px-3 py-1.5 text-[10px] font-bold">
                EL COMBO DE LA SEMANA <span className="ml-1 text-primary">✳</span>
              </span>
            </div>
            <div className="offer-body">
              <h2 className="offer-title">{data.drop?.title ?? "Tu próximo gran drop"}</h2>
              <p className="mt-4 text-sm leading-7 text-muted-foreground">
                {data.drop?.offer_text ?? "Todavía no hay una oferta para esta semana."}
              </p>
              <div className="mt-6 flex items-end justify-between border-t pt-5">
                <div>
                  <span className="text-[11px] text-muted-foreground">Precio del combo</span>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-display text-4xl font-extrabold">
                      {money(data.drop?.price ?? 0)}
                    </span>
                    <span className="text-xs text-muted-foreground">MXN</span>
                  </div>
                </div>
                <span className="flex items-center gap-1.5 pb-2 text-[10px] font-medium text-success">
                  <Check size={13} />
                  Un combo irresistible
                </span>
              </div>
            </div>
          </motion.article>
          <div className="insight">
            <div className="flex items-center gap-2 text-xs font-bold">
              <Lightbulb size={16} className="text-primary" />
              El ojo de Lunes
            </div>
            <p className="mt-2 text-xs leading-6 text-muted-foreground">
              {data.drop?.insight ?? "Una nueva oportunidad para tu negocio."}
            </p>
          </div>
        </div>
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold">Un mensaje para cada cliente</h2>
            <span className="text-xs text-muted-foreground">{data.targets.length} clientes</span>
          </div>
          <div className="space-y-3">
            {targets.map((t, i) => {
              const c = data.customers.find((c) => c.id === t.customer_id);
              return (
                <motion.article
                  key={t.id}
                  className="message-card"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.07 }}
                >
                  <div className="flex items-center gap-3">
                    <div className="avatar">
                      {c?.name
                        .split(" ")
                        .slice(0, 2)
                        .map((w) => w[0])
                        .join("")}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xs font-bold">{c?.name ?? "Cliente"}</h3>
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        Última compra: {c?.last_purchase ?? "Sin registro"}
                      </p>
                    </div>
                    <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <MessageSquare size={12} />
                      Mensaje sugerido
                    </span>
                  </div>
                  <p className="message-bubble">{t.message}</p>
                </motion.article>
              );
            })}
            {!targets.length && (
              <div className="empty panel">Todavía no hay mensajes para este drop.</div>
            )}
          </div>
          {data.targets.length > 3 && (
            <Button
              variant="ghost"
              className="mt-3 w-full text-xs"
              onClick={() => setExpanded((v) => !v)}
            >
              {expanded ? "Ver menos" : "Ver todos los mensajes"}
              <ArrowRight />
            </Button>
          )}
        </section>
      </div>
      {data.drop && (
        <OfferEconomicsCard key={data.drop.id} publishedPrice={Number(data.drop.price ?? 0)} />
      )}
      <div className="mt-7 flex flex-col items-center border-t pt-7">
        <div className="mb-5 flex flex-wrap items-center justify-center gap-5 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Check size={13} className="text-success" />
            Oferta lista
          </span>
          <span className="flex items-center gap-1.5">
            <Check size={13} className="text-success" />
            {data.targets.length} mensajes personalizados
          </span>
          <span className="flex items-center gap-1.5">
            <Check size={13} className="text-success" />
            Tú tienes la última palabra
          </span>
        </div>
        <Button
          variant="launch"
          size="launch"
          className="w-full max-w-lg"
          disabled={pending || !data.drop || launched || closed}
          onClick={() => void action("launch")}
        >
          {closed
            ? "Oferta cerrada"
            : launched
              ? "Oferta aprobada ✓"
              : pending
                ? "Aprobando…"
                : "Aprobar oferta"}
          <ArrowUpRight className="ml-auto" />
        </Button>
        {launched && data.drop && (
          <>
            <ShareOfferCard dropId={data.drop.id} />
            <TalkToLunes dropId={data.drop.id} />
            <Button
              variant="ghost"
              className="mt-3 text-xs"
              onClick={() => void navigate({ to: "/dashboard" })}
            >
              Ver ventas en vivo
              <ArrowRight />
            </Button>
          </>
        )}
        <p className="footer-note">
          <ShieldCheck size={13} />
          Comparte el enlace cuando tu oferta esté lista.
        </p>
      </div>
    </LunesShell>
  );
}

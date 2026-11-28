import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Phone, ShieldCheck, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getOutboundCallConfigFn, startOutboundCallFn } from "@/lib/outbound-call.functions";
import { lunesQuery } from "@/lib/lunes-query";
import { callStatusLabel, canReserveCallStatus, normalizeE164Phone } from "@/lib/outbound-call";
import type { Tables } from "@/integrations/supabase/types";

type Target = Tables<"drop_targets">;
type Customer = Tables<"customers">;

export function OutboundCallCard({
  targets,
  customers,
}: {
  targets: Target[];
  customers: Customer[];
}) {
  const queryClient = useQueryClient();
  const configQuery = useQuery({
    queryKey: ["outbound-call-config"],
    queryFn: () => getOutboundCallConfigFn(),
    staleTime: 30_000,
  });
  const [targetId, setTargetId] = useState("");
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);

  const eligible = useMemo(
    () =>
      targets.flatMap((target) => {
        const customer = customers.find((item) => item.id === target.customer_id);
        const phone = normalizeE164Phone(customer?.phone);
        return customer && phone ? [{ target, customer, phone }] : [];
      }),
    [targets, customers],
  );
  const selected = eligible.find((item) => item.target.id === targetId);
  const reservable = selected ? canReserveCallStatus(selected.target.call_status) : false;
  const config = configQuery.data;

  async function startCall() {
    if (!selected || !consentConfirmed || !config?.canCall || !reservable) return;
    setPending(true);
    setError("");
    setConversationId(null);
    try {
      const result = await startOutboundCallFn({
        data: { targetId: selected.target.id, consentConfirmed: true },
      });
      setConversationId(result.conversationId);
      setConsentConfirmed(false);
      toast.success("Llamada iniciada. Todavía no hay una venta confirmada.");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "No se pudo iniciar la llamada.";
      setError(message);
      toast.error(message);
    } finally {
      setPending(false);
      await queryClient.invalidateQueries({ queryKey: lunesQuery.queryKey });
    }
  }

  return (
    <section className="panel mt-7 p-6" aria-labelledby="outbound-call-title">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">PRUEBA INDIVIDUAL</p>
          <h2 id="outbound-call-title" className="text-lg font-extrabold">
            Una llamada, un cliente.
          </h2>
          <p className="mt-2 max-w-2xl text-xs leading-6 text-muted-foreground">
            Prueba la oferta por teléfono con una persona que lo haya autorizado. No envía SMS ni
            inicia una campaña masiva.
          </p>
        </div>
        <Phone className="text-primary" size={22} />
      </div>

      {config?.missingRequired.length ? (
        <div className="mt-5 rounded-xl border bg-accent p-4 text-xs leading-6 text-muted-foreground">
          <p className="flex items-center gap-2 font-bold text-foreground">
            <TriangleAlert size={15} className="text-primary" />
            Llamada saliente bloqueada por configuración
          </p>
          <p className="mt-1">Falta configurar: {config.missingRequired.join(", ")}.</p>
          {config.usingDefaultAgent && (
            <p>
              El agente predeterminado ya está definido; los demás datos siguen siendo necesarios.
            </p>
          )}
          <p>La voz en el navegador sigue disponible abajo.</p>
        </div>
      ) : null}

      <div className="mt-5 grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <label className="field">
          Cliente con teléfono válido
          <Select
            value={targetId}
            onValueChange={(value) => {
              setTargetId(value);
              setConsentConfirmed(false);
              setError("");
              setConversationId(null);
            }}
            disabled={pending || !eligible.length}
          >
            <SelectTrigger className="h-11 bg-card" aria-label="Cliente para llamada individual">
              <SelectValue
                placeholder={
                  eligible.length ? "Selecciona un cliente" : "No hay clientes con teléfono válido"
                }
              />
            </SelectTrigger>
            <SelectContent>
              {eligible.map(({ target, customer, phone }) => (
                <SelectItem key={target.id} value={target.id}>
                  {customer.name} · {phone} · {callStatusLabel(target.call_status)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <Button
          variant="launch"
          className="h-11"
          disabled={pending || !selected || !consentConfirmed || !config?.canCall || !reservable}
          onClick={() => void startCall()}
        >
          <Phone />
          {pending
            ? "Iniciando llamada…"
            : selected
              ? `Llamar a ${selected.customer.name}`
              : "Llamar"}
        </Button>
      </div>

      <label className="mt-4 flex cursor-pointer items-start gap-3 text-xs leading-5 text-muted-foreground">
        <Checkbox
          checked={consentConfirmed}
          onCheckedChange={(checked) => setConsentConfirmed(checked === true)}
          disabled={pending}
          aria-label="Confirmar autorización del cliente"
        />
        <span>
          Confirmo que esta persona autorizó recibir una llamada de prueba de mi negocio sobre esta
          oferta.
        </span>
      </label>

      {selected && !reservable && (
        <p className="mt-4 text-xs text-muted-foreground">
          Estado actual: {callStatusLabel(selected.target.call_status)}. Para evitar duplicados,
          este contacto no admite otra llamada ahora.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-accent p-3 text-xs text-destructive">
          {error}
        </p>
      )}
      {conversationId !== null && !error && (
        <div className="mt-4 rounded-lg bg-success-soft p-3 text-xs text-success">
          <p className="font-bold">Llamada aceptada por ElevenLabs; venta no confirmada.</p>
          <p className="mt-1 break-all">Conversación: {conversationId || "No proporcionado"}</p>
        </div>
      )}
      <p className="mt-4 flex items-center gap-2 text-[11px] text-muted-foreground">
        <ShieldCheck size={14} />
        Solo se reserva el cliente elegido. Nunca se marca vendido al iniciar.
      </p>
    </section>
  );
}

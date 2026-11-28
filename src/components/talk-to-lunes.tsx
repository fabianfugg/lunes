// Botón "Hablar con Lunes": abre el agente de voz de ElevenLabs en el navegador
// con los datos del cliente de demo y la oferta del drop.
import { createElement, useEffect, useState } from "react";
import { Phone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { startDemoCallFn } from "@/lib/lunes-actions.functions";
import { ELEVENLABS_AGENT_ID } from "@/lib/lunes-config";

const SCRIPT = "https://unpkg.com/@elevenlabs/convai-widget-embed";

export function TalkToLunes({ dropId }: { dropId: string }) {
  const [name, setName] = useState("");
  const [vars, setVars] = useState<Record<string, string> | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!vars || document.querySelector(`script[src="${SCRIPT}"]`)) return;
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    document.body.appendChild(s);
  }, [vars]);

  const start = async () => {
    if (!ELEVENLABS_AGENT_ID) {
      toast("Falta configurar el agente de voz (ELEVENLABS_AGENT_ID).");
      return;
    }
    setPending(true);
    try {
      setVars(await startDemoCallFn({ data: { dropId, name } }));
    } catch (e) {
      toast(e instanceof Error ? e.message : "No se pudo iniciar la llamada.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="panel mt-6 w-full max-w-lg p-6 text-center">
      <h3 className="font-display text-xl font-extrabold">📞 Habla con Lunes</h3>
      <p className="mt-2 text-xs text-muted-foreground">
        Escribe tu nombre y Lunes te ofrece el drop de la semana como si fueras cliente.
      </p>
      {!vars ? (
        <div className="mt-4 flex gap-2">
          <input
            className="h-11 flex-1 rounded-lg border bg-card px-3 text-sm"
            placeholder="Tu nombre"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void start()}
          />
          <Button variant="launch" className="h-11" disabled={pending} onClick={() => void start()}>
            <Phone />
            Hablar con Lunes
          </Button>
        </div>
      ) : (
        <div className="mt-4 flex justify-center">
          {createElement("elevenlabs-convai", {
            "agent-id": ELEVENLABS_AGENT_ID,
            "dynamic-variables": JSON.stringify(vars),
            variant: "expanded",
          })}
        </div>
      )}
    </div>
  );
}

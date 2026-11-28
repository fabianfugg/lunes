import { useState } from "react";
import QRCode from "qrcode";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { createOfferLinkFn, disableOfferLinkFn } from "@/lib/public-offer.functions";
import { lunesQuery } from "@/lib/lunes-query";
export function ShareOfferCard({ dropId }: { dropId: string }) {
  const [url, setUrl] = useState("");
  const [qr, setQr] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const queryClient = useQueryClient();
  async function share() {
    setPending(true);
    setMessage("");
    try {
      const { token } = await createOfferLinkFn({ data: { dropId } });
      const link = `https://screenshot-snapshot-studio-697.lovable.app/oferta/${token}`;
      setQr(await QRCode.toDataURL(link, { width: 320, margin: 2, errorCorrectionLevel: "M" }));
      setUrl(link);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "No se pudo crear el enlace.");
    } finally {
      setPending(false);
    }
  }
  async function close() {
    setPending(true);
    try {
      await disableOfferLinkFn({ data: { dropId } });
      setUrl("");
      setQr("");
      await queryClient.invalidateQueries({ queryKey: lunesQuery.queryKey });
    } catch {
      setMessage("No se pudo cerrar la oferta.");
    } finally {
      setPending(false);
    }
  }
  return (
    <section className="panel mt-6 w-full max-w-lg p-6">
      <h2 className="font-display text-xl font-extrabold">Comparte tu oferta.</h2>
      <p className="mt-2 text-xs text-muted-foreground">
        Tus clientes abren el enlace y hablan con Lunes desde su celular. Sin instalar una app ni
        crear una cuenta.
      </p>
      {!url ? (
        <Button className="mt-4" disabled={pending} onClick={() => void share()}>
          Crear enlace y QR
        </Button>
      ) : (
        <div className="mt-4 space-y-4">
          <img
            src={qr}
            alt="QR para abrir esta oferta y hablar con Lunes"
            width={320}
            height={320}
            className="mx-auto max-w-full rounded-lg"
          />
          <p className="text-xs text-muted-foreground">
            Válido por siete días. Cualquier persona con el enlace puede ver la oferta. Hasta 30
            conversaciones de prueba por oferta.
          </p>
          <input
            aria-label="Enlace público de la oferta"
            value={url}
            readOnly
            className="w-full rounded border p-2 text-xs"
          />
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={() =>
                void navigator.clipboard
                  .writeText(url)
                  .then(() => setMessage("Enlace copiado."))
                  .catch(() => setMessage("Copia el enlace desde el campo."))
              }
            >
              Copiar enlace
            </Button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`Te comparto nuestra oferta. Habla con Lunes aquí: ${url}`)}`}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border px-4 py-2 text-sm"
            >
              Compartir por WhatsApp
            </a>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border px-4 py-2 text-sm"
            >
              Abrir oferta
            </a>
          </div>
        </div>
      )}
      <Button
        variant="ghost"
        className="mt-4 text-xs"
        disabled={pending}
        onClick={() => void close()}
      >
        Cerrar oferta y desactivar enlaces
      </Button>
      <p className="mt-1 text-xs text-muted-foreground">
        Al cerrarla, los enlaces dejan de funcionar. Genera una oferta nueva para volver a
        compartir.
      </p>
      {message && (
        <p role="status" className="mt-3 text-xs">
          {message}
        </p>
      )}
    </section>
  );
}

import { useId, useState } from "react";
import { Calculator, ShieldCheck, Target, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { analyzeOffer, formatCents, parseMoneyCents, priceToCents } from "@/lib/offer-economics";

export function OfferEconomicsCard({ publishedPrice }: { publishedPrice: number }) {
  const id = useId();
  const actual = priceToCents(publishedPrice);
  const [price, setPrice] = useState(actual === null ? "" : (actual / 100).toFixed(2));
  const [cost, setCost] = useState("");
  const [goal, setGoal] = useState("");
  const [expenses, setExpenses] = useState("0");
  const [minimum, setMinimum] = useState("30");
  const [example, setExample] = useState(false);
  const inputs = {
    priceCents: parseMoneyCents(price),
    costCents: parseMoneyCents(cost),
    targetCents: parseMoneyCents(goal),
    campaignCostCents: parseMoneyCents(expenses),
  };
  const margin = /^\d+$/.test(minimum) ? Number(minimum) : NaN;
  const valid =
    inputs.priceCents !== null &&
    inputs.priceCents > 0 &&
    inputs.costCents !== null &&
    inputs.targetCents !== null &&
    inputs.targetCents > 0 &&
    inputs.campaignCostCents !== null &&
    margin >= 0 &&
    margin <= 95;
  const result = valid
    ? analyzeOffer({
        priceCents: inputs.priceCents!,
        costCents: inputs.costCents!,
        targetCents: inputs.targetCents!,
        campaignCostCents: inputs.campaignCostCents!,
        minimumMarginPercent: margin,
      })
    : null;
  const scenarios =
    actual === null
      ? []
      : [
          { label: "Precio de la oferta", cents: actual },
          { label: "Con 10% de descuento", cents: Math.round(actual * 0.9) },
          { label: "Con 20% de descuento", cents: Math.round(actual * 0.8) },
        ];
  function field(
    label: string,
    value: string,
    set: (value: string) => void,
    suffix: string,
    hint?: string,
  ) {
    const fieldId = `${id}-${suffix}`;
    return (
      <label htmlFor={fieldId} className="block text-xs font-bold">
        {label}
        <input
          id={fieldId}
          value={value}
          onChange={(e) => {
            set(e.target.value);
            setExample(false);
          }}
          inputMode={suffix === "margin" ? "numeric" : "decimal"}
          autoComplete="off"
          maxLength={12}
          className="mt-2 h-11 w-full rounded-lg border bg-card px-3 text-sm font-normal"
          placeholder={
            suffix === "cost" ? "Ej. 90.00" : suffix === "goal" ? "Ej. 500.00" : undefined
          }
        />
        {hint && (
          <span className="mt-2 block text-[11px] font-normal leading-5 text-muted-foreground">
            {hint}
          </span>
        )}
      </label>
    );
  }
  return (
    <section className="panel mt-8 p-5 md:p-7" aria-labelledby={`${id}-title`}>
      <div className="flex flex-wrap justify-between gap-4">
        <div>
          <p className="eyebrow mb-2 flex items-center gap-2">
            <ShieldCheck size={15} />
            VENDE CON UNA META
          </p>
          <h2 id={`${id}-title`} className="font-display text-2xl font-extrabold">
            Lunes protege tu ganancia.
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Antes de compartir tu oferta, revisa cuánto te queda y cuántos pedidos necesitas. Los
            costos los decides tú.
          </p>
        </div>
        <span className="h-fit rounded-full border px-3 py-2 text-[11px] font-bold text-primary">
          Simulador privado del dueño
        </span>
      </div>
      <div className="mt-5 rounded-lg bg-accent p-3 text-xs leading-5">
        Precio de la oferta:{" "}
        <strong>{actual === null ? "Sin precio válido" : formatCents(actual)}</strong>. Cambiar el
        simulador no modifica tu oferta, el QR ni los pedidos.
      </div>
      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {field("Precio a simular (MXN)", price, setPrice, "price")}
        {field(
          "Costo por combo (MXN)",
          cost,
          setCost,
          "cost",
          "Incluye ingredientes, empaque, trabajo y comisiones por pedido que quieras considerar.",
        )}
        {field(
          "Quiero que queden (MXN)",
          goal,
          setGoal,
          "goal",
          "Tu meta después de los costos que captures.",
        )}
        {field(
          "Gastos extra de la campaña (MXN)",
          expenses,
          setExpenses,
          "expenses",
          "Una sola vez por campaña. Déjalo en 0 si no los incluyes.",
        )}
        {field(
          "Margen mínimo deseado (%)",
          minimum,
          setMinimum,
          "margin",
          "De 0 a 95. El margen se calcula sobre el precio de venta.",
        )}
        <div className="flex flex-col justify-center gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setPrice("149.00");
              setCost("90.00");
              setGoal("500.00");
              setExpenses("0");
              setMinimum("30");
              setExample(true);
            }}
          >
            Cargar ejemplo ficticio
          </Button>
          <p className="text-[11px] leading-5 text-muted-foreground">
            Ejemplo: precio $149, costo $90 y meta $500. Tus datos se borran al salir de esta
            página.
          </p>
        </div>
      </div>
      {example && (
        <p role="status" className="mt-4 text-xs font-bold text-primary">
          Estás viendo un ejemplo ficticio; no son los costos reales de tu negocio.
        </p>
      )}
      {!result ? (
        <div
          className="mt-6 rounded-xl border border-dashed p-5 text-sm text-muted-foreground"
          role="status"
        >
          <Calculator size={20} className="mb-2" />
          Completa un precio y una meta mayores a cero y tu costo por combo. Usa hasta $100,000 por
          importe y máximo dos decimales.
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-3" aria-live="polite">
            <div className="rounded-xl border p-4">
              <p className="text-xs text-muted-foreground">Te queda por pedido</p>
              <p
                className={`mt-2 text-3xl font-extrabold ${result.contributionCents <= 0 ? "text-destructive" : "text-foreground"}`}
              >
                {formatCents(result.contributionCents)}
              </p>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Antes de gastos extra de campaña.
              </p>
            </div>
            <div className="rounded-xl border p-4">
              <p className="text-xs text-muted-foreground">Margen de la oferta</p>
              <p className="mt-2 text-3xl font-extrabold">{result.marginPercent.toFixed(1)}%</p>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Tu mínimo deseado: {margin}%.
              </p>
            </div>
            <div className="rounded-xl border p-4">
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <Target size={14} />
                Pedidos para tu meta
              </p>
              <p className="mt-2 text-3xl font-extrabold">
                {result.unitsNeeded === null
                  ? "No alcanzable"
                  : result.unitsNeeded.toLocaleString("es-MX")}
              </p>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Con el precio y los costos simulados.
              </p>
            </div>
          </div>
          <div
            role="status"
            className={`mt-4 rounded-xl p-4 text-sm leading-6 ${result.belowMinimumMargin || result.contributionCents <= 0 ? "border border-destructive/30 bg-accent" : "bg-success-soft"}`}
          >
            <p className="font-bold">
              {result.contributionCents <= 0
                ? "Con este precio no alcanzas tu meta."
                : result.belowMinimumMargin
                  ? "Este precio queda por debajo de tu margen mínimo."
                  : "Esta oferta cumple el margen que elegiste."}
            </p>
            <p className="mt-1">
              {result.contributionCents <= 0
                ? "Cada pedido deja cero o pierde dinero antes de los gastos extra. Revisa el precio o los costos."
                : `Con ${result.unitsNeeded!.toLocaleString("es-MX")} pedidos quedarían ${formatCents(result.contributionAtGoalCents!)} después de los costos capturados. No es una promesa de ventas.`}
            </p>
            <p className="mt-2">
              Para conservar un margen de {margin}%, el precio mínimo calculado es{" "}
              <strong>{formatCents(result.floorPriceCents)}</strong>.{" "}
              {result.discountRoomCents > 0
                ? `Tu precio simulado permite bajar hasta ${formatCents(result.discountRoomCents)} antes de cruzar ese mínimo.`
                : "No hay espacio para bajar este precio conservando tu mínimo."}
            </p>
          </div>
          {scenarios.length > 0 && (
            <div className="mt-6">
              <h3 className="flex items-center gap-2 text-sm font-bold">
                <TrendingUp size={16} />
                ¿Qué pasa si bajas el precio?
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {scenarios.map((s) => {
                  if (s.cents <= 0) return null;
                  const r = analyzeOffer({
                    priceCents: s.cents,
                    costCents: inputs.costCents!,
                    targetCents: inputs.targetCents!,
                    campaignCostCents: inputs.campaignCostCents!,
                    minimumMarginPercent: margin,
                  });
                  return (
                    <button
                      key={s.label}
                      type="button"
                      aria-pressed={inputs.priceCents === s.cents}
                      onClick={() => {
                        setPrice((s.cents / 100).toFixed(2));
                        setExample(false);
                      }}
                      className="rounded-xl border p-4 text-left transition-colors hover:border-primary aria-pressed:border-primary aria-pressed:bg-accent"
                    >
                      <span className="text-xs font-bold">{s.label}</span>
                      <span className="mt-2 block text-xl font-extrabold">
                        {formatCents(s.cents)}
                      </span>
                      <span className="mt-2 block text-xs">
                        Quedan {formatCents(r.contributionCents)} por pedido
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {r.unitsNeeded === null
                          ? "Meta no alcanzable"
                          : `${r.unitsNeeded.toLocaleString("es-MX")} pedidos para la meta`}
                      </span>
                      <span
                        className={`mt-2 block text-[11px] font-bold ${r.belowMinimumMargin || r.contributionCents <= 0 ? "text-destructive" : "text-success"}`}
                      >
                        {r.belowMinimumMargin || r.contributionCents <= 0
                          ? "Revisar margen"
                          : "Cumple tu mínimo"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
      <p className="mt-5 border-t pt-4 text-[11px] leading-5 text-muted-foreground">
        Estimación con tus datos. No incluye impuestos, costos omitidos, cancelaciones ni
        devoluciones. Lo que queda después del costo por pedido es contribución, no utilidad neta.
        Los pedidos pendientes no son cobros confirmados.
      </p>
    </section>
  );
}

import Papa from "papaparse";
import type { Tables } from "@/integrations/supabase/types";
export const money = (value: number) =>
  new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(value);
export function parseCustomers(csv: string) {
  const parsed = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim().toLowerCase(),
  });
  if (
    parsed.errors.length ||
    !["nombre", "telefono", "ultima_compra"].every((h) => parsed.meta.fields?.includes(h))
  )
    throw new Error("El CSV debe tener las columnas nombre, telefono y ultima_compra.");
  return parsed.data.map((r) => {
    if (!r["nombre"]?.trim() || !r["telefono"]?.trim())
      throw new Error("Cada cliente necesita nombre y teléfono.");
    return {
      name: r["nombre"].trim(),
      phone: r["telefono"].trim(),
      last_purchase: r["ultima_compra"]?.trim() ?? "",
    };
  });
}
export function weeklyMetrics(
  orders: Tables<"orders">[],
  customers: Tables<"customers">[],
  targets: Tables<"drop_targets">[],
  now = new Date(),
) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const week = orders.filter(
    (o) =>
      new Date(o.created_at) >= start && new Date(o.created_at) <= now && o.status !== "cancelado",
  );
  const repeat = new Set(
    week
      .filter((o) =>
        customers.some(
          (c) =>
            c.id === o.customer_id &&
            c.last_purchase_at &&
            new Date(c.last_purchase_at) < new Date(o.created_at),
        ),
      )
      .map((o) => o.customer_id),
  );
  return {
    sales: week.reduce((sum, o) => sum + Number(o.total), 0),
    orders: week.length,
    repeat: repeat.size,
    calls: targets.filter((t) =>
      ["completada", "contestada", "sin_respuesta"].includes(t.call_status ?? ""),
    ).length,
  };
}
export async function generateDrop() {}
export async function launchDrop() {}

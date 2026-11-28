import { describe, it, expect } from "vitest";
import { money, parseCustomers, generateDrop, launchDrop, weeklyMetrics } from "@/lib/lunes-rules";
import type { Tables } from "@/integrations/supabase/types";
describe("Lunes rules", () => {
  it("formats money as MXN", () => {
    expect(money(149)).toBe("$149");
  });
  it("imports the requested CSV columns and preserves phone digits", () => {
    expect(parseCustomers('nombre,telefono,ultima_compra\nMaría,0551234567,"Pan, café"')).toEqual([
      { name: "María", phone: "0551234567", last_purchase: "Pan, café" },
    ]);
  });
  it("rejects missing required CSV columns", () => {
    expect(() => parseCustomers("name,phone\nMaría,55123")).toThrow();
  });
  it("keeps generation empty", async () => {
    expect(await generateDrop()).toBeUndefined();
  });
  it("keeps launch empty", async () => {
    expect(await launchDrop()).toBeUndefined();
  });
  it("counts only current-week noncancelled sales", () => {
    const order: Tables<"orders"> = {
      id: "1",
      business_id: "b",
      customer_id: null,
      drop_id: null,
      items: [],
      total: 149,
      status: "confirmado",
      payment_link: null,
      channel: "SMS",
      created_at: "2026-11-24T12:00:00Z",
    };
    expect(
      weeklyMetrics(
        [
          order,
          { ...order, id: "2", total: 85, status: "cancelado" },
          { ...order, id: "3", created_at: "2026-11-20T12:00:00Z" },
        ],
        [],
        [],
        new Date("2026-11-28T20:00:00Z"),
      ),
    ).toEqual({ sales: 149, orders: 1, repeat: 0, calls: 0 });
  });
});

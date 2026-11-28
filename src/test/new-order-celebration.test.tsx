import { createElement, type ComponentProps, type ReactNode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NewOrderCelebration } from "../components/new-order-celebration";
vi.mock("framer-motion", () => ({
  useReducedMotion: () => true,
  AnimatePresence: ({ children }: { children: ReactNode }) => children,
  motion: {
    div: ({
      initial,
      animate,
      exit,
      transition,
      ...props
    }: ComponentProps<"div"> & {
      initial?: unknown;
      animate?: unknown;
      exit?: unknown;
      transition?: unknown;
    }) => createElement("div", props),
  },
}));
const oldOrder = { id: "old", total: 149, customer_id: "c" };
const newOrder = { id: "new", total: 149, customer_id: "c" };
const customers = [{ id: "c", name: "Cliente de prueba" }];
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
describe("PR2: aviso de pedido", () => {
  it("no celebra los pedidos iniciales", () => {
    render(<NewOrderCelebration orders={[oldOrder]} customers={customers} />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
  it("oculta el aviso seis segundos después de un pedido nuevo", () => {
    const view = render(<NewOrderCelebration orders={[oldOrder]} customers={customers} />);
    view.rerender(<NewOrderCelebration orders={[newOrder, oldOrder]} customers={customers} />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(6001));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
  it("también debe ocultarlo si el pedido se actualiza durante el aviso", () => {
    const view = render(<NewOrderCelebration orders={[oldOrder]} customers={customers} />);
    view.rerender(<NewOrderCelebration orders={[newOrder, oldOrder]} customers={customers} />);
    act(() => vi.advanceTimersByTime(1000));
    view.rerender(
      <NewOrderCelebration
        orders={[{ ...newOrder, total: 150 }, oldOrder]}
        customers={customers}
      />,
    );
    act(() => vi.advanceTimersByTime(6001));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
  it("permite cerrar el aviso explícitamente", () => {
    const view = render(<NewOrderCelebration orders={[oldOrder]} customers={customers} />);
    view.rerender(<NewOrderCelebration orders={[newOrder, oldOrder]} customers={customers} />);
    fireEvent.click(screen.getByRole("button", { name: "Cerrar aviso de pedido" }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
  it("conserva avisos visuales cuando el navegador rechaza activar audio", async () => {
    const context = {
      state: "suspended",
      resume: vi.fn().mockRejectedValue(new Error("blocked")),
      close: vi.fn().mockResolvedValue(undefined),
    };
    const constructor = vi.fn(function () {
      return context;
    });
    vi.stubGlobal("AudioContext", constructor);
    const view = render(<NewOrderCelebration orders={[oldOrder]} customers={customers} />);
    expect(constructor).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Activar sonido de pedidos" }));
    });
    expect(screen.getByText(/El sonido no está disponible/)).toBeInTheDocument();
    view.rerender(<NewOrderCelebration orders={[newOrder, oldOrder]} customers={customers} />);
    expect(screen.getByRole("button", { name: "Cerrar aviso de pedido" })).toBeInTheDocument();
  });
});

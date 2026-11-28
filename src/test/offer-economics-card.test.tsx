import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { OfferEconomicsCard } from "../components/offer-economics-card";
afterEach(cleanup);
describe("simulador del dueño", () => {
  it("no inventa costos ni muestra una proyección antes de capturarlos", () => {
    render(<OfferEconomicsCard publishedPrice={149} />);
    expect(screen.getByLabelText(/^Costo por combo/)).toHaveValue("");
    expect(screen.queryByText("Te queda por pedido")).not.toBeInTheDocument();
  });
  it("muestra una meta calculada y cambia solo el simulador al comparar descuento", () => {
    render(<OfferEconomicsCard publishedPrice={149} />);
    fireEvent.change(screen.getByLabelText(/^Costo por combo/), { target: { value: "90" } });
    fireEvent.change(screen.getByLabelText(/^Quiero que queden/), { target: { value: "500" } });
    expect(screen.getByText("$59.00")).toBeInTheDocument();
    expect(screen.getByText("9")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Con 20% de descuento/ }));
    expect(screen.getByLabelText(/^Precio a simular/)).toHaveValue("119.20");
    expect(screen.getByText(/Precio de la oferta:/)).toHaveTextContent("$149.00");
    expect(
      screen.getByText("Este precio queda por debajo de tu margen mínimo."),
    ).toBeInTheDocument();
  });
  it("identifica el ejemplo y maneja pérdida sin metas imposibles", () => {
    render(<OfferEconomicsCard publishedPrice={149} />);
    fireEvent.click(screen.getByRole("button", { name: "Cargar ejemplo ficticio" }));
    expect(screen.getByText(/Estás viendo un ejemplo ficticio/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/^Costo por combo/), { target: { value: "160" } });
    expect(screen.getByText("Con este precio no alcanzas tu meta.")).toBeInTheDocument();
    expect(screen.getByText("No alcanzable")).toBeInTheDocument();
  });
});

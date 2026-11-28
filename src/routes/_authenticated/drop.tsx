import { createFileRoute } from "@tanstack/react-router";
import { lunesQuery, pageHead } from "@/lib/lunes-query";
import { DropPage } from "@/components/drop-page";
export const Route = createFileRoute("/_authenticated/drop")({
  head: () =>
    pageHead(
      "Drop de la semana",
      "Tu oferta semanal y mensajes personalizados con super intelligence para que tus clientes vuelvan.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(lunesQuery),
  component: DropPage,
});

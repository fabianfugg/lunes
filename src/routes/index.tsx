import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Lunes · Tu semana de ventas" },
      { name: "description", content: "Gestiona tu semana de ventas y tu negocio con Lunes." },
      { property: "og:title", content: "Lunes · Tu semana de ventas" },
      {
        property: "og:description",
        content: "Gestiona tu semana de ventas y tu negocio con Lunes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/drop" });
  },
});

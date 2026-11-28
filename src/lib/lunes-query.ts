import { queryOptions } from "@tanstack/react-query";
import { getLunes } from "./lunes.functions";
export const lunesQuery = queryOptions({
  queryKey: ["lunes"],
  queryFn: () => getLunes(),
  staleTime: 30_000,
});
export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} · Lunes` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} · Lunes` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}

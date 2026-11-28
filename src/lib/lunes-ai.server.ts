// Llamadas al gateway de modelos de Lovable (solo servidor).
// Requiere LOVABLE_API_KEY (lo provee Lovable Cloud).

type Part = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };
type Message = { role: "system" | "user"; content: string | Part[] };

const GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";

export async function askJSON<T>(
  system: string,
  user: string | Part[],
  model?: string,
): Promise<T> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) throw new Error("Falta LOVABLE_API_KEY. Activa los modelos en Lovable Cloud.");
  const messages: Message[] = [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch(GATEWAY, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: model ?? "google/gemini-2.5-flash",
        messages,
        response_format: { type: "json_object" },
      }),
    });
    if (res.status === 429) throw new Error("Lunes está muy ocupado, intenta en unos segundos.");
    if (res.status === 402) throw new Error("Se acabaron los créditos de Lovable Cloud.");
    if (!res.ok) throw new Error(`Error del gateway (${res.status}): ${await res.text()}`);
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = data.choices?.[0]?.message?.content ?? "";
    const match = text.match(/\{[\s\S]*\}/);
    try {
      return JSON.parse(match ? match[0] : text) as T;
    } catch {
      if (attempt === 1)
        throw new Error("Lunes no pudo generar una respuesta válida. Intenta de nuevo.");
    }
  }
  throw new Error("Sin respuesta.");
}

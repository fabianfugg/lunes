import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { authErrorMessage } from "@/lib/auth-errors";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar · Lunes" },
      {
        name: "description",
        content: "Entra o crea tu cuenta para gestionar tu negocio en Lunes.",
      },
      { property: "og:title", content: "Entrar · Lunes" },
      {
        property: "og:description",
        content: "Entra o crea tu cuenta para gestionar tu negocio en Lunes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErrorMessage("");
    setBusy(true);
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await navigate({ to: "/drop", replace: true });
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        toast.success("Revisa tu correo para confirmar tu cuenta.");
        setMode("in");
      }
    } catch (error) {
      setErrorMessage(authErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) toast.error("No se pudo entrar con Google.");
    else if (!result.redirected) await navigate({ to: "/drop", replace: true });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-8">
        <p className="text-2xl font-bold">
          lunes<span className="text-primary">.</span>
        </p>
        <h1 className="mt-6 text-xl font-semibold">
          {mode === "in" ? "Entra a tu negocio" : "Crea tu cuenta"}
        </h1>
        <form onSubmit={submit} className="mt-6 flex flex-col gap-3">
          <Input
            type="email"
            required
            placeholder="Correo"
            aria-label="Correo"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            type="password"
            required
            minLength={6}
            placeholder="Contraseña"
            aria-label="Contraseña"
            autoComplete={mode === "in" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {errorMessage && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage}
            </p>
          )}
          <Button type="submit" disabled={busy}>
            {mode === "in" ? "Entrar" : "Crear cuenta"}
          </Button>
        </form>
        <Button variant="outline" className="mt-3 w-full" onClick={() => void google()}>
          Continuar con Google
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="mt-6 w-full text-center text-xs text-muted-foreground"
          disabled={busy}
          onClick={() => {
            setErrorMessage("");
            setMode(mode === "in" ? "up" : "in");
          }}
        >
          {mode === "in" ? "¿No tienes cuenta? Créala" : "¿Ya tienes cuenta? Entra"}
        </Button>
      </div>
    </div>
  );
}

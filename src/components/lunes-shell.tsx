import { useState, useEffect, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Store,
  Users,
  Sparkles,
  ChartNoAxesCombined,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  ArrowUpRight,
  CircleHelp,
  Coffee,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
const nav = [
  { name: "Mi negocio", to: "/mi-negocio", icon: Store },
  { name: "Clientes", to: "/clientes", icon: Users },
  { name: "Drop de la semana", to: "/drop", icon: Sparkles },
  { name: "Dashboard", to: "/dashboard", icon: ChartNoAxesCombined },
] as const;
export function LunesShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey: ["lunes"] });
      }, 250);
    };
    const data = queryClient.getQueryData<{
      business: { id: string };
      drop: { id: string } | null;
    }>(["lunes"]);
    if (!data) return;
    let channel = supabase
      .channel(`lunes-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "orders",
          filter: `business_id=eq.${data.business.id}`,
        },
        refresh,
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `business_id=eq.${data.business.id}`,
        },
        refresh,
      );
    if (data.drop)
      channel = channel
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "drop_targets",
            filter: `drop_id=eq.${data.drop.id}`,
          },
          refresh,
        )
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "drop_targets",
            filter: `drop_id=eq.${data.drop.id}`,
          },
          refresh,
        );
    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") refresh();
    });
    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [queryClient]);
  const title = nav.find((n) => n.to === path)?.name ?? "Drop de la semana";
  const cached = queryClient.getQueryData<{ business: { name: string } }>(["lunes"]);
  return (
    <div className={`app-shell ${collapsed ? "collapsed" : ""}`}>
      <aside className="app-sidebar">
        <Link to="/drop" className="brand" aria-label="Lunes">
          <span className="brand-symbol">✳</span>
          <span className="sidebar-text">
            lunes<span className="text-primary">.</span>
          </span>
        </Link>
        <p className="sidebar-text mt-4 pl-2 text-xs text-muted-foreground">
          Tu vendedor de
          <br />
          <span className="font-medium text-foreground">super intelligence</span>
        </p>
        <p className="nav-label">TU ESPACIO</p>
        <nav className="mt-8 flex flex-col gap-2 lg:mt-0">
          {nav.map((n) => (
            <Button
              key={n.to}
              asChild
              variant={path === n.to ? "navActive" : "nav"}
              className="nav-button h-12 px-3 text-[13px]"
              title={n.name}
            >
              <Link to={n.to}>
                <n.icon className="size-[18px]" />
                <span className="sidebar-text">{n.name}</span>
                {path === n.to && (
                  <span className="sidebar-text ml-auto size-1.5 rounded-full bg-primary" />
                )}
              </Link>
            </Button>
          ))}
        </nav>
        <div className="mt-auto">
          <div className="sidebar-text mb-6 border-b pb-6 text-xs text-muted-foreground">
            <div className="flex items-center gap-2 text-foreground">
              <span className="size-2 rounded-full bg-success" />
              Todo listo para crecer
            </div>
            <p className="mt-2">Una gran semana empieza aquí.</p>
          </div>
          <div className="business-card flex items-center gap-3 rounded-xl bg-secondary p-3">
            <div className="avatar">
              <Coffee size={19} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">
                {cached?.business.name ?? "Mi negocio"}
              </p>
              <p className="mt-1 text-[10px] text-muted-foreground">Negocio de demostración</p>
            </div>
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="page-topbar">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              aria-label={collapsed ? "Expandir menú" : "Contraer menú"}
              title={collapsed ? "Expandir menú" : "Contraer menú"}
              onClick={() => setCollapsed((v) => !v)}
            >
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            </Button>
            <span className="text-xs text-muted-foreground">
              Tu espacio <span className="mx-3 text-border">/</span>
              <span className="font-medium text-foreground">{title}</span>
            </span>
          </div>
          <div className="flex items-center gap-5">
            <span className="topbar-business flex items-center gap-2 text-xs">
              <span className="size-1.5 rounded-full bg-success" />
              Modo demo
            </span>
            <Button
              size="icon"
              variant="ghost"
              title="Ayuda"
              aria-label="Ayuda"
              onClick={() =>
                toast("Lunes · Demo de un solo negocio. Usa únicamente datos de ejemplo.")
              }
            >
              <CircleHelp />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              title="Salir"
              aria-label="Salir"
              onClick={() => void signOut()}
            >
              <LogOut />
            </Button>
          </div>
        </header>
        <main className="page-body">{children}</main>
        <footer className="px-8 pb-8 text-center text-[10px] text-muted-foreground">
          Hecho para los negocios que hacen nuestro día. <span className="text-primary">✳</span>{" "}
          Lunes
        </footer>
      </div>
    </div>
  );
}

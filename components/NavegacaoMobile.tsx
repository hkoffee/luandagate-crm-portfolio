"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useEscapeModal } from "@/lib/useEscapeModal";

const ChevronRight = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, opacity: 0.55 }}>
    <path d="m9 18 6-6-6-6" />
  </svg>
);

const SearchIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </svg>
);

const ModIcons: Record<string, ReactNode> = {
  "/contabilidade": (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
      <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
      <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
    </svg>
  ),
  "/dashboard": (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" x2="18" y1="20" y2="10" />
      <line x1="12" x2="12" y1="20" y2="4" />
      <line x1="6" x2="6" y1="20" y2="14" />
    </svg>
  ),
  "/vistos": (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
      <circle cx="12" cy="10" r="3" />
      <path d="M8 18h8" />
    </svg>
  ),
  "/hoteis": (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="2" width="16" height="20" rx="2" />
      <path d="M9 22v-4h6v4" />
      <path d="M8 6h.01" /><path d="M16 6h.01" /><path d="M12 6h.01" />
      <path d="M12 10h.01" /><path d="M16 10h.01" /><path d="M8 10h.01" />
    </svg>
  ),
  "/seguros": (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
  "/wiki": (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
    </svg>
  ),
  "/definicoes": (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ),
};

const MODULOS_OPERACIONAIS = [
  { href: "/contabilidade", modulo: "contabilidade", label: "Contabilidade", cor: "#a78bfa" },
  { href: "/dashboard", modulo: "dashboard", label: "Dashboard Executivo", cor: "#38bdf8" },
  { href: "/vistos", modulo: "vistos", label: "Vistos Consulares", cor: "#38bdf8" },
  { href: "/seguros", modulo: "seguros", label: "Seguros de Viagem", cor: "#4edea3" },
  { href: "/hoteis", modulo: "hoteis", label: "Reservas de Hotéis", cor: "#ffb95f" },
];

const MODULOS_SISTEMA = [
  { href: "/wiki", modulo: "wiki", label: "Wiki & Processos", cor: "#8d90a0" },
  { href: "/definicoes", modulo: "definicoes", label: "Definições da Equipa", cor: "var(--primary)" },
];

export default function NavegacaoMobile() {
  const pathname = usePathname();
  const [menuMaisAberto, setMenuMaisAberto] = useState(false);
  const [dockCompacto, setDockCompacto] = useState(false);
  const [perfilSessao, setPerfilSessao] = useState<string>("agente");
  const [modulosVisiveis, setModulosVisiveis] = useState<Record<string, boolean>>({});
  const [podeGerirEquipa, setPodeGerirEquipa] = useState(false);

  useEscapeModal(() => setMenuMaisAberto(false), !menuMaisAberto);

  useEffect(() => {
    if (menuMaisAberto) {
      setDockCompacto(false);
      return;
    }

    let lastY = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
    let ticking = false;

    const getScrollY = (target: EventTarget | null) => {
      if (target && target !== window && target !== document && "scrollTop" in target) {
        return (target as HTMLElement).scrollTop || 0;
      }
      return window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
    };

    const onScroll = (e: Event) => {
      if (ticking) return;
      const target = e.target;
      ticking = true;
      window.requestAnimationFrame(() => {
        const y = getScrollY(target);
        if (y <= 20) {
          setDockCompacto(false);
        } else if (y > lastY + 8) {
          setDockCompacto(true);
        } else if (y < lastY - 8) {
          setDockCompacto(false);
        }
        lastY = y;
        ticking = false;
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    return () => window.removeEventListener("scroll", onScroll, true);
  }, [menuMaisAberto]);

  useEffect(() => {
    if (pathname === "/login" || pathname === "/trocar-senha") return;
    let ativo = true;
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!ativo || !d) return;
        const pf = d.perfil || d.role || "agente";
        const perms = d.permissoes || d.utilizador?.permissoes;
        setPerfilSessao(pf);
        if (perms?.modulosVisiveis && typeof perms.modulosVisiveis === "object") {
          setModulosVisiveis(perms.modulosVisiveis);
        }
        setPodeGerirEquipa(pf === "supervisor" || Boolean(perms?.gerirEquipa));
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [pathname]);

  const isSupervisor = perfilSessao === "supervisor";

  const filtrarModulos = (lista: typeof MODULOS_OPERACIONAIS) =>
    lista.filter((m) => {
      if (isSupervisor) return true;
      if (m.modulo === "definicoes") return podeGerirEquipa;
      if (m.modulo === "dashboard") return modulosVisiveis.dashboard === true;
      if (m.modulo === "contabilidade") {
        if ("contabilidade" in modulosVisiveis) return Boolean(modulosVisiveis.contabilidade);
        return perfilSessao === "contabilista" || perfilSessao === "assistente_contabilidade";
      }
      return modulosVisiveis[m.modulo] !== false;
    });

  const operacionaisFiltrados = useMemo(
    () => filtrarModulos(MODULOS_OPERACIONAIS),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isSupervisor, modulosVisiveis, perfilSessao, podeGerirEquipa]
  );

  const sistemaFiltrados = useMemo(
    () => filtrarModulos(MODULOS_SISTEMA),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isSupervisor, modulosVisiveis, perfilSessao, podeGerirEquipa]
  );

  if (pathname === "/login" || pathname === "/trocar-senha") return null;

  const mostrarPedidos = isSupervisor || modulosVisiveis.pedidos !== false;
  const mostrarClientes = isSupervisor || modulosVisiveis.clientes !== false;
  const mostrarTarefas = isSupervisor || modulosVisiveis.tarefas !== false;
  const isMaisAtivo = [...operacionaisFiltrados, ...sistemaFiltrados].some((m) => pathname === m.href);

  function abrirSpotlight() {
    setMenuMaisAberto(false);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
    }
  }

  return (
    <>
      {menuMaisAberto && (
        <div
          className="mobile-more-backdrop"
          onClick={() => setMenuMaisAberto(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(8, 14, 26, 0.72)",
            backdropFilter: "blur(6px)",
            WebkitBackdropFilter: "blur(6px)",
            zIndex: 1050,
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            padding: "12px 12px calc(76px + env(safe-area-inset-bottom))",
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mais módulos e atalhos"
            onClick={(e) => e.stopPropagation()}
            className="lg-mobile-more-sheet"
          >
            <div style={{ display: "flex", justifyContent: "center", paddingBottom: "2px" }}>
              <div style={{ width: "36px", height: "4px", borderRadius: "999px", background: "var(--bd-hover)", opacity: 0.7 }} />
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 4px" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--mut)" }}>
                Módulos &amp; Atalhos
              </span>
              <button
                type="button"
                onClick={() => setMenuMaisAberto(false)}
                aria-label="Fechar menu"
                style={{ background: "none", border: "none", color: "var(--mut)", fontSize: "14px", cursor: "pointer", padding: "2px 6px" }}
              >
                ✕
              </button>
            </div>

            <div className="lg-mobile-group">
              <button type="button" className="lg-mobile-group-item" onClick={abrirSpotlight}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "11px" }}>
                  <span style={{ color: "var(--mut)", display: "flex" }}><SearchIcon /></span>
                  <span>Pesquisar no CRM</span>
                </span>
                <ChevronRight />
              </button>
            </div>

            {operacionaisFiltrados.length > 0 && (
              <div className="lg-mobile-group">
                {operacionaisFiltrados.map((mod) => {
                  const ativo = pathname === mod.href;
                  return (
                    <Link
                      key={mod.href}
                      href={mod.href}
                      aria-current={ativo ? "page" : undefined}
                      onClick={() => setMenuMaisAberto(false)}
                      className={`lg-mobile-group-item ${ativo ? "is-active" : ""}`}
                    >
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "11px", minWidth: 0 }}>
                        <span style={{ color: ativo ? "var(--primary)" : mod.cor, display: "flex", flexShrink: 0 }}>
                          {ModIcons[mod.href]}
                        </span>
                        <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {mod.label}
                        </span>
                      </span>
                      <ChevronRight />
                    </Link>
                  );
                })}
              </div>
            )}

            {sistemaFiltrados.length > 0 && (
              <div className="lg-mobile-group">
                {sistemaFiltrados.map((mod) => {
                  const ativo = pathname === mod.href;
                  return (
                    <Link
                      key={mod.href}
                      href={mod.href}
                      aria-current={ativo ? "page" : undefined}
                      onClick={() => setMenuMaisAberto(false)}
                      className={`lg-mobile-group-item ${ativo ? "is-active" : ""}`}
                    >
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "11px", minWidth: 0 }}>
                        <span style={{ color: ativo ? "var(--primary)" : mod.cor, display: "flex", flexShrink: 0 }}>
                          {ModIcons[mod.href]}
                        </span>
                        <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {mod.label}
                        </span>
                      </span>
                      <ChevronRight />
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      <nav
        className={`bottom-tab-bar ${dockCompacto && !menuMaisAberto ? "is-compact" : ""}`}
        aria-label="Navegação principal mobile"
      >
        <Link
          href="/"
          aria-current={pathname === "/" ? "page" : undefined}
          onClick={() => setMenuMaisAberto(false)}
          className={`bottom-tab-item ${!menuMaisAberto && pathname === "/" ? "active" : ""}`}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
          <span>Hub</span>
        </Link>

        {mostrarPedidos && (
          <Link
            href="/pedidos"
            aria-current={pathname === "/pedidos" ? "page" : undefined}
            onClick={() => setMenuMaisAberto(false)}
            className={`bottom-tab-item ${!menuMaisAberto && pathname === "/pedidos" ? "active" : ""}`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="18" x="3" y="3" rx="2" />
              <path d="M9 3v18" />
              <path d="M15 3v18" />
            </svg>
            <span>Pedidos</span>
          </Link>
        )}

        {mostrarClientes && (
          <Link
            href="/clientes"
            aria-current={pathname === "/clientes" ? "page" : undefined}
            onClick={() => setMenuMaisAberto(false)}
            className={`bottom-tab-item ${!menuMaisAberto && pathname === "/clientes" ? "active" : ""}`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            <span>Clientes</span>
          </Link>
        )}

        {mostrarTarefas && (
          <Link
            href="/tarefas"
            aria-current={pathname === "/tarefas" ? "page" : undefined}
            onClick={() => setMenuMaisAberto(false)}
            className={`bottom-tab-item ${!menuMaisAberto && pathname === "/tarefas" ? "active" : ""}`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 11 3 3L22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
            <span>Tarefas</span>
          </Link>
        )}

        <button
          type="button"
          aria-expanded={menuMaisAberto}
          aria-label="Mais módulos e atalhos"
          onClick={() => setMenuMaisAberto((v) => !v)}
          className={`bottom-tab-item ${isMaisAtivo || menuMaisAberto ? "active" : ""}`}
          style={{ cursor: "pointer", fontFamily: "inherit" }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="1" />
            <circle cx="19" cy="12" r="1" />
            <circle cx="5" cy="12" r="1" />
          </svg>
          <span>Mais</span>
        </button>
      </nav>
    </>
  );
}

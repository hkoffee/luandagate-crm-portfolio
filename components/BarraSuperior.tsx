"use client";
import { prefetchPedidosAtivos, cancelarPrefetchPedidosAtivos } from "@/lib/pedidos-query";
import { prefetchClientes, cancelarPrefetchClientes } from "@/lib/clientes-helpers";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Notificacoes from "@/components/Notificacoes";
import MenuUtilizador from "@/components/MenuUtilizador";

type PerfilUsuario = "supervisor" | "agente" | "contabilista" | "assistente_contabilidade" | string;

interface BarraSuperiorProps {
  nome: string;
  perfil: PerfilUsuario;
  temaEscuro?: boolean;
  onAlternarTema?: () => void;
  buscaAtiva?: string;
  onLimparBusca?: () => void;
  placeholderBusca?: string;
  subtituloCustom?: string;
}

const TITULOS_ROTA: Record<string, { titulo: string; subtitulo: string }> = {
  "/": { titulo: "Hub Central", subtitulo: "Visão geral operacional" },
  "/pedidos": { titulo: "Pedidos & Bilhética", subtitulo: "Quadro de reservas e emissões" },
  "/clientes": { titulo: "Clientes & Empresas", subtitulo: "Base de passageiros e contas B2B" },
  "/tarefas": { titulo: "Tarefas", subtitulo: "Gestão de pendências da equipa" },
  "/vistos": { titulo: "Vistos Consulares", subtitulo: "Departamento Consular" },
  "/seguros": { titulo: "Seguros de Viagem", subtitulo: "Assistência e apólices" },
  "/hoteis": { titulo: "Reservas de Hotéis", subtitulo: "Alojamento e vouchers" },
  "/dashboard": { titulo: "Dashboard Executivo", subtitulo: "Métricas e desempenho" },
  "/wiki": { titulo: "Wiki & Processos", subtitulo: "Base de conhecimento interno" },
  "/definicoes": { titulo: "Definições", subtitulo: "Equipa, perfis e permissões" },
};

const NavSvg = {
  Hub: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
  Pedidos: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M9 3v18" />
      <path d="M15 3v18" />
    </svg>
  ),
  Clientes: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  Tarefas: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <path d="m9 11 3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  ),
  Vistos: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <rect x="4" y="2" width="16" height="20" rx="2" />
      <circle cx="12" cy="10" r="3" />
      <path d="M8 17h8" />
    </svg>
  ),
  Seguros: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
  Hoteis: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <path d="M3 21h18" />
      <path d="M5 21V7l8-4v18" />
      <path d="M19 21V11l-6-4" />
      <path d="M9 9v.01" />
      <path d="M9 12v.01" />
      <path d="M9 15v.01" />
    </svg>
  ),
  Dashboard: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <rect width="7" height="9" x="3" y="3" rx="1" />
      <rect width="7" height="5" x="14" y="3" rx="1" />
      <rect width="7" height="9" x="14" y="12" rx="1" />
      <rect width="7" height="5" x="3" y="16" rx="1" />
    </svg>
  ),
  Wiki: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
    </svg>
  ),
  Definicoes: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ),
  Search: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  ),
  SidebarToggle: ({ recolhida }: { recolhida: boolean }) => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, transform: recolhida ? "rotate(180deg)" : "none", transition: "transform 0.2s ease" }}>
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M9 3v18" />
      <path d="m15 15-3-3 3-3" />
    </svg>
  ),
};

export default function BarraSuperior({
  nome,
  perfil,
  temaEscuro,
  onAlternarTema,
  buscaAtiva,
  onLimparBusca,
  placeholderBusca = "Pesquisar PNR, cliente...",
  subtituloCustom,
}: BarraSuperiorProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [temaInternoEscuro, setTemaInternoEscuro] = useState(true);
  const [recolhida, setRecolhida] = useState(false);
  const [hoverExpandir, setHoverExpandir] = useState(false);
  const [ocultarVistos, setOcultarVistos] = useState(false);
  const [modulosVisiveisMenu, setModulosVisiveisMenu] = useState<Record<string, boolean>>({});
  const [permissoesSessao, setPermissoesSessao] = useState<any>(null);

  useEffect(() => {
    if (!recolhida) setHoverExpandir(false);
  }, [recolhida]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const perms = d?.permissoes || d?.utilizador?.permissoes || null;
        const mod = perms?.modulosVisiveis;
        if (mod && typeof mod === "object") {
          setPermissoesSessao(perms);
          setModulosVisiveisMenu(mod);
          if (mod.vistos === false) setOcultarVistos(true);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.classList.add("has-app-sidebar");
    const salvoSidebar = localStorage.getItem("luandagate-sidebar-collapsed");
    if (salvoSidebar === "1") {
      setRecolhida(true);
      document.body.classList.add("sidebar-collapsed");
    } else {
      document.body.classList.remove("sidebar-collapsed");
    }

    const salvoTema = localStorage.getItem("luandagate-theme");
    if (salvoTema === "light") {
      document.body.classList.add("light");
      setTemaInternoEscuro(false);
    } else {
      setTemaInternoEscuro(!document.body.classList.contains("light"));
    }

    return () => {
      document.body.classList.remove("has-app-sidebar");
      document.body.classList.remove("sidebar-collapsed");
    };
  }, []);

  function alternarSidebar() {
    setRecolhida((atual) => {
      const novo = !atual;
      if (novo) {
        document.body.classList.add("sidebar-collapsed");
        localStorage.setItem("luandagate-sidebar-collapsed", "1");
      } else {
        document.body.classList.remove("sidebar-collapsed");
        localStorage.setItem("luandagate-sidebar-collapsed", "0");
      }
      return novo;
    });
  }

  function alternarTemaFallback() {
    setTemaInternoEscuro((atual) => {
      const novoEscuro = !atual;
      if (novoEscuro) {
        document.body.classList.remove("light");
        localStorage.setItem("luandagate-theme", "dark");
      } else {
        document.body.classList.add("light");
        localStorage.setItem("luandagate-theme", "light");
      }
      return novoEscuro;
    });
  }

  function abrirSpotlight() {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
    }
  }

  const isSupervisor = perfil === "supervisor";
  const temaEfetivo = temaEscuro !== undefined ? temaEscuro : temaInternoEscuro;
  const handlerTema = onAlternarTema || alternarTemaFallback;
  const metaRota = TITULOS_ROTA[pathname] || { titulo: "Luandagate CRM", subtitulo: "" };

  return (
    <>
      {/* SIDEBAR LATERAL RETRÁTIL (DESKTOP >= 769px) */}
      <aside className={`app-sidebar ${recolhida ? "is-collapsed" : ""}`} aria-label="Menu lateral principal">
        <div
          className="app-sidebar-brand"
          onMouseLeave={() => setHoverExpandir(false)}
        >
          {recolhida ? (
            <button
              type="button"
              onClick={alternarSidebar}
              onMouseEnter={() => setHoverExpandir(true)}
              onFocus={() => setHoverExpandir(true)}
              onBlur={() => setHoverExpandir(false)}
              title="Expandir barra lateral"
              aria-label="Expandir barra lateral"
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                border: hoverExpandir ? "1px solid var(--bd)" : "1px solid transparent",
                background: hoverExpandir ? "var(--card)" : "transparent",
                color: hoverExpandir ? "var(--txt-heading)" : "var(--mut)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                transition: "all 0.15s ease",
                padding: 0,
              }}
            >
              {hoverExpandir ? (
                <NavSvg.SidebarToggle recolhida={true} />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src="/logo-round.png"
                  loading="eager"
                  decoding="sync"
                  alt="Luandagate"
                  width={30}
                  height={30}
                  style={{ borderRadius: "50%", flexShrink: 0 }}
                />
              )}
            </button>
          ) : (
            <>
              <Link href="/" className="app-sidebar-brand-link" title="Luandagate CRM">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo-round.png"
                  loading="eager"
                  decoding="sync"
                  alt="Luandagate"
                  width={30}
                  height={30}
                  style={{ borderRadius: "50%", flexShrink: 0 }}
                />
                <div className="app-sidebar-brand-text">
                  <span className="app-sidebar-brand-name">Luandagate</span>
                  <span className="app-sidebar-brand-tag">CRM</span>
                </div>
              </Link>

              <button
                type="button"
                className="app-sidebar-toggle"
                onClick={alternarSidebar}
                title="Recolher barra lateral"
                aria-label="Recolher barra lateral"
              >
                <NavSvg.SidebarToggle recolhida={false} />
              </button>
            </>
          )}
        </div>

        <nav className="app-sidebar-nav">
          <div className="app-sidebar-section">
            <div className="app-sidebar-section-label">Principal</div>
            <Link href="/" title="Hub Central" aria-current={pathname === "/" ? "page" : undefined} className={`app-sidebar-link ${pathname === "/" ? "active" : ""}`}>
              <NavSvg.Hub />
              <span>Hub Central</span>
            </Link>
            <Link href="/pedidos" title="Pedidos" onMouseEnter={prefetchPedidosAtivos} onMouseLeave={cancelarPrefetchPedidosAtivos} aria-current={pathname === "/pedidos" ? "page" : undefined} className={`app-sidebar-link ${pathname === "/pedidos" ? "active" : ""}`}>
              <NavSvg.Pedidos />
              <span>Pedidos</span>
            </Link>
            {modulosVisiveisMenu.clientes !== false && (<Link href="/clientes" title="Clientes" onMouseEnter={prefetchClientes} onMouseLeave={cancelarPrefetchClientes} aria-current={pathname === "/clientes" ? "page" : undefined} className={`app-sidebar-link ${pathname === "/clientes" ? "active" : ""}`}>
              <NavSvg.Clientes />
              <span>Clientes</span>
            </Link>)}
            {modulosVisiveisMenu.tarefas !== false && (<Link href="/tarefas" title="Tarefas" aria-current={pathname === "/tarefas" ? "page" : undefined} className={`app-sidebar-link ${pathname === "/tarefas" ? "active" : ""}`}>
              <NavSvg.Tarefas />
              <span>Tarefas</span>
            </Link>)}
          </div>

          <div className="app-sidebar-section">
            <div className="app-sidebar-section-label">Serviços</div>
            {!ocultarVistos && (<Link href="/vistos" title="Vistos Consulares" aria-current={pathname === "/vistos" ? "page" : undefined} className={`app-sidebar-link ${pathname === "/vistos" ? "active" : ""}`}>
              <NavSvg.Vistos />
              <span>Vistos</span>
            </Link>)}
            {modulosVisiveisMenu.seguros !== false && (<Link href="/seguros" title="Seguros de Viagem" aria-current={pathname === "/seguros" ? "page" : undefined} className={`app-sidebar-link ${pathname === "/seguros" ? "active" : ""}`}>
              <NavSvg.Seguros />
              <span>Seguros</span>
            </Link>)}
            {modulosVisiveisMenu.hoteis !== false && (<Link href="/hoteis" title="Reservas de Hotéis" aria-current={pathname === "/hoteis" ? "page" : undefined} className={`app-sidebar-link ${pathname === "/hoteis" ? "active" : ""}`}>
              <NavSvg.Hoteis />
              <span>Hotéis</span>
            </Link>)}
          </div>

          {isSupervisor && (
            <div className="app-sidebar-section">
              <div className="app-sidebar-section-label">Gestão</div>
              <Link href="/dashboard" title="Dashboard Executivo" aria-current={pathname === "/dashboard" ? "page" : undefined} className={`app-sidebar-link ${pathname === "/dashboard" ? "active" : ""}`}>
                <NavSvg.Dashboard />
                <span>Dashboard</span>
              </Link>
            </div>
          )}
        </nav>

        <div className="app-sidebar-footer">
          {modulosVisiveisMenu.wiki !== false && (<Link href="/wiki" title="Wiki & Processos" aria-current={pathname === "/wiki" ? "page" : undefined} className={`app-sidebar-link ${pathname === "/wiki" ? "active" : ""}`}>
            <NavSvg.Wiki />
            <span>Wiki &amp; Processos</span>
          </Link>)}
          {isSupervisor && (
            <Link href="/definicoes" title="Definições" aria-current={pathname === "/definicoes" ? "page" : undefined} className={`app-sidebar-link ${pathname === "/definicoes" ? "active" : ""}`}>
              <NavSvg.Definicoes />
              <span>Definições</span>
            </Link>
          )}
        </div>
      </aside>

      {/* TOPBAR MINIMALISTA (DESKTOP + MOBILE) */}
      <header className="barra">
        <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
          {/* Logo visível apenas no Mobile */}
          <Link href="/" className="barra-mobile-logo" style={{ alignItems: "center", flexShrink: 0 }} title="Ir para o Hub Central">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-round.png"
              loading="eager"
              decoding="sync"
              alt="Luandagate"
              width={32}
              height={32}
              style={{ borderRadius: "50%" }}
            />
          </Link>

          {/* Contexto da Página visível no Desktop */}
          <div className="barra-desktop-title">
            <span className="barra-page-title">{metaRota.titulo}</span>
            {(subtituloCustom || metaRota.subtitulo) && (
              <>
                <span className="topbar-breadcrumb-sep">/</span>
                {subtituloCustom ? (
                  (() => {
                    const partes = subtituloCustom.split(" · ");
                    const codigo = partes[0];
                    const resto = partes.slice(1).join(" · ");
                    return (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", whiteSpace: "nowrap" }}>
                        <span
                          style={{
                            fontFamily: "var(--font-mono, monospace)", fontSize: "12px", fontWeight: 600, color: "var(--primary)",
                          }}
                        >
                          {codigo}
                        </span>
                        {resto && (
                          <>
                            <span style={{ color: "var(--mut)" }}>·</span>
                            <span
                              className="topbar-breadcrumb-sub"
                              style={{ color: "var(--txt-heading)", fontWeight: 600 }}
                            >
                              {resto}
                            </span>
                          </>
                        )}
                      </span>
                    );
                  })()
                ) : (
                  <span className="topbar-breadcrumb-sub">{metaRota.subtitulo}</span>
                )}
              </>
            )}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexShrink: 0 }}>
          <div
            className="spotlight-trigger"
            role="button"
            tabIndex={0}
            onClick={abrirSpotlight}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                abrirSpotlight();
              }
            }}
            style={{
              minWidth: "260px",
              height: "36px",
              background: "var(--input-bg)",
              border: "1px solid var(--bd)",
              borderRadius: "10px",
              padding: "0 10px 0 12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              cursor: "pointer",
              transition: "border-color 0.15s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = "var(--bd-focus)")}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--bd)")}
            title="Abrir pesquisa global (Ctrl + K)"
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", pointerEvents: "none", overflow: "hidden" }}>
              <span style={{ color: "var(--mut)", display: "flex", flexShrink: 0 }}>
                <NavSvg.Search />
              </span>
              <span style={{ fontSize: "12px", color: "var(--mut)", fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {buscaAtiva ? `Filtro: ${buscaAtiva}` : placeholderBusca}
              </span>
            </div>

            {buscaAtiva && onLimparBusca ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onLimparBusca();
                }}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--mut)",
                  cursor: "pointer",
                  fontSize: "11px",
                  fontWeight: 700,
                  padding: "2px 6px",
                }}
                title="Limpar filtro"
              >
                ✕
              </button>
            ) : (
              <kbd
                className="desktop-only-kbd"
                style={{
                  fontSize: "10.5px",
                  fontWeight: 700,
                  color: "var(--mut)",
                  background: "var(--card)",
                  border: "1px solid var(--bd)",
                  padding: "2px 6px",
                  borderRadius: "6px",
                  fontFamily: "\"Source Code Pro\", monospace",
                  fontVariantNumeric: "tabular-nums",
                  boxShadow: "var(--shadow-sm)",
                  flexShrink: 0,
                }}
              >
                Ctrl K
              </kbd>
            )}
          </div>

          <Notificacoes />
          <MenuUtilizador
            nome={nome}
            perfil={perfil as any}
            temaEscuro={temaEfetivo}
            onAlternarTema={handlerTema}
          />
        </div>
      </header>
    </>
  );
}

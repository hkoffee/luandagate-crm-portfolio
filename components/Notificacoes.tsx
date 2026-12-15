"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

const Icons = {
  Bell: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  ),
  Plane: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l6 5.5-3.5 3.5-3.5-1L1 17l4 4 1-1 1-3.5 3.5-3.5 5.5 6l1.2-.7c.4-.2.7-.6.6-1.1Z" />
    </svg>
  ),
  Clock: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  Shield: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
    </svg>
  ),
  Close: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Check: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
};

type ItemNotificacao = {
  id: string;
  tipo: "checkin" | "tarefa" | "passaporte";
  titulo: string;
  descricao: string;
  link: string;
  urgencia: "alta" | "media";
  tempo?: string;
};

type NotifCache = {
  pedidos: any[];
  tarefas: any[];
  usuarioNome: string;
};

const NOTIF_STORAGE_KEY = "lg_notif_cache_v1";
let cacheNotifMemoria: NotifCache | null = null;

export default function Notificacoes() {
  const [aberto, setAberto] = useState(false);
  const [pedidos, setPedidos] = useState<any[]>([]);
  const [tarefas, setTarefas] = useState<any[]>([]);
  const [usuarioNome, setUsuarioNome] = useState("");
  const [vistos, setVistos] = useState<any[]>([]);
  const [hoteis, setHoteis] = useState<any[]>([]);
  const [seguros, setSeguros] = useState<any[]>([]);
  const [diasAlertaVencimento, setDiasAlertaVencimento] = useState<number>(7);
  const [dispensadas, setDispensadas] = useState<Set<string>>(new Set());
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Hidratação instantânea (0ms) antes da pintura para evitar piscar do contador ao trocar de aba
  useLayoutEffect(() => {
    try {
      const salvoDisp = localStorage.getItem("luandagate_notif_dispensadas");
      if (salvoDisp) setDispensadas(new Set(JSON.parse(salvoDisp)));
    } catch {}

    if (cacheNotifMemoria) {
      setPedidos(cacheNotifMemoria.pedidos);
      setTarefas(cacheNotifMemoria.tarefas);
      if (cacheNotifMemoria.usuarioNome) setUsuarioNome(cacheNotifMemoria.usuarioNome);
      return;
    }

    try {
      const salvoCache = sessionStorage.getItem(NOTIF_STORAGE_KEY);
      if (salvoCache) {
        const parsed = JSON.parse(salvoCache) as NotifCache;
        cacheNotifMemoria = parsed;
        setPedidos(parsed.pedidos || []);
        setTarefas(parsed.tarefas || []);
        if (parsed.usuarioNome) setUsuarioNome(parsed.usuarioNome);
      }
    } catch {}
  }, []);

  // Fechar ao clicar fora
  useEffect(() => {
    function handleClickFora(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setAberto(false);
      }
    }
    document.addEventListener("mousedown", handleClickFora);
    return () => document.removeEventListener("mousedown", handleClickFora);
  }, []);

  // Atualização silenciosa em segundo plano
  useEffect(() => {
    let ativo = true;
    Promise.all([
      fetch("/api/auth/me").then((r) => r.json()).catch(() => null),
      fetch("/api/pedidos?limit=50").then((r) => r.json()).catch(() => null),
      fetch("/api/tarefas?limit=40").then((r) => r.json()).catch(() => null),
      fetch("/api/admin/politicas").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/vistos?limit=50").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/hoteis?limit=50").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/seguros?limit=50").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([me, resPedidos, resTarefas, resPoliticas, resVistos, resHoteis, resSeguros]) => {
      if (!ativo) return;
      const nomeAtual = me?.nome || cacheNotifMemoria?.usuarioNome || "";
      const pedidosAtuais = resPedidos?.items || cacheNotifMemoria?.pedidos || [];
      const rawTarefas = resTarefas?.items || resTarefas;
      const tarefasAtuais = Array.isArray(rawTarefas) ? rawTarefas : (cacheNotifMemoria?.tarefas || []);
      if (resPoliticas && Number.isFinite(Number(resPoliticas.diasAlertaVencimento))) {
        setDiasAlertaVencimento(Math.max(1, Math.min(60, Number(resPoliticas.diasAlertaVencimento))));
      }
      const rawVistos = resVistos?.items || resVistos;
      if (Array.isArray(rawVistos)) setVistos(rawVistos);
      const rawHoteis = resHoteis?.items || resHoteis;
      if (Array.isArray(rawHoteis)) setHoteis(rawHoteis);
      const rawSeguros = resSeguros?.items || resSeguros;
      if (Array.isArray(rawSeguros)) setSeguros(rawSeguros);

      if (nomeAtual) setUsuarioNome(nomeAtual);
      if (resPedidos?.items) setPedidos(pedidosAtuais);
      if (Array.isArray(rawTarefas)) setTarefas(tarefasAtuais);

      const novoCache: NotifCache = {
        pedidos: pedidosAtuais,
        tarefas: tarefasAtuais,
        usuarioNome: nomeAtual,
      };
      cacheNotifMemoria = novoCache;
      try {
        sessionStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(novoCache));
      } catch {}
    });

    return () => {
      ativo = false;
    };
  }, []);

  // Filtragem Rigorosa Anti-Spam
  const notificacoesAtivas = useMemo(() => {
    const hoje = new Date().toISOString().substring(0, 10);
    const em48h = new Date(Date.now() + 48 * 3600 * 1000).toISOString().substring(0, 10);
    const tresDiasAtras = new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString().substring(0, 10);
    const em30Dias = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().substring(0, 10);

    const lista: ItemNotificacao[] = [];

    // 1. Check-in 48h (Apenas voos reais que partem em < 48h e sem check-in feito)
    pedidos.forEach((p) => {
      const stPed = p["Status do Pedido"];
      if (stPed === "Arquivado" || stPed === "Concluído") return;

      const ida = (p["Data de Ida"]?.inicio || p["Data de Ida"] || "").substring(0, 10);
      const volta = (p["Data de Regresso"]?.inicio || p["Data de Regresso"] || "").substring(0, 10);
      const checkinFeito = !!(p["Check-in Feito ?"] || p["Check-in Feito"] || p["Check-in"]);

      if (checkinFeito) return;

      const pnr = p["PNR/Ref"] || p.Referência || p.Ref || "S/Ref";
      const pax = (p["Nome do Passageiro"] ?? []).filter(Boolean).join(", ") || p.Cliente?.[0]?.nome || "Passageiro";

      if (ida && ida >= hoje && ida <= em48h) {
        lista.push({
          id: `checkin-ida-${p.id}`,
          tipo: "checkin",
          urgencia: "alta",
          titulo: `Check-in de Ida: ${pnr}`,
          descricao: `${pax} · Voo parte em ${ida.split("-").reverse().join("/")}`,
          link: "/pedidos",
          tempo: "Próximas 48h",
        });
      } else if (volta && volta >= hoje && volta <= em48h) {
        lista.push({
          id: `checkin-volta-${p.id}`,
          tipo: "checkin",
          urgencia: "alta",
          titulo: `Check-in de Regresso: ${pnr}`,
          descricao: `${pax} · Regresso em ${volta.split("-").reverse().join("/")}`,
          link: "/pedidos",
          tempo: "Próximas 48h",
        });
      }

      // Alerta de Passaporte apenas para quem tem voo nos próximos 30 dias
      const dataTermino = volta || ida;
      if (dataTermino && dataTermino >= hoje && dataTermino <= em30Dias) {
        const valPassaporte = p.Cliente?.[0]?.["Validade do Passaporte"] || p["Validade do Passaporte"];
        const dPass = typeof valPassaporte === "string" ? valPassaporte.substring(0, 10) : valPassaporte?.inicio?.substring(0, 10);
        if (dPass && dPass < dataTermino) {
          lista.push({
            id: `passaporte-${p.id}`,
            tipo: "passaporte",
            urgencia: "alta",
            titulo: `Passaporte Inválido: ${pax}`,
            descricao: `Passaporte expira a ${dPass.split("-").reverse().join("/")} (antes do voo)`,
            link: "/clientes",
            tempo: "Voo Próximo",
          });
        }
      }
    });

    // 2. Tarefas Operacionais (Apenas tarefas do próprio operador que vencem HOJE ou com atraso recente)
    tarefas.forEach((t) => {
      const st = String(t.Status || "").toLowerCase();
      if (st.includes("conclu") || st.includes("arquiv")) return;

      const resp = String(t.Responsavel?.name || t["Responsável"] || t.Responsavel || "").toLowerCase();
      const minhaTarefa = !usuarioNome || resp.includes(usuarioNome.toLowerCase()) || !resp;

      if (!minhaTarefa) return;

      const prazo = String(t.Prazo?.inicio || t.Prazo || "").substring(0, 10);
      const prioridade = String(t.Prioridade || "");
      const nomeTar = t.Titulo || t["Nome da Tarefa"] || "Tarefa pendente";

      // Inclui apenas se vence hoje ou atrasada há menos de 3 dias (evita tarefas esquecidas de meses atrás)
      if (prazo === hoje) {
        lista.push({
          id: `tarefa-hoje-${t.id}`,
          tipo: "tarefa",
          urgencia: prioridade === "Urgente" ? "alta" : "media",
          titulo: nomeTar,
          descricao: `Prazo limite: Hoje (${prioridade})`,
          link: "/tarefas",
          tempo: "Vence Hoje",
        });
      } else if (prazo && prazo >= tresDiasAtras && prazo < hoje) {
        lista.push({
          id: `tarefa-atraso-${t.id}`,
          tipo: "tarefa",
          urgencia: "alta",
          titulo: nomeTar,
          descricao: `Em atraso desde ${prazo.split("-").reverse().join("/")}`,
          link: "/tarefas",
          tempo: "Atrasada",
        });
      }
    });

    // 3. Alertas Dinâmicos (Vistos, Hotéis e Seguros) usando diasAlertaVencimento
    const limiteDt = new Date();
    limiteDt.setDate(limiteDt.getDate() + diasAlertaVencimento);
    const limiteAlerta = limiteDt.toISOString().substring(0, 10);

    vistos.forEach((v) => {
      const st = String(v.status || "").toLowerCase();
      if (st.includes("conclu") || st.includes("recus") || st.includes("cancel")) return;
      const dEnt = typeof v.dataEntrevista === "string" ? v.dataEntrevista.substring(0, 10) : "";
      const dVia = typeof v.dataViagem === "string" ? v.dataViagem.substring(0, 10) : "";
      const dataAlvo = dEnt && dEnt >= hoje && dEnt <= limiteAlerta ? dEnt : (dVia && dVia >= hoje && dVia <= limiteAlerta ? dVia : "");
      if (dataAlvo) {
        const label = dataAlvo === dEnt ? "Entrevista consular" : "Viagem prevista";
        lista.push({
          id: `visto-${v.id}-${dataAlvo}`,
          tipo: "passaporte",
          urgencia: dataAlvo === hoje ? "alta" : "media",
          titulo: `Visto ${v.paisDestino || ""}: ${v.nomeCliente || "Cliente"}`,
          descricao: `${label} a ${dataAlvo.split("-").reverse().join("/")}`,
          link: "/vistos",
          tempo: `Até ${diasAlertaVencimento}d`,
        });
      }
    });

    hoteis.forEach((h) => {
      const st = String(h.status || "").toLowerCase();
      if (st.includes("cancel")) return;
      const dIn = typeof h.checkIn === "string" ? h.checkIn.substring(0, 10) : "";
      if (dIn && dIn >= hoje && dIn <= limiteAlerta) {
        lista.push({
          id: `hotel-${h.id}-${dIn}`,
          tipo: "checkin",
          urgencia: dIn === hoje ? "alta" : "media",
          titulo: `Check-in Hotel: ${h.hotelNome || "Alojamento"}`,
          descricao: `${h.nomeHospede || "Hóspede"} · Entrada a ${dIn.split("-").reverse().join("/")}`,
          link: "/hoteis",
          tempo: `Até ${diasAlertaVencimento}d`,
        });
      }
    });

    seguros.forEach((s) => {
      const st = String(s.status || "").toLowerCase();
      if (st.includes("cancel")) return;
      const dFim = typeof s.dataFim === "string" ? s.dataFim.substring(0, 10) : "";
      if (dFim && dFim >= hoje && dFim <= limiteAlerta) {
        lista.push({
          id: `seguro-${s.id}-${dFim}`,
          tipo: "passaporte",
          urgencia: dFim === hoje ? "alta" : "media",
          titulo: `Apólice a Expirar: ${s.nomeCliente || "Cliente"}`,
          descricao: `${s.seguradora || "Seguro"} · Vence a ${dFim.split("-").reverse().join("/")}`,
          link: "/seguros",
          tempo: `Até ${diasAlertaVencimento}d`,
        });
      }
    });

    // Remove as dispensadas e limita ao teto máximo de 8 itens
    return lista
      .filter((item) => !dispensadas.has(item.id))
      .slice(0, 8);
  }, [pedidos, tarefas, usuarioNome, dispensadas, vistos, hoteis, seguros, diasAlertaVencimento]);

  function dispensarItem(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    e.preventDefault();
    setDispensadas((prev) => {
      const next = new Set(prev);
      next.add(id);
      localStorage.setItem("luandagate_notif_dispensadas", JSON.stringify(Array.from(next)));
      return next;
    });
  }

  function dispensarTodas() {
    setDispensadas((prev) => {
      const next = new Set(prev);
      notificacoesAtivas.forEach((n) => next.add(n.id));
      localStorage.setItem("luandagate_notif_dispensadas", JSON.stringify(Array.from(next)));
      return next;
    });
  }

  const contagem = notificacoesAtivas.length;

  return (
    <div style={{ position: "relative" }} ref={dropdownRef}>
      {/* Botão do Sino com Badge Dinâmico */}
      <button
        type="button"
        className="sec"
        onClick={() => setAberto(!aberto)}
        style={{
          position: "relative",
          width: "32px",
          height: "32px",
          padding: 0,
          borderRadius: "8px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: contagem > 0 ? "var(--txt-heading)" : "var(--mut)",
        }}
        title={contagem > 0 ? `${contagem} alerta(s) de balcão` : "Sem notificações pendentes"}
      >
        <Icons.Bell />

        {contagem > 0 && (
          <span
            style={{
              position: "absolute",
              top: "-4px",
              right: "-4px",
              minWidth: "16px",
              height: "16px",
              padding: "0 4px",
              borderRadius: "999px",
              background: "var(--status-pendente-dot)",
              color: "#ffffff",
              fontSize: "10px",
              fontWeight: 800,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 0 0 2px var(--card)",
            }}
          >
            {contagem > 8 ? "8+" : contagem}
          </span>
        )}
      </button>

      {/* Painel Suspenso de Notificações */}
      {aberto && (
        <div
          className="notificacoes-dropdown dropdown-smooth-enter"
          style={{
            position: "absolute",
            top: "100%",
            right: 0,
            marginTop: "8px",
            width: "min(340px, calc(100vw - 24px))",
            background: "var(--card)",
            border: "1px solid var(--bd)",
            borderRadius: "14px",
            boxShadow: "0 18px 44px rgba(0, 0, 0, 0.68)",
            zIndex: 1000,
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Cabeçalho do Painel */}
          <div
            style={{
              padding: "12px 16px",
              borderBottom: "1px solid var(--bd)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              background: "var(--bg-subtle)",
            }}
          >
            <div className="crm-row-sm">
              <span style={{ fontSize: "12px", fontWeight: 800, color: "var(--txt-heading)" }}>
                Alertas Operacionais
              </span>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: contagem > 0 ? "var(--status-pendente-txt)" : "var(--mut)",
                  background: contagem > 0 ? "var(--status-pendente-bg)" : "var(--bg)",
                  padding: "1px 6px",
                  borderRadius: "999px",
                }}
              >
                {contagem}
              </span>
            </div>

            {contagem > 0 && (
              <button
                type="button"
                onClick={dispensarTodas}
                style={{
                  background: "none",
                  border: "none",
                  fontSize: "11px",
                  color: "var(--primary)",
                  cursor: "pointer",
                  fontWeight: 600,
                  padding: "2px 4px",
                }}
              >
                Limpar lidas
              </button>
            )}
          </div>

          {/* Lista de Alertas */}
          <div style={{ maxHeight: "360px", overflowY: "auto", display: "flex", flexDirection: "column" }}>
            {contagem === 0 ? (
              <div style={{ padding: "32px 16px", textAlign: "center", color: "var(--mut)", fontSize: "12px" }}>
                <div style={{ color: "var(--status-pago-txt)", marginBottom: "6px", display: "flex", justifyContent: "center" }}>
                  <Icons.Check />
                </div>
                Operação sem pendências urgentes.
              </div>
            ) : (
              notificacoesAtivas.map((n) => (
                <Link
                  key={n.id}
                  href={n.link}
                  onClick={() => setAberto(false)}
                  style={{
                    textDecoration: "none",
                    padding: "12px 16px",
                    borderBottom: "1px solid var(--bd)",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "10px",
                    transition: "background 0.12s ease",
                    background: "transparent",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "var(--card-hover)")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  {/* Ícone por tipo */}
                  <div
                    style={{
                      width: "28px",
                      height: "28px",
                      borderRadius: "8px",
                      background:
                        n.tipo === "checkin"
                          ? "rgba(59, 130, 246, 0.15)"
                          : n.tipo === "passaporte"
                          ? "var(--status-pendente-bg)"
                          : "rgba(168, 85, 247, 0.15)",
                      color:
                        n.tipo === "checkin"
                          ? "var(--pri)"
                          : n.tipo === "passaporte"
                          ? "var(--status-pendente-txt)"
                          : "#a855f7",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {n.tipo === "checkin" && <Icons.Plane />}
                    {n.tipo === "tarefa" && <Icons.Clock />}
                    {n.tipo === "passaporte" && <Icons.Shield />}
                  </div>

                  {/* Detalhes */}
                  <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "2px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--txt-heading)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {n.titulo}
                      </span>
                      {n.tempo && (
                        <span style={{ fontSize: "10px", fontWeight: 700, color: "var(--status-pendente-txt)", flexShrink: 0, marginLeft: "4px" }}>
                          {n.tempo}
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: "11px", color: "var(--mut)", lineHeight: 1.35 }}>
                      {n.descricao}
                    </span>
                  </div>

                  {/* Botão de dispensar item */}
                  <button
                    type="button"
                    onClick={(e) => dispensarItem(n.id, e)}
                    style={{
                      background: "none",
                      border: "none",
                      color: "var(--mut)",
                      cursor: "pointer",
                      padding: "4px",
                      display: "flex",
                      borderRadius: "4px",
                      flexShrink: 0,
                    }}
                    title="Dispensar alerta"
                  >
                    <Icons.Close />
                  </button>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
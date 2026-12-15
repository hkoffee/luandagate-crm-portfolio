"use client";

import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import Link from "next/link";

interface ResumoOperacoes {
  totalColaboradores: number;
  viagensAtivas: number;
  viagensProximas: number;
  noShows: number;
  cancelados: number;
  reembolsos: number;
  hoteis: number;
  seguros: number;
  vistos: number;
  transfers: number;
}

interface ColaboradorResumo {
  id: string;
  nome: string;
  telefone?: string | null;
  email?: string | null;
  numeroPassaporte?: string | null;
  validadePassaporte?: string | Date | null;
}

export interface DadosOperacoesEmpresa {
  empresa: {
    id: string;
    nome: string;
    nif?: string | null;
    telefonePadrao?: string | null;
    emailCorporativo?: string | null;
    notas?: string | null;
  };
  resumo: ResumoOperacoes;
  ocorrencias: {
    noShows: any[];
    cancelados: any[];
    reembolsos: any[];
  };
  viagens: {
    ativas: any[];
    proximas: any[];
    todas: any[];
  };
  servicos: {
    hoteis: any[];
    seguros: any[];
    vistos: any[];
    transfers: any[];
  };
  colaboradores: ColaboradorResumo[];
}

export interface EmpresaPreviewInstantaneo {
  alertasIniciais?: number;
  id: string;
  nome: string;
  nif?: string | null;
  telefonePadrao?: string | null;
  emailCorporativo?: string | null;
  notas?: string | null;
  totalPassageiros?: number;
}

type AbaPainel =
  | "ativas"
  | "ocorrencias"
  | "todas_viagens"
  | "hoteis"
  | "seguros"
  | "transfers"
  | "vistos";

interface PainelOperacoesEmpresaProps {
  empresaId: string | null;
  empresaPreview?: EmpresaPreviewInstantaneo | null;
  aberto: boolean;
  onFechar: () => void;
  onEditarEmpresa?: (empresa: DadosOperacoesEmpresa["empresa"]) => void;
  onVerPassageiros?: (nomeEmpresa: string) => void;
}

// Cache SWR em memória no browser (evita flash de dados antigos e abre em 0ms ao revisitar/prefetch)
const clientOperacoesCache = new Map<
  string,
  { dados: DadosOperacoesEmpresa; ts: number }
>();
const inflightPrefetch = new Map<string, Promise<DadosOperacoesEmpresa | null>>();
const CLIENT_CACHE_TTL_MS = 60_000;

export function prefetchOperacoesEmpresa(empresaId?: string | null) {
  const id = empresaId?.trim();
  if (!id) return;
  const cached = clientOperacoesCache.get(id);
  if (cached && Date.now() - cached.ts < CLIENT_CACHE_TTL_MS) return;
  if (inflightPrefetch.has(id)) return;

  const p = fetch(`/api/empresas/${encodeURIComponent(id)}/operacoes`, {
    cache: "no-store",
  })
    .then(async (r) => {
      if (!r.ok) return null;
      const json = await r.json();
      if (json?.empresa?.id === id) {
        clientOperacoesCache.set(id, { dados: json, ts: Date.now() });
        return json as DadosOperacoesEmpresa;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => {
      inflightPrefetch.delete(id);
    });

  inflightPrefetch.set(id, p);
}

export function invalidarCacheOperacoesCliente(empresaId?: string | null) {
  if (empresaId) clientOperacoesCache.delete(empresaId);
  else clientOperacoesCache.clear();
}

const OPCOES_ESTADO_OPERACIONAL = [
  { value: "", label: "Normal (Auto)" },
  { value: "Ativa", label: "Em Curso" },
  { value: "Confirmada", label: "Confirmada" },
  { value: "No-Show", label: "No-Show" },
  { value: "Cancelado", label: "Cancelado" },
  { value: "Reembolso Solicitado", label: "Em Reembolso" },
  { value: "Reembolsado", label: "Reembolsado" },
  { value: "Concluído", label: "Concluído" },
];

const SELECT_ARROW_BG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238D90A0' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`;

function obterIniciais(nome: string) {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "B2B";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0] || ""}${partes[1][0] || ""}`.toUpperCase();
}

function formatarDataCurta(d?: string | Date | null) {
  if (!d) return "—";
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return String(d);
  return dt.toLocaleDateString("pt-PT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatarRotaElegante(rota?: string | null) {
  if (!rota) return "";
  return String(rota)
    .trim()
    .replace(/\s*[/\-→]+\s*/g, " → ");
}

function formatarNumeroTabular(v?: number | null) {
  const num = Number(v ?? 0);
  return num.toLocaleString("pt-PT", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

function corPagamento(status?: string | null) {
  const s = String(status || "").toLowerCase();
  if (s.includes("pago") && !s.includes("não") && !s.includes("nao")) {
    return "#4EDEA3";
  }
  if (s.includes("contrato") || s.includes("parcial")) {
    return "#60a5fa";
  }
  if (s.includes("não") || s.includes("nao") || s.includes("pendente")) {
    return "#FFB95F";
  }
  return "var(--mut)";
}

function estadoVisualPedido(p: any) {
  const cat = p.categoriaOperacional;
  const rotulo = p.estadoOperacional || p.statusPedido || "Registado";

  if (cat === "no_show") {
    return {
      rotulo: p.estadoOperacional || "No-Show",
      bg: "rgba(245, 158, 11, 0.14)",
      fg: "#FFB95F",
      bd: "rgba(245, 158, 11, 0.38)",
      rowBg: "rgba(245, 158, 11, 0.04)",
    };
  }
  if (cat === "cancelado") {
    return {
      rotulo: p.estadoOperacional || "Cancelado",
      bg: "rgba(239, 68, 68, 0.14)",
      fg: "#f87171",
      bd: "rgba(239, 68, 68, 0.38)",
      rowBg: "rgba(239, 68, 68, 0.04)",
    };
  }
  if (cat === "reembolso") {
    return {
      rotulo: p.estadoOperacional || "Em Reembolso",
      bg: "rgba(168, 85, 247, 0.14)",
      fg: "#c084fc",
      bd: "rgba(168, 85, 247, 0.38)",
      rowBg: "rgba(168, 85, 247, 0.03)",
    };
  }
  if (cat === "ativa") {
    return {
      rotulo: p.estadoOperacional || "Em Curso",
      bg: "rgba(16, 185, 129, 0.13)",
      fg: "#4EDEA3",
      bd: "rgba(16, 185, 129, 0.32)",
      rowBg: "transparent",
    };
  }
  if (cat === "proxima") {
    return {
      rotulo: p.estadoOperacional || "Próxima",
      bg: "rgba(59, 130, 246, 0.14)",
      fg: "#60a5fa",
      bd: "rgba(59, 130, 246, 0.32)",
      rowBg: "transparent",
    };
  }
  return {
    rotulo: cat === "concluida" ? p.estadoOperacional || "Concluída" : rotulo,
    bg: "rgba(148, 163, 184, 0.1)",
    fg: "var(--mut)",
    bd: "var(--bd)",
    rowBg: "transparent",
  };
}

export default function PainelOperacoesEmpresa({
  empresaId,
  empresaPreview,
  aberto,
  onFechar,
  onEditarEmpresa,
  onVerPassageiros,
}: PainelOperacoesEmpresaProps) {
  const [dados, setDados] = useState<DadosOperacoesEmpresa | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aba, setAba] = useState<AbaPainel>("ativas");
  const [filtroAtivas, setFiltroAtivas] = useState<
    "todas" | "em_curso" | "proximas"
  >("todas");
  const [filtroOcorrencia, setFiltroOcorrencia] = useState<
    "todas" | "no_show" | "cancelado" | "reembolso"
  >("todas");
  const [buscaInterna, setBuscaInterna] = useState("");
  const [atualizandoPedidoId, setAtualizandoPedidoId] = useState<string | null>(
    null
  );
  const [pnrCopiado, setPnrCopiado] = useState<string | null>(null);
  const [linhaHoverId, setLinhaHoverId] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const activeIdRef = useRef<string | null>(null);

  // GARANTIA ZERO DADOS FANTASMA: nunca usa "dados" se o ID não bater exatamente com empresaId atual!
  const dadosSeguros =
    dados && empresaId && dados.empresa.id === empresaId ? dados : null;

  const carregarOperacoes = useCallback(
    async (idAlvo: string, forcar = false, silencioso = false) => {
      if (!idAlvo) return;

      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      if (!silencioso) setCarregando(true);
      setErro(null);

      try {
        // Se já houver um prefetch em andamento para esta mesma empresa, aproveita-o!
        if (!forcar && inflightPrefetch.has(idAlvo)) {
          const prefetched = await inflightPrefetch.get(idAlvo);
          if (activeIdRef.current !== idAlvo || controller.signal.aborted) return;
          if (prefetched) {
            setDados(prefetched);
            setCarregando(false);
            return;
          }
        }

        const res = await fetch(
          `/api/empresas/${encodeURIComponent(idAlvo)}/operacoes${
            forcar ? "?force=1" : ""
          }`,
          { cache: "no-store", signal: controller.signal }
        );
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json?.erro || "Erro ao carregar operações da empresa.");
        }
        if (activeIdRef.current !== idAlvo || controller.signal.aborted) return;

        clientOperacoesCache.set(idAlvo, { dados: json, ts: Date.now() });
        setDados(json);
      } catch (e: any) {
        if (e?.name === "AbortError" || controller.signal.aborted) return;
        if (activeIdRef.current !== idAlvo) return;
        setErro(e?.message || "Falha de comunicação com o servidor.");
      } finally {
        if (activeIdRef.current === idAlvo && !controller.signal.aborted) {
          setCarregando(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    activeIdRef.current = aberto && empresaId ? empresaId : null;

    if (!aberto || !empresaId) {
      if (abortRef.current) abortRef.current.abort();
      setCarregando(false);
      return;
    }

    setBuscaInterna("");
    setAba("ativas");
    setFiltroAtivas("todas");
    setFiltroOcorrencia("todas");
    setErro(null);

    const emCache = clientOperacoesCache.get(empresaId);
    if (emCache) {
      // Abre em 0ms com o cache da empresa CERTA e revalida silenciosamente se tiver > 20s
      setDados(emCache.dados);
      const idadeMs = Date.now() - emCache.ts;
      if (idadeMs > 20_000) {
        carregarOperacoes(empresaId, false, true);
      } else {
        setCarregando(false);
      }
    } else {
      // Limpa imediatamente qualquer empresa anterior para nunca mostrar dados trocados!
      setDados(null);
      carregarOperacoes(empresaId, false, false);
    }

    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, [aberto, empresaId, carregarOperacoes]);

  useEffect(() => {
    if (!aberto) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") onFechar();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [aberto, onFechar]);

  async function copiarPnr(pnr: string) {
    try {
      await navigator.clipboard.writeText(pnr);
      setPnrCopiado(pnr);
      setTimeout(() => {
        setPnrCopiado((atual) => (atual === pnr ? null : atual));
      }, 1500);
    } catch {}
  }

  async function alterarEstadoOperacional(pedidoId: string, novoEstado: string) {
    if (!empresaId) return;
    setAtualizandoPedidoId(pedidoId);
    setErro(null);
    try {
      const res = await fetch(`/api/pedidos/${encodeURIComponent(pedidoId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          "Estado Operacional": novoEstado || null,
        }),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(
          errJson?.erro || "Não foi possível atualizar o estado operacional."
        );
      }
      invalidarCacheOperacoesCliente(empresaId);
      await carregarOperacoes(empresaId, true, false);
    } catch (e: any) {
      setErro(e?.message || "Erro ao atualizar pedido.");
    } finally {
      setAtualizandoPedidoId(null);
    }
  }

  const alertasPassaporte = useMemo(() => {
    if (!dadosSeguros?.colaboradores?.length) {
      const inicial = typeof empresaPreview?.alertasIniciais === "number" ? empresaPreview.alertasIniciais : 0;
      return { expirados: 0, aExpirar: inicial, total: inicial };
    }
    const hoje = new Date();
    const limite180 = new Date(hoje.getTime() + 180 * 24 * 60 * 60 * 1000);
    let expirados = 0;
    let aExpirar = 0;
    const parseDataValidade = (raw: string | Date): Date | null => {
      if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : raw;
      const str = String(raw).trim();
      if (!str) return null;
      const pt = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
      if (pt) {
        const d = new Date(Number(pt[3]), Number(pt[2]) - 1, Number(pt[1]));
        return Number.isNaN(d.getTime()) ? null : d;
      }
      const d = new Date(str);
      return Number.isNaN(d.getTime()) ? null : d;
    };
    for (const c of dadosSeguros.colaboradores) {
      if (!c.validadePassaporte) continue;
      const dt = parseDataValidade(c.validadePassaporte);
      if (!dt) continue;
      if (dt < hoje) expirados++;
      else if (dt <= limite180) aExpirar++;
    }
    const baseCalculado = expirados + aExpirar;
    const total = typeof empresaPreview?.alertasIniciais === "number" ? empresaPreview.alertasIniciais : baseCalculado;
    const aExpirarAjustado = total > baseCalculado ? aExpirar + (total - baseCalculado) : aExpirar;
    return { expirados, aExpirar: aExpirarAjustado, total };
  }, [dadosSeguros, empresaPreview?.alertasIniciais]);

  const termo = buscaInterna.trim().toLowerCase();

  const listaPedidosVisiveis = useMemo(() => {
    if (!dadosSeguros) return [];
    let base: any[] = [];
    if (aba === "ativas") {
      if (filtroAtivas === "em_curso") base = dadosSeguros.viagens.ativas;
      else if (filtroAtivas === "proximas") base = dadosSeguros.viagens.proximas;
      else base = [...dadosSeguros.viagens.ativas, ...dadosSeguros.viagens.proximas];
    } else if (aba === "ocorrencias") {
      if (filtroOcorrencia === "no_show") base = dadosSeguros.ocorrencias.noShows;
      else if (filtroOcorrencia === "cancelado")
        base = dadosSeguros.ocorrencias.cancelados;
      else if (filtroOcorrencia === "reembolso")
        base = dadosSeguros.ocorrencias.reembolsos;
      else {
        base = [
          ...dadosSeguros.ocorrencias.noShows,
          ...dadosSeguros.ocorrencias.cancelados,
          ...dadosSeguros.ocorrencias.reembolsos,
        ];
      }
    } else if (aba === "todas_viagens") {
      base = dadosSeguros.viagens.todas;
    } else if (aba === "transfers") {
      base = dadosSeguros.servicos.transfers;
    }

    if (!termo) return base;
    return base.filter((p) =>
      `${p.codigoInterno || ""} ${p.pnr || ""} ${p.cliente?.nome || ""} ${
        p.titulo || ""
      } ${p.rota || ""} ${p.companhiaAerea || ""} ${p.numeroBilhete || ""} ${
        p.statusPagamento || ""
      }`
        .toLowerCase()
        .includes(termo)
    );
  }, [dadosSeguros, aba, filtroAtivas, filtroOcorrencia, termo]);

  const hoteisVisiveis = useMemo(() => {
    const lista = dadosSeguros?.servicos.hoteis ?? [];
    if (!termo) return lista;
    return lista.filter((h) =>
      `${h.codigoInterno || ""} ${h.hotelNome || ""} ${h.cidadePais || ""} ${
        h.nomeHospede || ""
      }`
        .toLowerCase()
        .includes(termo)
    );
  }, [dadosSeguros, termo]);

  const segurosVisiveis = useMemo(() => {
    const lista = dadosSeguros?.servicos.seguros ?? [];
    if (!termo) return lista;
    return lista.filter((s) =>
      `${s.codigoInterno || ""} ${s.seguradora || ""} ${s.nomeCliente || ""} ${
        s.numeroApolice || ""
      } ${s.destino || ""}`
        .toLowerCase()
        .includes(termo)
    );
  }, [dadosSeguros, termo]);

  const vistosVisiveis = useMemo(() => {
    const lista = dadosSeguros?.servicos.vistos ?? [];
    if (!termo) return lista;
    return lista.filter((v) =>
      `${v.codigoInterno || ""} ${v.paisDestino || ""} ${v.tipoVisto || ""} ${
        v.nomeCliente || ""
      } ${v.referencia || ""}`
        .toLowerCase()
        .includes(termo)
    );
  }, [dadosSeguros, termo]);

  if (!aberto || !empresaId) return null;

  // Metadados instantâneos no cabeçalho (mesmo antes da API responder, usa o preview da empresa clicada!)
  const previewValido =
    empresaPreview && empresaPreview.id === empresaId ? empresaPreview : null;
  const empresaCabecalho = dadosSeguros?.empresa ??
    (previewValido
      ? {
          id: previewValido.id,
          nome: previewValido.nome,
          nif: previewValido.nif,
          telefonePadrao: previewValido.telefonePadrao,
          emailCorporativo: previewValido.emailCorporativo,
          notas: previewValido.notas,
        }
      : null);

  const qtdColaboradoresCabecalho =
    dadosSeguros?.resumo.totalColaboradores ?? previewValido?.totalPassageiros;

  const totalOcorrencias =
    (dadosSeguros?.resumo.noShows ?? 0) +
    (dadosSeguros?.resumo.cancelados ?? 0) +
    (dadosSeguros?.resumo.reembolsos ?? 0);

  const totalAtivasEProximas =
    (dadosSeguros?.resumo.viagensAtivas ?? 0) +
    (dadosSeguros?.resumo.viagensProximas ?? 0);

  const isModoTabelaPedido =
    aba === "ativas" ||
    aba === "ocorrencias" ||
    aba === "todas_viagens" ||
    aba === "transfers";

  const itensAtuais = isModoTabelaPedido
    ? listaPedidosVisiveis
    : aba === "hoteis"
    ? hoteisVisiveis
    : aba === "seguros"
    ? segurosVisiveis
    : vistosVisiveis;

  const totalVisivelCount = itensAtuais.length;
  const somaVisivelTarifa = itensAtuais.reduce(
    (acc, item) => acc + (Number(item.precoVenda) || 0),
    0
  );
  const qtdSemTarifa = itensAtuais.filter(
    (item) => !(Number(item.precoVenda) > 0)
  ).length;

  const temContactosEmpresa = Boolean(
    empresaCabecalho?.telefonePadrao || empresaCabecalho?.emailCorporativo
  );

  const thStyle: React.CSSProperties = {
    position: "sticky",
    top: 0,
    zIndex: 2,
    padding: "9px 11px",
    fontSize: "10px",
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.55px",
    color: "var(--mut)",
    background: "var(--bg)",
    borderBottom: "1px solid var(--bd)",
    whiteSpace: "nowrap",
  };

  const tdStyle: React.CSSProperties = {
    padding: "10px 11px",
    borderBottom: "1px solid var(--bd)",
    verticalAlign: "middle",
    fontSize: "12px",
  };

  const emptyBoxStyle: React.CSSProperties = {
    padding: "36px 20px",
    textAlign: "center",
    fontSize: "12.5px",
    color: "var(--mut)",
    border: "1px dashed var(--bd)",
    borderRadius: "10px",
    background: "var(--bg)",
  };

  function renderSkeletonTabela() {
    return (
      <div
        style={{
          borderRadius: "10px",
          border: "1px solid var(--bd)",
          background: "var(--bg)",
          overflowY: "auto",
          overflowX: "auto",
          flex: "1 1 auto",
          minHeight: 0,
        }}
      >
        <div
          style={{
            padding: "10px 12px",
            borderBottom: "1px solid var(--bd)",
            display: "flex",
            justifyContent: "space-between",
            fontSize: "11px",
            color: "var(--mut)",
          }}
        >
          <span>A sincronizar voos, reservas e ocorrências de {empresaCabecalho?.nome || "empresa"}...</span>
          <span>Aguarde um instante</span>
        </div>
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            style={{
              padding: "13px 12px",
              borderBottom: n === 4 ? "none" : "1px solid var(--bd)",
              display: "grid",
              gridTemplateColumns: "125px 1.2fr 1.2fr 100px 100px 120px",
              gap: "12px",
              alignItems: "center",
              opacity: 1 - n * 0.14,
            }}
          >
            <div style={{ height: "14px", borderRadius: "4px", background: "var(--card)" }} />
            <div style={{ height: "14px", borderRadius: "4px", background: "var(--card)" }} />
            <div style={{ height: "14px", borderRadius: "4px", background: "var(--card)" }} />
            <div style={{ height: "18px", borderRadius: "999px", background: "var(--card)" }} />
            <div style={{ height: "14px", borderRadius: "4px", background: "var(--card)" }} />
            <div style={{ height: "24px", borderRadius: "6px", background: "var(--card)" }} />
          </div>
        ))}
      </div>
    );
  }

  function renderKpiChip(opts: {
    label: string;
    valor: number;
    corAtiva: string;
    bgSelecionado: string;
    selecionado: boolean;
    permiteLimpar?: boolean;
    onClick: () => void;
  }) {
    const temDados = opts.valor > 0;
    const sel = opts.selecionado;

    return (
      <button
        type="button"
        onClick={opts.onClick}
        style={{
          height: "28px",
          padding: "0 10px",
          borderRadius: "7px",
          fontFamily: "inherit",
          fontSize: "11.5px",
          fontWeight: sel ? 700 : 600,
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          cursor: "pointer",
          background: sel ? opts.bgSelecionado : "var(--card)",
          color: sel
            ? "var(--txt-heading)"
            : temDados
            ? "var(--txt)"
            : "var(--mut)",
          border: sel
            ? `1.5px solid ${opts.corAtiva}`
            : "1px solid var(--bd)",
          boxShadow: sel ? `0 0 0 2px ${opts.bgSelecionado}` : "none",
          opacity: temDados || sel ? 1 : 0.68,
          transition: "all 120ms ease",
        }}
      >
        <span
          style={{
            width: "6px",
            height: "6px",
            borderRadius: "999px",
            background: temDados || sel ? opts.corAtiva : "var(--mut)",
            opacity: temDados || sel ? 1 : 0.45,
          }}
        />
        <span>{opts.label}</span>
        <strong
          style={{
            fontSize: "11px",
            fontWeight: 800,
            fontVariantNumeric: "tabular-nums",
            color: sel || temDados ? opts.corAtiva : "var(--mut)",
          }}
        >
          {opts.valor}
        </strong>
        {sel && opts.permiteLimpar && (
          <span
            style={{
              fontSize: "10px",
              color: "var(--mut)",
              marginLeft: "1px",
            }}
            title="Clique novamente para remover este subfiltro"
          >
            ✕
          </span>
        )}
      </button>
    );
  }

  function renderTabelaPedidos() {
    if (listaPedidosVisiveis.length === 0) {
      return (
        <div style={emptyBoxStyle}>
          {termo
            ? `Nenhum resultado encontrado para "${buscaInterna}".`
            : aba === "ocorrencias"
            ? "Operação limpa — sem No-Shows, cancelamentos ou reembolsos pendentes nesta conta."
            : "Nenhuma viagem registada neste filtro."}
        </div>
      );
    }

    return (
      <div
        style={{
          borderRadius: "10px",
          border: "1px solid var(--bd)",
          background: "var(--bg)",
          overflowY: "auto",
          overflowX: "hidden",
          flex: "1 1 auto",
          minHeight: 0,
        }}
      >
        <table
          style={{
            width: "100%",
            minWidth: "700px",
            tableLayout: "fixed",
            borderCollapse: "collapse",
            textAlign: "left",
          }}
        >
          <colgroup>
            <col style={{ width: "136px" }} />
            <col style={{ width: "27%" }} />
            <col style={{ width: "26%" }} />
            <col style={{ width: "112px" }} />
            <col style={{ width: "116px" }} />
            <col style={{ width: "136px" }} />
          </colgroup>
          <thead>
            <tr>
              <th style={thStyle}>Código / PNR</th>
              <th style={thStyle}>Viajante</th>
              <th style={thStyle}>Rota &amp; Datas</th>
              <th style={thStyle}>Estado &amp; Pag.</th>
              <th style={{ ...thStyle, textAlign: "right" }}>Tarifa</th>
              <th style={thStyle}>Ocorrência</th>
            </tr>
          </thead>
          <tbody>
            {listaPedidosVisiveis.map((p, idx) => {
              const passageiro =
                p.cliente?.nome || p.titulo || "Passageiro não identificado";
              const st = estadoVisualPedido(p);
              const rotaFormatada =
                formatarRotaElegante(p.rota) || p.servico || "—";
              const datasResumo = [
                p.dataIda ? formatarDataCurta(p.dataIda) : null,
                p.dataRegresso ? formatarDataCurta(p.dataRegresso) : null,
              ]
                .filter(Boolean)
                .join(" – ");
              const temValor = Number(p.precoVenda) > 0;
              const copiado = p.pnr && pnrCopiado === p.pnr;
              const isLast = idx === listaPedidosVisiveis.length - 1;
              const isHovered = linhaHoverId === p.id;
              const cellStyle = isLast
                ? { ...tdStyle, borderBottom: "none" }
                : tdStyle;
              const urlPedido = `/pedidos?q=${encodeURIComponent(
                p.codigoInterno || p.pnr || ""
              )}`;

              return (
                <tr
                  key={p.id}
                  onMouseEnter={() => setLinhaHoverId(p.id)}
                  onMouseLeave={() =>
                    setLinhaHoverId((atual) => (atual === p.id ? null : atual))
                  }
                  style={{
                    background: isHovered
                      ? "var(--row-hover, rgba(59, 130, 246, 0.05))"
                      : st.rowBg,
                    transition: "background 100ms ease",
                  }}
                >
                  <td style={cellStyle}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "5px",
                        flexWrap: "nowrap",
                      }}
                    >
                      <Link
                        href={urlPedido}
                        title={`Abrir pedido ${p.codigoInterno} em Pedidos`}
                        style={{
                          fontFamily: "monospace",
                          fontSize: "11px",
                          color: isHovered ? "#60a5fa" : "var(--mut)",
                          textDecoration: "none",
                          whiteSpace: "nowrap",
                          fontWeight: 600,
                        }}
                      >
                        {p.codigoInterno || p.pnr || "—"}
                      </Link>
                      {p.pnr && (
                        <button
                          type="button"
                          onClick={() => copiarPnr(p.pnr)}
                          title="Clique para copiar o PNR"
                          style={{
                            fontFamily: "monospace",
                            fontSize: "10.5px",
                            fontWeight: 700,
                            padding: "2px 5px",
                            borderRadius: "4px",
                            background: copiado
                              ? "rgba(16, 185, 129, 0.2)"
                              : "var(--pri-light)",
                            color: copiado ? "#4EDEA3" : "#60a5fa",
                            border: `1px solid ${
                              copiado
                                ? "rgba(16, 185, 129, 0.4)"
                                : "rgba(59, 130, 246, 0.28)"
                            }`,
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                            lineHeight: 1.2,
                          }}
                        >
                          {copiado ? "✓ Copiado" : p.pnr}
                        </button>
                      )}
                    </div>
                  </td>

                  <td style={cellStyle}>
                    <div
                      title={passageiro}
                      style={{
                        fontSize: "12.5px",
                        fontWeight: 700,
                        color: "var(--txt-heading)",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {passageiro}
                    </div>
                    {p.numeroBilhete && (
                      <div
                        title={`Bilhete: ${p.numeroBilhete}`}
                        style={{
                          fontSize: "10.5px",
                          color: "var(--mut)",
                          fontVariantNumeric: "tabular-nums",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          marginTop: "1px",
                        }}
                      >
                        TKT {p.numeroBilhete}
                      </div>
                    )}
                  </td>

                  <td style={cellStyle}>
                    <div
                      title={`${rotaFormatada}${
                        p.companhiaAerea ? ` · ${p.companhiaAerea}` : ""
                      }`}
                      style={{
                        fontSize: "11.5px",
                        fontWeight: 700,
                        color: "var(--txt)",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {rotaFormatada}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        fontSize: "11px",
                        color: "var(--mut)",
                        fontVariantNumeric: "tabular-nums",
                        flexWrap: "wrap",
                        marginTop: "2px",
                      }}
                    >
                      <span>{datasResumo || "Sem data"}</span>
                      {p.companhiaAerea && (
                        <span
                          title={p.companhiaAerea}
                          style={{
                            fontSize: "10px",
                            fontWeight: 600,
                            padding: "0 5px",
                            borderRadius: "4px",
                            background: "var(--card)",
                            border: "1px solid var(--bd)",
                            color: "var(--mut)",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {p.companhiaAerea}
                        </span>
                      )}
                    </div>
                  </td>

                  <td style={cellStyle}>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "flex-start",
                        gap: "3px",
                      }}
                    >
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                          padding: "1px 7px",
                          borderRadius: "999px",
                          fontSize: "10.5px",
                          fontWeight: 700,
                          background: st.bg,
                          color: st.fg,
                          border: `1px solid ${st.bd}`,
                          whiteSpace: "nowrap",
                        }}
                      >
                        <span
                          style={{
                            width: "5px",
                            height: "5px",
                            borderRadius: "999px",
                            background: st.fg,
                          }}
                        />
                        {st.rotulo}
                      </span>
                      {p.statusPagamento && (
                        <span
                          title={p.statusPagamento}
                          style={{
                            fontSize: "10.5px",
                            fontWeight: 600,
                            color: corPagamento(p.statusPagamento),
                            maxWidth: "100px",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {p.statusPagamento}
                        </span>
                      )}
                    </div>
                  </td>

                  <td
                    style={{
                      ...cellStyle,
                      textAlign: "right",
                      whiteSpace: "nowrap",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {temValor ? (
                      <div>
                        <strong
                          style={{
                            fontSize: "12.5px",
                            fontWeight: 700,
                            color: "var(--txt-heading)",
                          }}
                        >
                          {formatarNumeroTabular(p.precoVenda)}
                        </strong>
                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: 700,
                            color: "var(--mut)",
                            marginLeft: "3px",
                          }}
                        >
                          AOA
                        </span>
                      </div>
                    ) : (
                      <Link
                        href={urlPedido}
                        title="Abrir pedido para preencher tarifa e faturação"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "3px",
                          fontSize: "10.5px",
                          fontWeight: 600,
                          padding: "2px 7px",
                          borderRadius: "5px",
                          border: "1px solid var(--bd)",
                          background: "var(--card)",
                          color: "var(--mut)",
                          textDecoration: "none",
                        }}
                      >
                        <span>Valorizar</span>
                        <span style={{ fontSize: "10px" }}>↗</span>
                      </Link>
                    )}
                  </td>

                  <td style={cellStyle}>
                    <select
                      aria-label={`Ocorrência ${p.codigoInterno}`}
                      disabled={atualizandoPedidoId === p.id}
                      value={p.estadoOperacional || ""}
                      onChange={(e) =>
                        alterarEstadoOperacional(p.id, e.target.value)
                      }
                      style={{
                        width: "100%",
                        height: "28px",
                        fontFamily: "inherit",
                        fontSize: "11.5px",
                        fontWeight: p.estadoOperacional ? 700 : 500,
                        padding: "0 22px 0 8px",
                        borderRadius: "6px",
                        appearance: "none",
                        WebkitAppearance: "none",
                        MozAppearance: "none",
                        backgroundImage: SELECT_ARROW_BG,
                        backgroundRepeat: "no-repeat",
                        backgroundPosition: "right 6px center",
                        backgroundColor: "var(--card)",
                        border: `1px solid ${
                          p.estadoOperacional ? st.bd : "var(--bd)"
                        }`,
                        color:
                          st.fg !== "var(--mut)" && p.estadoOperacional
                            ? st.fg
                            : "var(--txt)",
                        cursor: "pointer",
                      }}
                    >
                      {OPCOES_ESTADO_OPERACIONAL.map((op) => (
                        <option key={op.value} value={op.value}>
                          {op.label}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div
      onClick={onFechar}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 70,
        background: "rgba(8, 14, 26, 0.72)",
        backdropFilter: "blur(3px)",
        display: "flex",
        justifyContent: "flex-end",
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "960px",
          height: "100%",
          background: "var(--card)",
          color: "var(--txt)",
          borderLeft: "1px solid var(--bd)",
          boxShadow: "-20px 0 56px rgba(0, 0, 0, 0.5)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Cabeçalho Instantâneo (0ms usando empresaPreview da empresa certa) */}
        <header
          style={{
            padding: "16px 22px 14px",
            borderBottom: "1px solid var(--bd)",
            background: "var(--bg)",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                minWidth: 0,
              }}
            >
              <div
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "9px",
                  background: "var(--pri-light)",
                  border: "1px solid rgba(59, 130, 246, 0.35)",
                  color: "#60a5fa",
                  fontWeight: 800,
                  fontSize: "13px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                {obterIniciais(empresaCabecalho?.nome || "B2B")}
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "3px",
                  minWidth: 0,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <h2
                    style={{
                      margin: 0,
                      fontSize: "18px",
                      fontWeight: 800,
                      color: "var(--txt-heading)",
                      letterSpacing: "-0.2px",
                    }}
                  >
                    {empresaCabecalho?.nome || "A abrir conta corporativa..."}
                  </h2>

                  {empresaCabecalho?.nif && (
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 600,
                        fontVariantNumeric: "tabular-nums",
                        padding: "2px 7px",
                        borderRadius: "5px",
                        background: "var(--card)",
                        border: "1px solid var(--bd)",
                        color: "var(--mut)",
                      }}
                    >
                      NIF {empresaCabecalho.nif}
                    </span>
                  )}

                  {typeof qtdColaboradoresCabecalho === "number" &&
                    empresaCabecalho && (
                      <button
                        type="button"
                        onClick={() =>
                          onVerPassageiros &&
                          onVerPassageiros(empresaCabecalho.nome)
                        }
                        title={
                          onVerPassageiros
                            ? "Abrir lista de passageiros desta empresa"
                            : undefined
                        }
                        style={{
                          fontFamily: "inherit",
                          fontSize: "11px",
                          fontWeight: 700,
                          padding: "2px 9px",
                          borderRadius: "999px",
                          background: "var(--pri-light)",
                          color: "#60a5fa",
                          border: "1px solid rgba(59, 130, 246, 0.3)",
                          cursor: onVerPassageiros ? "pointer" : "default",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {qtdColaboradoresCabecalho} pax{" "}
                        {onVerPassageiros ? "↗" : ""}
                      </button>
                    )}
                </div>

                {empresaCabecalho && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      flexWrap: "wrap",
                      fontSize: "12px",
                      color: "var(--mut)",
                    }}
                  >
                    {temContactosEmpresa ? (
                      <span>
                        {[
                          empresaCabecalho.telefonePadrao,
                          empresaCabecalho.emailCorporativo,
                        ]
                          .filter(Boolean)
                          .join("  ·  ")}
                      </span>
                    ) : onEditarEmpresa ? (
                      <button
                        type="button"
                        onClick={() => onEditarEmpresa(empresaCabecalho)}
                        style={{
                          background: "none",
                          border: "none",
                          padding: 0,
                          fontFamily: "inherit",
                          fontSize: "12px",
                          color: "#60a5fa",
                          cursor: "pointer",
                          fontWeight: 600,
                        }}
                      >
                        + Configurar NIF, telefone e e-mail corporativo
                      </button>
                    ) : (
                      <span>Sem contactos corporativos configurados</span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <button
                type="button"
                className="sec"
                onClick={() => empresaId && carregarOperacoes(empresaId, true, false)}
                disabled={carregando}
                title="Sincronizar dados agora"
                style={{
                  height: "30px",
                  padding: "0 11px",
                  fontSize: "11.5px",
                  fontFamily: "inherit",
                }}
              >
                {carregando ? "A sincronizar..." : "↻ Atualizar"}
              </button>
              {empresaCabecalho && onEditarEmpresa && (
                <button
                  type="button"
                  className="sec"
                  onClick={() => onEditarEmpresa(empresaCabecalho)}
                  style={{
                    height: "30px",
                    padding: "0 12px",
                    fontSize: "11.5px",
                    fontWeight: 700,
                    fontFamily: "inherit",
                  }}
                >
                  Editar Perfil
                </button>
              )}
              <button
                type="button"
                className="sec"
                onClick={onFechar}
                aria-label="Fechar painel (Esc)"
                title="Fechar (Esc)"
                style={{
                  height: "30px",
                  width: "30px",
                  padding: 0,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "14px",
                }}
              >
                ✕
              </button>
            </div>
          </div>

          {empresaCabecalho?.notas && (
            <div
              style={{
                padding: "7px 11px",
                borderRadius: "7px",
                background: "var(--card)",
                border: "1px solid var(--bd)",
                borderLeft: "3px solid var(--primary)",
                fontSize: "11.5px",
                color: "var(--txt)",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  color: "#60a5fa",
                  whiteSpace: "nowrap",
                }}
              >
                Política B2B
              </span>
              <span
                title={empresaCabecalho.notas}
                style={{
                  color: "var(--mut)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {empresaCabecalho.notas}
              </span>
            </div>
          )}

          {dadosSeguros && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "10px",
                flexWrap: "wrap",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "6px",
                  alignItems: "center",
                }}
              >
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.6px",
                    color: "var(--mut)",
                    marginRight: "2px",
                  }}
                >
                  Radar:
                </span>

                {renderKpiChip({
                  label: "Em Curso",
                  valor: dadosSeguros.resumo.viagensAtivas,
                  corAtiva: "#4EDEA3",
                  bgSelecionado: "rgba(16, 185, 129, 0.14)",
                  selecionado: aba === "ativas" && filtroAtivas === "em_curso",
                  permiteLimpar: true,
                  onClick: () => {
                    setAba("ativas");
                    setFiltroAtivas((atual) =>
                      aba === "ativas" && atual === "em_curso"
                        ? "todas"
                        : "em_curso"
                    );
                  },
                })}

                {renderKpiChip({
                  label: "Próximas",
                  valor: dadosSeguros.resumo.viagensProximas,
                  corAtiva: "#60a5fa",
                  bgSelecionado: "rgba(59, 130, 246, 0.16)",
                  selecionado: aba === "ativas" && filtroAtivas === "proximas",
                  permiteLimpar: true,
                  onClick: () => {
                    setAba("ativas");
                    setFiltroAtivas((atual) =>
                      aba === "ativas" && atual === "proximas"
                        ? "todas"
                        : "proximas"
                    );
                  },
                })}

                {renderKpiChip({
                  label: "No-Show",
                  valor: dadosSeguros.resumo.noShows,
                  corAtiva: "#FFB95F",
                  bgSelecionado: "rgba(245, 158, 11, 0.14)",
                  selecionado:
                    aba === "ocorrencias" && filtroOcorrencia === "no_show",
                  onClick: () => {
                    setAba("ocorrencias");
                    setFiltroOcorrencia("no_show");
                  },
                })}

                {renderKpiChip({
                  label: "Cancelados",
                  valor: dadosSeguros.resumo.cancelados,
                  corAtiva: "#f87171",
                  bgSelecionado: "rgba(239, 68, 68, 0.14)",
                  selecionado:
                    aba === "ocorrencias" && filtroOcorrencia === "cancelado",
                  onClick: () => {
                    setAba("ocorrencias");
                    setFiltroOcorrencia("cancelado");
                  },
                })}

                {renderKpiChip({
                  label: "Reembolsos",
                  valor: dadosSeguros.resumo.reembolsos,
                  corAtiva: "#c084fc",
                  bgSelecionado: "rgba(168, 85, 247, 0.14)",
                  selecionado:
                    aba === "ocorrencias" && filtroOcorrencia === "reembolso",
                  onClick: () => {
                    setAba("ocorrencias");
                    setFiltroOcorrencia("reembolso");
                  },
                })}
              </div>

              <div
                style={{
                  position: "relative",
                  width: "245px",
                  maxWidth: "100%",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{
                    position: "absolute",
                    left: "9px",
                    color: "var(--mut)",
                    pointerEvents: "none",
                  }}
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  value={buscaInterna}
                  onChange={(e) => setBuscaInterna(e.target.value)}
                  placeholder="Filtrar PNR, código ou viajante..."
                  style={{
                    width: "100%",
                    height: "29px",
                    fontFamily: "inherit",
                    fontSize: "12px",
                    padding: buscaInterna ? "0 26px 0 28px" : "0 10px 0 28px",
                    borderRadius: "7px",
                    background: "var(--card)",
                    border: "1px solid var(--bd)",
                    color: "var(--txt)",
                  }}
                />
                {buscaInterna && (
                  <button
                    type="button"
                    onClick={() => setBuscaInterna("")}
                    aria-label="Limpar pesquisa"
                    style={{
                      position: "absolute",
                      right: "6px",
                      background: "none",
                      border: "none",
                      color: "var(--mut)",
                      cursor: "pointer",
                      fontSize: "11px",
                      padding: "2px 4px",
                    }}
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          )}
        </header>

        {dadosSeguros && (
          <nav
            aria-label="Serviços da empresa"
            style={{
              padding: "0 22px",
              borderBottom: "1px solid var(--bd)",
              background: "var(--card)",
              display: "flex",
              gap: "16px",
              overflowX: "auto",
              flexShrink: 0,
            }}
          >
            {[
              {
                id: "ativas",
                label: "Ativas & Próximas",
                count: totalAtivasEProximas,
              },
              {
                id: "ocorrencias",
                label: "Ocorrências",
                count: totalOcorrencias,
                alerta: totalOcorrencias > 0,
              },
              {
                id: "todas_viagens",
                label: "Histórico de Voos",
                count: dadosSeguros.viagens.todas.length,
              },
              {
                id: "hoteis",
                label: "Hotéis",
                count: dadosSeguros.resumo.hoteis,
              },
              {
                id: "seguros",
                label: "Seguros",
                count: dadosSeguros.resumo.seguros,
              },
              {
                id: "transfers",
                label: "Transfers",
                count: dadosSeguros.resumo.transfers,
              },
              {
                id: "vistos",
                label: "Vistos",
                count: dadosSeguros.resumo.vistos,
              },
            ].map((t) => {
              const ativa = aba === t.id;
              const vazia = t.count === 0 && !ativa;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setAba(t.id as AbaPainel);
                    if (t.id === "ativas") setFiltroAtivas("todas");
                    if (t.id === "ocorrencias") setFiltroOcorrencia("todas");
                  }}
                  style={{
                    background: "transparent",
                    border: "none",
                    borderBottom: ativa
                      ? "2px solid var(--primary)"
                      : "2px solid transparent",
                    padding: "10px 2px",
                    fontFamily: "inherit",
                    fontSize: "12px",
                    fontWeight: ativa ? 700 : 600,
                    whiteSpace: "nowrap",
                    cursor: "pointer",
                    color: ativa ? "var(--txt-heading)" : "var(--mut)",
                    opacity: vazia ? 0.58 : 1,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    transition: "opacity 120ms ease",
                  }}
                >
                  <span>{t.label}</span>
                  <span
                    style={{
                      fontSize: "10.5px",
                      fontWeight: 700,
                      fontVariantNumeric: "tabular-nums",
                      padding: "1px 6px",
                      borderRadius: "999px",
                      background: t.alerta
                        ? "rgba(245, 158, 11, 0.18)"
                        : ativa
                        ? "var(--pri-light)"
                        : "var(--bg)",
                      color: t.alerta
                        ? "#FFB95F"
                        : ativa
                        ? "#60a5fa"
                        : "var(--mut)",
                    }}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </nav>
        )}

        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "16px 22px",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          {erro && (
            <div
              style={{
                padding: "10px 12px",
                borderRadius: "8px",
                background: "rgba(239, 68, 68, 0.12)",
                border: "1px solid rgba(239, 68, 68, 0.35)",
                color: "#f87171",
                fontSize: "12px",
                fontWeight: 600,
              }}
            >
              {erro}
            </div>
          )}

          {!dadosSeguros && !erro && renderSkeletonTabela()}

          {dadosSeguros && aba === "ativas" && filtroAtivas !== "todas" && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
                padding: "6px 11px",
                borderRadius: "7px",
                background: "var(--bg)",
                border: "1px solid var(--bd)",
                fontSize: "11.5px",
                color: "var(--mut)",
              }}
            >
              <span>
                Filtro do Radar ativo:{" "}
                <strong
                  style={{
                    color: filtroAtivas === "em_curso" ? "#4EDEA3" : "#60a5fa",
                  }}
                >
                  {filtroAtivas === "em_curso" ? "Em Curso" : "Próximas"}
                </strong>{" "}
                ({listaPedidosVisiveis.length} de {totalAtivasEProximas})
              </span>
              <button
                type="button"
                onClick={() => setFiltroAtivas("todas")}
                style={{
                  background: "none",
                  border: "none",
                  padding: 0,
                  fontFamily: "inherit",
                  fontSize: "11.5px",
                  fontWeight: 700,
                  color: "#60a5fa",
                  cursor: "pointer",
                }}
              >
                Mostrar todas ({totalAtivasEProximas})
              </button>
            </div>
          )}

          {dadosSeguros && aba === "ocorrencias" && totalOcorrencias > 0 && (
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              {[
                { id: "todas", label: `Todas (${totalOcorrencias})` },
                {
                  id: "no_show",
                  label: `No-Show (${dadosSeguros.resumo.noShows})`,
                },
                {
                  id: "cancelado",
                  label: `Cancelados (${dadosSeguros.resumo.cancelados})`,
                },
                {
                  id: "reembolso",
                  label: `Reembolsos (${dadosSeguros.resumo.reembolsos})`,
                },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={filtroOcorrencia === f.id ? "pri" : "sec"}
                  onClick={() => setFiltroOcorrencia(f.id as any)}
                  style={{
                    height: "26px",
                    padding: "0 10px",
                    fontFamily: "inherit",
                    fontSize: "11px",
                    fontWeight: 700,
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}

          {dadosSeguros && isModoTabelaPedido && renderTabelaPedidos()}

          {dadosSeguros &&
            aba === "hoteis" &&
            (hoteisVisiveis.length === 0 ? (
              <div style={emptyBoxStyle}>
                Nenhuma reserva de hotel associada a esta conta.
              </div>
            ) : (
              <div
                style={{
                  borderRadius: "10px",
                  border: "1px solid var(--bd)",
                  background: "var(--bg)",
                  overflow: "hidden",
                }}
              >
                <table
                  style={{
                    width: "100%",
                    tableLayout: "fixed",
                    borderCollapse: "collapse",
                    textAlign: "left",
                  }}
                >
                  <thead>
                    <tr>
                      <th style={{ ...thStyle, width: "100px" }}>Código</th>
                      <th style={{ ...thStyle, width: "26%" }}>Hóspede</th>
                      <th style={thStyle}>Hotel &amp; Estadia</th>
                      <th style={{ ...thStyle, width: "130px" }}>Estado</th>
                      <th
                        style={{ ...thStyle, width: "130px", textAlign: "right" }}
                      >
                        Tarifa
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {hoteisVisiveis.map((h) => (
                      <tr key={h.id}>
                        <td
                          style={{
                            ...tdStyle,
                            fontFamily: "monospace",
                            fontSize: "11px",
                            color: "var(--mut)",
                          }}
                        >
                          {h.codigoInterno}
                        </td>
                        <td
                          title={h.nomeHospede}
                          style={{
                            ...tdStyle,
                            fontWeight: 700,
                            color: "var(--txt-heading)",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {h.nomeHospede}
                        </td>
                        <td style={tdStyle}>
                          <div
                            title={`${h.hotelNome} · ${h.cidadePais}`}
                            style={{
                              fontSize: "12px",
                              fontWeight: 600,
                              color: "var(--txt)",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {h.hotelNome} · {h.cidadePais}
                          </div>
                          <div
                            style={{
                              fontSize: "11px",
                              color: "var(--mut)",
                              fontVariantNumeric: "tabular-nums",
                            }}
                          >
                            {formatarDataCurta(h.checkIn)} –{" "}
                            {formatarDataCurta(h.checkOut)} ({h.noites}n)
                          </div>
                        </td>
                        <td style={{ ...tdStyle, fontSize: "11px" }}>
                          <div>{h.status}</div>
                          <div
                            style={{
                              color: corPagamento(h.pagamentoStatus),
                              fontWeight: 600,
                            }}
                          >
                            {h.pagamentoStatus}
                          </div>
                        </td>
                        <td
                          style={{
                            ...tdStyle,
                            textAlign: "right",
                            fontWeight: 700,
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {Number(h.precoVenda) > 0
                            ? `${formatarNumeroTabular(h.precoVenda)} AOA`
                            : "Por valorizar"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}

          {dadosSeguros &&
            aba === "seguros" &&
            (segurosVisiveis.length === 0 ? (
              <div style={emptyBoxStyle}>
                Nenhum seguro de viagem associado a esta conta.
              </div>
            ) : (
              <div
                style={{
                  borderRadius: "10px",
                  border: "1px solid var(--bd)",
                  background: "var(--bg)",
                  overflow: "hidden",
                }}
              >
                <table
                  style={{
                    width: "100%",
                    tableLayout: "fixed",
                    borderCollapse: "collapse",
                    textAlign: "left",
                  }}
                >
                  <thead>
                    <tr>
                      <th style={{ ...thStyle, width: "130px" }}>
                        Código / Apólice
                      </th>
                      <th style={{ ...thStyle, width: "26%" }}>Segurado</th>
                      <th style={thStyle}>Plano &amp; Cobertura</th>
                      <th style={{ ...thStyle, width: "130px" }}>Estado</th>
                      <th
                        style={{ ...thStyle, width: "130px", textAlign: "right" }}
                      >
                        Tarifa
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {segurosVisiveis.map((s) => (
                      <tr key={s.id}>
                        <td
                          style={{
                            ...tdStyle,
                            fontFamily: "monospace",
                            fontSize: "11px",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {s.codigoInterno}
                          {s.numeroApolice ? ` · ${s.numeroApolice}` : ""}
                        </td>
                        <td
                          title={s.nomeCliente}
                          style={{
                            ...tdStyle,
                            fontWeight: 700,
                            color: "var(--txt-heading)",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {s.nomeCliente}
                        </td>
                        <td style={tdStyle}>
                          <div
                            style={{
                              fontSize: "12px",
                              fontWeight: 600,
                              color: "var(--txt)",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {s.seguradora} — {s.plano}
                          </div>
                          <div
                            style={{
                              fontSize: "11px",
                              color: "var(--mut)",
                              fontVariantNumeric: "tabular-nums",
                            }}
                          >
                            {formatarDataCurta(s.dataInicio)} –{" "}
                            {formatarDataCurta(s.dataFim)} ({s.diasCobertura}d)
                          </div>
                        </td>
                        <td style={{ ...tdStyle, fontSize: "11px" }}>
                          <div>{s.status}</div>
                          <div
                            style={{
                              color: corPagamento(s.pagamentoStatus),
                              fontWeight: 600,
                            }}
                          >
                            {s.pagamentoStatus}
                          </div>
                        </td>
                        <td
                          style={{
                            ...tdStyle,
                            textAlign: "right",
                            fontWeight: 700,
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {Number(s.precoVenda) > 0
                            ? `${formatarNumeroTabular(s.precoVenda)} AOA`
                            : "Por valorizar"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}

          {dadosSeguros &&
            aba === "vistos" &&
            (vistosVisiveis.length === 0 ? (
              <div style={emptyBoxStyle}>
                Nenhum processo de visto associado a esta conta.
              </div>
            ) : (
              <div
                style={{
                  borderRadius: "10px",
                  border: "1px solid var(--bd)",
                  background: "var(--bg)",
                  overflow: "hidden",
                }}
              >
                <table
                  style={{
                    width: "100%",
                    tableLayout: "fixed",
                    borderCollapse: "collapse",
                    textAlign: "left",
                  }}
                >
                  <thead>
                    <tr>
                      <th style={{ ...thStyle, width: "130px" }}>Código / Ref.</th>
                      <th style={{ ...thStyle, width: "28%" }}>Requerente</th>
                      <th style={thStyle}>Destino &amp; Viagem</th>
                      <th style={{ ...thStyle, width: "130px" }}>Estado</th>
                      <th
                        style={{ ...thStyle, width: "130px", textAlign: "right" }}
                      >
                        Tarifa
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {vistosVisiveis.map((v) => (
                      <tr key={v.id}>
                        <td
                          style={{
                            ...tdStyle,
                            fontFamily: "monospace",
                            fontSize: "11px",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {v.codigoInterno}
                          {v.referencia ? ` · ${v.referencia}` : ""}
                        </td>
                        <td
                          title={v.nomeCliente}
                          style={{
                            ...tdStyle,
                            fontWeight: 700,
                            color: "var(--txt-heading)",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {v.nomeCliente}
                        </td>
                        <td style={tdStyle}>
                          <div
                            style={{
                              fontSize: "12px",
                              fontWeight: 600,
                              color: "var(--txt)",
                            }}
                          >
                            Visto {v.tipoVisto} — {v.paisDestino}
                          </div>
                          <div
                            style={{
                              fontSize: "11px",
                              color: "var(--mut)",
                              fontVariantNumeric: "tabular-nums",
                            }}
                          >
                            Viagem: {formatarDataCurta(v.dataViagem)}
                          </div>
                        </td>
                        <td style={{ ...tdStyle, fontSize: "11px" }}>
                          <div>{v.status}</div>
                          <div
                            style={{
                              color: corPagamento(v.pagamentoStatus),
                              fontWeight: 600,
                            }}
                          >
                            {v.pagamentoStatus}
                          </div>
                        </td>
                        <td
                          style={{
                            ...tdStyle,
                            textAlign: "right",
                            fontWeight: 700,
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {Number(v.precoVenda) > 0
                            ? `${formatarNumeroTabular(v.precoVenda)} AOA`
                            : "Por valorizar"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}

          {dadosSeguros && alertasPassaporte.total > 0 && (
            <div
              style={{
                flexShrink: 0,
                marginTop: "2px",
                padding: "10px 14px",
                borderRadius: "9px",
                background: "rgba(245, 158, 11, 0.07)",
                border: "1px solid rgba(245, 158, 11, 0.26)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
                flexWrap: "wrap",
                fontSize: "12px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ color: "#FFB95F", fontWeight: 800 }}>⚠</span>
                <span style={{ color: "var(--txt)" }}>
                  <strong style={{ color: "#FFB95F" }}>
                    {alertasPassaporte.total}{" "}
                    {alertasPassaporte.total === 1 ? "passaporte" : "passaportes"} em risco
                  </strong>{" "}
                  nesta empresa
                  <span style={{ color: "var(--mut)" }}>
                    {" "}
                    ({alertasPassaporte.expirados}{" "}
                    {alertasPassaporte.expirados === 1 ? "expirado" : "expirados"} ·{" "}
                    {alertasPassaporte.aExpirar} a expirar em &lt; 6 meses)
                  </span>
                </span>
              </div>
              {onVerPassageiros && (
                <button
                  type="button"
                  onClick={() => onVerPassageiros(dadosSeguros.empresa.nome)}
                  style={{
                    background: "none",
                    border: "none",
                    padding: 0,
                    fontFamily: "inherit",
                    fontSize: "11.5px",
                    fontWeight: 700,
                    color: "#FFB95F",
                    cursor: "pointer",
                  }}
                >
                  Rever documentos →
                </button>
              )}
            </div>
          )}
        </div>

        {dadosSeguros && (
          <footer
            style={{
              padding: "11px 22px",
              borderTop: "1px solid var(--bd)",
              background: "var(--bg)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
              fontSize: "12px",
              color: "var(--mut)",
              flexShrink: 0,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                flexWrap: "wrap",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              <span>
                A mostrar{" "}
                <strong style={{ color: "var(--txt)" }}>
                  {totalVisivelCount}
                </strong>{" "}
                registo(s)
              </span>
              <span>·</span>
              <span>
                Volume valorizado:{" "}
                <strong
                  style={{
                    color: "var(--txt-heading)",
                    fontSize: "12.5px",
                    fontWeight: 800,
                  }}
                >
                  {formatarNumeroTabular(somaVisivelTarifa)} AOA
                </strong>
              </span>
              {qtdSemTarifa > 0 && (
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 600,
                    padding: "1px 7px",
                    borderRadius: "999px",
                    background: "rgba(245, 158, 11, 0.12)",
                    color: "#FFB95F",
                    border: "1px solid rgba(245, 158, 11, 0.3)",
                  }}
                >
                  {qtdSemTarifa} por valorizar
                </span>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              {onVerPassageiros && (
                <button
                  type="button"
                  className="sec"
                  onClick={() => onVerPassageiros(dadosSeguros.empresa.nome)}
                  style={{
                    height: "29px",
                    padding: "0 12px",
                    fontFamily: "inherit",
                    fontSize: "11.5px",
                    fontWeight: 700,
                  }}
                >
                  Ver {dadosSeguros.resumo.totalColaboradores} Passageiros →
                </button>
              )}
            </div>
          </footer>
        )}
      </aside>
    </div>
  );
}

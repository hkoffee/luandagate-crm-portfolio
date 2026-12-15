"use client";
import { getQueryClient } from "@/lib/query-client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import BlocoSabrePassageiro from "@/components/clientes/BlocoSabrePassageiro";
import Ficheiros from "@/components/Ficheiros";
import { useToast } from "@/components/ToastProvider";
import { diaFormatado, kzFormatado } from "@/lib/clientes-helpers";

export interface AlvoPerfil360 {
  clienteId?: string | null;
  nome?: string | null;
  passaporte?: string | null;
  contacto?: string | null;
  email?: string | null;
}


const CACHE_360_TTL_MS = 60_000;
const timersPrefetch360 = new Map<string, ReturnType<typeof setTimeout>>();

function chaveAlvo360(alvo: AlvoPerfil360, overrideId?: string): string {
  const id = (overrideId || alvo.clienteId || "").trim();
  if (id) return `id:${id}`;
  return `q:${(alvo.nome || "").trim().toLowerCase()}|${(alvo.passaporte || "").trim().toUpperCase()}`;
}

function lerCache360Memoria(chave: string): { dados: any; ts: number } | null {
  const qc = getQueryClient();
  const qKey = ["perfil360", chave] as const;
  const dados = qc.getQueryData<any>(qKey);
  const st = qc.getQueryState(qKey);
  if (!dados) return null;
  return { dados, ts: st?.dataUpdatedAt ?? 0 };
}

async function buscarHistorico360(alvo: AlvoPerfil360, overrideId?: string, forcar = false): Promise<any> {
  const chave = chaveAlvo360(alvo, overrideId);
  const qc = getQueryClient();
  const qKey = ["perfil360", chave] as const;

  if (forcar) {
    await qc.invalidateQueries({ queryKey: qKey });
  }

  return qc
    .fetchQuery({
      queryKey: qKey,
      staleTime: forcar ? 0 : CACHE_360_TTL_MS,
      queryFn: async () => {
        const qs = new URLSearchParams();
        const idFinal = overrideId || alvo.clienteId || "";
        if (idFinal) qs.set("clienteId", idFinal);
        if (alvo.nome) qs.set("nome", alvo.nome);
        if (alvo.passaporte) qs.set("passaporte", alvo.passaporte);

        const r = await fetch(`/api/clientes/historico-360?${qs.toString()}`, {
          credentials: "same-origin",
        });
        const d = await r.json();
        if (!r.ok) throw new Error("falha_360");
        if (d?.cliente?.id) {
          qc.setQueryData(["perfil360", `id:${d.cliente.id}`], d);
        }
        return d;
      },
    })
    .catch(() => null);
}

export function prefetchPerfil360(alvo: AlvoPerfil360) {
  if (!alvo.clienteId && !alvo.nome && !alvo.passaporte) return;
  const chave = chaveAlvo360(alvo);
  const cached = lerCache360Memoria(chave);
  if (cached && Date.now() - cached.ts < CACHE_360_TTL_MS) return;
  if (timersPrefetch360.has(chave)) return;

  const t = setTimeout(() => {
    timersPrefetch360.delete(chave);
    void buscarHistorico360(alvo);
  }, 90);
  timersPrefetch360.set(chave, t);
}

export function cancelarPrefetchPerfil360(alvo: AlvoPerfil360) {
  const chave = chaveAlvo360(alvo);
  const t = timersPrefetch360.get(chave);
  if (t) {
    clearTimeout(t);
    timersPrefetch360.delete(chave);
  }
}

export function invalidarCachePerfil360(clienteId?: string) {
  const qc = getQueryClient();
  if (clienteId) {
    qc.removeQueries({ queryKey: ["perfil360", `id:${clienteId}`] });
  } else {
    qc.removeQueries({ queryKey: ["perfil360"] });
  }
}

type SecaoPrincipal = "historico" | "gds" | "documentos";
type FiltroHistorico = "todos" | "pedidos" | "vistos" | "hoteis" | "seguros";

const Icon = {
  Close: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Building: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="16" height="20" x="4" y="2" rx="2" ry="2" />
      <path d="M9 22v-4h6v4" />
      <path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01" />
    </svg>
  ),
  Phone: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  ),
  Mail: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  ),
  Plane: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l6 5.5-3.5 3.5-3.5-1L1 17l4 4 1-1 1-3.5 3.5-3.5 5.5 6l1.2-.7c.4-.2.7-.6.6-1.1Z" />
    </svg>
  ),
  Stamp: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <circle cx="12" cy="10" r="3" />
      <path d="M7 21v-2a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2" />
    </svg>
  ),
  Hotel: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8" />
      <path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4" />
      <path d="M12 4v6" />
      <path d="M2 18h20" />
    </svg>
  ),
  Shield: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
  Terminal: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="4 17 10 11 4 5" />
      <line x1="12" x2="20" y1="19" y2="19" />
    </svg>
  ),
  Paperclip: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
    </svg>
  ),
  Layers: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
    </svg>
  ),
  Edit: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
    </svg>
  ),
  Plus: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  ArrowUpRight: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 7h10v10" />
      <path d="M7 17 17 7" />
    </svg>
  ),
  Star: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="#eab308" stroke="#eab308" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  ),
  IdCard: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="14" x="2" y="5" rx="2" />
      <line x1="2" x2="22" y1="10" y2="10" />
    </svg>
  ),
};

function iniciaisDe(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "PA";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

function estadoValidadeDoc(dataIso?: string | null): { texto: string; cor: string } | null {
  if (!dataIso) return null;
  const d = new Date(`${String(dataIso).slice(0, 10)}T12:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const diffDias = Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDias < 0) return { texto: `Expirado (${diaFormatado(dataIso)})`, cor: "#f87171" };
  if (diffDias <= 180) return { texto: `Vence ${diaFormatado(dataIso)}`, cor: "#f59e0b" };
  return { texto: `Val. ${diaFormatado(dataIso)}`, cor: "var(--mut)" };
}

export default function GavetaPerfil360({
  alvo,
  onFechar,
  onEditarClienteLocal,
}: {
  alvo: AlvoPerfil360 | null;
  onFechar: () => void;
  onEditarClienteLocal?: (clienteId: string) => void;
}) {
  const router = useRouter();
  const { mostrarToast } = useToast();
  const [dados, setDados] = useState<any | null>(null);
  const [aCarregar, setACarregar] = useState(false);
  const [aCriarFicha, setACriarFicha] = useState(false);
  const [secao, setSecao] = useState<SecaoPrincipal>("historico");
  const [filtro, setFiltro] = useState<FiltroHistorico>("todos");

  const carregar = useCallback(
    async (overrideId?: string, forcar = false) => {
      if (!alvo) return;
      const chave = chaveAlvo360(alvo, overrideId);
      const cached = lerCache360Memoria(chave);

      if (!forcar && cached) {
        setDados(cached.dados);
        setACarregar(false);
        // SWR: revalida silenciosamente em segundo plano se tiver mais de 25s
        if (Date.now() - cached.ts > 25_000) {
          buscarHistorico360(alvo, overrideId, true).then((novo) => {
            if (novo) setDados(novo);
          });
        }
        return;
      }

      setACarregar(true);
      try {
        const d = await buscarHistorico360(alvo, overrideId, forcar);
        setDados(d);
      } finally {
        setACarregar(false);
      }
    },
    [alvo]
  );

  useEffect(() => {
    if (!alvo) {
      setDados(null);
      setSecao("historico");
      setFiltro("todos");
      return;
    }
    carregar();
  }, [alvo, carregar]);

  useEffect(() => {
    if (!alvo) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [alvo, onFechar]);

  const perfil = dados?.cliente || null;
  const pedidos: any[] = dados?.pedidos || [];
  const vistos: any[] = dados?.vistos || [];
  const hoteis: any[] = dados?.hoteis || [];
  const seguros: any[] = dados?.seguros || [];

  const totais = useMemo(() => {
    const lista = [
      ...pedidos.map((x) => ({ v: Number(x.precoVenda || 0), st: x.statusPagamento })),
      ...vistos.map((x) => ({ v: Number(x.precoVenda || 0), st: x.pagamentoStatus })),
      ...hoteis.map((x) => ({ v: Number(x.precoVenda || 0), st: x.pagamentoStatus })),
      ...seguros.map((x) => ({ v: Number(x.precoVenda || 0), st: x.pagamentoStatus })),
    ];
    const faturado = lista.reduce((acc, cur) => acc + cur.v, 0);
    const pendentes = lista.filter((x) => {
      const s = String(x.st || "").toLowerCase();
      return !s.includes("pago") || s.includes("não") || s.includes("parcial");
    }).length;
    return {
      totalRegistos: pedidos.length + vistos.length + hoteis.length + seguros.length,
      faturado,
      pendentes,
    };
  }, [pedidos, vistos, hoteis, seguros]);

  if (!alvo) return null;

  const nomeTitulo = perfil?.nome || alvo.nome || "Passageiro";
  const telefoneExibido = perfil?.telefone || alvo.contacto || "";
  const emailExibido = perfil?.email || alvo.email || "";

  const numPassaporte = perfil?.numeroPassaporte || (!perfil?.numeroBi && alvo.passaporte && !/^\d{7,9}[A-Z]{2}\d{3}$/i.test(alvo.passaporte) ? alvo.passaporte : "");
  const numBi = perfil?.numeroBi || (!perfil?.numeroPassaporte && alvo.passaporte && /^\d{7,9}[A-Z]{2}\d{3}$/i.test(alvo.passaporte) ? alvo.passaporte : "");
  const valPass = estadoValidadeDoc(perfil?.validadePassaporte);
  const valBi = estadoValidadeDoc(perfil?.validadeBi);

  function copiarValor(valor: string, label: string) {
    if (!valor) return;
    navigator.clipboard?.writeText(valor).catch(() => {});
    mostrarToast(`${label} copiado.`, "sucesso");
  }

  function irPara(rotaDestino: string) {
    onFechar();
    router.push(rotaDestino);
  }

  function abrirNovoServico(modulo: "pedidos" | "vistos" | "hoteis" | "seguros") {
    const qs = new URLSearchParams({ novo: "1" });
    if (modulo === "pedidos" && perfil?.id) qs.set("clienteId", perfil.id);
    if (nomeTitulo && nomeTitulo !== "Passageiro") qs.set("nome", nomeTitulo);
    const doc = numPassaporte || numBi || "";
    if (doc && modulo !== "hoteis" && modulo !== "pedidos") qs.set("passaporte", doc);
    if (telefoneExibido) qs.set("contacto", telefoneExibido);
    if (modulo === "pedidos" && emailExibido) qs.set("email", emailExibido);
    irPara(`/${modulo}?${qs.toString()}`);
  }

  async function criarFichaRapida() {
    setACriarFicha(true);
    try {
      const r = await fetch("/api/clientes/historico-360", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: nomeTitulo,
          passaporte: alvo?.passaporte || "",
          contacto: telefoneExibido,
          email: emailExibido,
        }),
      });
      const d = await r.json();
      if (r.ok && d.id) {
        mostrarToast("Ficha de cliente criada com sucesso.", "sucesso");
        invalidarCachePerfil360(d.id);
        await carregar(d.id, true);
      } else {
        mostrarToast(d.erro || "Não foi possível criar a ficha.", "erro");
      }
    } catch {
      mostrarToast("Erro de ligação ao criar ficha.", "erro");
    } finally {
      setACriarFicha(false);
    }
  }

  async function sincronizarIaDireto(extraido: any, nomeFicheiro: string) {
    if (!perfil?.id) return;
    try {
      const r = await fetch("/api/clientes/historico-360", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: perfil.id, ...extraido }),
      });
      if (r.ok) {
        mostrarToast(`Perfil atualizado pela IA (${nomeFicheiro}).`, "sucesso");
        invalidarCachePerfil360(perfil.id);
        await carregar(perfil.id, true);
      } else {
        mostrarToast("Falha ao gravar dados sincronizados.", "erro");
      }
    } catch {
      mostrarToast("Erro de ligação ao gravar dados da IA.", "erro");
    }
  }

  function badgePagamento(statusRaw?: string) {
    const s = String(statusRaw || "Não Pago");
    const lower = s.toLowerCase();
    const isPago = lower.includes("pago") && !lower.includes("não");
    const isParcial = lower.includes("parcial");
    const cls = isPago ? "status-pago" : isParcial ? "status-parcial" : "status-pendente";
    return (
      <span className={`badge-status ${cls}`} style={{ fontSize: "10.5px", padding: "2px 8px" }}>
        <span className="status-dot" />
        <span>{s}</span>
      </span>
    );
  }

  const filtrosHistorico: { id: FiltroHistorico; label: string; count: number }[] = [
    { id: "todos", label: "Todos", count: totais.totalRegistos },
    { id: "pedidos", label: "Bilhetes", count: pedidos.length },
    { id: "vistos", label: "Vistos", count: vistos.length },
    { id: "hoteis", label: "Hotéis", count: hoteis.length },
    { id: "seguros", label: "Seguros", count: seguros.length },
  ];

  const temItensFiltrados =
    (filtro === "todos" && totais.totalRegistos > 0) ||
    (filtro === "pedidos" && pedidos.length > 0) ||
    (filtro === "vistos" && vistos.length > 0) ||
    (filtro === "hoteis" && hoteis.length > 0) ||
    (filtro === "seguros" && seguros.length > 0);

  const conteudo = (
    <div
      className="lg-drawer-overlay"
      onClick={onFechar}
      style={{ zIndex: 2500 }}
    >
      <aside
        className="lg-drawer-panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "660px",
          height: "100vh",
          background: "var(--surface, var(--card))",
          borderLeft: "1px solid var(--bd)",
          boxShadow: "-20px 0 60px rgba(0, 0, 0, 0.45)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* 1. CABEÇALHO DO PERFIL */}
        <div
          style={{
            padding: "20px 24px 16px",
            borderBottom: "1px solid var(--bd)",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
            background: "var(--surface, var(--card))",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "14px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "14px", minWidth: 0 }}>
              {/* Avatar com iniciais */}
              <div
                style={{
                  width: "46px",
                  height: "46px",
                  borderRadius: "12px",
                  background: "linear-gradient(135deg, rgba(59, 130, 246, 0.22), rgba(37, 99, 235, 0.08))",
                  border: "1px solid rgba(59, 130, 246, 0.35)",
                  color: "var(--primary)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "15px",
                  fontWeight: 800,
                  letterSpacing: "0.03em",
                  flexShrink: 0,
                }}
              >
                {iniciaisDe(nomeTitulo)}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "4px", minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <h2
                    style={{
                      margin: 0,
                      fontSize: "18px",
                      fontWeight: 800,
                      color: "var(--txt-heading)",
                      letterSpacing: "-0.015em",
                      lineHeight: 1.2,
                    }}
                  >
                    {nomeTitulo}
                  </h2>
                  {perfil?.favorito && (
                    <span title="Cliente Favorito / VIP" style={{ display: "inline-flex" }}>
                      <Icon.Star />
                    </span>
                  )}
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  {perfil?.empresaNome ? (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: "6px",
                        background: "var(--primary-tint-bg)",
                        border: "1px solid var(--primary-tint-bd)",
                        color: "var(--primary)",
                      }}
                    >
                      <Icon.Building />
                      <span>{perfil.empresaNome}</span>
                    </span>
                  ) : (
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 600,
                        padding: "2px 8px",
                        borderRadius: "6px",
                        background: "var(--input-bg)",
                        border: "1px solid var(--bd)",
                        color: "var(--mut)",
                      }}
                    >
                      {perfil?.tipo || "Passageiro"}
                    </span>
                  )}

                  {perfil?.nacionalidade && (
                    <span
                      style={{
                        fontSize: "10.5px",
                        fontWeight: 700,
                        padding: "2px 7px",
                        borderRadius: "6px",
                        background: "var(--input-bg)",
                        border: "1px solid var(--bd)",
                        color: "var(--txt)",
                        fontFamily: "var(--font-mono, monospace)",
                      }}
                    >
                      {perfil.nacionalidade}
                    </span>
                  )}

                  {perfil?.dataNascimento && (
                    <span style={{ fontSize: "11.5px", color: "var(--mut)" }}>
                      Nasc. {diaFormatado(perfil.dataNascimento)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
              {perfil?.id ? (
                <button
                  type="button"
                  className="sec"
                  onClick={() => {
                    if (onEditarClienteLocal) {
                      onEditarClienteLocal(perfil.id);
                    } else {
                      irPara(`/clientes?q=${encodeURIComponent(perfil.nome)}`);
                    }
                  }}
                  style={{
                    height: "32px",
                    padding: "0 11px",
                    fontSize: "12px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Icon.Edit />
                  <span>{onEditarClienteLocal ? "Editar" : "Ficha"}</span>
                </button>
              ) : !aCarregar ? (
                <button
                  type="button"
                  className="pri"
                  disabled={aCriarFicha}
                  onClick={criarFichaRapida}
                  style={{
                    height: "32px",
                    padding: "0 12px",
                    fontSize: "12px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                  }}
                >
                  <Icon.Plus />
                  <span>{aCriarFicha ? "A criar..." : "Criar Ficha"}</span>
                </button>
              ) : null}

              <button
                type="button"
                className="lg-icon-btn"
                onClick={onFechar}
                aria-label="Fechar"
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "8px",
                  border: "1px solid var(--bd)",
                  background: "var(--input-bg)",
                  color: "var(--mut)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <Icon.Close />
              </button>
            </div>
          </div>

          {/* Grelha limpa: Identificação + Contactos + Resumo */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
              gap: "10px",
            }}
          >
            {/* Card Documentos */}
            <div
              style={{
                padding: "10px 12px",
                borderRadius: "10px",
                background: "var(--input-bg)",
                border: "1px solid var(--bd)",
                display: "flex",
                flexDirection: "column",
                gap: "5px",
              }}
            >
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "var(--mut)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                }}
              >
                <Icon.IdCard />
                <span>Documentos</span>
              </span>

              {numPassaporte ? (
                <button type="button" className="lg-copy-btn" onClick={() => copiarValor(numPassaporte, "Passaporte")}
                  title="Clique para copiar passaporte"
                  style={{
                    background: "transparent",
                    border: "none",
                    padding: 0,
                    textAlign: "left",
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    gap: "1px",
                  }}
                >
                  <span style={{ fontSize: "12.5px", fontWeight: 700, fontFamily: "var(--font-mono, monospace)", color: "var(--txt-heading)" }}>
                    P · {numPassaporte}
                  </span>
                  {valPass && <span style={{ fontSize: "10.5px", color: valPass.cor }}>{valPass.texto}</span>}
                </button>
              ) : null}

              {numBi ? (
                <button type="button" className="lg-copy-btn" onClick={() => copiarValor(numBi, "Nº do BI")}
                  title="Clique para copiar BI"
                  style={{
                    background: "transparent",
                    border: "none",
                    padding: 0,
                    textAlign: "left",
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    gap: "1px",
                  }}
                >
                  <span style={{ fontSize: "12.5px", fontWeight: 700, fontFamily: "var(--font-mono, monospace)", color: "var(--txt-heading)" }}>
                    BI · {numBi}
                  </span>
                  {valBi && <span style={{ fontSize: "10.5px", color: valBi.cor }}>{valBi.texto}</span>}
                </button>
              ) : null}

              {!numPassaporte && !numBi && (
                <span style={{ fontSize: "12px", color: "var(--mut)" }}>Sem documento registado</span>
              )}
            </div>

            {/* Card Contactos */}
            <div
              style={{
                padding: "10px 12px",
                borderRadius: "10px",
                background: "var(--input-bg)",
                border: "1px solid var(--bd)",
                display: "flex",
                flexDirection: "column",
                gap: "5px",
                minWidth: 0,
              }}
            >
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "var(--mut)",
                }}
              >
                Contactos
              </span>
              {telefoneExibido ? (
                <button type="button" className="lg-copy-btn" onClick={() => copiarValor(telefoneExibido, "Telefone")}
                  title="Clique para copiar telefone"
                  style={{
                    background: "transparent",
                    border: "none",
                    padding: 0,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "12.5px",
                    fontWeight: 600,
                    color: "var(--txt-heading)",
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <span style={{ color: "var(--mut)", display: "flex" }}><Icon.Phone /></span>
                  <span>{telefoneExibido}</span>
                </button>
              ) : null}
              {emailExibido ? (
                <button type="button" className="lg-copy-btn" onClick={() => copiarValor(emailExibido, "E-mail")}
                  title="Clique para copiar e-mail"
                  style={{
                    background: "transparent",
                    border: "none",
                    padding: 0,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "12px",
                    color: "var(--txt)",
                    cursor: "pointer",
                    textAlign: "left",
                    overflow: "hidden",
                    maxWidth: "100%",
                  }}
                >
                  <span style={{ color: "var(--mut)", display: "flex", flexShrink: 0 }}><Icon.Mail /></span>
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{emailExibido}</span>
                </button>
              ) : null}
              {!telefoneExibido && !emailExibido && (
                <span style={{ fontSize: "12px", color: "var(--mut)" }}>Sem contacto</span>
              )}
            </div>

            {/* Card Resumo Financeiro */}
            <div
              style={{
                padding: "10px 12px",
                borderRadius: "10px",
                background: "var(--input-bg)",
                border: "1px solid var(--bd)",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
              }}
            >
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "var(--mut)",
                }}
              >
                Atividade 360º
              </span>
              <span style={{ fontSize: "14px", fontWeight: 800, color: "var(--txt-heading)", fontVariantNumeric: "tabular-nums" }}>
                {totais.faturado > 0 ? kzFormatado(totais.faturado) : `${totais.totalRegistos} registo${totais.totalRegistos === 1 ? "" : "s"}`}
              </span>
              <span style={{ fontSize: "11px", color: totais.pendentes > 0 ? "var(--status-pendente-txt)" : "var(--mut)", fontWeight: totais.pendentes > 0 ? 700 : 500 }}>
                {totais.totalRegistos} serviço{totais.totalRegistos === 1 ? "" : "s"}
                {totais.pendentes > 0 ? ` · ${totais.pendentes} por liquidar` : " · tudo regular"}
              </span>
            </div>
          </div>
        </div>

        {/* 2. BARRA DE NAVEGAÇÃO PRINCIPAL (HISTÓRICO · GDS · DOCUMENTOS) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
            padding: "0 24px",
            borderBottom: "1px solid var(--bd)",
            background: "var(--surface, var(--card))",
          }}
        >
          {[
            { id: "historico" as SecaoPrincipal, label: "Histórico", count: totais.totalRegistos, icon: <Icon.Layers />, disabled: false },
            { id: "gds" as SecaoPrincipal, label: "Terminal GDS", count: null, icon: <Icon.Terminal />, disabled: !perfil },
            { id: "documentos" as SecaoPrincipal, label: "Documentos", count: perfil?.anexosCount ?? 0, icon: <Icon.Paperclip />, disabled: !perfil?.id },
          ].map((tab) => {
            const ativo = secao === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                className="lg-tab-btn"
                disabled={tab.disabled}
                onClick={() => setSecao(tab.id)}
                style={{
                  height: "42px",
                  padding: "0 14px",
                  background: "transparent",
                  border: "none",
                  borderBottom: ativo ? "2px solid var(--primary)" : "2px solid transparent",
                  marginBottom: "-1px",
                  color: tab.disabled ? "var(--mut-light, var(--mut))" : ativo ? "var(--primary)" : "var(--mut)",
                  opacity: tab.disabled ? 0.45 : 1,
                  fontSize: "12.5px",
                  fontWeight: ativo ? 700 : 600,
                  cursor: tab.disabled ? "not-allowed" : "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "7px",
                  transition: "color 0.15s ease",
                }}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.count !== null && (
                  <span
                    style={{
                      fontSize: "10.5px",
                      fontWeight: 700,
                      padding: "1px 6px",
                      borderRadius: "999px",
                      background: ativo ? "var(--primary-tint-bg)" : "var(--input-bg)",
                      color: ativo ? "var(--primary)" : "var(--mut)",
                    }}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* 3. CORPO COM SCROLL */}
        <div
          key={secao}
          className="lg-tab-panel"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            padding: "18px 24px",
            display: "flex",
            flexDirection: "column",
            gap: "14px",
          }}
        >
          {/* SECÇÃO A: HISTÓRICO */}
          {secao === "historico" && (
            <>
              {/* Filtros de categoria */}
              <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                {filtrosHistorico.map((f) => {
                  const ativo = filtro === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      className="lg-pill-btn"
                      onClick={() => setFiltro(f.id)}
                      style={{
                        height: "28px",
                        padding: "0 11px",
                        borderRadius: "999px",
                        fontSize: "11.5px",
                        fontWeight: ativo ? 700 : 600,
                        cursor: "pointer",
                        border: `1px solid ${ativo ? "var(--pri)" : "var(--bd)"}`,
                        background: ativo ? "var(--pri)" : "var(--input-bg)",
                        color: ativo ? "#ffffff" : "var(--txt)",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <span>{f.label}</span>
                      <span
                        style={{
                          fontSize: "10.5px",
                          opacity: ativo ? 0.9 : 0.65,
                        }}
                      >
                        {f.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {aCarregar ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="skeleton"
                      style={{ height: "74px", width: "100%", borderRadius: "12px" }}
                    />
                  ))}
                </div>
              ) : !temItensFiltrados ? (
                <div
                  style={{
                    padding: "40px 20px",
                    textAlign: "center",
                    borderRadius: "12px",
                    background: "var(--input-bg)",
                    border: "1px dashed var(--bd)",
                    color: "var(--mut)",
                    fontSize: "13px",
                  }}
                >
                  Nenhum serviço registado nesta categoria para este passageiro.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {/* BILHETES */}
                  {(filtro === "todos" || filtro === "pedidos") &&
                    pedidos.map((p) => {
                      const ref = p.pnr || p.codigoInterno || "S/Ref";
                      return (
                        <div
                          key={`ped-${p.id}`} className="lg-drawer-card" onClick={() => irPara(`/pedidos?q=${encodeURIComponent(p.pnr || p.codigoInterno || "")}`)}
                          style={{
                            cursor: "pointer",
                            padding: "13px 14px",
                            background: "var(--card)",
                            border: "1px solid var(--bd)",
                            borderRadius: "12px",
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                            transition: "border-color 0.15s ease",
                          }}
                        >
                          <div
                            style={{
                              width: "36px",
                              height: "36px",
                              borderRadius: "10px",
                              background: "rgba(59, 130, 246, 0.12)",
                              color: "#60a5fa",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              flexShrink: 0,
                            }}
                          >
                            <Icon.Plane />
                          </div>

                          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "3px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "7px", flexWrap: "wrap" }}>
                              <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--txt-heading)" }}>
                                {p.rota || p.servico || "Bilhete Aéreo"}
                              </span>
                              {p.companhiaAerea && (
                                <span style={{ fontSize: "11.5px", color: "var(--mut)" }}>· {p.companhiaAerea}</span>
                              )}
                              <span
                                style={{
                                  fontFamily: "var(--font-mono, monospace)",
                                  fontSize: "10.5px",
                                  fontWeight: 700,
                                  padding: "1px 6px",
                                  borderRadius: "5px",
                                  background: "var(--input-bg)",
                                  border: "1px solid var(--bd)",
                                  color: "var(--primary)",
                                }}
                              >
                                {ref}
                              </span>
                            </div>

                            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", fontSize: "11.5px", color: "var(--mut)" }}>
                              <span>
                                Ida <strong style={{ color: "var(--txt)" }}>{diaFormatado(p.dataIda)}</strong>
                                {p.dataRegresso ? (
                                  <>
                                    {" "}→ Volta <strong style={{ color: "var(--txt)" }}>{diaFormatado(p.dataRegresso)}</strong>
                                  </>
                                ) : null}
                              </span>
                              {p.numeroBilhete && (
                                <span style={{ fontFamily: "var(--font-mono, monospace)", fontSize: "11px" }}>
                                  TK {p.numeroBilhete}
                                </span>
                              )}
                            </div>
                          </div>

                          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "5px", flexShrink: 0 }}>
                            {p.precoVenda > 0 && (
                              <span style={{ fontSize: "12.5px", fontWeight: 700, color: "var(--txt-heading)", fontVariantNumeric: "tabular-nums" }}>
                                {kzFormatado(p.precoVenda)}
                              </span>
                            )}
                            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                              {badgePagamento(p.statusPagamento)}
                              <span className="lg-card-arrow" style={{ color: "var(--mut)", display: "flex" }}><Icon.ArrowUpRight /></span>
                            </div>
                          </div>
                        </div>
                      );
                    })}

                  {/* VISTOS */}
                  {(filtro === "todos" || filtro === "vistos") &&
                    vistos.map((v) => (
                      <div
                        key={`vis-${v.id}`} className="lg-drawer-card" onClick={() => irPara(`/vistos?q=${encodeURIComponent(v.referencia || v.codigoInterno || nomeTitulo)}`)}
                        style={{
                          cursor: "pointer",
                          padding: "13px 14px",
                          background: "var(--card)",
                          border: "1px solid var(--bd)",
                          borderRadius: "12px",
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                        }}
                      >
                        <div
                          style={{
                            width: "36px",
                            height: "36px",
                            borderRadius: "10px",
                            background: "rgba(167, 139, 250, 0.14)",
                            color: "#a78bfa",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          <Icon.Stamp />
                        </div>

                        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "3px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "7px", flexWrap: "wrap" }}>
                            <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--txt-heading)" }}>
                              Visto {v.paisDestino} · {v.tipoVisto}
                            </span>
                            <span
                              style={{
                                fontFamily: "var(--font-mono, monospace)",
                                fontSize: "10.5px",
                                fontWeight: 700,
                                padding: "1px 6px",
                                borderRadius: "5px",
                                background: "var(--input-bg)",
                                border: "1px solid var(--bd)",
                                color: "#a78bfa",
                              }}
                            >
                              {v.codigoInterno}
                            </span>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", fontSize: "11.5px", color: "var(--mut)" }}>
                            <span>Estado: <strong style={{ color: "var(--txt)" }}>{v.status}</strong></span>
                            {v.dataViagem && <span>Viagem: {diaFormatado(v.dataViagem)}</span>}
                            {v.referencia && <span style={{ fontFamily: "var(--font-mono, monospace)" }}>{v.referencia}</span>}
                          </div>
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "5px", flexShrink: 0 }}>
                          {v.precoVenda > 0 && (
                            <span style={{ fontSize: "12.5px", fontWeight: 700, color: "var(--txt-heading)", fontVariantNumeric: "tabular-nums" }}>
                              {kzFormatado(v.precoVenda)}
                            </span>
                          )}
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            {badgePagamento(v.pagamentoStatus)}
                            <span className="lg-card-arrow" style={{ color: "var(--mut)", display: "flex" }}><Icon.ArrowUpRight /></span>
                          </div>
                        </div>
                      </div>
                    ))}

                  {/* HOTÉIS */}
                  {(filtro === "todos" || filtro === "hoteis") &&
                    hoteis.map((h) => (
                      <div
                        key={`htl-${h.id}`} className="lg-drawer-card" onClick={() => irPara(`/hoteis?q=${encodeURIComponent(h.localizador || h.codigoInterno || nomeTitulo)}`)}
                        style={{
                          cursor: "pointer",
                          padding: "13px 14px",
                          background: "var(--card)",
                          border: "1px solid var(--bd)",
                          borderRadius: "12px",
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                        }}
                      >
                        <div
                          style={{
                            width: "36px",
                            height: "36px",
                            borderRadius: "10px",
                            background: "rgba(245, 158, 11, 0.14)",
                            color: "#f59e0b",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          <Icon.Hotel />
                        </div>

                        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "3px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "7px", flexWrap: "wrap" }}>
                            <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--txt-heading)" }}>
                              {h.hotelNome}
                            </span>
                            <span style={{ fontSize: "11.5px", color: "var(--mut)" }}>({h.cidadePais})</span>
                            <span
                              style={{
                                fontFamily: "var(--font-mono, monospace)",
                                fontSize: "10.5px",
                                fontWeight: 700,
                                padding: "1px 6px",
                                borderRadius: "5px",
                                background: "var(--input-bg)",
                                border: "1px solid var(--bd)",
                                color: "#f59e0b",
                              }}
                            >
                              {h.codigoInterno}
                            </span>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", fontSize: "11.5px", color: "var(--mut)" }}>
                            <span>
                              <strong style={{ color: "var(--txt)" }}>{diaFormatado(h.checkIn)}</strong> →{" "}
                              <strong style={{ color: "var(--txt)" }}>{diaFormatado(h.checkOut)}</strong> ({h.noites}n)
                            </span>
                            {h.localizador && <span style={{ fontFamily: "var(--font-mono, monospace)" }}>Loc {h.localizador}</span>}
                          </div>
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "5px", flexShrink: 0 }}>
                          {h.precoVenda > 0 && (
                            <span style={{ fontSize: "12.5px", fontWeight: 700, color: "var(--txt-heading)", fontVariantNumeric: "tabular-nums" }}>
                              {kzFormatado(h.precoVenda)}
                            </span>
                          )}
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            {badgePagamento(h.pagamentoStatus)}
                            <span className="lg-card-arrow" style={{ color: "var(--mut)", display: "flex" }}><Icon.ArrowUpRight /></span>
                          </div>
                        </div>
                      </div>
                    ))}

                  {/* SEGUROS */}
                  {(filtro === "todos" || filtro === "seguros") &&
                    seguros.map((s) => (
                      <div
                        key={`seg-${s.id}`} className="lg-drawer-card" onClick={() => irPara(`/seguros?q=${encodeURIComponent(s.numeroApolice || s.codigoInterno || nomeTitulo)}`)}
                        style={{
                          cursor: "pointer",
                          padding: "13px 14px",
                          background: "var(--card)",
                          border: "1px solid var(--bd)",
                          borderRadius: "12px",
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                        }}
                      >
                        <div
                          style={{
                            width: "36px",
                            height: "36px",
                            borderRadius: "10px",
                            background: "rgba(16, 185, 129, 0.14)",
                            color: "#10b981",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          <Icon.Shield />
                        </div>

                        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "3px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "7px", flexWrap: "wrap" }}>
                            <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--txt-heading)" }}>
                              {s.seguradora}
                            </span>
                            <span style={{ fontSize: "11.5px", color: "var(--mut)" }}>· {s.destino || s.plano}</span>
                            <span
                              style={{
                                fontFamily: "var(--font-mono, monospace)",
                                fontSize: "10.5px",
                                fontWeight: 700,
                                padding: "1px 6px",
                                borderRadius: "5px",
                                background: "var(--input-bg)",
                                border: "1px solid var(--bd)",
                                color: "#10b981",
                              }}
                            >
                              {s.codigoInterno}
                            </span>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", fontSize: "11.5px", color: "var(--mut)" }}>
                            <span>
                              <strong style={{ color: "var(--txt)" }}>{diaFormatado(s.dataInicio)}</strong> →{" "}
                              <strong style={{ color: "var(--txt)" }}>{diaFormatado(s.dataFim)}</strong> ({s.diasCobertura}d)
                            </span>
                            {s.numeroApolice && <span style={{ fontFamily: "var(--font-mono, monospace)" }}>Apólice {s.numeroApolice}</span>}
                          </div>
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "5px", flexShrink: 0 }}>
                          {s.precoVenda > 0 && (
                            <span style={{ fontSize: "12.5px", fontWeight: 700, color: "var(--txt-heading)", fontVariantNumeric: "tabular-nums" }}>
                              {kzFormatado(s.precoVenda)}
                            </span>
                          )}
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            {badgePagamento(s.pagamentoStatus)}
                            <span className="lg-card-arrow" style={{ color: "var(--mut)", display: "flex" }}><Icon.ArrowUpRight /></span>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </>
          )}

          {/* SECÇÃO B: TERMINAL GDS */}
          {secao === "gds" && perfil && (
            <BlocoSabrePassageiro
              dados={{
                nomeCompleto: perfil.nome,
                apelido: perfil.apelido,
                nomesProprios: perfil.nomesProprios,
                nacionalidade: perfil.nacionalidade,
                paisEmissor: perfil.paisEmissor,
                numeroDocumento: perfil.numeroPassaporte,
                validadeDocumento: perfil.validadePassaporte,
                dataNascimento: perfil.dataNascimento,
                genero: perfil.genero,
                telefone: perfil.telefone,
                email: perfil.email,
              }}
              numeroBi={perfil.numeroBi}
              validadeBi={perfil.validadeBi}
            />
          )}

          {/* SECÇÃO C: DOCUMENTOS & SINCRONIZAR IA */}
          {secao === "documentos" && perfil?.id && (
            <div
              style={{
                padding: "14px 16px",
                borderRadius: "12px",
                background: "var(--input-bg)",
                border: "1px solid var(--bd)",
              }}
            >
              <Ficheiros
                recurso="clientes"
                id={perfil.id}
                prop="Documentos"
                titulo="Documentos & Cópias do Passaporte / BI"
                onSincronizarIa={sincronizarIaDireto}
              />
            </div>
          )}
        </div>

        {/* 4. RODAPÉ FIXO COM CRIAÇÃO RÁPIDA */}
        <div
          style={{
            padding: "14px 24px",
            borderTop: "1px solid var(--bd)",
            background: "var(--surface, var(--card))",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px",
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Novo serviço:
            </span>
            <button
              type="button"
              className="sec"
              onClick={() => abrirNovoServico("pedidos")}
              style={{
                height: "30px",
                padding: "0 10px",
                fontSize: "11.5px",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                color: "var(--primary)",
                borderColor: "var(--primary-tint-bd)",
              }}
            >
              <Icon.Plus />
              <span>Bilhete</span>
            </button>
            <button
              type="button"
              className="sec"
              onClick={() => abrirNovoServico("vistos")}
              style={{ height: "30px", padding: "0 10px", fontSize: "11.5px", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: "5px" }}
            >
              <Icon.Plus />
              <span>Visto</span>
            </button>
            <button
              type="button"
              className="sec"
              onClick={() => abrirNovoServico("hoteis")}
              style={{ height: "30px", padding: "0 10px", fontSize: "11.5px", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: "5px" }}
            >
              <Icon.Plus />
              <span>Hotel</span>
            </button>
            <button
              type="button"
              className="sec"
              onClick={() => abrirNovoServico("seguros")}
              style={{ height: "30px", padding: "0 10px", fontSize: "11.5px", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: "5px" }}
            >
              <Icon.Plus />
              <span>Seguro</span>
            </button>
          </div>

          <button type="button" className="sec" onClick={onFechar} style={{ height: "30px", padding: "0 14px", fontSize: "12px" }}>
            Fechar
          </button>
        </div>
      </aside>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(conteudo, document.body) : conteudo;
}

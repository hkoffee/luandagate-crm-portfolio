"use client";
import SelectCustom from "@/components/SelectCustom";
import EmptyState from "@/components/EmptyState";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import MenuUtilizador from "./MenuUtilizador";
import { useToast } from "@/components/ToastProvider";
import { descarregarCsvContabilidade } from "@/lib/exportacao-contabilidade";
import { abrirExtratoEmpresaParaPdf, gerarMensagemCobrancaB2B } from "@/lib/extrato-pdf";
import { CONTAS_BANCARIAS_REAIS } from "@/lib/templatesOperacionais";
import {
  agruparExtratoPorEmpresa,
  calcularEstadoPagamento,
  normalizarValorMonetario,
  obterResumoLinhaFinanceira,
} from "@/lib/contabilidade-helpers";

type AnexoItem = {
  nome: string;
  url: string;
  tipo: string;
};

type PedidoContabilidade = {
  id: string;
  "Referência"?: string;
  "Data de Emissão"?: { inicio?: string } | string | null;
  "Data de Solicitação"?: { inicio?: string } | string | null;
  criadoEm?: string;
  "Titulo do Pedido"?: string;
  Requerente?: string;
  ClienteNome?: string;
  Empresa?: string | null;
  "PNR/Ref"?: string | null;
  "Número do Bilhete"?: string | null;
  "Status de Pagamento"?: string;
  "Preço de Venda (AOA)"?: number;
  "Custo Fornecedor (AOA)"?: number;
  "Valor Pago (AOA)"?: number;
  Bilhete?: AnexoItem[];
  Comprovativo?: AnexoItem[];
  Faturas?: AnexoItem[];
  Anexos?: AnexoItem[];
};

type EdicaoAtiva =
  | { pedidoId: string; campo: "venda"; valor: string }
  | { pedidoId: string; campo: "custo"; valor: string }
  | { pedidoId: string; campo: "parcial"; valor: string };

const kz = (v: number) => `${(Number(v) || 0).toLocaleString("pt-PT")} AOA`;

function extrairIsoData(val: any): string {
  if (!val) return "";
  if (typeof val === "object" && val.inicio) return String(val.inicio).slice(0, 10);
  return String(val).slice(0, 10);
}

function formatarDia(val: any): string {
  const iso = extrairIsoData(val);
  return iso && iso.length >= 10 ? iso.split("-").reverse().join("/") : "—";
}

function obterNomePassageiro(p: PedidoContabilidade): string {
  const raw = p.ClienteNome || p.Requerente || p["Titulo do Pedido"] || p["Referência"] || "Passageiro";
  return String(raw).replace(/\s*\([A-Z0-9]{4,8}\)\s*$/i, "").trim();
}

export default function QuadroContabilidade({
  nome,
  perfil,
}: {
  nome: string;
  perfil: "supervisor" | "contabilista" | "assistente_contabilidade";
}) {
  const { mostrarToast } = useToast();
  const isSupervisor = perfil === "supervisor";
  const [modoVistaSupervisor, setModoVistaSupervisor] = useState<"contabilista" | "assistente_contabilidade">("contabilista");
  const perfilEfetivo = isSupervisor ? modoVistaSupervisor : perfil;
  const isContabilista = perfilEfetivo === "contabilista";

  const [abaAtiva, setAbaAtiva] = useState<"emissoes" | "empresas">("emissoes");
  const [pedidos, setPedidos] = useState<PedidoContabilidade[]>([]);
  const [aCarregar, setACarregar] = useState(true);
  const [temaEscuro, setTemaEscuro] = useState(true);

  // Filtros da aba Emissões
  const [busca, setBusca] = useState("");
  const [empresaFiltro, setEmpresaFiltro] = useState("todas");
  const [pagamentoFiltro, setPagamentoFiltro] = useState("todos");
  const [mesFiltro, setMesFiltro] = useState("todos");

  // Filtros e expansão da aba Extrato por Empresa
  const [buscaEmpresa, setBuscaEmpresa] = useState("");
  const [apenasComSaldoAberto, setApenasComSaldoAberto] = useState(false);
  const [incluirParticularesNoExtrato, setIncluirParticularesNoExtrato] = useState(false);
  const [empresasExpandidas, setEmpresasExpandidas] = useState<Record<string, boolean>>({});
  const [bancoCobrancaB2B, setBancoCobrancaB2B] = useState<string>(CONTAS_BANCARIAS_REAIS[0].banco);

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [limitePorPagina, setLimitePorPagina] = useState(25);

  const [aAtualizarId, setAAtualizarId] = useState<string | null>(null);
  const [aAnexarId, setAAnexarId] = useState<string | null>(null);
  const [edicaoAtiva, setEdicaoAtiva] = useState<EdicaoAtiva | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const pedidoUploadAlvoRef = useRef<string | null>(null);

  useEffect(() => {
    const salvo = localStorage.getItem("luandagate-theme");
    if (salvo === "light") {
      setTemaEscuro(false);
      document.body.classList.add("light");
    } else {
      setTemaEscuro(true);
      document.body.classList.remove("light");
    }
  }, []);

  function alternarTema() {
    setTemaEscuro((prev) => {
      const novo = !prev;
      if (novo) {
        document.body.classList.remove("light");
        localStorage.setItem("luandagate-theme", "dark");
      } else {
        document.body.classList.add("light");
        localStorage.setItem("luandagate-theme", "light");
      }
      return novo;
    });
  }

  const carregarPedidos = useCallback(async () => {
    setACarregar(true);
    try {
      const lista: PedidoContabilidade[] = [];
      let cursor: string | null = null;
      let limiteLote = 5000;

      for (let i = 0; i < 40; i++) {
        const url: string =
          `/api/pedidos?limit=${limiteLote}` +
          (cursor ? `&cursor=${encodeURIComponent(cursor)}` : "");
        const res = await fetch(url);
        if (!res.ok) {
          if (i === 0 && limiteLote === 5000) {
            limiteLote = 300;
            i = -1;
            continue;
          }
          if (i === 0) throw new Error("falha");
          break;
        }
        const dados: any = await res.json();
        const novos: PedidoContabilidade[] = Array.isArray(dados?.items) ? dados.items : [];
        lista.push(...novos);
        setPedidos([...lista]);
        if (i === 0) setACarregar(false);
        cursor = dados?.nextCursor || null;
        if (!cursor || novos.length === 0) break;
      }
    } catch {
      mostrarToast("Não foi possível carregar os registos financeiros.", "erro");
    } finally {
      setACarregar(false);
    }
  }, [mostrarToast]);

  useEffect(() => {
    carregarPedidos();
  }, [carregarPedidos]);

  const empresasDisponiveis = useMemo(() => {
    const set = new Set<string>();
    pedidos.forEach((p) => {
      const emp = String(p.Empresa || "").trim();
      if (emp && !["geral", "particular", "n/a", "-"].includes(emp.toLowerCase())) {
        set.add(emp);
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [pedidos]);

  const mesesDisponiveis = useMemo(() => {
    const set = new Set<string>();
    pedidos.forEach((p) => {
      const iso = extrairIsoData(p["Data de Emissão"] || p["Data de Solicitação"] || p.criadoEm);
      if (iso.length >= 7) {
        set.add(iso.slice(0, 7));
      }
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [pedidos]);

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return pedidos.filter((p) => {
      const emp = String(p.Empresa || "").trim();
      if (empresaFiltro !== "todas") {
        if (empresaFiltro === "__particular__") {
          if (emp && !["geral", "particular", "n/a", "-"].includes(emp.toLowerCase())) return false;
        } else if (emp.toLowerCase() !== empresaFiltro.toLowerCase()) {
          return false;
        }
      }

      const { statusNormalizado } = obterResumoLinhaFinanceira(p);
      if (pagamentoFiltro === "pago" && statusNormalizado !== "Pago") return false;
      if (pagamentoFiltro === "parcial" && statusNormalizado !== "Parcial") return false;
      if (pagamentoFiltro === "nao_pago" && statusNormalizado !== "Não Pago") return false;

      if (mesFiltro !== "todos") {
        const iso = extrairIsoData(p["Data de Emissão"] || p["Data de Solicitação"] || p.criadoEm);
        if (!iso.startsWith(mesFiltro)) return false;
      }

      if (termo) {
        const alvo = [
          obterNomePassageiro(p),
          emp,
          p["PNR/Ref"],
          p["Número do Bilhete"],
          p["Referência"],
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!alvo.includes(termo)) return false;
      }

      return true;
    });
  }, [pedidos, empresaFiltro, pagamentoFiltro, mesFiltro, busca]);

  useEffect(() => {
    setPaginaAtual(1);
  }, [empresaFiltro, pagamentoFiltro, mesFiltro, busca, limitePorPagina]);

  const totais = useMemo(() => {
    let venda = 0;
    let pago = 0;
    let pendente = 0;
    let custo = 0;
    for (const p of filtrados) {
      const r = obterResumoLinhaFinanceira(p);
      venda += r.venda;
      pago += r.pago;
      pendente += r.pendente;
      custo += r.custo;
    }
    return {
      venda,
      pago,
      pendente,
      custo,
      lucro: venda - custo,
    };
  }, [filtrados]);

  // Dados consolidados para a aba Extrato por Empresa (respeita mesFiltro se ativo)
  const extratosEmpresas = useMemo(() => {
    const basePedidos =
      mesFiltro === "todos"
        ? pedidos
        : pedidos.filter((p) => {
            const iso = extrairIsoData(p["Data de Emissão"] || p["Data de Solicitação"] || p.criadoEm);
            return iso.startsWith(mesFiltro);
          });

    const agrupados = agruparExtratoPorEmpresa(basePedidos, {
      incluirParticulares: incluirParticularesNoExtrato,
    });

    const q = buscaEmpresa.trim().toLowerCase();
    return agrupados.filter((item) => {
      if (apenasComSaldoAberto && item.saldoAberto <= 0) return false;
      if (q && !item.empresa.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [pedidos, mesFiltro, incluirParticularesNoExtrato, apenasComSaldoAberto, buscaEmpresa]);

  const resumoCorporativo = useMemo(() => {
    let emitido = 0;
    let pago = 0;
    let aberto = 0;
    let empresasDevedoras = 0;
    let bilhetesAbertos = 0;

    for (const ex of extratosEmpresas) {
      emitido += ex.totalEmitido;
      pago += ex.totalPago;
      aberto += ex.saldoAberto;
      bilhetesAbertos += ex.bilhetesPendentesCount;
      if (ex.saldoAberto > 0) empresasDevedoras += 1;
    }

    return {
      emitido,
      pago,
      aberto,
      empresasDevedoras,
      bilhetesAbertos,
    };
  }, [extratosEmpresas]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / limitePorPagina));
  const indiceInicio = (paginaAtual - 1) * limitePorPagina;
  const paginados = filtrados.slice(indiceInicio, indiceInicio + limitePorPagina);

  async function persistirAtualizacaoFinanceira(
    pedidoId: string,
    payload: Record<string, any>,
    mensagemSucesso: string,
    tipoToast: "sucesso" | "info" = "sucesso"
  ) {
    setAAtualizarId(pedidoId);
    try {
      const res = await fetch(`/api/pedidos/${pedidoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });
      const dados: any = await res.json().catch(() => ({}));
      if (!res.ok) {
        mostrarToast(dados?.erro || "Não foi possível guardar a alteração.", "erro");
        return false;
      }

      setPedidos((prev) =>
        prev.map((item) => (item.id === pedidoId ? { ...item, ...payload } : item))
      );
      mostrarToast(mensagemSucesso, tipoToast);
      return true;
    } catch {
      mostrarToast("Falha de comunicação ao guardar alteração.", "erro");
      return false;
    } finally {
      setAAtualizarId(null);
    }
  }

  async function alternarPagamentoTotal(p: PedidoContabilidade) {
    const resumo = obterResumoLinhaFinanceira(p);
    const estavaPago = resumo.statusNormalizado === "Pago";
    const novoStatus = estavaPago ? "Não Pago" : "Pago";
    const novoValorPago = estavaPago ? 0 : resumo.venda;

    const ok = await persistirAtualizacaoFinanceira(
      p.id,
      {
        "Status de Pagamento": novoStatus,
        "Valor Pago (AOA)": novoValorPago,
      },
      novoStatus === "Pago"
        ? "Pedido marcado como Pago na totalidade."
        : "Pagamento revertido para Não Pago.",
      novoStatus === "Pago" ? "sucesso" : "info"
    );
    if (ok) setEdicaoAtiva(null);
  }

  async function guardarPagamentoParcial(p: PedidoContabilidade, valorTexto: string) {
    const resumo = obterResumoLinhaFinanceira(p);
    const valorInformado = normalizarValorMonetario(valorTexto);
    const calc = calcularEstadoPagamento(resumo.venda, valorInformado);

    const ok = await persistirAtualizacaoFinanceira(
      p.id,
      {
        "Status de Pagamento": calc.statusPagamento,
        "Valor Pago (AOA)": calc.valorPago,
      },
      calc.statusPagamento === "Pago"
        ? "Valor cobre o total — pedido marcado como Pago."
        : calc.statusPagamento === "Parcial"
        ? `Pagamento parcial registado (${kz(calc.valorPago)}).`
        : "Valor zerado — pedido marcado como Não Pago.",
      calc.statusPagamento === "Não Pago" ? "info" : "sucesso"
    );
    if (ok) setEdicaoAtiva(null);
  }

  async function guardarValorContabilista(
    p: PedidoContabilidade,
    campo: "venda" | "custo",
    valorTexto: string
  ) {
    if (!isContabilista) return;
    const novoValor = normalizarValorMonetario(valorTexto);
    const resumo = obterResumoLinhaFinanceira(p);

    if (campo === "custo") {
      const ok = await persistirAtualizacaoFinanceira(
        p.id,
        { "Custo Fornecedor (AOA)": novoValor },
        `Custo do fornecedor atualizado para ${kz(novoValor)}.`
      );
      if (ok) setEdicaoAtiva(null);
      return;
    }

    const payload: Record<string, any> = {
      "Preço de Venda (AOA)": novoValor,
    };
    if (resumo.pago > 0 || resumo.statusNormalizado !== "Não Pago") {
      const calc = calcularEstadoPagamento(novoValor, resumo.pago);
      payload["Status de Pagamento"] = calc.statusPagamento;
      payload["Valor Pago (AOA)"] = calc.valorPago;
    }

    const ok = await persistirAtualizacaoFinanceira(
      p.id,
      payload,
      `Preço de venda atualizado para ${kz(novoValor)}.`
    );
    if (ok) setEdicaoAtiva(null);
  }

  async function anexarComprovativo(pedidoId: string, file: File) {
    setAAnexarId(pedidoId);
    try {
      const fd = new FormData();
      fd.append("prop", "Comprovativo");
      fd.append("docTag", "Comprovativo");
      fd.append("file", file);

      const res = await fetch(`/api/pedidos/${pedidoId}/ficheiros`, {
        method: "POST",
        credentials: "same-origin",
        body: fd,
      });
      const dados: any = await res.json();
      if (!res.ok) {
        mostrarToast(dados?.erro || "Erro ao anexar comprovativo.", "erro");
        return;
      }

      const listaAtualizada: AnexoItem[] = Array.isArray(dados?.ficheiros)
        ? dados.ficheiros.map((f: any) => ({ nome: f.nome, url: f.url, tipo: "Comprovativo" }))
        : [{ nome: file.name, url: "", tipo: "Comprovativo" }];

      setPedidos((prev) =>
        prev.map((item) => {
          if (item.id !== pedidoId) return item;
          const bilhetes = item.Bilhete || [];
          return {
            ...item,
            Comprovativo: listaAtualizada,
            Anexos: [...bilhetes, ...listaAtualizada],
          };
        })
      );
      mostrarToast("Comprovativo / Fatura anexado com sucesso.", "sucesso");
    } catch {
      mostrarToast("Falha de rede ao enviar ficheiro.", "erro");
    } finally {
      setAAnexarId(null);
    }
  }

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "var(--bg)", display: "flex", flexDirection: "column" }}>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,image/*"
        style={{ display: "none" }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          const alvo = pedidoUploadAlvoRef.current;
          if (f && alvo) anexarComprovativo(alvo, f);
          e.target.value = "";
        }}
      />

      {/* Barra Superior Limpa — Exclusiva Contabilidade */}
      <header className="barra">
        <div style={{ display: "flex", alignItems: "center", gap: "16px", flex: 1, minWidth: 0 }}>
          <Link href={isSupervisor ? "/" : "/pedidos"} style={{ display: "flex", alignItems: "center", flexShrink: 0 }} title="LuandaGate">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-round.png" loading="eager" decoding="sync"
              alt="LuandaGate"
              width={32}
              height={32}
              style={{ borderRadius: "50%" }}
            />
          </Link>

          <nav className="nav-links">
            <button
              type="button"
              onClick={() => setAbaAtiva("emissoes")}
              className={`nav-link-item ${abaAtiva === "emissoes" ? "active" : ""}`}
              style={{ background: "transparent", border: "none", cursor: "pointer" }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" /><path d="M13 5v2" /><path d="M13 17v2" /><path d="M13 11v2" /></svg>
              <span>Bilhetes &amp; Emissões ({filtrados.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setAbaAtiva("empresas")}
              className={`nav-link-item ${abaAtiva === "empresas" ? "active" : ""}`}
              style={{ background: "transparent", border: "none", cursor: "pointer" }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><rect width="16" height="20" x="4" y="2" rx="2" /><path d="M9 22v-4h6v4" /><path d="M8 6h.01" /><path d="M16 6h.01" /><path d="M12 6h.01" /><path d="M12 10h.01" /><path d="M16 10h.01" /><path d="M8 10h.01" /></svg>
              <span>Extrato por Empresa ({extratosEmpresas.length})</span>
            </button>
          </nav>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
          {isSupervisor ? (
            <>
              <Link
                href="/"
                className="sec contab-hub-back"
                style={{ height: "30px", padding: "0 10px", fontSize: "11.5px", fontWeight: 700, textDecoration: "none", display: "inline-flex", alignItems: "center" }}
              >
                ← Hub Central
              </Link>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  background: "var(--input-bg)",
                  border: "1px solid var(--bd)",
                  borderRadius: "999px",
                  padding: "2px",
                  gap: "2px",
                }}
                className="contab-view-toggle"
                title="Pré-visualizar permissões de cada perfil de Contabilidade"
              >
                <button
                  type="button"
                  onClick={() => setModoVistaSupervisor("contabilista")}
                  style={{
                    border: "none",
                    borderRadius: "999px",
                    padding: "4px 10px",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                    background: modoVistaSupervisor === "contabilista" ? "#8b5cf6" : "transparent",
                    color: modoVistaSupervisor === "contabilista" ? "#ffffff" : "var(--mut)",
                  }}
                >
                  Vista Contabilista
                </button>
                <button
                  type="button"
                  onClick={() => setModoVistaSupervisor("assistente_contabilidade")}
                  style={{
                    border: "none",
                    borderRadius: "999px",
                    padding: "4px 10px",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                    background: modoVistaSupervisor === "assistente_contabilidade" ? "#f59e0b" : "transparent",
                    color: modoVistaSupervisor === "assistente_contabilidade" ? "#ffffff" : "var(--mut)",
                  }}
                >
                  Vista Assistente
                </button>
              </div>
            </>
          ) : (
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                padding: "4px 10px",
                borderRadius: "999px",
                background: isContabilista ? "rgba(139, 92, 246, 0.14)" : "rgba(245, 158, 11, 0.14)",
                color: isContabilista ? "#a78bfa" : "#f59e0b",
                border: "1px solid var(--bd)",
              }}
            >
              {isContabilista ? "Contabilista" : "Assistente de Contabilidade"}
            </span>
          )}
          <MenuUtilizador nome={nome} perfil={perfil} temaEscuro={temaEscuro} onAlternarTema={alternarTema} />
        </div>
      </header>

      <main className="view-container" style={{ flex: 1, paddingBottom: "60px", display: "flex", flexDirection: "column", gap: "18px" }}>
        {/* Título, Separadores Rápidos & Botões de Ação */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "12px", marginTop: "10px" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: "23px", fontWeight: 800, color: "var(--txt-heading)", letterSpacing: "-0.4px" }}>
              {abaAtiva === "emissoes"
                ? "Conferência de Bilhetes & Faturação"
                : "Extrato Financeiro por Empresa (B2B)"}
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: "13px", color: "var(--mut)" }}>
              {abaAtiva === "emissoes"
                ? isContabilista
                  ? "Consulta de emissões, ajuste de venda/custo, descarga de bilhetes, comprovativos e controlo de pagamentos."
                  : "Consulta de emissões, descarga de bilhetes PDF, anexo de comprovativos e registo de pagamentos."
                : "Posição consolidada de faturação, valores recebidos, saldo em aberto e bilhetes pendentes por cliente corporativo."}
            </p>
          </div>

          <div className="contab-top-actions" style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            {isContabilista && abaAtiva === "emissoes" && (
              <button
                type="button"
                className="pri"
                onClick={() => {
                  if (filtrados.length === 0) {
                    mostrarToast("Não existem registos filtrados para exportar.", "info");
                    return;
                  }
                  const ficheiro = descarregarCsvContabilidade(filtrados, {
                    empresaFiltro,
                    pagamentoFiltro,
                    mesFiltro,
                    busca,
                  });
                  mostrarToast("Exportados " + filtrados.length + " registo(s) para " + ficheiro + ".", "sucesso");
                }}
                disabled={aCarregar || filtrados.length === 0}
                style={{ height: "36px", display: "inline-flex", alignItems: "center", gap: "6px", fontWeight: 700 }}
                title="Exportar registos filtrados para Excel (CSV)"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                <span>Exportar Excel ({filtrados.length})</span>
              </button>
            )}

            <button type="button" className="sec" onClick={carregarPedidos} disabled={aCarregar} style={{ height: "36px" }}>
              {aCarregar ? "A atualizar..." : "Atualizar"}
            </button>
          </div>
        </div>

        {/* ============================================================
            ABA 1: BILHETES & EMISSÕES (TABELA COMPLETA)
           ============================================================ */}
        {abaAtiva === "emissoes" ? (
          <>
            {/* Cartões de Resumo Financeiro */}
            <div className="contab-kpi-grid" style={{ display: "grid", gridTemplateColumns: isContabilista ? "repeat(auto-fit, minmax(190px, 1fr))" : "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
              <div style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "14px 16px" }}>
                <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>Total Emitido (Venda)</div>
                <div style={{ fontSize: "19px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", fontWeight: 800, color: "var(--txt-heading)", marginTop: "4px" }}>{kz(totais.venda)}</div>
                <div style={{ fontSize: "11px", color: "var(--mut)", marginTop: "2px" }}>{filtrados.length} bilhete(s) filtrado(s)</div>
              </div>

              <div style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "14px 16px" }}>
                <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--status-pago-txt)", textTransform: "uppercase" }}>Total Recebido (Pago)</div>
                <div style={{ fontSize: "19px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", fontWeight: 800, color: "var(--status-pago-txt)", marginTop: "4px" }}>{kz(totais.pago)}</div>
              </div>

              <div style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "14px 16px" }}>
                <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--status-pendente-txt)", textTransform: "uppercase" }}>Saldo Pendente</div>
                <div style={{ fontSize: "19px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", fontWeight: 800, color: "var(--status-pendente-txt)", marginTop: "4px" }}>{kz(totais.pendente)}</div>
              </div>

              {isContabilista && (
                <>
                  <div style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "14px 16px" }}>
                    <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>Custo Fornecedor / BSP</div>
                    <div style={{ fontSize: "19px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", fontWeight: 800, color: "var(--txt-heading)", marginTop: "4px" }}>{kz(totais.custo)}</div>
                  </div>

                  <div style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "14px 16px" }}>
                    <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--primary)", textTransform: "uppercase" }}>Margem Bruta</div>
                    <div style={{ fontSize: "19px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", fontWeight: 800, color: "var(--primary)", marginTop: "4px" }}>{kz(totais.lucro)}</div>
                  </div>
                </>
              )}
            </div>

            {/* Barra de Filtros */}
            <div className="contab-filter-bar" style={{ display: "grid", gridTemplateColumns: "2fr 1.2fr 1fr 1fr", gap: "10px", alignItems: "center", background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "12px" }}>
              <input
                className="text-input"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Pesquisar passageiro, PNR, bilhete ou empresa..."
                style={{ height: "34px", fontSize: "12px" }}
              />

              <SelectCustom
                searchable
                value={empresaFiltro}
                onChange={setEmpresaFiltro}
                options={[
                  { value: "todas", label: "Todas as Empresas" },
                  ...empresasDisponiveis.map((emp: string) => ({ value: emp, label: emp })),
                ]}
                style={{ height: "34px", fontSize: "12px" }}
              />

              <SelectCustom
                value={pagamentoFiltro}
                onChange={setPagamentoFiltro}
                options={[{"value":"todos","label":"Estado Pgto"},{"value":"nao_pago","label":"Não Pago"},{"value":"parcial","label":"Parcial"},{"value":"pago","label":"Pago"}]}
                style={{ height: "34px", fontSize: "12px" }}
              />

              <SelectCustom
                value={mesFiltro}
                onChange={setMesFiltro}
                options={[
                  { value: "todos", label: "Meses (Todos)" },
                  ...mesesDisponiveis.map((m: any) => typeof m === "string" ? { value: m, label: m } : { value: m.valor || m.value || m, label: m.label || m }),
                ]}
                style={{ height: "34px", fontSize: "12px" }}
              />
            </div>

            {/* Tabela Limpa */}
            <div style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", overflow: "hidden" }}>
              {aCarregar ? (
                <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: "12px" }} aria-busy="true" aria-label="A carregar bilhetes emitidos">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <div key={n} style={{ display: "grid", gridTemplateColumns: "90px 1.6fr 90px 120px 1fr 110px", gap: "12px", alignItems: "center", padding: "8px 0", borderBottom: "1px solid var(--bd)" }}>
                      <div className="skeleton" style={{ height: "14px", width: "70px", borderRadius: "6px" }} />
                      <div className="skeleton" style={{ height: "14px", width: "80%", borderRadius: "6px" }} />
                      <div className="skeleton" style={{ height: "20px", width: "64px", borderRadius: "6px" }} />
                      <div className="skeleton" style={{ height: "14px", width: "95px", borderRadius: "6px" }} />
                      <div className="skeleton" style={{ height: "14px", width: "75%", borderRadius: "6px" }} />
                      <div className="skeleton" style={{ height: "14px", width: "85px", borderRadius: "6px", marginLeft: "auto" }} />
                    </div>
                  ))}
                </div>
              ) : paginados.length === 0 ? (
                <EmptyState
                  icone="search"
                  titulo="Nenhum bilhete encontrado"
                  descricao="Ajusta o período, pesquisa ou estado de pagamento para visualizar outros registos."
                />
              ) : (
                <>
                <div className="contab-table-desktop" style={{ overflowX: "auto" }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Data</th>
                        <th>Passageiro &amp; Empresa</th>
                        <th>PNR</th>
                        <th>Nº do Bilhete</th>
                        <th>Bilhete &amp; Comprovativos</th>
                        <th style={{ textAlign: "right" }}>Preço de Venda</th>
                        {isContabilista && <th style={{ textAlign: "right" }}>Custo / Margem</th>}
                        <th style={{ textAlign: "right" }}>Pagamento</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginados.map((p) => {
                        const pax = obterNomePassageiro(p);
                        const emp = String(p.Empresa || "").trim();
                        const pnr = p["PNR/Ref"] || "—";
                        const numBilhete = p["Número do Bilhete"] || "—";
                        const dataEmissao = formatarDia(p["Data de Emissão"] || p["Data de Solicitação"] || p.criadoEm);
                        const resumo = obterResumoLinhaFinanceira(p);
                        const bilhetes = p.Bilhete || [];
                        const comprovativos = p.Comprovativo || p.Faturas || [];

                        const aEditarVenda = edicaoAtiva?.pedidoId === p.id && edicaoAtiva.campo === "venda";
                        const aEditarCusto = edicaoAtiva?.pedidoId === p.id && edicaoAtiva.campo === "custo";
                        const aEditarParcial = edicaoAtiva?.pedidoId === p.id && edicaoAtiva.campo === "parcial";
                        const ocupado = aAtualizarId === p.id;

                        return (
                          <tr key={p.id}>
                            <td style={{ fontSize: "12px", color: "var(--mut)", whiteSpace: "nowrap" }}>
                              {dataEmissao}
                            </td>

                            <td>
                              <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--txt-heading)" }}>{pax}</div>
                              {emp && !["geral", "particular", "n/a", "-"].includes(emp.toLowerCase()) ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setBuscaEmpresa(emp);
                                    setEmpresasExpandidas((prev) => ({ ...prev, [emp]: true }));
                                    setAbaAtiva("empresas");
                                  }}
                                  style={{
                                    display: "inline-block",
                                    marginTop: "3px",
                                    fontSize: "10.5px",
                                    fontWeight: 700,
                                    padding: "2px 7px",
                                    borderRadius: "4px",
                                    background: "var(--pri-light)",
                                    color: "var(--primary)",
                                    border: "none",
                                    cursor: "pointer",
                                  }}
                                  title="Ver extrato financeiro desta empresa"
                                >
                                  {emp}
                                </button>
                              ) : (
                                <span className="crm-meta">Particular</span>
                              )}
                            </td>

                            <td>
                              <span
                                style={{
                                  fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums",
                                  fontSize: "12px",
                                  fontWeight: 800,
                                  padding: "3px 7px",
                                  borderRadius: "5px",
                                  background: "var(--input-bg)",
                                  border: "1px solid var(--bd)",
                                  color: "var(--txt-heading)",
                                }}
                              >
                                {pnr}
                              </span>
                            </td>

                            <td style={{ fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", fontSize: "12px", fontWeight: 700, color: "var(--txt)" }}>
                              {numBilhete}
                            </td>

                            <td>
                              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px" }}>
                                {bilhetes.map((b, idx) => (
                                  <a
                                    key={`${p.id}-bil-${idx}`}
                                    href={b.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    title={b.nome}
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "4px",
                                      fontSize: "11px",
                                      fontWeight: 700,
                                      padding: "3px 8px",
                                      borderRadius: "6px",
                                      textDecoration: "none",
                                      background: "var(--pri-light)",
                                      color: "var(--primary)",
                                      border: "1px solid var(--bd)",
                                    }}
                                  >
                                    <span>Bilhete PDF</span>
                                  </a>
                                ))}

                                {comprovativos.map((c, idx) => (
                                  <a
                                    key={`${p.id}-comp-${idx}`}
                                    href={c.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    title={c.nome}
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "4px",
                                      fontSize: "11px",
                                      fontWeight: 700,
                                      padding: "3px 8px",
                                      borderRadius: "6px",
                                      textDecoration: "none",
                                      background: "rgba(16, 185, 129, 0.14)",
                                      color: "var(--status-pago-txt)",
                                      border: "1px solid var(--bd)",
                                    }}
                                  >
                                    <span>Comprovativo</span>
                                  </a>
                                ))}

                                <button
                                  type="button"
                                  className="sec"
                                  disabled={aAnexarId === p.id}
                                  onClick={() => {
                                    pedidoUploadAlvoRef.current = p.id;
                                    fileInputRef.current?.click();
                                  }}
                                  style={{ height: "25px", padding: "0 8px", fontSize: "11px" }}
                                  title="Anexar comprovativo de pagamento ou fatura"
                                >
                                  {aAnexarId === p.id ? "A enviar..." : "+ Comprovativo"}
                                </button>
                              </div>
                            </td>

                            {/* Coluna Preço de Venda */}
                            <td style={{ textAlign: "right", fontSize: "13px", fontWeight: 800, color: "var(--txt-heading)", whiteSpace: "nowrap" }}>
                              {isContabilista && aEditarVenda ? (
                                <div style={{ display: "inline-flex", alignItems: "center", gap: "4px", justifyContent: "flex-end" }}>
                                  <input
                                    type="number"
                                    step="any"
                                    min="0"
                                    autoFocus
                                    className="text-input"
                                    value={edicaoAtiva.valor}
                                    onChange={(e) => setEdicaoAtiva({ pedidoId: p.id, campo: "venda", valor: e.target.value })}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") guardarValorContabilista(p, "venda", edicaoAtiva.valor);
                                      if (e.key === "Escape") setEdicaoAtiva(null);
                                    }}
                                    style={{ width: "115px", height: "28px", fontSize: "12px", textAlign: "right", fontWeight: 700 }}
                                  />
                                  <button
                                    type="button"
                                    className="pri"
                                    disabled={ocupado}
                                    onClick={() => guardarValorContabilista(p, "venda", edicaoAtiva.valor)}
                                    style={{ height: "28px", padding: "0 8px", fontSize: "11px" }}
                                    title="Guardar Preço de Venda"
                                  >
                                    ✓
                                  </button>
                                  <button
                                    type="button"
                                    className="sec"
                                    disabled={ocupado}
                                    onClick={() => setEdicaoAtiva(null)}
                                    style={{ height: "28px", padding: "0 7px", fontSize: "11px" }}
                                    title="Cancelar"
                                  >
                                    ✕
                                  </button>
                                </div>
                              ) : isContabilista ? (
                                <button
                                  type="button"
                                  onClick={() => setEdicaoAtiva({ pedidoId: p.id, campo: "venda", valor: String(resumo.venda) })}
                                  style={{
                                    background: "transparent",
                                    border: "1px dashed transparent",
                                    borderRadius: "6px",
                                    padding: "3px 6px",
                                    color: "var(--txt-heading)",
                                    fontWeight: 800,
                                    fontSize: "13px",
                                    cursor: "pointer",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "5px",
                                  }}
                                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = "var(--bd-focus)")}
                                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = "transparent")}
                                  title="Clique para editar o Preço de Venda"
                                >
                                  <span>{kz(resumo.venda)}</span>
                                  <span style={{ fontSize: "10px", color: "var(--mut)" }}>✎</span>
                                </button>
                              ) : (
                                kz(resumo.venda)
                              )}
                            </td>

                            {/* Coluna Custo / Margem */}
                            {isContabilista && (
                              <td style={{ textAlign: "right", fontSize: "11.5px", whiteSpace: "nowrap" }}>
                                {aEditarCusto ? (
                                  <div style={{ display: "inline-flex", alignItems: "center", gap: "4px", justifyContent: "flex-end" }}>
                                    <input
                                      type="number"
                                      step="any"
                                      min="0"
                                      autoFocus
                                      className="text-input"
                                      value={edicaoAtiva.valor}
                                      onChange={(e) => setEdicaoAtiva({ pedidoId: p.id, campo: "custo", valor: e.target.value })}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") guardarValorContabilista(p, "custo", edicaoAtiva.valor);
                                        if (e.key === "Escape") setEdicaoAtiva(null);
                                      }}
                                      style={{ width: "115px", height: "28px", fontSize: "12px", textAlign: "right", fontWeight: 700 }}
                                    />
                                    <button
                                      type="button"
                                      className="pri"
                                      disabled={ocupado}
                                      onClick={() => guardarValorContabilista(p, "custo", edicaoAtiva.valor)}
                                      style={{ height: "28px", padding: "0 8px", fontSize: "11px" }}
                                      title="Guardar Custo Fornecedor"
                                    >
                                      ✓
                                    </button>
                                    <button
                                      type="button"
                                      className="sec"
                                      disabled={ocupado}
                                      onClick={() => setEdicaoAtiva(null)}
                                      style={{ height: "28px", padding: "0 7px", fontSize: "11px" }}
                                      title="Cancelar"
                                    >
                                      ✕
                                    </button>
                                  </div>
                                ) : (
                                  <div>
                                    <button
                                      type="button"
                                      onClick={() => setEdicaoAtiva({ pedidoId: p.id, campo: "custo", valor: String(resumo.custo) })}
                                      style={{
                                        background: "transparent",
                                        border: "1px dashed transparent",
                                        borderRadius: "5px",
                                        padding: "1px 5px",
                                        color: "var(--mut)",
                                        fontSize: "11.5px",
                                        cursor: "pointer",
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "4px",
                                      }}
                                      onMouseEnter={(e) => (e.currentTarget.style.borderColor = "var(--bd-focus)")}
                                      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "transparent")}
                                      title="Clique para editar o Custo do Fornecedor"
                                    >
                                      <span>Custo: {kz(resumo.custo)}</span>
                                      <span style={{ fontSize: "10px" }}>✎</span>
                                    </button>
                                    <div style={{ fontWeight: 700, color: resumo.lucro >= 0 ? "var(--status-pago-txt)" : "var(--status-pendente-txt)" }}>
                                      Margem: {kz(resumo.lucro)}
                                    </div>
                                  </div>
                                )}
                              </td>
                            )}

                            {/* Coluna Pagamento */}
                            <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                              {aEditarParcial ? (
                                <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "flex-end", gap: "4px" }}>
                                  <div style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                                    <input
                                      type="number"
                                      step="any"
                                      min="0"
                                      autoFocus
                                      className="text-input"
                                      placeholder="Valor recebido"
                                      value={edicaoAtiva.valor}
                                      onChange={(e) => setEdicaoAtiva({ pedidoId: p.id, campo: "parcial", valor: e.target.value })}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") guardarPagamentoParcial(p, edicaoAtiva.valor);
                                        if (e.key === "Escape") setEdicaoAtiva(null);
                                      }}
                                      style={{ width: "120px", height: "28px", fontSize: "12px", textAlign: "right", fontWeight: 700 }}
                                    />
                                    <button
                                      type="button"
                                      className="pri"
                                      disabled={ocupado}
                                      onClick={() => guardarPagamentoParcial(p, edicaoAtiva.valor)}
                                      style={{ height: "28px", padding: "0 8px", fontSize: "11px" }}
                                      title="Confirmar valor recebido"
                                    >
                                      ✓
                                    </button>
                                    <button
                                      type="button"
                                      className="sec"
                                      disabled={ocupado}
                                      onClick={() => setEdicaoAtiva(null)}
                                      style={{ height: "28px", padding: "0 7px", fontSize: "11px" }}
                                      title="Cancelar"
                                    >
                                      ✕
                                    </button>
                                  </div>
                                  <span style={{ fontSize: "10.5px", color: "var(--mut)" }}>
                                    Venda: {kz(resumo.venda)} · Falta: {kz(Math.max(0, resumo.venda - normalizarValorMonetario(edicaoAtiva.valor)))}
                                  </span>
                                </div>
                              ) : (
                                <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "flex-end", gap: "4px" }}>
                                  <div style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                                    <button
                                      type="button"
                                      disabled={ocupado}
                                      onClick={() => alternarPagamentoTotal(p)}
                                      className={`badge-status ${
                                        resumo.statusNormalizado === "Pago"
                                          ? "status-pago"
                                          : resumo.statusNormalizado === "Parcial"
                                          ? "status-parcial"
                                          : "status-pendente"
                                      }`}
                                      style={{
                                        cursor: "pointer",
                                        border: "none",
                                        padding: "5px 10px",
                                        fontSize: "11px",
                                        fontWeight: 800,
                                      }}
                                      title={
                                        resumo.statusNormalizado === "Pago"
                                          ? "Clique para reverter para Não Pago"
                                          : "Clique para marcar como Pago na totalidade"
                                      }
                                    >
                                      <span className="status-dot" />
                                      <span>
                                        {ocupado
                                          ? "A guardar..."
                                          : resumo.statusNormalizado === "Pago"
                                          ? "Pago"
                                          : resumo.statusNormalizado === "Parcial"
                                          ? "Parcial"
                                          : "Marcar Pago"}
                                      </span>
                                    </button>

                                    <button
                                      type="button"
                                      className="sec"
                                      disabled={ocupado}
                                      onClick={() =>
                                        setEdicaoAtiva({
                                          pedidoId: p.id,
                                          campo: "parcial",
                                          valor: String(resumo.pago > 0 ? resumo.pago : ""),
                                        })
                                      }
                                      style={{ height: "25px", padding: "0 7px", fontSize: "10.5px" }}
                                      title="Registar ou ajustar pagamento parcial (AOA)"
                                    >
                                      {resumo.statusNormalizado === "Parcial" ? "Ajustar" : "Parcial"}
                                    </button>
                                  </div>

                                  {resumo.statusNormalizado === "Parcial" && (
                                    <span style={{ fontSize: "10.5px", color: "var(--status-parcial-txt)", fontWeight: 700 }}>
                                      Pago: {kz(resumo.pago)} · Falta: {kz(resumo.pendente)}
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="contab-cards-mobile">
                  {paginados.map((p) => {
                    const pax = obterNomePassageiro(p);
                    const emp = String(p.Empresa || "").trim();
                    const pnr = p["PNR/Ref"] || "—";
                    const numBilhete = p["Número do Bilhete"] || "—";
                    const dataEmissao = formatarDia(p["Data de Emissão"] || p["Data de Solicitação"] || p.criadoEm);
                    const resumo = obterResumoLinhaFinanceira(p);
                    const bilhetes = p.Bilhete || [];
                    const comprovativos = p.Comprovativo || p.Faturas || [];

                    const aEditarVenda = edicaoAtiva?.pedidoId === p.id && edicaoAtiva.campo === "venda";
                    const aEditarCusto = edicaoAtiva?.pedidoId === p.id && edicaoAtiva.campo === "custo";
                    const aEditarParcial = edicaoAtiva?.pedidoId === p.id && edicaoAtiva.campo === "parcial";
                    const ocupado = aAtualizarId === p.id;
                    const temEmpresaValida = emp && !["geral", "particular", "n/a", "-"].includes(emp.toLowerCase());

                    return (
                      <div
                        key={p.id}
                        style={{
                          background: "var(--bg)",
                          border: "1px solid var(--bd)",
                          borderRadius: "14px",
                          padding: "12px",
                          display: "flex",
                          flexDirection: "column",
                          gap: "10px",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: "13.5px", fontWeight: 800, color: "var(--txt-heading)", lineHeight: 1.25 }}>
                              {pax}
                            </div>
                            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px", marginTop: "4px", fontSize: "11px", color: "var(--mut)" }}>
                              <span>{dataEmissao}</span>
                              {temEmpresaValida ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setBuscaEmpresa(emp);
                                    setEmpresasExpandidas((prev) => ({ ...prev, [emp]: true }));
                                    setAbaAtiva("empresas");
                                  }}
                                  style={{
                                    fontSize: "10.5px",
                                    fontWeight: 700,
                                    padding: "1px 6px",
                                    borderRadius: "4px",
                                    background: "var(--pri-light)",
                                    color: "var(--primary)",
                                    border: "none",
                                    cursor: "pointer",
                                  }}
                                >
                                  {emp}
                                </button>
                              ) : (
                                <span>· Particular</span>
                              )}
                            </div>
                          </div>

                          <div style={{ textAlign: "right", flexShrink: 0 }}>
                            <span
                              style={{
                                fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums",
                                fontSize: "11.5px",
                                fontWeight: 800,
                                padding: "2px 6px",
                                borderRadius: "5px",
                                background: "var(--card)",
                                border: "1px solid var(--bd)",
                                color: "var(--txt-heading)",
                                display: "inline-block",
                              }}
                            >
                              {pnr}
                            </span>
                            <div style={{ fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", fontSize: "11px", color: "var(--mut)", marginTop: "3px" }}>
                              {numBilhete}
                            </div>
                          </div>
                        </div>

                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: isContabilista ? "repeat(2, minmax(0, 1fr))" : "1fr",
                            gap: "8px",
                            padding: "8px 10px",
                            borderRadius: "10px",
                            background: "var(--card)",
                            border: "1px solid var(--bd)",
                            fontSize: "12px",
                          }}
                        >
                          <div>
                            <div style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                              Venda
                            </div>
                            {isContabilista && aEditarVenda ? (
                              <div style={{ display: "flex", alignItems: "center", gap: "4px", marginTop: "2px" }}>
                                <input
                                  type="number"
                                  step="any"
                                  min="0"
                                  className="text-input"
                                  value={edicaoAtiva.valor}
                                  onChange={(e) => setEdicaoAtiva({ pedidoId: p.id, campo: "venda", valor: e.target.value })}
                                  style={{ width: "100%", height: "28px", fontSize: "13px", fontWeight: 700 }}
                                />
                                <button
                                  type="button"
                                  className="pri"
                                  disabled={ocupado}
                                  onClick={() => guardarValorContabilista(p, "venda", edicaoAtiva.valor)}
                                  style={{ height: "28px", padding: "0 8px", fontSize: "11px" }}
                                >
                                  ✓
                                </button>
                                <button
                                  type="button"
                                  className="sec"
                                  disabled={ocupado}
                                  onClick={() => setEdicaoAtiva(null)}
                                  style={{ height: "28px", padding: "0 7px", fontSize: "11px" }}
                                >
                                  ✕
                                </button>
                              </div>
                            ) : isContabilista ? (
                              <button
                                type="button"
                                onClick={() => setEdicaoAtiva({ pedidoId: p.id, campo: "venda", valor: String(resumo.venda) })}
                                style={{
                                  background: "transparent",
                                  border: "none",
                                  padding: 0,
                                  marginTop: "2px",
                                  color: "var(--txt-heading)",
                                  fontWeight: 800,
                                  fontSize: "13px",
                                  cursor: "pointer",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                  fontVariantNumeric: "tabular-nums",
                                }}
                              >
                                <span>{kz(resumo.venda)}</span>
                                <span style={{ fontSize: "10px", color: "var(--mut)" }}>✎</span>
                              </button>
                            ) : (
                              <div style={{ fontWeight: 800, color: "var(--txt-heading)", marginTop: "2px", fontVariantNumeric: "tabular-nums" }}>
                                {kz(resumo.venda)}
                              </div>
                            )}
                          </div>

                          {isContabilista && (
                            <div style={{ textAlign: "right" }}>
                              <div style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                                Custo / Margem
                              </div>
                              {aEditarCusto ? (
                                <div style={{ display: "flex", alignItems: "center", gap: "4px", marginTop: "2px" }}>
                                  <input
                                    type="number"
                                    step="any"
                                    min="0"
                                    className="text-input"
                                    value={edicaoAtiva.valor}
                                    onChange={(e) => setEdicaoAtiva({ pedidoId: p.id, campo: "custo", valor: e.target.value })}
                                    style={{ width: "100%", height: "28px", fontSize: "13px", fontWeight: 700 }}
                                  />
                                  <button
                                    type="button"
                                    className="pri"
                                    disabled={ocupado}
                                    onClick={() => guardarValorContabilista(p, "custo", edicaoAtiva.valor)}
                                    style={{ height: "28px", padding: "0 8px", fontSize: "11px" }}
                                  >
                                    ✓
                                  </button>
                                  <button
                                    type="button"
                                    className="sec"
                                    disabled={ocupado}
                                    onClick={() => setEdicaoAtiva(null)}
                                    style={{ height: "28px", padding: "0 7px", fontSize: "11px" }}
                                  >
                                    ✕
                                  </button>
                                </div>
                              ) : (
                                <div style={{ marginTop: "2px", fontVariantNumeric: "tabular-nums" }}>
                                  <button
                                    type="button"
                                    onClick={() => setEdicaoAtiva({ pedidoId: p.id, campo: "custo", valor: String(resumo.custo) })}
                                    style={{
                                      background: "transparent",
                                      border: "none",
                                      padding: 0,
                                      color: "var(--mut)",
                                      fontSize: "11px",
                                      cursor: "pointer",
                                    }}
                                  >
                                    Custo: {kz(resumo.custo)} ✎
                                  </button>
                                  <div
                                    style={{
                                      fontSize: "11.5px",
                                      fontWeight: 700,
                                      color: resumo.lucro >= 0 ? "var(--status-pago-txt)" : "var(--status-pendente-txt)",
                                    }}
                                  >
                                    Margem: {kz(resumo.lucro)}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px" }}>
                            {bilhetes.map((b, idx) => (
                              <a
                                key={`${p.id}-m-bil-${idx}`}
                                href={b.url}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  padding: "4px 8px",
                                  borderRadius: "6px",
                                  textDecoration: "none",
                                  background: "var(--pri-light)",
                                  color: "var(--primary)",
                                  border: "1px solid var(--bd)",
                                }}
                              >PDF</a>
                            ))}
                            {comprovativos.map((comp, idx) => (
                              <a
                                key={`${p.id}-m-comp-${idx}`}
                                href={comp.url}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  padding: "4px 8px",
                                  borderRadius: "6px",
                                  textDecoration: "none",
                                  background: "rgba(16, 185, 129, 0.14)",
                                  color: "var(--status-pago-txt)",
                                  border: "1px solid var(--bd)",
                                }}
                              >
                                Comprovativo
                              </a>
                            ))}
                            <button
                              type="button"
                              className="sec"
                              disabled={aAnexarId === p.id}
                              onClick={() => {
                                pedidoUploadAlvoRef.current = p.id;
                                fileInputRef.current?.click();
                              }}
                              style={{ height: "26px", padding: "0 8px", fontSize: "11px" }}
                            >
                              {aAnexarId === p.id ? "A enviar..." : "+ Comprovativo"}
                            </button>
                          </div>

                          <div style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                            <button
                              type="button"
                              disabled={ocupado}
                              onClick={() => alternarPagamentoTotal(p)}
                              className={`badge-status ${
                                resumo.statusNormalizado === "Pago"
                                  ? "status-pago"
                                  : resumo.statusNormalizado === "Parcial"
                                  ? "status-parcial"
                                  : "status-pendente"
                              }`}
                              style={{
                                cursor: "pointer",
                                border: "none",
                                padding: "5px 10px",
                                fontSize: "11px",
                                fontWeight: 800,
                              }}
                            >
                              <span className="status-dot" />
                              <span>
                                {ocupado
                                  ? "A guardar..."
                                  : resumo.statusNormalizado === "Pago"
                                  ? "Pago"
                                  : resumo.statusNormalizado === "Parcial"
                                  ? "Parcial"
                                  : "Marcar Pago"}
                              </span>
                            </button>

                            <button
                              type="button"
                              className="sec"
                              disabled={ocupado}
                              onClick={() =>
                                setEdicaoAtiva({
                                  pedidoId: p.id,
                                  campo: "parcial",
                                  valor: String(resumo.pago > 0 ? resumo.pago : ""),
                                })
                              }
                              style={{ height: "26px", padding: "0 8px", fontSize: "11px" }}
                            >
                              Parcial
                            </button>
                          </div>
                        </div>

                        {aEditarParcial && (
                          <div style={{ display: "flex", flexDirection: "column", gap: "4px", paddingTop: "6px", borderTop: "1px solid var(--bd)" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                              <input
                                type="number"
                                step="any"
                                min="0"
                                className="text-input"
                                placeholder="Valor recebido"
                                value={edicaoAtiva.valor}
                                onChange={(e) => setEdicaoAtiva({ pedidoId: p.id, campo: "parcial", valor: e.target.value })}
                                style={{ flex: 1, height: "32px", fontSize: "14px", fontWeight: 700 }}
                              />
                              <button
                                type="button"
                                className="pri"
                                disabled={ocupado}
                                onClick={() => guardarPagamentoParcial(p, edicaoAtiva.valor)}
                                style={{ height: "34px", borderRadius: "9px", padding: "0 10px", fontSize: "12px" }}
                              >
                                ✓
                              </button>
                              <button
                                type="button"
                                className="sec"
                                disabled={ocupado}
                                onClick={() => setEdicaoAtiva(null)}
                                style={{ height: "32px", padding: "0 9px", fontSize: "12px" }}
                              >
                                ✕
                              </button>
                            </div>
                            <span style={{ fontSize: "11px", color: "var(--mut)" }}>
                              Venda: {kz(resumo.venda)} · Falta: {kz(Math.max(0, resumo.venda - normalizarValorMonetario(edicaoAtiva.valor)))}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
              )}

              {/* Paginação */}
              <div className="pagination-bar">
                <div className="crm-row">
                  <span>Linhas por página:</span>
                  <SelectCustom
                    className=""
                    value={String(limitePorPagina)}
                    onChange={(val) => setLimitePorPagina(Number(val))}
                    options={["10", "25", "50"]}
                    style={{
                      width: "auto",
                      minWidth: "68px",
                      background: "var(--bg)",
                      color: "var(--txt-heading)",
                      border: "1px solid var(--bd)",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "12px",
                    }}
                  />
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                  <span>
                    {filtrados.length === 0
                      ? "0 de 0"
                      : `${indiceInicio + 1}–${Math.min(indiceInicio + limitePorPagina, filtrados.length)} de ${filtrados.length}`}
                  </span>
                  <div className="crm-row-sm">
                    <button
                      type="button"
                      className="pagination-btn"
                      onClick={() => setPaginaAtual((p) => Math.max(1, p - 1))}
                      disabled={paginaAtual <= 1}
                    >
                      ‹
                    </button>
                    <span style={{ fontWeight: 700, color: "var(--txt-heading)" }}>
                      {paginaAtual} / {totalPaginas}
                    </span>
                    <button
                      type="button"
                      className="pagination-btn"
                      onClick={() => setPaginaAtual((p) => Math.min(totalPaginas, p + 1))}
                      disabled={paginaAtual >= totalPaginas}
                    >
                      ›
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          /* ============================================================
              ABA 2: EXTRATO CONSOLIDADO POR EMPRESA (B2B)
             ============================================================ */
          <>
            {/* KPIs Corporativos */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "12px" }}>
              <div style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "14px 16px" }}>
                <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>Total Emitido (Corporativo)</div>
                <div style={{ fontSize: "19px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", fontWeight: 800, color: "var(--txt-heading)", marginTop: "4px" }}>{kz(resumoCorporativo.emitido)}</div>
                <div style={{ fontSize: "11px", color: "var(--mut)", marginTop: "2px" }}>{extratosEmpresas.length} conta(s) listada(s)</div>
              </div>

              <div style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "14px 16px" }}>
                <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--status-pago-txt)", textTransform: "uppercase" }}>Total Recebido</div>
                <div style={{ fontSize: "19px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", fontWeight: 800, color: "var(--status-pago-txt)", marginTop: "4px" }}>{kz(resumoCorporativo.pago)}</div>
              </div>

              <div style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "14px 16px" }}>
                <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--status-pendente-txt)", textTransform: "uppercase" }}>Saldo em Aberto (A Cobrar)</div>
                <div style={{ fontSize: "19px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", fontWeight: 800, color: "var(--status-pendente-txt)", marginTop: "4px" }}>{kz(resumoCorporativo.aberto)}</div>
                <div style={{ fontSize: "11px", color: "var(--mut)", marginTop: "2px" }}>
                  {resumoCorporativo.empresasDevedoras} empresa(s) · {resumoCorporativo.bilhetesAbertos} bilhete(s)
                </div>
              </div>
            </div>

            {/* Filtros do Extrato Corporativo */}
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px", background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "12px" }}>
              <input
                className="text-input"
                value={buscaEmpresa}
                onChange={(e) => setBuscaEmpresa(e.target.value)}
                placeholder="Pesquisar empresa..."
                style={{ flex: "1 1 240px", height: "36px", fontSize: "13px" }}
              />

              <SelectCustom
                value={mesFiltro}
                onChange={setMesFiltro}
                options={[
                  { value: "todos", label: "Todos os Meses" },
                  ...mesesDisponiveis.map((m: any) => typeof m === "string" ? { value: m, label: m } : { value: m.valor || m.value || m, label: m.label || m }),
                ]}
                style={{ width: "170px", height: "36px", fontSize: "13px" }}
              />

              <SelectCustom
                value={bancoCobrancaB2B}
                onChange={setBancoCobrancaB2B}
                options={CONTAS_BANCARIAS_REAIS.map((c) => ({
                  value: c.banco,
                  label: `Banco: ${c.banco}`,
                }))}
                style={{ width: "195px", height: "36px", fontSize: "13px" }}
              />

              <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12.5px", fontWeight: 600, color: "var(--txt)", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={apenasComSaldoAberto}
                  onChange={(e) => setApenasComSaldoAberto(e.target.checked)}
                />
                <span>Apenas com saldo em aberto</span>
              </label>

              <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12.5px", fontWeight: 600, color: "var(--mut)", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={incluirParticularesNoExtrato}
                  onChange={(e) => setIncluirParticularesNoExtrato(e.target.checked)}
                />
                <span>Incluir particulares</span>
              </label>
            </div>

            {/* Lista de Extratos por Empresa */}
            {aCarregar ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }} aria-busy="true" aria-label="A consolidar extratos por empresa">
                {[1, 2, 3].map((n) => (
                  <div key={n} style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px", flex: 1 }}>
                      <div className="skeleton" style={{ height: "16px", width: "220px", borderRadius: "6px" }} />
                      <div className="skeleton" style={{ height: "12px", width: "150px", borderRadius: "6px" }} />
                    </div>
                    <div className="skeleton" style={{ height: "28px", width: "120px", borderRadius: "8px" }} />
                  </div>
                ))}
              </div>
            ) : extratosEmpresas.length === 0 ? (
              <div style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px" }}>
                <EmptyState
                  icone="building"
                  titulo="Nenhuma conta corporativa encontrada"
                  descricao="Não existem extratos ou faturas corporativas correspondentes aos filtros atuais."
                />
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {extratosEmpresas.map((ex) => {
                  const aberta = Boolean(empresasExpandidas[ex.empresa]);
                  const temDivida = ex.saldoAberto > 0;

                  return (
                    <div
                      key={ex.empresa}
                      style={{
                        background: "var(--card)",
                        border: `1px solid ${temDivida ? "rgba(244, 63, 94, 0.28)" : "var(--bd)"}`,
                        borderRadius: "14px",
                        overflow: "hidden",
                      }}
                    >
                      {/* Cabeçalho do Cartão da Empresa */}
                      <div
                        style={{
                          padding: "16px 18px",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "14px",
                        }}
                      >
                        <div style={{ display: "flex", flexDirection: "column", gap: "4px", minWidth: "220px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                            <span style={{ fontSize: "16px", fontWeight: 800, color: "var(--txt-heading)" }}>
                              {ex.empresa}
                            </span>
                            <span className={`badge-status ${temDivida ? "status-pendente" : "status-pago"}`}>
                              <span className="status-dot" />
                              <span>{temDivida ? `${ex.bilhetesPendentesCount} pendente(s)` : "Conta Liquidada"}</span>
                            </span>
                          </div>
                          <div style={{ fontSize: "12px", color: "var(--mut)" }}>
                            {ex.totalBilhetes} bilhete(s) emitido(s) · {ex.bilhetesPagos} pago(s)
                          </div>
                        </div>

                        {/* Valores Consolidados */}
                        <div style={{ display: "flex", alignItems: "center", gap: "22px", flexWrap: "wrap" }}>
                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontSize: "10.5px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>Total Emitido</div>
                            <div className="crm-card-title">{kz(ex.totalEmitido)}</div>
                          </div>

                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontSize: "10.5px", fontWeight: 700, color: "var(--status-pago-txt)", textTransform: "uppercase" }}>Valor Pago</div>
                            <div style={{ fontSize: "14px", fontWeight: 800, color: "var(--status-pago-txt)" }}>{kz(ex.totalPago)}</div>
                          </div>

                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontSize: "10.5px", fontWeight: 700, color: temDivida ? "var(--status-pendente-txt)" : "var(--mut)", textTransform: "uppercase" }}>
                              Saldo em Aberto
                            </div>
                            <div style={{ fontSize: "15px", fontWeight: 800, color: temDivida ? "var(--status-pendente-txt)" : "var(--mut)" }}>
                              {kz(ex.saldoAberto)}
                            </div>
                          </div>

                          {/* Ações Rápidas da Empresa */}
                          <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                            <button
                              type="button"
                              className="sec"
                              onClick={() => {
                                abrirExtratoEmpresaParaPdf(ex, {
                                  mesFiltro,
                                  emitidoPor: nome,
                                  bancoSelecionado: bancoCobrancaB2B,
                                });
                              }}
                              style={{ height: "34px", borderRadius: "9px", padding: "0 10px", fontSize: "11.5px", display: "inline-flex", alignItems: "center", gap: "5px", fontWeight: 700 }}
                              title={`Imprimir ou guardar Extrato PDF com IBAN ${bancoCobrancaB2B}`}
                            >
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="6 9 6 2 18 2 18 9" />
                                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                                <rect x="6" y="14" width="12" height="8" />
                              </svg>
                              <span>Extrato PDF</span>
                            </button>

                            <button
                              type="button"
                              className="sec"
                              onClick={() => {
                                const msg = gerarMensagemCobrancaB2B(ex, {
                                  mesFiltro,
                                  bancoSelecionado: bancoCobrancaB2B,
                                });
                                window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
                              }}
                              style={{
                                height: "34px",
                                borderRadius: "9px",
                                padding: "0 10px",
                                fontSize: "11.5px",
                                fontWeight: 700,
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "5px",
                                color: "var(--status-pago-txt)",
                                borderColor: "rgba(16, 185, 129, 0.35)",
                                background: "rgba(16, 185, 129, 0.1)",
                              }}
                              title={`Abrir resumo consolidado no WhatsApp com IBAN ${bancoCobrancaB2B}`}
                            >
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.41a8.17 8.17 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24m4.52 11.66c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.13-1.06-.39-2.02-1.25-.75-.67-1.26-1.5-1.41-1.75-.15-.25-.02-.39.11-.51.11-.11.25-.29.37-.44.13-.14.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.56-1.34-.76-1.84-.2-.49-.4-.42-.56-.43h-.47c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1 0 1.24.9 2.44 1.03 2.61.13.17 1.78 2.71 4.3 3.8.6.26 1.07.41 1.44.53.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.11-.23-.17-.48-.3Z" />
                              </svg>
                              <span>{temDivida ? "Cobrar WA" : "WA"}</span>
                            </button>

                            <button
                              type="button"
                              className="sec"
                              onClick={async () => {
                                const msg = gerarMensagemCobrancaB2B(ex, {
                                  mesFiltro,
                                  bancoSelecionado: bancoCobrancaB2B,
                                });
                                try {
                                  await navigator.clipboard.writeText(msg);
                                  mostrarToast(`Resumo B2B de ${ex.empresa} (${bancoCobrancaB2B}) copiado!`, "sucesso");
                                } catch {
                                  mostrarToast("Não foi possível copiar o resumo.", "erro");
                                }
                              }}
                              style={{ height: "34px", width: "34px", borderRadius: "9px", padding: 0, display: "inline-flex", alignItems: "center", justifyContent: "center" }}
                              title={`Copiar texto de cobrança B2B com IBAN ${bancoCobrancaB2B}`}
                              aria-label="Copiar texto de cobrança"
                            >
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                                <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                              </svg>
                            </button>

                            {isContabilista && (
                              <button
                                type="button"
                                className="sec"
                                onClick={() => {
                                  const ficheiro = descarregarCsvContabilidade(ex.todosPedidos, {
                                    empresaFiltro: ex.isParticular ? "__particular__" : ex.empresa,
                                    pagamentoFiltro: "todos",
                                    mesFiltro,
                                  });
                                  mostrarToast(`Extrato de ${ex.empresa} exportado (${ficheiro}).`, "sucesso");
                                }}
                                style={{ height: "34px", borderRadius: "9px", padding: "0 10px", fontSize: "11.5px" }}
                                title="Exportar extrato completo desta empresa para Excel (CSV)"
                              >
                                Excel
                              </button>
                            )}

                            <button
                              type="button"
                              className="sec"
                              onClick={() => {
                                setEmpresaFiltro(ex.isParticular ? "__particular__" : ex.empresa);
                                setPagamentoFiltro("todos");
                                setAbaAtiva("emissoes");
                              }}
                              style={{ height: "34px", borderRadius: "9px", padding: "0 10px", fontSize: "11.5px" }}
                              title="Abrir todos os bilhetes desta empresa na tabela principal"
                            >
                              Ver Todos
                            </button>

                            {ex.pedidosPendentes.length > 0 && (
                              <button
                                type="button"
                                className={aberta ? "sec" : "pri"}
                                onClick={() =>
                                  setEmpresasExpandidas((prev) => ({
                                    ...prev,
                                    [ex.empresa]: !prev[ex.empresa],
                                  }))
                                }
                                style={{ height: "34px", borderRadius: "9px", padding: "0 12px", fontSize: "11.5px", fontWeight: 700 }}
                              >
                                {aberta
                                  ? "Ocultar Pendentes ▲"
                                  : `Bilhetes Pendentes (${ex.pedidosPendentes.length}) ▼`}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Sub-Tabela Expansível: Lista de Bilhetes Pendentes da Empresa */}
                      {aberta && ex.pedidosPendentes.length > 0 && (
                        <div style={{ borderTop: "1px solid var(--bd)", background: "var(--bg-subtle)", overflowX: "auto" }}>
                          <table className="data-table">
                            <thead>
                              <tr>
                                <th>Data</th>
                                <th>Passageiro</th>
                                <th>PNR</th>
                                <th>Nº do Bilhete</th>
                                <th>Documentos</th>
                                <th style={{ textAlign: "right" }}>Preço de Venda</th>
                                <th style={{ textAlign: "right" }}>Já Pago</th>
                                <th style={{ textAlign: "right" }}>Saldo em Aberto</th>
                                <th style={{ textAlign: "right" }}>Liquidar</th>
                              </tr>
                            </thead>
                            <tbody>
                              {ex.pedidosPendentes.map((p: PedidoContabilidade) => {
                                const resumo = obterResumoLinhaFinanceira(p);
                                const bilhetes = p.Bilhete || [];
                                const comprovativos = p.Comprovativo || p.Faturas || [];
                                const ocupado = aAtualizarId === p.id;

                                return (
                                  <tr key={p.id}>
                                    <td style={{ fontSize: "12px", color: "var(--mut)", whiteSpace: "nowrap" }}>
                                      {formatarDia(p["Data de Emissão"] || p["Data de Solicitação"] || p.criadoEm)}
                                    </td>
                                    <td style={{ fontSize: "12.5px", fontWeight: 700, color: "var(--txt-heading)" }}>
                                      {obterNomePassageiro(p)}
                                    </td>
                                    <td>
                                      <span
                                        style={{
                                          fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums",
                                          fontSize: "11.5px",
                                          fontWeight: 800,
                                          padding: "2px 6px",
                                          borderRadius: "4px",
                                          background: "var(--input-bg)",
                                          border: "1px solid var(--bd)",
                                        }}
                                      >
                                        {p["PNR/Ref"] || "—"}
                                      </span>
                                    </td>
                                    <td style={{ fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", fontSize: "12px", color: "var(--txt)" }}>
                                      {p["Número do Bilhete"] || "—"}
                                    </td>
                                    <td>
                                      <div style={{ display: "flex", alignItems: "center", gap: "5px", flexWrap: "wrap" }}>
                                        {bilhetes.map((b, idx) => (
                                          <a
                                            key={`${p.id}-ex-bil-${idx}`}
                                            href={b.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            style={{
                                              fontSize: "10.5px",
                                              fontWeight: 700,
                                              padding: "2px 7px",
                                              borderRadius: "5px",
                                              textDecoration: "none",
                                              background: "var(--pri-light)",
                                              color: "var(--primary)",
                                              border: "1px solid var(--bd)",
                                            }}
                                          >
                                            Bilhete
                                          </a>
                                        ))}
                                        {comprovativos.map((c, idx) => (
                                          <a
                                            key={`${p.id}-ex-comp-${idx}`}
                                            href={c.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            style={{
                                              fontSize: "10.5px",
                                              fontWeight: 700,
                                              padding: "2px 7px",
                                              borderRadius: "5px",
                                              textDecoration: "none",
                                              background: "rgba(16, 185, 129, 0.14)",
                                              color: "var(--status-pago-txt)",
                                              border: "1px solid var(--bd)",
                                            }}
                                          >
                                            Comprovativo
                                          </a>
                                        ))}
                                        <button
                                          type="button"
                                          className="sec"
                                          disabled={aAnexarId === p.id}
                                          onClick={() => {
                                            pedidoUploadAlvoRef.current = p.id;
                                            fileInputRef.current?.click();
                                          }}
                                          style={{ height: "23px", padding: "0 7px", fontSize: "10.5px" }}
                                        >
                                          {aAnexarId === p.id ? "..." : "+ Anexo"}
                                        </button>
                                      </div>
                                    </td>
                                    <td style={{ textAlign: "right", fontSize: "12.5px", fontWeight: 700, whiteSpace: "nowrap" }}>
                                      {kz(resumo.venda)}
                                    </td>
                                    <td style={{ textAlign: "right", fontSize: "12px", color: "var(--status-pago-txt)", whiteSpace: "nowrap" }}>
                                      {kz(resumo.pago)}
                                    </td>
                                    <td style={{ textAlign: "right", fontSize: "12.5px", fontWeight: 800, color: "var(--status-pendente-txt)", whiteSpace: "nowrap" }}>
                                      {kz(resumo.pendente)}
                                    </td>
                                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                                      <button
                                        type="button"
                                        disabled={ocupado}
                                        onClick={() => alternarPagamentoTotal(p)}
                                        className="badge-status status-pendente"
                                        style={{ cursor: "pointer", border: "none", padding: "4px 9px", fontSize: "10.5px", fontWeight: 800 }}
                                        title="Marcar este bilhete como Pago na totalidade"
                                      >
                                        <span className="status-dot" />
                                        <span>{ocupado ? "A guardar..." : "Marcar Pago"}</span>
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

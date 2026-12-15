"use client";
import BarraSuperior from "@/components/BarraSuperior";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import MenuUtilizador from "@/components/MenuUtilizador";
import Notificacoes from "@/components/Notificacoes";

const Icons = {
  Hub: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
  Dashboard: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="7" height="9" x="3" y="3" rx="1" />
      <rect width="7" height="5" x="14" y="3" rx="1" />
      <rect width="7" height="9" x="14" y="12" rx="1" />
      <rect width="7" height="5" x="3" y="16" rx="1" />
    </svg>
  ),
  Pedidos: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M9 3v18" />
      <path d="M15 3v18" />
    </svg>
  ),
  Clientes: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  Tarefas: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 11 3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  ),
  Wiki: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z" />
      <path d="M6 6h10" />
      <path d="M6 10h10" />
    </svg>
  ),
  Wallet: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
      <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
    </svg>
  ),
  TrendingUp: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <polyline points="16 7 22 7 22 13" />
    </svg>
  ),
  AlertCircle: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  ),
  Percent: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="19" y1="5" x2="5" y2="19" />
      <circle cx="6.5" cy="6.5" r="2.5" />
      <circle cx="17.5" cy="17.5" r="2.5" />
    </svg>
  ),
  Plane: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l6 5.5-3.5 3.5-3.5-1L1 17l4 4 1-1 1-3.5 3.5-3.5 5.5 6l1.2-.7c.4-.2.7-.6.6-1.1Z" />
    </svg>
  ),
  Refresh: ({ spinning }: { spinning: boolean }) => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ animation: spinning ? "spin 0.8s linear infinite" : "none" }}
    >
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 21h5v-5" />
    </svg>
  ),
  Building: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="16" height="20" x="4" y="2" rx="2" ry="2" />
      <path d="M9 22v-4h6v4" />
      <path d="M8 6h.01" />
      <path d="M16 6h.01" />
      <path d="M12 6h.01" />
      <path d="M12 10h.01" />
      <path d="M12 14h.01" />
      <path d="M16 10h.01" />
      <path d="M16 14h.01" />
      <path d="M8 10h.01" />
      <path d="M8 14h.01" />
    </svg>
  ),
  Users: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  CreditCard: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="14" x="2" y="5" rx="2" />
      <line x1="2" x2="22" y1="10" y2="10" />
    </svg>
  ),
  Search: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  ),
};

const EMPRESAS_IGNORADAS_DASH = new Set([
  "geral",
  "particular",
  "luandagate",
  "luanda gate",
  "particulares",
  "individual",
  "sem empresa",
  "n/a",
  "na",
  "none",
  "-",
]);

function isEmpresaB2BDash(nome?: string): boolean {
  if (!nome) return false;
  const limpo = nome.trim().toLowerCase();
  return limpo.length > 0 && !EMPRESAS_IGNORADAS_DASH.has(limpo);
}

function normalizarIdNotion(id?: any): string {
  if (!id) return "";
  return String(id).replace(/-/g, "").toLowerCase().trim();
}

function normalizarChaveNome(nome?: any): string {
  if (!nome) return "";
  return String(nome)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extrairPaxDash(p: any): string {
  const ndp = p["Nome do Passageiro"];
  if (typeof ndp === "string" && ndp.trim()) return ndp.trim();
  const req = p["Requerente"];
  if (typeof req === "string" && req.trim()) return req.trim();
  const tit = p["Titulo do Pedido"] || p["Título do Pedido"] || "";
  if (typeof tit === "string" && tit.trim() && tit !== "Novo Pedido") {
    return tit.replace(/\s*\([A-Z0-9]+\)$/i, "").trim();
  }
  return "";
}

function converterMoeda(valor: any): number {
  if (valor == null) return 0;
  if (typeof valor === "number") return isNaN(valor) ? 0 : valor;
  const str = String(valor).replace(/[^\d.,]/g, "").trim();
  if (!str) return 0;
  if (str.includes(",") && str.includes(".")) {
    const limpo = str.replace(/\./g, "").replace(",", ".");
    return Number(limpo) || 0;
  }
  if (str.includes(",")) return Number(str.replace(",", ".")) || 0;
  return Number(str) || 0;
}

function obterPreco(p: any): number {
  const chavesPreco = [
    "Preço de Venda (AOA)",
    "Preço de Venda",
    "Preco de Venda",
    "Valor Pago (AOA)",
    "Total de Receita",
    "Valor Total",
    "Valor",
    "Preço",
  ];
  for (const k of chavesPreco) {
    if (p[k] !== undefined && p[k] !== null && p[k] !== "") {
      const v = converterMoeda(p[k]);
      if (v > 0) return v;
    }
  }
  return 0;
}

function obterCustoFornecedor(p: any): number {
  const chavesCusto = ["Custo Fornecedor (AOA)", "Custo do Fornecedor (AOA)", "Custo do Fornecedor", "Custo Fornecedor", "Custo"];
  for (const k of chavesCusto) {
    if (p[k] !== undefined && p[k] !== null && p[k] !== "") {
      const v = converterMoeda(p[k]);
      if (v > 0) return v;
    }
  }
  return 0;
}

function statusPgto(p: any): string {
  const v = p["Status de Pagamento"] || p["Status Pagamento"] || p["Pagamento"] || "";
  if (!v) return "Não Pago";
  const s = String(v).toLowerCase();
  if (s.includes("pago") && !s.includes("não") && !s.includes("nao")) return "Pago";
  if (s.includes("parcial")) return "Parcial";
  return "Não Pago";
}

const formatarAOA = (valor: number) =>
  new Intl.NumberFormat("pt-AO", { maximumFractionDigits: 0 }).format(Math.round(valor)) + " AOA";

async function carregarTodosPaginados(baseUrl: string): Promise<any[]> {
  const todos: any[] = [];
  let cursor: string | null = null;
  for (let i = 0; i < 50; i++) {
    const endpoint: string =
      `${baseUrl}?limit=5000` + (cursor ? "&cursor=" + encodeURIComponent(cursor) : "");
    const r: Response = await fetch(endpoint);
    if (!r.ok) break;
    const d: any = await r.json();
    todos.push(...(d.items || []));
    cursor = d.nextCursor || null;
    if (!cursor) break;
  }
  return todos;
}

export default function Dashboard({ nome, perfil }: { nome: string; perfil: string }) {
  const router = useRouter();
  const [pedidos, setPedidos] = useState<any[]>([]);
  const [clientes, setClientes] = useState<any[]>([]);
  const [aCarregar, setACarregar] = useState(true);
  const [temaEscuro, setTemaEscuro] = useState(true);
  const [periodo, setPeriodo] = useState<"hoje" | "7d" | "mes" | "ano" | "todos">("mes");
  const [podeVerCustos, setPodeVerCustos] = useState(perfil === "supervisor");

  useEffect(() => {
    if (perfil === "supervisor") {
      setPodeVerCustos(true);
      return;
    }
    let ativo = true;
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((r) => r.json())
      .then((d) => {
        if (!ativo) return;
        const ehSup = (d?.perfil || d?.role) === "supervisor";
        const perms = d?.permissoes || d?.utilizador?.permissoes;
        setPodeVerCustos(ehSup || perms?.verValoresFinanceiros !== false);
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [perfil]);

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

  const carregarDados = useCallback(async () => {
    setACarregar(true);
    try {
      const [todosPedidos, todosClientes] = await Promise.all([
        carregarTodosPaginados("/api/pedidos"),
        carregarTodosPaginados("/api/clientes"),
      ]);
      setPedidos(todosPedidos);
      setClientes(todosClientes);
    } catch {
      // Ignora erro silencioso
    } finally {
      setACarregar(false);
    }
  }, []);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const metricas = useMemo(() => {
    const agora = new Date();
    const toISODate = (d: Date) => d.toISOString().substring(0, 10);
    const hojeStr = toISODate(agora);

    const ontemDate = new Date(agora);
    ontemDate.setDate(agora.getDate() - 1);
    const ontemStr = toISODate(ontemDate);

    const seteDiasDate = new Date(agora);
    seteDiasDate.setDate(agora.getDate() - 6);
    const seteDiasStr = toISODate(seteDiasDate);

    const catorzeDiasDate = new Date(agora);
    catorzeDiasDate.setDate(agora.getDate() - 13);
    const catorzeDiasStr = toISODate(catorzeDiasDate);

    const anoAtual = hojeStr.substring(0, 4);
    const anoAnterior = String(Number(anoAtual) - 1);
    const mesAtual = hojeStr.substring(0, 7);

    const mesAntDate = new Date(agora.getFullYear(), agora.getMonth() - 1, 1);
    const mesAnterior = `${mesAntDate.getFullYear()}-${String(mesAntDate.getMonth() + 1).padStart(2, "0")}`;

    const extrairDataPedido = (p: any): string => {
      const raw =
        p["Data de Emissão"]?.inicio ||
        p["Data de Emissão"] ||
        p["Data de Ida"]?.inicio ||
        p["Data de Ida"] ||
        p.criadoEm ||
        "";
      return String(raw).substring(0, 10);
    };

    // Indexa empresas B2B válidas a partir da base de Clientes
    const mapaEmpresaPorId = new Map<string, string>();
    const mapaEmpresaPorNome = new Map<string, string>();

    clientes.forEach((c: any) => {
      const rawEmp = typeof c.Empresa === "string" ? c.Empresa.trim() : "";
      const tipoCli = String(c["Tipo de Cliente"] || "").toLowerCase();
      const nomeCli = String(c["Nome do Cliente"] || "").trim();
      const candidata = rawEmp || (tipoCli.includes("empresa") ? nomeCli : "");
      const empFinal = isEmpresaB2BDash(candidata) ? candidata : "";

      if (empFinal) {
        const idNorm = normalizarIdNotion(c.id);
        if (idNorm) mapaEmpresaPorId.set(idNorm, empFinal);
        const nomeNorm = normalizarChaveNome(nomeCli);
        if (nomeNorm) mapaEmpresaPorNome.set(nomeNorm, empFinal);
      }
    });

    const resolverEmpresa = (p: any): string => {
      if (typeof p["Empresa"] === "string" && isEmpresaB2BDash(p["Empresa"])) {
        return p["Empresa"].trim();
      }
      if (Array.isArray(p["Cliente"])) {
        for (const c of p["Cliente"]) {
          if (c && typeof c === "object") {
            const empRel = String(c.Empresa || c.empresa || "").trim();
            if (isEmpresaB2BDash(empRel)) return empRel;
            const byId = mapaEmpresaPorId.get(normalizarIdNotion(c.id));
            if (byId) return byId;
            const byRel = mapaEmpresaPorNome.get(normalizarChaveNome(c.nome || c.name));
            if (byRel) return byRel;
          } else if (typeof c === "string") {
            const byId = mapaEmpresaPorId.get(normalizarIdNotion(c));
            if (byId) return byId;
          }
        }
      }
      const pax = extrairPaxDash(p);
      return mapaEmpresaPorNome.get(normalizarChaveNome(pax)) || "";
    };

    const ativos = pedidos.filter((p) => p["Status do Pedido"] !== "Arquivado");

    let lista = ativos;
    let listaAnterior: any[] = [];

    if (periodo === "hoje") {
      lista = ativos.filter((p) => extrairDataPedido(p) === hojeStr);
      listaAnterior = ativos.filter((p) => extrairDataPedido(p) === ontemStr);
    } else if (periodo === "7d") {
      lista = ativos.filter((p) => {
        const dt = extrairDataPedido(p);
        return dt >= seteDiasStr && dt <= hojeStr;
      });
      listaAnterior = ativos.filter((p) => {
        const dt = extrairDataPedido(p);
        return dt >= catorzeDiasStr && dt < seteDiasStr;
      });
    } else if (periodo === "mes") {
      lista = ativos.filter((p) => extrairDataPedido(p).startsWith(mesAtual));
      listaAnterior = ativos.filter((p) => extrairDataPedido(p).startsWith(mesAnterior));
    } else if (periodo === "ano") {
      lista = ativos.filter((p) => extrairDataPedido(p).startsWith(anoAtual));
      listaAnterior = ativos.filter((p) => extrairDataPedido(p).startsWith(anoAnterior));
    }

    // Cálculo do período anterior para badges de variação percentual
    let fatAnterior = 0;
    let lucroAnterior = 0;
    let recebidoAnterior = 0;
    listaAnterior.forEach((p) => {
      const v = obterPreco(p);
      const c = obterCustoFornecedor(p);
      const st = statusPgto(p);
      if (v > 0) {
        fatAnterior += v;
        if (st === "Pago") recebidoAnterior += v;
        if (c > 0) lucroAnterior += v - c;
      }
    });

    const calcDelta = (atual: number, anterior: number): number | null => {
      if (periodo === "todos" || anterior <= 0) return null;
      return ((atual - anterior) / anterior) * 100;
    };

    let faturacaoTotal = 0;
    let valorRecebido = 0;
    let valorPorReceber = 0;
    let lucroLiquidoReal = 0;
    let vendasComCusto = 0;
    let totalPagos = 0;
    let totalPendentes = 0;
    let bilhetesComValor = 0;
    let pendentesCriticos7d = 0;
    let valorPendentesCriticos7d = 0;

    let faturacaoB2B = 0;
    let faturacaoParticulares = 0;
    let qtdB2B = 0;
    let qtdParticulares = 0;

    const ciasMap: Record<string, { bilhetes: number; valor: number }> = {};
    const rotasMap: Record<string, number> = {};
    const canaisMap: Record<string, { bilhetes: number; valor: number }> = {};
    const empresasMap: Record<string, { nome: string; bilhetes: number; valor: number; pendente: number }> = {};
    const agentesMap: Record<string, { bilhetes: number; valor: number; lucro: number; pagos: number; pendentes: number }> = {};
    const serieMap: Record<string, { label: string; fat: number; lucro: number; qtd: number }> = {};

    // Pré-popular buckets da série temporal para continuidade visual
    if (periodo === "hoje" || periodo === "7d") {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(agora);
        d.setDate(agora.getDate() - i);
        const key = toISODate(d);
        const lbl = `${key.substring(8, 10)}/${key.substring(5, 7)}`;
        serieMap[key] = { label: lbl, fat: 0, lucro: 0, qtd: 0 };
      }
    } else if (periodo === "mes") {
      const diasNoMes = new Date(agora.getFullYear(), agora.getMonth() + 1, 0).getDate();
      for (let dia = 1; dia <= diasNoMes; dia++) {
        const key = `${mesAtual}-${String(dia).padStart(2, "0")}`;
        serieMap[key] = { label: String(dia).padStart(2, "0"), fat: 0, lucro: 0, qtd: 0 };
      }
    } else {
      const nomesMeses = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
      for (let i = 11; i >= 0; i--) {
        const d = new Date(agora.getFullYear(), agora.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        serieMap[key] = { label: nomesMeses[d.getMonth()], fat: 0, lucro: 0, qtd: 0 };
      }
    }

    const baseEvolucao = periodo === "hoje"
      ? ativos.filter((p) => {
          const dt = extrairDataPedido(p);
          return dt >= seteDiasStr && dt <= hojeStr;
        })
      : lista;

    baseEvolucao.forEach((p) => {
      const dt = extrairDataPedido(p);
      if (!dt) return;
      const v = obterPreco(p);
      const c = obterCustoFornecedor(p);
      const l = v > 0 && c > 0 ? Math.max(0, v - c) : 0;
      const bucketKey = periodo === "ano" || periodo === "todos" ? dt.substring(0, 7) : dt;
      if (serieMap[bucketKey]) {
        serieMap[bucketKey].fat += v;
        serieMap[bucketKey].lucro += l;
        serieMap[bucketKey].qtd += 1;
      }
    });

    lista.forEach((p) => {
      const valor = obterPreco(p);
      const custo = obterCustoFornecedor(p);
      const st = statusPgto(p);
      const isPago = st === "Pago";
      const dtPed = extrairDataPedido(p);

      // Classificação B2B Corporativo vs. Passageiros Particulares
      const empCliente = resolverEmpresa(p);
      if (empCliente) {
        qtdB2B += 1;
        faturacaoB2B += valor;
      } else {
        qtdParticulares += 1;
        faturacaoParticulares += valor;
      }

      if (valor > 0) {
        faturacaoTotal += valor;
        bilhetesComValor++;

        let pendenteDeste = 0;
        if (isPago) {
          valorRecebido += valor;
        } else {
          const pagoParcial = converterMoeda(p["Valor Pago (AOA)"]);
          if (st === "Parcial" && pagoParcial > 0 && pagoParcial < valor) {
            valorRecebido += pagoParcial;
            pendenteDeste = valor - pagoParcial;
          } else {
            pendenteDeste = valor;
          }
          valorPorReceber += pendenteDeste;

          if (dtPed && dtPed <= seteDiasStr) {
            pendentesCriticos7d += 1;
            valorPendentesCriticos7d += pendenteDeste;
          }
        }

        if (custo > 0) {
          lucroLiquidoReal += valor - custo;
          vendasComCusto += valor;
        }
      }

      if (isPago) totalPagos++;
      else totalPendentes++;

      // Companhia Aérea
      const cia = String(p["Companhia Aérea"] || "Outra").trim() || "Outra";
      if (!ciasMap[cia]) ciasMap[cia] = { bilhetes: 0, valor: 0 };
      ciasMap[cia].bilhetes += 1;
      ciasMap[cia].valor += valor;

      // Rota
      const rota = String(p["Rota"] || "").trim();
      if (rota && rota !== "—") {
        rotasMap[rota] = (rotasMap[rota] || 0) + 1;
      }

      // Canal de Emissão
      const canal = String(p["Canal de Emissão"] || "IATA / BSP Direto").trim();
      if (!canaisMap[canal]) canaisMap[canal] = { bilhetes: 0, valor: 0 };
      canaisMap[canal].bilhetes += 1;
      canaisMap[canal].valor += valor;

      // Empresa Cliente (B2B)
      const emp = resolverEmpresa(p);
      if (emp) {
        const chaveEmp = emp.toLowerCase();
        if (!empresasMap[chaveEmp]) {
          empresasMap[chaveEmp] = { nome: emp, bilhetes: 0, valor: 0, pendente: 0 };
        }
        empresasMap[chaveEmp].bilhetes += 1;
        empresasMap[chaveEmp].valor += valor;
        if (!isPago && valor > 0) {
          empresasMap[chaveEmp].pendente += valor;
        }
      }

      // Agente / Operador
      let ag = "Equipa Luandagate";
      const resp = p["Responsável"] || p["Agente"];
      if (Array.isArray(resp) && resp.length > 0) {
        ag = resp[0]?.nome || resp[0]?.name || String(resp[0]);
      } else if (typeof resp === "string" && resp.trim()) {
        ag = resp.trim();
      }

      if (!agentesMap[ag]) agentesMap[ag] = { bilhetes: 0, valor: 0, lucro: 0, pagos: 0, pendentes: 0 };
      agentesMap[ag].bilhetes += 1;
      agentesMap[ag].valor += valor;
      if (valor > 0 && custo > 0) {
        agentesMap[ag].lucro += valor - custo;
      }
      if (isPago) agentesMap[ag].pagos += 1;
      else agentesMap[ag].pendentes += 1;
    });

    const rankingCias = Object.entries(ciasMap)
      .map(([nome, d]) => ({ nome, ...d }))
      .sort((a, b) => b.valor - a.valor || b.bilhetes - a.bilhetes);

    const rankingRotas = Object.entries(rotasMap)
      .map(([rota, total]) => ({ rota, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);

    const rankingCanais = Object.entries(canaisMap)
      .map(([nome, d]) => ({ nome, ...d }))
      .sort((a, b) => b.valor - a.valor || b.bilhetes - a.bilhetes);

    const rankingEmpresas = Object.values(empresasMap).sort(
      (a, b) => b.valor - a.valor || b.bilhetes - a.bilhetes
    );

    const rankingAgentes = Object.entries(agentesMap)
      .map(([nome, d]) => ({ nome, ...d }))
      .sort((a, b) => b.valor - a.valor || b.bilhetes - a.bilhetes);

    const serieTemporal = Object.values(serieMap);
    const maxSerieFat = Math.max(1, ...serieTemporal.map((s) => s.fat));

    const ticketMedio = bilhetesComValor > 0 ? faturacaoTotal / bilhetesComValor : 0;
    const margemMedia = vendasComCusto > 0 ? (lucroLiquidoReal / vendasComCusto) * 100 : 0;
    const taxaLiquidacao = faturacaoTotal > 0 ? (valorRecebido / faturacaoTotal) * 100 : 0;

    return {
      totalBilhetes: lista.length,
      bilhetesComValor,
      bilhetesSemValor: lista.length - bilhetesComValor,
      faturacaoTotal,
      valorRecebido,
      valorPorReceber,
      lucroLiquidoReal,
      margemMedia,
      ticketMedio,
      totalPagos,
      totalPendentes,
      pendentesCriticos7d,
      valorPendentesCriticos7d,
      taxaLiquidacao,
      deltaFaturacao: calcDelta(faturacaoTotal, fatAnterior),
      deltaRecebido: calcDelta(valorRecebido, recebidoAnterior),
      deltaLucro: calcDelta(lucroLiquidoReal, lucroAnterior),
      faturacaoB2B,
      faturacaoParticulares,
      qtdB2B,
      qtdParticulares,
      serieTemporal,
      maxSerieFat,
      rankingCias,
      rankingRotas,
      rankingCanais,
      rankingEmpresas,
      rankingAgentes,
    };
  }, [pedidos, clientes, periodo]);

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "var(--bg)", display: "flex", flexDirection: "column" }}>
      {/* 1. Header Global Alinhado com Spotlight Ctrl+K */}
      <BarraSuperior nome={nome} perfil={perfil} temaEscuro={temaEscuro} onAlternarTema={alternarTema} placeholderBusca="Pesquisar PNR, cliente..." />

      {/* 2. Conteúdo do Dashboard Executivo */}
      <main className="view-container" style={{ flex: 1, maxWidth: "1200px", margin: "0 auto", width: "100%", paddingBottom: "64px" }}>

        {/* Topo Executivo com Seletor de Período Granular */}
        <div
          style={{
            margin: "18px 0 22px 0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
              <span style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "1px", color: "var(--primary)" }}>
                Sala de Comando · Luandagate
              </span>
              <span style={{ color: "var(--bd)" }}>·</span>
              <span style={{ fontSize: "11px", fontWeight: 600, color: "var(--mut)" }}>
                Performance de Bilhética Aérea, Caixa & Carteira Corporativa
              </span>
            </div>
            <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 800, color: "var(--txt-heading)", letterSpacing: "-0.5px" }}>
              Dashboard Executivo
            </h1>
          </div>

          <div className="dashboard-period-bar" style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <div style={{ display: "inline-flex", alignItems: "center", height: "34px", background: "var(--input-bg)", padding: "2px", borderRadius: "9px", border: "1px solid var(--bd)" }}>
              {[
                { id: "hoje", label: "Hoje" },
                { id: "7d", label: "7 Dias" },
                { id: "mes", label: "Mês Corrente" },
                { id: "ano", label: "Ano" },
                { id: "todos", label: "Histórico" },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriodo(p.id as any)}
                  style={{
                    border: "none",
                    background: periodo === p.id ? "var(--card)" : "transparent",
                    color: periodo === p.id ? "var(--primary)" : "var(--mut)",
                    fontWeight: periodo === p.id ? 700 : 600,
                    boxShadow: periodo === p.id ? "var(--shadow-sm)" : "none",
                    borderRadius: "7px",
                    height: "28px",
                    padding: "0 12px",
                    display: "inline-flex",
                    alignItems: "center",
                    fontSize: "12px",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    transition: "all 0.15s ease",
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <button type="button"
              className="sec"
              onClick={carregarDados}
              disabled={aCarregar}
              title="Sincronizar Métricas"
              style={{ padding: "0 10px", height: "34px", borderRadius: "9px" }}
            >
              <Icons.Refresh spinning={aCarregar} />
            </button>
          </div>
        </div>

        {/* 1. Grelha de 4 KPIs Executivos com Deltas e Saúde de Caixa */}
        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(255px, 1fr))",
            gap: "14px",
            marginBottom: "20px",
          }}
        >
          {/* KPI 1: Faturação Registada */}
          <div
            style={{
              padding: "18px 20px",
              background: "var(--card)",
              border: "1px solid var(--bd)",
              borderRadius: "14px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "10px",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px" }}>
              <div>
                <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Faturação Registada
                </div>
                <div style={{ fontSize: "20px", fontWeight: 800, letterSpacing: "-0.3px", color: "var(--txt-heading)", marginTop: "4px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                  {aCarregar ? "..." : formatarAOA(metricas.faturacaoTotal)}
                </div>
              </div>
              <div
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "10px",
                  background: "rgba(59, 130, 246, 0.12)",
                  color: "var(--primary)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Icons.Wallet />
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", fontSize: "11px" }}>
              <span style={{ color: "var(--mut)" }}>
                {metricas.totalBilhetes} proc. · Ticket: <strong style={{ color: "var(--txt)", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>{formatarAOA(metricas.ticketMedio)}</strong>
              </span>
              {metricas.deltaFaturacao !== null && (
                <span
                  style={{
                    padding: "2px 6px",
                    borderRadius: "6px",
                    fontWeight: 700,
                    fontSize: "10.5px",
                    fontFamily: '"Source Code Pro", monospace',
                    background: metricas.deltaFaturacao >= 0 ? "rgba(16, 185, 129, 0.14)" : "rgba(244, 63, 94, 0.14)",
                    color: metricas.deltaFaturacao >= 0 ? "var(--status-pago-txt)" : "var(--status-pendente-txt)",
                  }}
                >
                  {metricas.deltaFaturacao >= 0 ? "+" : ""}{metricas.deltaFaturacao.toFixed(0)}%
                </span>
              )}
            </div>
          </div>

          {/* KPI 2: Recebido & Liquidado + Barra de Liquidação */}
          <div
            style={{
              padding: "18px 20px",
              background: "var(--card)",
              border: "1px solid var(--bd)",
              borderRadius: "14px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "10px",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px" }}>
              <div>
                <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Recebido & Liquidado
                </div>
                <div style={{ fontSize: "20px", fontWeight: 800, letterSpacing: "-0.3px", color: "var(--status-pago-txt)", marginTop: "4px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                  {aCarregar ? "..." : formatarAOA(metricas.valorRecebido)}
                </div>
              </div>
              <div
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "10px",
                  background: "rgba(16, 185, 129, 0.12)",
                  color: "var(--status-pago-txt)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Icons.Percent />
              </div>
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "var(--mut)", marginBottom: "5px" }}>
                <span>Taxa de liquidação</span>
                <strong style={{ color: "var(--status-pago-txt)", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                  {metricas.taxaLiquidacao.toFixed(1)}%
                </strong>
              </div>
              <div style={{ height: "5px", background: "var(--input-bg)", borderRadius: "999px", overflow: "hidden" }}>
                <div
                  style={{
                    height: "100%",
                    width: `${Math.min(100, Math.max(0, metricas.taxaLiquidacao))}%`,
                    background: "var(--status-pago-txt)",
                    borderRadius: "999px",
                    transition: "width 0.35s ease",
                  }}
                />
              </div>
            </div>
          </div>

          {/* KPI 3: Por Cobrar (Contas a Receber + Alerta Vencidos +7d) */}
          <div
            onClick={() => router.push("/pedidos")}
            style={{
              padding: "18px 20px",
              background: metricas.valorPorReceber > 0 ? "rgba(244, 63, 94, 0.05)" : "var(--card)",
              border: `1px solid ${metricas.valorPorReceber > 0 ? "rgba(244, 63, 94, 0.35)" : "var(--bd)"}`,
              borderRadius: "14px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "10px",
              boxShadow: "var(--shadow-sm)",
              cursor: "pointer",
            }}
            title="Clique para consultar os pedidos pendentes de pagamento"
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px" }}>
              <div>
                <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--status-pendente-txt)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Por Cobrar (Pendente)
                </div>
                <div style={{ fontSize: "20px", fontWeight: 800, letterSpacing: "-0.3px", color: "var(--status-pendente-txt)", marginTop: "4px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                  {aCarregar ? "..." : formatarAOA(metricas.valorPorReceber)}
                </div>
              </div>
              <div
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "10px",
                  background: "rgba(244, 63, 94, 0.12)",
                  color: "var(--status-pendente-txt)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Icons.AlertCircle />
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", fontSize: "11px" }}>
              <span style={{ color: "var(--mut)" }}>
                {metricas.totalPendentes} pendentes ({metricas.totalPagos} pagos)
              </span>
              {metricas.pendentesCriticos7d > 0 && (
                <span
                  style={{
                    padding: "2px 6px",
                    borderRadius: "6px",
                    fontWeight: 700,
                    fontSize: "10.5px",
                    fontFamily: '"Source Code Pro", monospace',
                    background: "rgba(244, 63, 94, 0.16)",
                    color: "var(--status-pendente-txt)",
                  }}
                >
                  {metricas.pendentesCriticos7d} &gt; 7 dias
                </span>
              )}
            </div>
          </div>

          {/* KPI 4: Lucro Líquido Real */}
          {podeVerCustos && (
            <div
              style={{
                padding: "18px 20px",
                background: "var(--card)",
                border: "1px solid var(--bd)",
                borderRadius: "14px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "10px",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px" }}>
                <div>
                  <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                    Lucro Líquido (Taxa Serviço)
                  </div>
                  <div style={{ fontSize: "20px", fontWeight: 800, letterSpacing: "-0.3px", color: metricas.lucroLiquidoReal > 0 ? "var(--status-parcial-txt)" : "var(--txt-heading)", marginTop: "4px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                    {aCarregar ? "..." : metricas.lucroLiquidoReal > 0 ? formatarAOA(metricas.lucroLiquidoReal) : "Pendente Custo"}
                  </div>
                </div>
                <div
                  style={{
                    width: "38px",
                    height: "38px",
                    borderRadius: "10px",
                    background: "rgba(245, 158, 11, 0.12)",
                    color: "var(--status-parcial-txt)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Icons.TrendingUp />
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", fontSize: "11px" }}>
                <span style={{ color: "var(--mut)" }}>
                  {metricas.margemMedia > 0 ? `Margem média: ${metricas.margemMedia.toFixed(1)}%` : "Lançar custos na Contabilidade"}
                </span>
                {metricas.deltaLucro !== null && (
                  <span
                    style={{
                      padding: "2px 6px",
                      borderRadius: "6px",
                      fontWeight: 700,
                      fontSize: "10.5px",
                      fontFamily: '"Source Code Pro", monospace',
                      background: metricas.deltaLucro >= 0 ? "rgba(245, 158, 11, 0.16)" : "rgba(244, 63, 94, 0.14)",
                      color: metricas.deltaLucro >= 0 ? "var(--status-parcial-txt)" : "var(--status-pendente-txt)",
                    }}
                  >
                    {metricas.deltaLucro >= 0 ? "+" : ""}{metricas.deltaLucro.toFixed(0)}%
                  </span>
                )}
              </div>
            </div>
          )}
        </section>

        {/* 2. Gráfico de Evolução Temporal + Mix de Receita (Aéreo vs. Vistos/Serviços) */}
        <section className="dashboard-chart-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 2fr) minmax(300px, 1fr)",
            gap: "18px",
            marginBottom: "22px",
          }}
        >
          {/* Gráfico de Evolução de Faturação vs Lucro */}
          <div
            style={{
              background: "var(--card)",
              border: "1px solid var(--bd)",
              borderRadius: "14px",
              padding: "20px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "16px",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
              <div>
                <div className="crm-card-title">
                  {podeVerCustos ? "Ritmo de Faturação & Margem" : "Ritmo de Faturação"}
                </div>
                <div style={{ fontSize: "11px", color: "var(--mut)", marginTop: "2px" }}>
                  {periodo === "hoje" || periodo === "7d"
                    ? "Evolução diária dos últimos 7 dias"
                    : periodo === "mes"
                    ? "Distribuição diária no mês corrente"
                    : "Evolução mensal (últimos 12 meses)"}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "11px", fontWeight: 600 }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", color: "var(--txt)" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "2px", background: "var(--pri)" }} />
                  Faturação
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", color: "var(--txt)" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "2px", background: "#eab308" }} />
                  Lucro
                </span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "flex-end", gap: "6px", height: "140px", paddingTop: "12px" }}>
              {metricas.serieTemporal.map((ponto, idx) => {
                const alturaFat = ponto.fat > 0 ? Math.max(8, Math.round((ponto.fat / metricas.maxSerieFat) * 110)) : 3;
                const alturaLucro = ponto.lucro > 0 ? Math.max(4, Math.round((ponto.lucro / metricas.maxSerieFat) * 110)) : 0;
                const mostrarLabel =
                  metricas.serieTemporal.length <= 14 ||
                  idx === 0 ||
                  idx === metricas.serieTemporal.length - 1 ||
                  idx % 3 === 0;

                return (
                  <div
                    key={idx}
                    title={podeVerCustos ? `${ponto.label}: Faturação ${formatarAOA(ponto.fat)} · Lucro ${formatarAOA(ponto.lucro)} (${ponto.qtd} proc.)` : `${ponto.label}: Faturação ${formatarAOA(ponto.fat)} (${ponto.qtd} proc.)`}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "6px",
                      cursor: "default",
                    }}
                  >
                    <div style={{ width: "100%", height: "114px", display: "flex", alignItems: "flex-end", justifyContent: "center", gap: "2px" }}>
                      <div
                        style={{
                          width: "100%",
                          maxWidth: "16px",
                          height: `${alturaFat}px`,
                          background: ponto.fat > 0 ? "var(--pri)" : "var(--input-bg)",
                          borderRadius: "4px 4px 2px 2px",
                          transition: "height 0.3s ease",
                        }}
                      />
                      {alturaLucro > 0 && (
                        <div
                          style={{
                            width: "5px",
                            height: `${alturaLucro}px`,
                            background: "#eab308",
                            borderRadius: "3px 3px 1px 1px",
                          }}
                        />
                      )}
                    </div>
                    <span style={{ fontSize: "9.5px", color: "var(--mut)", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", height: "12px" }}>
                      {mostrarLabel ? ponto.label : ""}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Segmentação de Carteira: Corporativo B2B vs. Particulares */}
          <div
            style={{
              background: "var(--card)",
              border: "1px solid var(--bd)",
              borderRadius: "14px",
              padding: "20px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "14px",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div>
              <div className="crm-card-title">
                Segmentação de Carteira
              </div>
              <div style={{ fontSize: "11px", color: "var(--mut)", marginTop: "2px" }}>
                Empresas B2B vs. Passageiros Particulares
              </div>
            </div>

            {(() => {
              const totalSeg = Math.max(1, metricas.faturacaoB2B + metricas.faturacaoParticulares);
              const pctB2B = metricas.faturacaoTotal > 0
                ? (metricas.faturacaoB2B / totalSeg) * 100
                : metricas.totalBilhetes > 0
                ? (metricas.qtdB2B / metricas.totalBilhetes) * 100
                : 0;
              const pctPart = Math.max(0, 100 - pctB2B);

              return (
                <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                  {/* Barra Segmentada */}
                  <div style={{ height: "10px", background: "var(--input-bg)", borderRadius: "999px", overflow: "hidden", display: "flex" }}>
                    <div style={{ width: `${pctB2B}%`, background: "var(--pri)", transition: "width 0.35s ease" }} />
                    <div style={{ width: `${pctPart}%`, background: "var(--status-pago-txt)", transition: "width 0.35s ease" }} />
                  </div>

                  {/* Linha 1: Corporativo B2B */}
                  <div style={{ padding: "10px 12px", background: "var(--input-bg)", borderRadius: "10px", border: "1px solid var(--bd)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 700, color: "var(--txt-heading)" }}>
                        <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--pri)" }} />
                        Corporativo B2B ({metricas.qtdB2B} bilhetes)
                      </span>
                      <span style={{ fontWeight: 800, color: "var(--primary)", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                        {pctB2B.toFixed(0)}%
                      </span>
                    </div>
                    <div style={{ fontSize: "13px", fontWeight: 800, color: "var(--txt-heading)", marginTop: "4px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                      {formatarAOA(metricas.faturacaoB2B)}
                    </div>
                  </div>

                  {/* Linha 2: Particulares */}
                  <div style={{ padding: "10px 12px", background: "var(--input-bg)", borderRadius: "10px", border: "1px solid var(--bd)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 700, color: "var(--txt-heading)" }}>
                        <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--status-pago-txt)" }} />
                        Particulares ({metricas.qtdParticulares} bilhetes)
                      </span>
                      <span style={{ fontWeight: 800, color: "var(--status-pago-txt)", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                        {pctPart.toFixed(0)}%
                      </span>
                    </div>
                    <div style={{ fontSize: "13px", fontWeight: 800, color: "var(--txt-heading)", marginTop: "4px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                      {formatarAOA(metricas.faturacaoParticulares)}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </section>

        {/* 3. Visualizações Comparativas: Companhias Aéreas + Rotas Principais */}
        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
            gap: "18px",
            marginBottom: "22px",
          }}
        >
          {/* Vendas por Companhia */}
          <div
            style={{
              background: "var(--card)",
              border: "1px solid var(--bd)",
              borderRadius: "14px",
              padding: "20px",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div className="crm-between">
              <div className="crm-row">
                <span style={{ color: "var(--primary)", display: "flex" }}><Icons.Plane /></span>
                <span className="crm-card-title">
                  Volume por Companhia Aérea
                </span>
              </div>
              <span className="crm-meta">
                {metricas.rankingCias.length} operadoras
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {metricas.rankingCias.slice(0, 6).map((c) => {
                const baseBarra =
                  c.valor > 0 && metricas.faturacaoTotal > 0
                    ? (c.valor / metricas.faturacaoTotal) * 100
                    : metricas.totalBilhetes > 0
                    ? (c.bilhetes / metricas.totalBilhetes) * 100
                    : 0;

                return (
                  <div key={c.nome} style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: "12px" }}>
                      <span style={{ fontWeight: 700, color: "var(--txt-heading)" }}>
                        {c.nome}{" "}
                        <span style={{ color: "var(--mut)", fontWeight: 500, fontSize: "11px" }}>
                          ({c.bilhetes} {c.bilhetes === 1 ? "bilhete" : "bilhetes"} · {baseBarra.toFixed(0)}%)
                        </span>
                      </span>
                      <span style={{ fontWeight: 800, color: "var(--txt-heading)", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                        {c.valor > 0 ? formatarAOA(c.valor) : `${c.bilhetes} pax`}
                      </span>
                    </div>

                    <div style={{ height: "7px", background: "var(--input-bg)", borderRadius: "999px", overflow: "hidden" }}>
                      <div
                        style={{
                          height: "100%",
                          width: `${Math.max(4, baseBarra)}%`,
                          background: "var(--pri)",
                          borderRadius: "999px",
                          transition: "width 0.4s ease",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Rotas Mais Vendidas */}
          <div
            style={{
              background: "var(--card)",
              border: "1px solid var(--bd)",
              borderRadius: "14px",
              padding: "20px",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div className="crm-between">
              <div className="crm-row">
                <span style={{ color: "var(--status-parcial-txt)", display: "flex" }}><Icons.Plane /></span>
                <span className="crm-card-title">
                  Rotas Mais Frequentes
                </span>
              </div>
              <span className="crm-meta">Clique para filtrar</span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {metricas.rankingRotas.length === 0 ? (
                <div style={{ padding: "24px", textAlign: "center", fontSize: "12px", color: "var(--mut)" }}>
                  Nenhuma rota registada neste período.
                </div>
              ) : (
                metricas.rankingRotas.map((r, i) => (
                  <div
                    key={r.rota}
                    onClick={() => router.push(`/pedidos?q=${encodeURIComponent(r.rota)}`)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 14px",
                      background: "var(--input-bg)",
                      borderRadius: "10px",
                      border: "1px solid var(--bd)",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span
                        style={{
                          width: "22px",
                          height: "22px",
                          borderRadius: "6px",
                          background: "var(--card)",
                          border: "1px solid var(--bd)",
                          color: "var(--primary)",
                          fontSize: "11px",
                          fontWeight: 800,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {i + 1}
                      </span>
                      <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--txt-heading)" }}>
                        {r.rota}
                      </span>
                    </div>

                    <span style={{ fontSize: "12px", fontWeight: 800, color: "var(--txt-heading)" }}>
                      {r.total} {r.total === 1 ? "viagem" : "viagens"}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* 4. Carteira Corporativa (Top Empresas B2B) + Canais de Emissão com Barras */}
        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
            alignItems: "start",
            gap: "18px",
            marginBottom: "22px",
          }}
        >
          {/* Contas Corporativas (B2B) */}
          <div
            style={{
              background: "var(--card)",
              border: "1px solid var(--bd)",
              borderRadius: "14px",
              padding: "20px",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div className="crm-between">
              <div className="crm-row">
                <span style={{ color: "var(--primary)", display: "flex" }}><Icons.Building /></span>
                <span className="crm-card-title">
                  Contas Corporativas (B2B)
                </span>
              </div>
              <Link href="/clientes" style={{ fontSize: "11px", fontWeight: 700, color: "var(--primary)", textDecoration: "none" }}>
                Gerir Empresas →
              </Link>
            </div>

            {metricas.rankingEmpresas.length === 0 ? (
              <div style={{ padding: "20px", textAlign: "center", fontSize: "12px", color: "var(--mut)", background: "var(--input-bg)", borderRadius: "10px" }}>
                Sem movimentos corporativos associados neste período.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {metricas.rankingEmpresas.slice(0, 6).map((emp) => (
                  <div
                    key={emp.nome}
                    onClick={() => router.push(`/clientes?q=${encodeURIComponent(emp.nome)}`)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 14px",
                      background: "var(--input-bg)",
                      borderRadius: "10px",
                      border: "1px solid var(--bd)",
                      cursor: "pointer",
                      gap: "10px",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--txt-heading)" }}>
                        {emp.nome}
                      </div>
                      <div className="crm-meta">
                        {emp.bilhetes} {emp.bilhetes === 1 ? "bilhete" : "bilhetes"}
                        {emp.pendente > 0 ? ` · Por cobrar: ${formatarAOA(emp.pendente)}` : " · Conta em dia"}
                      </div>
                    </div>

                    <span style={{ fontSize: "12px", fontWeight: 800, color: "var(--txt-heading)", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                      {emp.valor > 0 ? formatarAOA(emp.valor) : `${emp.bilhetes} pax`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Canais de Emissão & BSP */}
          <div
            style={{
              background: "var(--card)",
              border: "1px solid var(--bd)",
              borderRadius: "14px",
              padding: "20px",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div className="crm-between">
              <div className="crm-row">
                <span style={{ color: "var(--status-pago-txt)", display: "flex" }}><Icons.CreditCard /></span>
                <span className="crm-card-title">
                  Canais de Emissão & BSP
                </span>
              </div>
              <span className="crm-meta">Quota de emissão</span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {metricas.rankingCanais.map((canal) => {
                const quotaCanal =
                  metricas.faturacaoTotal > 0
                    ? (canal.valor / metricas.faturacaoTotal) * 100
                    : metricas.totalBilhetes > 0
                    ? (canal.bilhetes / metricas.totalBilhetes) * 100
                    : 0;

                return (
                  <div
                    key={canal.nome}
                    style={{
                      padding: "10px 14px",
                      background: "var(--input-bg)",
                      borderRadius: "10px",
                      border: "1px solid var(--bd)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <div>
                        <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--txt-heading)" }}>
                          {canal.nome}
                        </span>
                        <span style={{ fontSize: "11px", color: "var(--mut)", marginLeft: "6px" }}>
                          ({canal.bilhetes} un. · {quotaCanal.toFixed(0)}%)
                        </span>
                      </div>

                      <span style={{ fontSize: "12px", fontWeight: 800, color: "var(--status-pago-txt)", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                        {canal.valor > 0 ? formatarAOA(canal.valor) : `${canal.bilhetes} un.`}
                      </span>
                    </div>

                    <div style={{ height: "5px", background: "var(--card)", borderRadius: "999px", overflow: "hidden" }}>
                      <div
                        style={{
                          height: "100%",
                          width: `${Math.max(4, quotaCanal)}%`,
                          background: "var(--status-pago-txt)",
                          borderRadius: "999px",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bloco Integrado: Saúde de Cobrança & Aging */}
            <div style={{ marginTop: "4px", paddingTop: "14px", borderTop: "1px solid var(--bd)", display: "flex", flexDirection: "column", gap: "10px" }}>
              <div className="crm-between">
                <span style={{ fontSize: "12px", fontWeight: 800, color: "var(--txt-heading)" }}>
                  Saúde de Cobrança & Aging
                </span>
                <Link href="/pedidos" style={{ fontSize: "11px", fontWeight: 700, color: "var(--primary)", textDecoration: "none" }}>
                  Cobrar Pendentes →
                </Link>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                <div style={{ padding: "10px 12px", background: "var(--input-bg)", borderRadius: "10px", border: "1px solid var(--bd)" }}>
                  <div style={{ fontSize: "10.5px", color: "var(--mut)", fontWeight: 700 }}>LIQUIDADOS ({metricas.totalPagos})</div>
                  <div style={{ fontSize: "13px", fontWeight: 800, color: "var(--status-pago-txt)", marginTop: "3px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                    {formatarAOA(metricas.valorRecebido)}
                  </div>
                </div>

                <div style={{ padding: "10px 12px", background: "var(--input-bg)", borderRadius: "10px", border: "1px solid var(--bd)" }}>
                  <div style={{ fontSize: "10.5px", color: "var(--mut)", fontWeight: 700 }}>EM ABERTO &gt; 7 DIAS ({metricas.pendentesCriticos7d})</div>
                  <div style={{ fontSize: "13px", fontWeight: 800, color: "var(--status-pendente-txt)", marginTop: "3px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                    {formatarAOA(metricas.valorPendentesCriticos7d)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Tabela Executiva de Desempenho Comercial por Operador */}
        <section
          style={{
            background: "var(--card)",
            border: "1px solid var(--bd)",
            borderRadius: "14px",
            padding: "20px",
            display: "flex",
            flexDirection: "column",
            gap: "14px",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <div className="crm-between">
            <div className="crm-row">
              <span style={{ color: "var(--primary)", display: "flex" }}><Icons.Users /></span>
              <span className="crm-card-title">
                Desempenho Comercial por Operador
              </span>
            </div>
            <span className="crm-meta">
              Ranking por volume faturado
            </span>
          </div>

          <div className="dashboard-operadores-desktop" style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ minWidth: "210px", paddingRight: "16px" }}>Agente / Operador</th>
                  <th style={{ minWidth: "100px" }}>Processos</th>
                  <th style={{ minWidth: "140px", textAlign: "right" }}>Ticket Médio</th>
                  <th style={{ minWidth: "170px", textAlign: "right" }}>Volume Total</th>
                  <th style={{ minWidth: "150px", textAlign: "right" }}>{podeVerCustos ? "Lucro (Serviço)" : "Liquidação"}</th>
                  <th style={{ minWidth: "150px" }}>Liquidação</th>
                </tr>
              </thead>
              <tbody>
                {metricas.rankingAgentes.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: "24px", color: "var(--mut)" }}>
                      Sem dados de vendas registados neste período.
                    </td>
                  </tr>
                ) : (
                  metricas.rankingAgentes.map((ag) => {
                    const iniciais = ag.nome
                      .split(" ")
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((p) => p[0]?.toUpperCase())
                      .join("");
                    const quotaVol = metricas.faturacaoTotal > 0 ? (ag.valor / metricas.faturacaoTotal) * 100 : 0;
                    const ticketAg = ag.bilhetes > 0 ? ag.valor / ag.bilhetes : 0;

                    return (
                      <tr key={ag.nome}>
                        <td style={{ minWidth: "210px", paddingRight: "16px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <span
                              style={{
                                width: "28px",
                                height: "28px",
                                borderRadius: "8px",
                                background: "rgba(59, 130, 246, 0.14)",
                                color: "var(--primary)",
                                fontSize: "11px",
                                fontWeight: 800,
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0,
                              }}
                            >
                              {iniciais || "LG"}
                            </span>
                            <div>
                              <strong style={{ color: "var(--txt-heading)", display: "block" }}>{ag.nome}</strong>
                              <span style={{ fontSize: "10.5px", color: "var(--mut)" }}>
                                {quotaVol.toFixed(1)}% da faturação
                              </span>
                            </div>
                          </div>
                        </td>
                        <td style={{ fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", fontSize: "12.5px" }}>{ag.bilhetes} un.</td>
                        <td style={{ textAlign: "right", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", color: "var(--mut)", fontSize: "12px" }}>
                          {ticketAg > 0 ? formatarAOA(ticketAg) : "—"}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <strong style={{ color: "var(--txt-heading)", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", fontSize: "13px" }}>
                            {formatarAOA(ag.valor)}
                          </strong>
                        </td>
                        <td style={{ textAlign: "right", color: "var(--status-parcial-txt)", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", fontWeight: 700 }}>
                          {ag.lucro > 0 ? `+${formatarAOA(ag.lucro)}` : `${ag.bilhetes > 0 ? Math.round((ag.pagos / ag.bilhetes) * 100) : 0}% liquidado`}
                        </td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px" }}>
                            <span style={{ color: "var(--status-pago-txt)", fontWeight: 700 }}>
                              {ag.pagos} Pagos
                            </span>
                            <span style={{ color: "var(--bd)" }}>/</span>
                            <span style={{ color: "var(--status-pendente-txt)", fontWeight: 700 }}>
                              {ag.pendentes} Pend.
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="dashboard-operadores-mobile">
            {metricas.rankingAgentes.length === 0 ? (
              <div style={{ textAlign: "center", padding: "20px", color: "var(--mut)", fontSize: "13px" }}>
                Sem dados de vendas registados neste período.
              </div>
            ) : (
              metricas.rankingAgentes.map((ag) => {
                const iniciais = ag.nome
                  .split(" ")
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((p) => p[0]?.toUpperCase())
                  .join("");
                const quotaVol = metricas.faturacaoTotal > 0 ? (ag.valor / metricas.faturacaoTotal) * 100 : 0;
                const ticketAg = ag.bilhetes > 0 ? ag.valor / ag.bilhetes : 0;

                return (
                  <div
                    key={ag.nome}
                    style={{
                      background: "var(--bg)",
                      border: "1px solid var(--bd)",
                      borderRadius: "12px",
                      padding: "12px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                        <span
                          style={{
                            width: "28px",
                            height: "28px",
                            borderRadius: "8px",
                            background: "rgba(59, 130, 246, 0.14)",
                            color: "var(--primary)",
                            fontSize: "11px",
                            fontWeight: 800,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          {iniciais || "LG"}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ color: "var(--txt-heading)", fontSize: "13.5px", display: "block", lineHeight: 1.25 }}>
                            {ag.nome}
                          </strong>
                          <span style={{ fontSize: "11px", color: "var(--mut)" }}>
                            {ag.bilhetes} un. · {quotaVol.toFixed(1)}% da faturação
                          </span>
                        </div>
                      </div>
                      <strong
                        style={{
                          color: "var(--txt-heading)",
                          fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums",
                          fontSize: "13.5px",
                          whiteSpace: "nowrap",
                          flexShrink: 0,
                        }}
                      >
                        {formatarAOA(ag.valor)}
                      </strong>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        paddingTop: "8px",
                        borderTop: "1px solid var(--bd)",
                        fontSize: "11.5px",
                        gap: "8px",
                      }}
                    >
                      <span style={{ color: "var(--mut)" }}>
                        Ticket: <strong style={{ color: "var(--txt-heading)", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>{ticketAg > 0 ? formatarAOA(ticketAg) : "—"}</strong>
                      </span>
                      <div style={{ display: "flex", alignItems: "center", gap: "5px", whiteSpace: "nowrap" }}>
                        <span style={{ color: "var(--status-pago-txt)", fontWeight: 700 }}>{ag.pagos} Pagos</span>
                        <span style={{ color: "var(--bd)" }}>/</span>
                        <span style={{ color: "var(--status-pendente-txt)", fontWeight: 700 }}>{ag.pendentes} Pend.</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
"use client";
import Guarda2FA from "@/components/Guarda2FA";
import BarraSuperior from "@/components/BarraSuperior";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import MenuUtilizador from "@/components/MenuUtilizador";
import Notificacoes from "@/components/Notificacoes";
import { useToast } from "@/components/ToastProvider";
import { verificarJanelaCheckin, obterRegraCompanhia } from "@/lib/companhias";
import { normalizarTelefoneWhatsApp, extrairApelidoCheckin } from "@/lib/templatesOperacionais";
import ModalLeitorGDS from "@/components/ModalLeitorGDS";

const Icons = {
  Hub: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
  Pedidos: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M9 3v18" />
      <path d="M15 3v18" />
    </svg>
  ),
  Clientes: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  Tarefas: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
  Dashboard: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="7" height="9" x="3" y="3" rx="1" />
      <rect width="7" height="5" x="14" y="3" rx="1" />
      <rect width="7" height="9" x="14" y="12" rx="1" />
      <rect width="7" height="5" x="3" y="16" rx="1" />
    </svg>
  ),
  Plane: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l6 5.5-3.5 3.5-3.5-1L1 17l4 4 1-1 1-3.5 3.5-3.5 5.5 6l1.2-.7c.4-.2.7-.6.6-1.1Z" />
    </svg>
  ),
  Clock: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  Wallet: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
      <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
      <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
    </svg>
  ),
  Building: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="16" height="20" x="4" y="2" rx="2" ry="2" />
      <path d="M9 22v-4h6v4" />
      <path d="M8 6h.01" /><path d="M16 6h.01" /><path d="M8 10h.01" /><path d="M16 10h.01" />
    </svg>
  ),
  Bank: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m2 7 10-5 10 5" />
      <path d="M6 10v9" />
      <path d="M10 10v9" />
      <path d="M14 10v9" />
      <path d="M18 10v9" />
      <path d="M2 20h20" />
    </svg>
  ),
  Terminal: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="4 17 10 11 4 5" />
      <line x1="12" x2="20" y1="19" y2="19" />
    </svg>
  ),
  ArrowUpRight: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 17 17 7" />
      <path d="M7 7h10v10" />
    </svg>
  ),
  Copy: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  ),
  Shield: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
    </svg>
  ),
  Search: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  ),
  CheckCircle: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  ),
};

const EMPRESAS_IGNORADAS_HUB = new Set([
  "geral",
  "particular",
  "particulares",
  "individual",
  "sem empresa",
  "n/a",
  "na",
  "none",
  "-",
]);

function isEmpresaB2B(nome?: string): boolean {
  if (!nome) return false;
  const limpo = nome.trim().toLowerCase();
  return limpo.length > 0 && !EMPRESAS_IGNORADAS_HUB.has(limpo);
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

function extrairPaxHub(p: any): string {
  const ndp = p["Nome do Passageiro"];
  if (typeof ndp === "string" && ndp.trim()) return ndp.trim();
  const req = p["Requerente"];
  if (typeof req === "string" && req.trim()) return req.trim();
  const tit = p["Titulo do Pedido"] || p["Título do Pedido"] || "";
  if (typeof tit === "string" && tit.trim() && tit !== "Novo Pedido") {
    return tit.replace(/\s*\([A-Z0-9]+\)$/i, "").trim();
  }
  if (Array.isArray(p["Cliente"]) && p["Cliente"].length > 0) {
    const c = p["Cliente"][0];
    if (c && typeof c === "object" && (c.nome || c.name)) {
      return String(c.nome || c.name).trim();
    }
  }
  return "Passageiro";
}

function converterMoedaHub(valor: any): number {
  if (valor == null) return 0;
  if (typeof valor === "number") return isNaN(valor) ? 0 : valor;
  const str = String(valor).replace(/[^\d.,]/g, "").trim();
  if (!str) return 0;
  if (str.includes(",") && str.includes(".")) {
    return Number(str.replace(/\./g, "").replace(",", ".")) || 0;
  }
  if (str.includes(",")) {
    return Number(str.replace(",", ".")) || 0;
  }
  return Number(str) || 0;
}

function obterPrecoHub(p: any): number {
  const chaves = [
    "Preço de Venda (AOA)",
    "Preço de Venda",
    "Preco de Venda",
    "Valor Pago (AOA)",
    "Total de Receita",
    "Valor Total",
    "Valor",
    "Preço",
  ];
  for (const k of chaves) {
    if (p[k] !== undefined && p[k] !== null && p[k] !== "") {
      const val = converterMoedaHub(p[k]);
      if (val > 0) return val;
    }
  }
  return 0;
}

const formatarDataCurta = (d?: string) => (d ? d.split("-").reverse().join("/") : "—");

async function carregarTodosPaginados(baseUrl: string): Promise<any[]> {
  const todos: any[] = [];
  let cursor: string | null = null;
  for (let i = 0; i < 50; i++) {
    const endpoint: string =
      `${baseUrl}?limit=5000` + (cursor ? "&cursor=" + encodeURIComponent(cursor) : "");
    const r: Response = await fetch(endpoint, { credentials: "same-origin" });
    if (!r.ok) break;
    const d: any = await r.json();
    todos.push(...(d.items || []));
    cursor = d.nextCursor || null;
    if (!cursor) break;
  }
  return todos;
}

type ContaCorporativaResumo = {
  nome: string;
  totalAtivos: number;
  colaboradores: number;
  valorTotal: number;
};

type HubCacheData = {
  resumo: { voosAtivos: number; checkin48h: number; minhasTarefas: number; porReceber: number };
  embarquesUrgentes: any[];
  contasCorporativas: ContaCorporativaResumo[];
  ts: number;
};

const HUB_CACHE_KEY = "luandagate_hub_cache_v1";
let hubMemCache: HubCacheData | null = null;

export default function HubCentral({ nome, perfil }: { nome: string; perfil: string }) {
  const router = useRouter();
  const { mostrarToast } = useToast();
  const [busca, setBusca] = useState("");
  const [temaEscuro, setTemaEscuro] = useState(true);
  const [modalGdsAberto, setModalGdsAberto] = useState(false);
  const [aCarregar, setACarregar] = useState(true);

  const [resumo, setResumo] = useState({
    voosAtivos: 0,
    checkin48h: 0,
    minhasTarefas: 0,
    porReceber: 0,
  });

  const [embarquesUrgentes, setEmbarquesUrgentes] = useState<any[]>([]);
  const [contasCorporativas, setContasCorporativas] = useState<ContaCorporativaResumo[]>([]);
  const [contadoresServicos, setContadoresServicos] = useState({ vistos: 0, vistosPendentes: 0, seguros: 0, hoteis: 0 });
  const [metricaExclusiva, setMetricaExclusiva] = useState<{
    ativa: boolean;
    tipo: string;
    nota: string;
  }>({ ativa: false, tipo: "reservas_agente", nota: "" });

  const carregarDadosHub = useCallback((silencioso?: boolean) => {
    if (silencioso !== true) setACarregar(true);
    const hoje = new Date().toISOString().substring(0, 10);

    Promise.all([
      carregarTodosPaginados("/api/pedidos").catch(() => []),
      carregarTodosPaginados("/api/clientes").catch(() => []),
      fetch("/api/tarefas?limit=50&agente=me", { credentials: "same-origin" }).then((r) => r.json()).catch(() => ({ items: [] })),
      fetch("/api/vistos", { credentials: "same-origin" }).then((r) => r.json()).catch(() => ({ items: [] })),
      fetch("/api/seguros", { credentials: "same-origin" }).then((r) => r.json()).catch(() => ({ items: [] })),
      fetch("/api/hoteis", { credentials: "same-origin" }).then((r) => r.json()).catch(() => ({ items: [] })),
    ])
      .then(([pItems, cItems, tarefasRes, vistosRes, segurosRes, hoteisRes]) => {
        const vList = vistosRes?.items || [];
        const sList = segurosRes?.items || [];
        const hList = hoteisRes?.items || [];
        setContadoresServicos({
          vistos: vList.length,
          vistosPendentes: vList.filter((v: any) => v.status !== "Concluído" && v.status !== "Recusado").length,
          seguros: sList.length,
          hoteis: hList.length,
        });
        const tItems = tarefasRes.items || tarefasRes || [];

        // 1. Indexa apenas empresas B2B válidas (ignora "Geral" / particulares)
        const mapaEmpresaPorId = new Map<string, string>();
        const mapaEmpresaPorNome = new Map<string, string>();
        const mapaColaboradoresEmpresa = new Map<string, { nome: string; colaboradores: number }>();
        const mapaTelefonePorId = new Map<string, string>();
        const mapaTelefonePorNome = new Map<string, string>();

        cItems.forEach((c: any) => {
          const rawEmp = typeof c.Empresa === "string" ? c.Empresa.trim() : "";
          const tipoCli = String(c["Tipo de Cliente"] || c.tipo || "").toLowerCase();
          const nomeCli = String(c["Nome do Cliente"] || c.nome || "").trim();
          const telCli = String(c.Telefone || c.telefone || "").trim();
          if (telCli) {
            const idTelNorm = normalizarIdNotion(c.id);
            if (idTelNorm) mapaTelefonePorId.set(idTelNorm, telCli);
            const nomeTelNorm = normalizarChaveNome(nomeCli);
            if (nomeTelNorm) mapaTelefonePorNome.set(nomeTelNorm, telCli);
          }
          const candidata = rawEmp || (tipoCli === "empresa" ? nomeCli : "");
          const empFinal = isEmpresaB2B(candidata) ? candidata : "";

          if (empFinal) {
            const idNorm = normalizarIdNotion(c.id);
            if (idNorm) mapaEmpresaPorId.set(idNorm, empFinal);

            const nomeNorm = normalizarChaveNome(nomeCli);
            if (nomeNorm) mapaEmpresaPorNome.set(nomeNorm, empFinal);

            const chaveEmp = empFinal.toLowerCase();
            const reg = mapaColaboradoresEmpresa.get(chaveEmp) || { nome: empFinal, colaboradores: 0 };
            reg.colaboradores += 1;
            mapaColaboradoresEmpresa.set(chaveEmp, reg);
          }
        });

        const resolverEmpresaPedido = (p: any): string => {
          if (typeof p["Empresa"] === "string" && isEmpresaB2B(p["Empresa"])) {
            return p["Empresa"].trim();
          }

          if (Array.isArray(p["Cliente"])) {
            for (const c of p["Cliente"]) {
              if (c && typeof c === "object") {
                const empRel = String(c.Empresa || c.empresa || "").trim();
                if (isEmpresaB2B(empRel)) return empRel;
                const byId = mapaEmpresaPorId.get(normalizarIdNotion(c.id));
                if (byId) return byId;
                const byRelName = mapaEmpresaPorNome.get(normalizarChaveNome(c.nome || c.name));
                if (byRelName) return byRelName;
              } else if (typeof c === "string") {
                const byId = mapaEmpresaPorId.get(normalizarIdNotion(c));
                if (byId) return byId;
              }
            }
          }

          const paxNome = extrairPaxHub(p);
          const byPax = mapaEmpresaPorNome.get(normalizarChaveNome(paxNome));
          if (byPax) return byPax;

          return "";
        };

        const resolverTelefonePedido = (p: any): string => {
          const direto = String(p["Telefone"] || p.telefone || p.whatsappDestino || "").trim();
          if (direto) return direto;
          if (Array.isArray(p["Cliente"])) {
            for (const c of p["Cliente"]) {
              if (c && typeof c === "object") {
                const tRel = String(c.Telefone || c.telefone || "").trim();
                if (tRel) return tRel;
                const byId = mapaTelefonePorId.get(normalizarIdNotion(c.id));
                if (byId) return byId;
                const byName = mapaTelefonePorNome.get(normalizarChaveNome(c.nome || c.name));
                if (byName) return byName;
              } else if (typeof c === "string") {
                const byId = mapaTelefonePorId.get(normalizarIdNotion(c));
                if (byId) return byId;
              }
            }
          }
          const byPax = mapaTelefonePorNome.get(normalizarChaveNome(extrairPaxHub(p)));
          return byPax || "";
        };

        let ativos = 0;
        let checkins = 0;
        let valorPorReceber = 0;
        const listaUrgentes: any[] = [];
        const mapaEmpresasAtivas = new Map<string, ContaCorporativaResumo>();

        pItems.forEach((p: any) => {
          if (p["Status do Pedido"] === "Arquivado") return;

          const ida = (p["Data de Ida"]?.inicio || p["Data de Ida"] || "").substring(0, 10);
          const volta = (p["Data de Regresso"]?.inicio || p["Data de Regresso"] || "").substring(0, 10);
          const termino = volta || ida;
          const cia = p["Companhia Aérea"] || "";
          const checkinFeito = !!(p["Check-in Feito ?"] || p["Check-in Feito"] || p["Check-in"]);
          const precoPedido = obterPrecoHub(p);
          const emp = resolverEmpresaPedido(p);

          const stPgto = String(p["Status de Pagamento"] || p["Status Pagamento"] || "").toLowerCase();
          const isPago = stPgto.includes("pago") && !stPgto.includes("não") && !stPgto.includes("nao");

          if (!termino || termino >= hoje) {
            ativos++;
            if (!isPago && precoPedido > 0) {
              valorPorReceber += precoPedido;
            }

            if (emp) {
              const chaveEmp = emp.toLowerCase();
              const colabInfo = mapaColaboradoresEmpresa.get(chaveEmp);
              const atual = mapaEmpresasAtivas.get(chaveEmp) || {
                nome: colabInfo?.nome || emp,
                totalAtivos: 0,
                colaboradores: colabInfo?.colaboradores || 1,
                valorTotal: 0,
              };
              atual.totalAtivos += 1;
              atual.valorTotal += precoPedido;
              mapaEmpresasAtivas.set(chaveEmp, atual);
            }
          }

          const dataPartidaMs = p.dataIda ? new Date(String(p.dataIda).slice(0, 10) + "T23:59:59").getTime() : 0;
          if (dataPartidaMs && dataPartidaMs < Date.now() - 12 * 3600 * 1000) return;
          const janela = verificarJanelaCheckin(ida, volta, cia, checkinFeito);
          if (janela.aberto && !checkinFeito) {
            checkins++;
            const segCheckin = janela.segmento === "volta" && volta ? "volta" : "ida";
            const dataCheckin = segCheckin === "volta" ? volta : ida;
            listaUrgentes.push({
              ...p,
              _dataIda: ida,
              _dataVolta: volta,
              _segmentoCheckin: segCheckin,
              _dataCheckin: dataCheckin,
              _janela: janela,
              _empresaResolvida: emp,
              _telefoneResolvido: resolverTelefonePedido(p),
            });
          }
        });

        listaUrgentes.sort((a, b) => (a._dataCheckin || a._dataIda || "").localeCompare(b._dataCheckin || b._dataIda || ""));

        const empresasOrdenadas = Array.from(mapaEmpresasAtivas.values()).sort(
          (a, b) => b.totalAtivos - a.totalAtivos || b.colaboradores - a.colaboradores
        );

        const pendentes = tItems.filter((t: any) => {
          const st = String(t["Status"] || "").toLowerCase();
          return !st.includes("conclu") && !st.includes("arquiv");
        }).length;

        const novoResumo = {
          voosAtivos: ativos,
          checkin48h: checkins,
          minhasTarefas: pendentes,
          porReceber: valorPorReceber,
        };
        setResumo(novoResumo);
        setEmbarquesUrgentes(listaUrgentes);
        setContasCorporativas((empresasOrdenadas || []).filter((c: any) => !String(c?.nome || "").toLowerCase().replace(/\s+/g, "").includes("luandagate")));

        const dadosCache: HubCacheData = {
          resumo: novoResumo,
          embarquesUrgentes: listaUrgentes,
          contasCorporativas: empresasOrdenadas,
          ts: Date.now(),
        };
        hubMemCache = dadosCache;
        try {
          sessionStorage.setItem(HUB_CACHE_KEY, JSON.stringify(dadosCache));
        } catch {}
      })
      .finally(() => setACarregar(false));
  }, []);

  const [checkinsEmProgresso, setCheckinsEmProgresso] = useState<Record<string, boolean>>({});


  async function copiarTextoRadar(texto: string): Promise<boolean> {
    if (!texto) return false;
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch {
      return false;
    }
  }

  async function abrirPortalCheckinRadar(p: any, pax: string, pnr: string, e: React.MouseEvent) {
    e.stopPropagation();
    const regra = obterRegraCompanhia(p["Companhia Aérea"]);
    const url = p._janela?.urlCheckin || regra.urlCheckin;
    const bilhete = String(p["Número do Bilhete"] || "").trim();
    const codigo = pnr && pnr !== "S/Ref" ? pnr : bilhete;
    const apelido = extrairApelidoCheckin(pax);

    if (codigo) {
      await copiarTextoRadar(codigo);
    }

    if (url) {
      window.open(url, "_blank", "noopener,noreferrer");
      mostrarToast(
        codigo
          ? `PNR ${codigo} copiado · Portal ${regra.nome} aberto${apelido ? ` (Apelido: ${apelido})` : ""}`
          : `Portal de check-in ${regra.nome} aberto!`,
        "sucesso"
      );
    } else {
      mostrarToast(
        codigo
          ? `PNR ${codigo} copiado! Companhia sem portal direto mapeado.`
          : "Companhia sem portal de check-in direto mapeado.",
        "info"
      );
    }
  }

  async function copiarApelidoRadar(pax: string, e: React.MouseEvent) {
    e.stopPropagation();
    const apelido = extrairApelidoCheckin(pax);
    if (!apelido) {
      mostrarToast("Não foi possível extrair o apelido deste passageiro.", "info");
      return;
    }
    const ok = await copiarTextoRadar(apelido);
    if (ok) {
      mostrarToast(`Apelido "${apelido}" copiado para colar no check-in!`, "sucesso");
    } else {
      mostrarToast("Não foi possível copiar o apelido.", "erro");
    }
  }

  function avisarCheckinWhatsAppRadar(p: any, pax: string, pnr: string, e: React.MouseEvent) {
    e.stopPropagation();
    const primeiroNome = (pax || "Passageiro").split(/\s+/)[0] || "Passageiro";
    const cia = String(p["Companhia Aérea"] || "TAAG").trim();
    const regra = obterRegraCompanhia(cia);
    const urlCheckin = p._janela?.urlCheckin || regra.urlCheckin || "https://digital.flytaag.com/ssci/identification?lang=pt-PT";
    const rota = String(p["Rota"] || "—").toUpperCase();
    const dataTxt = formatarDataCurta(p._dataCheckin || p._dataIda);
    const segLabel = p._segmentoCheckin === "volta" ? "Regresso" : "Partida";

    const msg =
      `*LUANDAGATE CONCIERGE — CHECK-IN ONLINE*\n\n` +
      `Olá *${primeiroNome}*, o check-in online para o seu voo já está disponível.\n\n` +
      `• *Reserva (PNR):* ${pnr}\n` +
      `• *Companhia:* ${cia}\n` +
      `• *Trajeto:* ${rota}\n` +
      `• *${segLabel}:* ${dataTxt}\n\n` +
      `Balcão online: ${urlCheckin}\n\n` +
      `Caso deseje que a nossa equipa emita os seus cartões de embarque, responda a esta mensagem com a sua preferência de lugar (Janela ou Corredor).`;

    const telWa = normalizarTelefoneWhatsApp(p._telefoneResolvido || p["Telefone"] || "");
    const linkWa = telWa
      ? `https://wa.me/${telWa}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(linkWa, "_blank", "noopener,noreferrer");
  }

  async function marcarCheckinFeitoRadar(p: any, pax: string, pnr: string, e: React.MouseEvent) {
    e.stopPropagation();
    if (!p?.id || checkinsEmProgresso[p.id]) return;

    setCheckinsEmProgresso((prev) => ({ ...prev, [p.id]: true }));
    const listaAnterior = embarquesUrgentes;
    const resumoAnterior = resumo;

    const novaLista = listaAnterior.filter((item) => item.id !== p.id);
    const novoResumo = {
      ...resumoAnterior,
      checkin48h: Math.max(0, resumoAnterior.checkin48h - 1),
    };

    setEmbarquesUrgentes(novaLista);
    setResumo(novoResumo);

    try {
      const r = await fetch(`/api/pedidos/${p.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ "Check-in Feito ?": true }),
      });
      if (!r.ok) throw new Error("Falha ao gravar check-in");

      if (hubMemCache) {
        hubMemCache = {
          ...hubMemCache,
          resumo: novoResumo,
          embarquesUrgentes: novaLista,
          ts: Date.now(),
        };
        try {
          sessionStorage.setItem(HUB_CACHE_KEY, JSON.stringify(hubMemCache));
        } catch {}
      }
      mostrarToast(`Check-in marcado como feito para ${pax} (${pnr})!`, "sucesso");
    } catch {
      setEmbarquesUrgentes(listaAnterior);
      setResumo(resumoAnterior);
      mostrarToast("Erro ao confirmar o check-in. Tente novamente.", "erro");
    } finally {
      setCheckinsEmProgresso((prev) => {
        const next = { ...prev };
        delete next[p.id];
        return next;
      });
    }
  }

  useEffect(() => {
    const salvo = localStorage.getItem("luandagate-theme");
    if (salvo === "light") {
      setTemaEscuro(false);
      document.body.classList.add("light");
    } else {
      setTemaEscuro(true);
      document.body.classList.remove("light");
    }

    let cacheLocal = hubMemCache;
    if (!cacheLocal) {
      try {
        const raw = sessionStorage.getItem(HUB_CACHE_KEY);
        if (raw) cacheLocal = JSON.parse(raw);
      } catch {}
    }

    if (cacheLocal && cacheLocal.resumo) {
      hubMemCache = cacheLocal;
      setResumo(cacheLocal.resumo);
      setEmbarquesUrgentes(Array.isArray(cacheLocal.embarquesUrgentes) ? cacheLocal.embarquesUrgentes : []);
      setContasCorporativas((Array.isArray(cacheLocal.contasCorporativas) ? cacheLocal.contasCorporativas : []).filter((c: any) => !String(c?.nome || "").toLowerCase().replace(/\s+/g, "").includes("luandagate")));
      setACarregar(false);
      carregarDadosHub(true);
    } else {
      carregarDadosHub(false);
    }
  }, [carregarDadosHub]);

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const p = d?.permissoes;
        if (p?.verMetricaExclusiva) {
          setMetricaExclusiva({
            ativa: true,
            tipo: p.metricaExclusivaTipo || "reservas_agente",
            nota: p.notaMetricaExclusiva || "",
          });
        }
      })
      .catch(() => {});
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

  
  function copiarTexto(texto: string, rotulo: string) {
    navigator.clipboard.writeText(texto);
    mostrarToast(`${rotulo} copiado para a área de transferência!`, "sucesso");
  }

  function copiarDadosBancariosCompletos() {
    const bloco =
      `COORDENADAS BANCÁRIAS — Agência de Viagens Demo Lda\n` +
      `NIF: 5000000000\n\n` +
      `• Banco BAI (AOA)\n  IBAN: AO06 0000 0000 0000 0000 0000 0\n  Conta: 000 000 000 000 01\n\n` +
      `• Banco BFA (AOA)\n  IBAN: AO06 0000 0000 0000 0000 0000 0\n  Conta: 000 000 000 000 01\n\n` +
      `Por favor envie o comprovativo de transferência após o pagamento.`;
    copiarTexto(bloco, "Coordenadas BAI e BFA");
  }

  const isSupervisor = perfil === "supervisor";
  const hojeIso = new Date().toISOString().substring(0, 10);

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "var(--bg)", display: "flex", flexDirection: "column" }}>
      {/* Header Global Alinhado */}
      <BarraSuperior nome={nome} perfil={perfil} temaEscuro={temaEscuro} onAlternarTema={alternarTema} placeholderBusca="Pesquisar PNR, cliente..." />

      {/* Conteúdo Principal do Hub */}
      <main className="view-container" style={{ flex: 1, maxWidth: "1180px", margin: "0 auto", width: "100%", paddingBottom: "60px" }}>
        


        
        {/* Banner de Identificação Operacional + Ações Rápidas */}
        <section
          style={{
            margin: "16px 0 24px 0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 800, color: "var(--txt-heading)", letterSpacing: "-0.5px" }}>
              Olá, {nome}
            </h1>
          </div>

          <div className="hub-hero-actions" style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => router.push("/pedidos?id=novo")}
                className="sec"
                style={{
                  height: "36px",
                  padding: "0 14px",
                  fontSize: "13px",
                  fontWeight: 700,
                }}
              >
                <span className="gds-btn-desktop">+ Novo Pedido Manual</span>
                <span className="gds-btn-mobile">+ Novo Pedido</span>
              </button>

              <button
                type="button"
                onClick={() => setModalGdsAberto(true)}
                className="pri"
                style={{
                  height: "36px",
                  padding: "0 16px",
                  fontSize: "13px",
                  fontWeight: 800,
                  gap: "8px",
                  display: "inline-flex",
                  alignItems: "center",
                  boxShadow: "0 4px 14px rgba(59, 130, 246, 0.35)",
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                <span className="gds-btn-desktop">Importar Bilhete GDS / PDF</span>
                <span className="gds-btn-mobile">Ler Bilhete PDF</span>
              </button>
            </div>
        </section>

        {metricaExclusiva.ativa && (
          <section
            style={{
              marginBottom: "18px",
              padding: "14px 18px",
              borderRadius: "12px",
              background: "linear-gradient(135deg, rgba(59, 130, 246, 0.14), rgba(16, 185, 129, 0.08))",
              border: "1px solid rgba(59, 130, 246, 0.35)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
              <span style={{ fontSize: "10.5px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.6px", color: "var(--primary)" }}>
                Métrica Exclusiva do Agente
              </span>
              <div style={{ fontSize: "16px", fontWeight: 800, color: "var(--txt-heading)" }}>
                {metricaExclusiva.tipo === "conversao_vistos" && "Taxa de Conversão de Vistos"}
                {metricaExclusiva.tipo === "margem_propria" && "Margem Operacional Própria (AOA)"}
                {metricaExclusiva.tipo === "tempo_resposta" && "SLA & Tempo Médio de Resposta"}
                {(!metricaExclusiva.tipo || metricaExclusiva.tipo === "reservas_agente") && "Reservas & Emissões Próprias do Agente"}
              </div>
              {metricaExclusiva.nota && (
                <div style={{ fontSize: "13px", color: "var(--mut)" }}>
                  {metricaExclusiva.nota}
                </div>
              )}
            </div>
            <div style={{ fontSize: "20px", fontWeight: 800, color: "var(--txt-heading)" }}>
              {metricaExclusiva.tipo === "conversao_vistos" && contadoresServicos.vistos > 0 ? `${Math.max(0, Math.round(((contadoresServicos.vistos - contadoresServicos.vistosPendentes) / contadoresServicos.vistos) * 100))}%` : aCarregar ? "..." : resumo.voosAtivos}
            </div>
          </section>
        )}
        {/* Faixa de Indicadores Operacionais Sincronizados */}

        <section
            className="hub-kpi-grid"
            style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "12px",
            marginBottom: "18px",
          }}
        >
          <Link
            href="/pedidos"
            style={{
              textDecoration: "none",
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "14px 16px",
              borderRadius: "12px",
              background: "var(--card)",
              border: "1px solid var(--bd)",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "9px",
                background: "var(--pri-light)",
                color: "var(--primary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Icons.Plane />
            </div>
            <div>
              <div style={{ fontSize: "11px", color: "var(--mut)", fontWeight: 700, textTransform: "uppercase" }}>Voos Ativos</div>
              <div style={{ fontSize: "18px", fontWeight: 800, color: "var(--txt-heading)" }}>
                {aCarregar ? "..." : resumo.voosAtivos}
              </div>
            </div>
          </Link>

          <Link
            href="/pedidos"
            style={{
              textDecoration: "none",
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "14px 16px",
              borderRadius: "12px",
              background: resumo.checkin48h > 0 ? "rgba(239, 68, 68, 0.06)" : "var(--card)",
              border: `1px solid ${resumo.checkin48h > 0 ? "rgba(239, 68, 68, 0.4)" : "var(--bd)"}`,
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "9px",
                background: resumo.checkin48h > 0 ? "rgba(239, 68, 68, 0.15)" : "var(--input-bg)",
                color: resumo.checkin48h > 0 ? "var(--status-pendente-txt)" : "var(--mut)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Icons.Clock />
            </div>
            <div>
              <div style={{ fontSize: "11px", color: resumo.checkin48h > 0 ? "var(--status-pendente-txt)" : "var(--mut)", fontWeight: 700, textTransform: "uppercase" }}>
                Check-in (24h–48h)
              </div>
              <div style={{ fontSize: "18px", fontWeight: 800, color: resumo.checkin48h > 0 ? "var(--status-pendente-txt)" : "var(--txt-heading)" }}>
                {aCarregar ? "..." : `${resumo.checkin48h} ${resumo.checkin48h === 1 ? "pendente" : "pendentes"}`}
              </div>
            </div>
          </Link>

          <Link
            href="/tarefas"
            style={{
              textDecoration: "none",
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "14px 16px",
              borderRadius: "12px",
              background: "var(--card)",
              border: "1px solid var(--bd)",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "9px",
                background: "rgba(168, 85, 247, 0.12)",
                color: "#a855f7",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Icons.Tarefas />
            </div>
            <div>
              <div style={{ fontSize: "11px", color: "var(--mut)", fontWeight: 700, textTransform: "uppercase" }}>Minhas Tarefas</div>
              <div style={{ fontSize: "18px", fontWeight: 800, color: "var(--txt-heading)" }}>
                {aCarregar ? "..." : resumo.minhasTarefas}
              </div>
            </div>
          </Link>

          {isSupervisor && (
            <Link
              href="/pedidos"
              style={{
                textDecoration: "none",
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "14px 16px",
                borderRadius: "12px",
                background: "var(--card)",
                border: "1px solid var(--bd)",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "9px",
                  background: "rgba(245, 158, 11, 0.12)",
                  color: "#d97706",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Icons.Wallet />
              </div>
              <div>
                <div style={{ fontSize: "11px", color: "var(--mut)", fontWeight: 700, textTransform: "uppercase" }}>Por Cobrar (Ativos)</div>
                <div style={{ fontSize: "14px", fontWeight: 800, color: "var(--txt-heading)", fontVariantNumeric: "tabular-nums", fontFamily: "\"Source Code Pro\", monospace" }}>
                  {aCarregar ? "..." : `${resumo.porReceber.toLocaleString("pt-PT")} AOA`}
                </div>
              </div>
            </Link>
          )}
        </section>

        {/* Painel Duplo: Radar de Embarques Prioritários + Carteira Corporativa B2B */}
        <div
            className="hub-main-panels"
            style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: "16px",
            marginBottom: "18px",
          }}
        >
            {/* Coluna 1: Radar de Embarques Prioritários */}
          <section
              className="hub-radar-section"
              style={{
              gridColumn: "span 2",
              background: "var(--card)",
              border: `1px solid ${embarquesUrgentes.length > 0 ? "rgba(147, 0, 10, 0.55)" : "var(--bd)"}`,
              borderRadius: "16px",
              padding: "20px 24px",
              boxShadow: "var(--shadow-sm)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px", flexWrap: "wrap", gap: "8px" }}>
              <div className="crm-row">
                <span style={{ color: embarquesUrgentes.length > 0 ? "var(--status-pendente-txt)" : "var(--status-pago-txt)", display: "flex" }}>
                  {embarquesUrgentes.length > 0 ? <Icons.Clock /> : <Icons.CheckCircle />}
                </span>
                <span className="crm-card-title">
                  Radar de Embarques (Check-in 24h–48h)
                </span>
              </div>

              <Link
                href="/pedidos"
                style={{ fontSize: "13px", fontWeight: 700, color: "var(--primary)", textDecoration: "none" }}
              >
                Ver todos os {resumo.checkin48h} pendentes →
              </Link>
            </div>

            {aCarregar ? (
              <div style={{ fontSize: "13px", color: "var(--mut)", padding: "12px 0" }}>
                A sincronizar agenda completa de embarques...
              </div>
            ) : embarquesUrgentes.length === 0 ? (
              <div
                style={{
                  padding: "14px 16px",
                  borderRadius: "10px",
                  background: "var(--input-bg)",
                  fontSize: "12.5px",
                  color: "var(--mut)",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <span style={{ color: "var(--status-pago-txt)", display: "flex" }}><Icons.CheckCircle /></span>
                <span>Todos os passageiros com janela de check-in aberta já têm o cartão emitido!</span>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {[...embarquesUrgentes].sort((a, b) => ((b._dataCheckin || b._dataIda) === hojeIso ? 1 : 0) - ((a._dataCheckin || a._dataIda) === hojeIso ? 1 : 0)).slice(0, 5).map((p) => {
                  const pnr = p["PNR/Ref"] || p["Referência"] || p["PNR"] || "S/Ref";
                    const paxBruto = extrairPaxHub(p);
                    const sufixoPnr = pnr && pnr !== "S/Ref" ? ` (${pnr})` : "";
                    const pax = sufixoPnr && paxBruto.toUpperCase().endsWith(sufixoPnr.toUpperCase())
                      ? paxBruto.slice(0, -sufixoPnr.length).trim()
                      : paxBruto;
                  const emp = p._empresaResolvida;
                  const isHoje = (p._dataCheckin || p._dataIda) === hojeIso;

                  return (
                    <div
                      key={p.id}
                      className="radar-item-row"
                      onClick={() => router.push(`/pedidos?id=${p.id}`)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "12px",
                        padding: "10px 14px",
                        borderRadius: "10px",
                        background: "var(--input-bg)",
                        border: "1px solid var(--bd)",
                        cursor: "pointer",
                        transition: "border-color 0.15s ease",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.borderColor = "var(--bd-focus)")}
                      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--bd)")}
                    >
                      <div className="radar-item-left" style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0, flex: 1 }}>
                        <span
                          style={{
                            fontVariantNumeric: "tabular-nums", fontFamily: "\"Source Code Pro\", monospace",
                            fontSize: "11px",
                            fontWeight: 800,
                            color: "var(--primary)",
                            background: "var(--pri-light)",
                            padding: "2px 7px",
                            borderRadius: "5px",
                            flexShrink: 0,
                          }}
                        >
                          {pnr}
                        </span>

                        <span
                          style={{
                            fontSize: "13px",
                            fontWeight: 700,
                            color: "var(--txt-heading)",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                          title={pax}
                        >
                          {pax}
                        </span>

                        {emp && (
                          <span
                            className="radar-empresa-badge"
                            style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              color: "var(--primary)",
                              background: "var(--card)",
                              border: "1px solid var(--bd)",
                              padding: "1px 6px",
                              borderRadius: "4px",
                              whiteSpace: "nowrap",
                              maxWidth: "155px",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              flexShrink: 0,
                            }}
                            title={emp}
                          >
                            {emp}
                          </span>
                        )}

                        {isHoje && (
                          <span
                            style={{
                              fontSize: "9px",
                              fontWeight: 900,
                              background: "#ef4444",
                              color: "#ffffff",
                              padding: "1px 6px",
                              borderRadius: "4px",
                              flexShrink: 0,
                            }}
                          >
                            VOO HOJE
                          </span>
                        )}
                      </div>

                      <div className="radar-item-meta" style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12.5px", flexShrink: 0, flexWrap: "wrap", justifyContent: "flex-end" }}>
                        <span style={{ color: "var(--txt)", fontWeight: 600 }}>
                          {p["Rota"] || "—"} · {p["Companhia Aérea"] || "TAAG"}
                        </span>
                        <span style={{ color: "var(--mut)", fontVariantNumeric: "tabular-nums", minWidth: "108px", textAlign: "right", display: "inline-block" }}>
                          {p._segmentoCheckin === "volta" ? "Volta:" : "Ida:"} <strong style={{ color: "var(--txt)", fontFamily: '"Source Code Pro", monospace' }}>{formatarDataCurta(p._dataCheckin || p._dataIda)}</strong>
                        </span>

                        <div
                          className="radar-actions-bar"
                          onClick={(e) => e.stopPropagation()}
                          style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}
                        >
                          <button
                            type="button"
                            className="sec"
                            onClick={(e) => abrirPortalCheckinRadar(p, pax, pnr, e)}
                            title={`Copiar PNR (${pnr}) e abrir check-in online da ${p["Companhia Aérea"] || "companhia"}`}
                            style={{
                              height: "26px",
                              padding: "0 8px",
                              borderRadius: "7px",
                              fontSize: "11px",
                              fontWeight: 700,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              color: "var(--primary)",
                              borderColor: "rgba(59, 130, 246, 0.35)",
                              background: "rgba(59, 130, 246, 0.1)",
                            }}
                          >
                            <span>Check-in</span>
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                              <polyline points="15 3 21 3 21 9" />
                              <line x1="10" y1="14" x2="21" y2="3" />
                            </svg>
                          </button>

                          <button
                            type="button"
                            className="sec"
                            onClick={(e) => copiarApelidoRadar(pax, e)}
                            title={`Copiar apelido limpo para check-in: ${extrairApelidoCheckin(pax) || pax}`}
                            style={{
                              height: "26px",
                              padding: "0 7px",
                              borderRadius: "7px",
                              fontSize: "11px",
                              fontWeight: 600,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                            </svg>
                            <span>Apelido</span>
                          </button>

                          <button
                            type="button"
                            className="sec"
                            onClick={(e) => avisarCheckinWhatsAppRadar(p, pax, pnr, e)}
                            title={p._telefoneResolvido ? `Enviar aviso de Check-in via WhatsApp (${p._telefoneResolvido})` : "Abrir aviso de Check-in no WhatsApp Web"}
                            style={{
                              height: "26px",
                              width: "28px",
                              padding: 0,
                              borderRadius: "7px",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: "var(--status-pago-txt)",
                            }}
                            aria-label="Avisar passageiro no WhatsApp"
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.41a8.17 8.17 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24m4.52 11.66c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.13-1.06-.39-2.02-1.25-.75-.67-1.26-1.5-1.41-1.75-.15-.25-.02-.39.11-.51.11-.11.25-.29.37-.44.13-.14.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.56-1.34-.76-1.84-.2-.49-.4-.42-.56-.43h-.47c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1 0 1.24.9 2.44 1.03 2.61.13.17 1.78 2.71 4.3 3.8.6.26 1.07.41 1.44.53.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.11-.23-.17-.48-.3Z" />
                            </svg>
                          </button>

                          <button
                            type="button"
                            className="sec"
                            disabled={!!checkinsEmProgresso[p.id]}
                            onClick={(e) => marcarCheckinFeitoRadar(p, pax, pnr, e)}
                            title="Marcar Check-in como concluído agora"
                            style={{
                              height: "26px",
                              padding: "0 8px",
                              borderRadius: "7px",
                              fontSize: "11px",
                              fontWeight: 700,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              color: "var(--status-pago-txt)",
                              borderColor: "rgba(16, 185, 129, 0.35)",
                              background: "rgba(16, 185, 129, 0.1)",
                              opacity: checkinsEmProgresso[p.id] ? 0.5 : 1,
                            }}
                          >
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                            <span>Feito</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                  })}
                  {embarquesUrgentes.length > 5 && (
                    <Link
                      href="/pedidos"
                      style={{
                        display: "block",
                        textAlign: "center",
                        padding: "9px",
                        borderRadius: "8px",
                        background: "var(--input-bg)",
                        border: "1px dashed var(--bd)",
                        fontSize: "11.5px",
                        fontWeight: 700,
                        color: "var(--primary)",
                        textDecoration: "none",
                        marginTop: "2px",
                      }}
                    >
                      Ver mais {embarquesUrgentes.length - 5} embarques prioritários →
                    </Link>
                  )}
                </div>
              )}
            </section>

            {/* Coluna 2: Contas Corporativas B2B Ativas (Apenas empresas reais) */}
          <section
            style={{
              background: "var(--card)",
              border: "1px solid var(--bd)",
              borderRadius: "16px",
              padding: "20px 22px",
              boxShadow: "var(--shadow-sm)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "14px" }}>
              <div className="crm-row">
                <span style={{ color: "var(--primary)", display: "flex" }}><Icons.Building /></span>
                <span className="crm-card-title">
                  Contas Corporativas Ativas
                </span>
              </div>

              {!aCarregar && contasCorporativas.filter((c) => !c.nome.toLowerCase().replace(/\s+/g, "").includes("luandagate")).length > 0 && (
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 800,
                    color: "var(--primary)",
                    background: "var(--pri-light)",
                    padding: "2px 8px",
                    borderRadius: "999px",
                  }}
                >
                  {contasCorporativas.filter((c) => !c.nome.toLowerCase().replace(/\s+/g, "").includes("luandagate")).length}
                </span>
              )}
            </div>

            {aCarregar ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }} aria-busy="true" aria-label="A carregar carteira B2B">
                {[1, 2, 3].map((n) => (
                  <div key={n} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
                    <div className="skeleton" style={{ height: "13px", width: "58%", borderRadius: "5px" }} />
                    <div className="skeleton" style={{ height: "13px", width: "24%", borderRadius: "5px" }} />
                  </div>
                ))}
              </div>
            ) : contasCorporativas.filter((c) => !c.nome.toLowerCase().replace(/\s+/g, "").includes("luandagate")).length === 0 ? (
              <div style={{ fontSize: "13px", color: "var(--mut)", background: "var(--input-bg)", padding: "12px", borderRadius: "10px" }}>
                Nenhuma empresa vinculada aos voos ativos neste momento.
              </div>
            ) : (
              <div className="hub-corp-flush-list" style={{ display: "flex", flexDirection: "column" }}>
                {contasCorporativas.slice(0, 5).map((emp, idx, arr) => (
                  <div
                    key={emp.nome}
                    onClick={() => router.push(`/clientes?q=${encodeURIComponent(emp.nome)}`)}
                    style={{
                      padding: "11px 4px",
                      borderBottom: idx < arr.length - 1 ? "1px solid var(--bd)" : "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "10px",
                      cursor: "pointer",
                    }}
                    title={`Ver todos os colaboradores e viagens de ${emp.nome}`}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: "13px",
                          fontWeight: 700,
                          color: "var(--txt-heading)",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {emp.nome}
                      </div>
                      <div className="crm-meta" style={{ fontVariantNumeric: "tabular-nums", fontFamily: "\"Source Code Pro\", monospace" }}>
                        {emp.totalAtivos} {emp.totalAtivos === 1 ? "viagem ativa" : "viagens ativas"}
                        {emp.colaboradores > 1 ? ` · ${emp.colaboradores} pax` : ""}
                        {isSupervisor && emp.valorTotal > 0 ? ` · ${emp.valorTotal.toLocaleString("pt-PT")} AOA` : ""}
                      </div>
                    </div>

                    <span
                      style={{
                        fontSize: "14px",
                        fontWeight: 700,
                        color: "var(--mut)",
                        flexShrink: 0,
                        paddingLeft: "4px",
                      }}
                    >
                      ›
                    </span>
                  </div>
                ))}
                {contasCorporativas.length > 5 && (
                  <Link
                    href="/clientes"
                    style={{
                      marginTop: "10px",
                      display: "block",
                      textAlign: "center",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      background: "var(--bg-subtle)",
                      border: "1px solid var(--bd)",
                      fontSize: "11.5px",
                      fontWeight: 700,
                      color: "var(--primary)",
                      textDecoration: "none",
                    }}
                  >
                    Ver todas as {contasCorporativas.length} empresas ativas →
                  </Link>
                )}
              </div>
            )}
          </section>
        </div>

        
        {/* Departamentos & Serviços Complementares (visível no mobile; no desktop está na Sidebar) */}
        <section className="hub-departamentos-mobile-only" style={{ marginBottom: "22px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
            <span style={{ fontSize: "11px", fontWeight: 800, color: "var(--mut)", textTransform: "uppercase", letterSpacing: "0.8px" }}>
              Departamentos &amp; Serviços Complementares
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "12px" }}>
            <Link href="/vistos" style={{ textDecoration: "none", background: "var(--bg-subtle)", border: "1px solid var(--bd)", borderRadius: "12px", padding: "12px 15px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", transition: "transform 0.15s ease" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div style={{ width: "34px", height: "34px", borderRadius: "9px", background: "rgba(56, 189, 248, 0.14)", color: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="2" width="16" height="20" rx="2" ry="2"/><circle cx="12" cy="10" r="3"/><path d="M8 18h8"/></svg>
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <span style={{ fontSize: "13.5px", fontWeight: 800, color: "var(--txt-heading)" }}>Vistos Consulares</span>
                    <span style={{ fontSize: "10.5px", fontWeight: 800, padding: "1px 7px", borderRadius: "999px", background: "rgba(56, 189, 248, 0.16)", color: "var(--primary)" }}>
                      {aCarregar ? "..." : `${contadoresServicos.vistos} processos`}
                    </span>
                  </div>
                  <div style={{ fontSize: "11px", color: "var(--mut)", marginTop: "2px" }}>SME Angola, Schengen, EUA, UK &amp; entrevistas</div>
                </div>
              </div>
              <span style={{ color: "var(--primary)", fontSize: "13px", fontWeight: 800 }}>→</span>
            </Link>

            <Link href="/seguros" style={{ textDecoration: "none", background: "var(--bg-subtle)", border: "1px solid var(--bd)", borderRadius: "12px", padding: "12px 15px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", transition: "transform 0.15s ease" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div style={{ width: "34px", height: "34px", borderRadius: "9px", background: "rgba(52, 211, 153, 0.14)", color: "var(--status-pago-txt)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <span style={{ fontSize: "13.5px", fontWeight: 800, color: "var(--txt-heading)" }}>Seguros de Viagem</span>
                    <span style={{ fontSize: "10.5px", fontWeight: 800, padding: "1px 7px", borderRadius: "999px", background: "rgba(52, 211, 153, 0.16)", color: "var(--status-pago-txt)" }}>
                      {aCarregar ? "..." : `${contadoresServicos.seguros} apólices`}
                    </span>
                  </div>
                  <div style={{ fontSize: "11px", color: "var(--mut)", marginTop: "2px" }}>Apólices Schengen, coberturas &amp; seguradoras</div>
                </div>
              </div>
              <span style={{ color: "var(--status-pago-txt)", fontSize: "13px", fontWeight: 800 }}>→</span>
            </Link>

            <Link href="/hoteis" style={{ textDecoration: "none", background: "var(--bg-subtle)", border: "1px solid var(--bd)", borderRadius: "12px", padding: "12px 15px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", transition: "transform 0.15s ease" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div style={{ width: "34px", height: "34px", borderRadius: "9px", background: "rgba(245, 158, 11, 0.14)", color: "var(--status-parcial-txt)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M16 10h.01"/><path d="M8 10h.01"/></svg>
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <span style={{ fontSize: "13.5px", fontWeight: 800, color: "var(--txt-heading)" }}>Reservas de Hotéis</span>
                    <span style={{ fontSize: "10.5px", fontWeight: 800, padding: "1px 7px", borderRadius: "999px", background: "rgba(245, 158, 11, 0.16)", color: "var(--status-parcial-txt)" }}>
                      {aCarregar ? "..." : `${contadoresServicos.hoteis} reservas`}
                    </span>
                  </div>
                  <div style={{ fontSize: "11px", color: "var(--mut)", marginTop: "2px" }}>Alojamento, check-in/out, regime &amp; vouchers</div>
                </div>
              </div>
              <span style={{ color: "var(--status-parcial-txt)", fontSize: "13px", fontWeight: 800 }}>→</span>
            </Link>
          </div>
        </section>

        {/* 2. Coordenadas Bancárias & Acesso Rápido */}
        <section
          style={{
            background: "var(--card)",
            border: "1px solid var(--bd)",
            borderRadius: "16px",
            padding: "16px 20px",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", flexWrap: "wrap", gap: "8px" }}>
            <div className="crm-row">
              <span style={{ color: "var(--primary)", display: "flex" }}><Icons.Bank /></span>
              <span className="crm-card-title">
                Coordenadas Bancárias
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <Link
                href="/wiki"
                style={{ fontSize: "11.5px", fontWeight: 700, color: "var(--primary)", textDecoration: "none" }}
              >
                Ver todos os 10 bancos →
              </Link>
              <button
                type="button"
                onClick={copiarDadosBancariosCompletos}
                className="sec hub-copy-all-btn"
                style={{ height: "28px", padding: "0 10px", fontSize: "11px", fontWeight: 700, gap: "5px" }}
              >
                <Icons.Copy />
                <span>Copiar Tudo (WhatsApp / E-mail)</span>
              </button>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "12px" }}>
            {[
                { banco: "Banco BAI (AOA)", conta: "000 000 000 000 01", titular: "Agência de Viagens Demo Lda", iban: "AO06 0000 0000 0000 0000 0000 0", nif: "5000000000" },
                { banco: "Banco BFA (AOA)", conta: "000 000 000 000 01", titular: "Agência de Viagens Demo Lda", iban: "AO06 0000 0000 0000 0000 0000 0", nif: "5000000000" },
              ].map((b) => (
              <div
                key={b.banco}
                style={{
                  background: "var(--input-bg)",
                  border: "1px solid var(--bd)",
                  borderRadius: "12px",
                  padding: "11px 14px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "4px",
                }}
              >
                <div className="crm-between">
                  <strong style={{ fontSize: "13px", color: "var(--txt-heading)" }}>{b.banco}</strong>
                  <button
                    type="button"
                    onClick={() => copiarTexto(b.iban, `IBAN ${b.banco}`)}
                    className="sec"
                    style={{ height: "24px", padding: "0 8px", fontSize: "11px", gap: "4px" }}
                    title="Copiar IBAN"
                  >
                    <Icons.Copy />
                    <span>Copiar</span>
                  </button>
                </div>
                <div style={{ fontSize: "13px", color: "var(--txt)", fontVariantNumeric: "tabular-nums", fontFamily: "\"Source Code Pro\", monospace", fontWeight: 700 }}>
                  {b.iban}
                </div>
                <div className="crm-meta">
                  Conta: <strong style={{ color: "var(--txt)", fontVariantNumeric: "tabular-nums", fontFamily: "\"Source Code Pro\", monospace" }}>{(b as any).conta}</strong> &bull; NIF: {b.nif}
                </div>
              </div>
            ))}
            </div>
          </section>
        </main>

      {/* Modal Leitor Inteligente GDS direto do Hub */}
      <ModalLeitorGDS
        aberto={modalGdsAberto}
        onFechar={() => setModalGdsAberto(false)}
        onPedidoCriado={(novoPedido) => {
          carregarDadosHub();
          if (novoPedido?.id) {
            router.push(`/pedidos?id=${novoPedido.id}`);
          } else {
            router.push("/pedidos");
          }
        }}
      />
          <Guarda2FA />
</div>
  );
}
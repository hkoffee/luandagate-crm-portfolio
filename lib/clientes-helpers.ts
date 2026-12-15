/* eslint-disable @typescript-eslint/no-explicit-any */
import { getQueryClient } from "@/lib/query-client";
import { idbGravar, idbLer, idbRemover } from "@/lib/idb-cache";

export type FicheiroCliente = { name: string; url?: string; [key: string]: any };

export type EmpresaB2B = {
  id: string;
  nome: string;
  nif?: string | null;
  telefonePadrao?: string | null;
  emailCorporativo?: string | null;
  notas?: string | null;
  criadoEm?: string;
  totalClientes?: number;
  _count?: { clientes?: number };
};

export type ClienteCRM = {
  id: string;
  url?: string;
  "Nome do Cliente"?: string;
  Empresa?: string | null;
  EmpresaId?: string | null;
  EmpresaDados?: EmpresaB2B | null;
  Telefone?: string;
  Email?: string;
  Tipo?: string;
  "Tipo de Cliente"?: string;
  "Fase do Cliente"?: string;
  Documentos?: FicheiroCliente[];
  Favorito?: boolean;
  Favoritar?: boolean;
  "Validade do Passaporte"?: string | { inicio?: string } | any;
  "Nº do Passaporte"?: string;
  "Nº do BI"?: string;
  "Validade do BI"?: string | { inicio?: string } | any;
  [key: string]: any;
};

export type ContaEmpresaResumo = {
  id?: string | null;
  nome: string;
  nif?: string | null;
  telefonePadrao?: string | null;
  emailCorporativo?: string | null;
  notas?: string | null;
  passageiros: ClienteCRM[];
  telefone: string;
  email: string;
  alertasPassaporte: number;
};

export const EMPRESAS_IGNORADAS = new Set([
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

export const kzFormatado = (v: number | string) =>
  `${(Number(v) || 0).toLocaleString("pt-PT")} AOA`;

export const diaFormatado = (d?: string) =>
  d ? String(d).substring(0, 10).split("-").reverse().join("/") : "—";

export function isEmpresaValida(nome?: string): boolean {
  if (!nome) return false;
  const limpo = nome.trim().toLowerCase();
  return limpo.length > 0 && !EMPRESAS_IGNORADAS.has(limpo);
}

export function extrairTexto(valor: any): string {
  if (!valor) return "";
  if (typeof valor === "string") return valor.trim();
  if (Array.isArray(valor)) return valor.filter(Boolean).join(", ").trim();
  if (typeof valor === "object" && valor.name) return valor.name.trim();
  return String(valor).trim();
}

export function obterEmpresaCliente(c: ClienteCRM): string {
  const empDados = extrairTexto(c.EmpresaDados?.nome);
  if (isEmpresaValida(empDados)) return empDados;
  const emp = extrairTexto(c.Empresa);
  if (isEmpresaValida(emp)) return emp;
  const tipo = extrairTexto(c["Tipo de Cliente"] ?? c.Tipo).toLowerCase();
  if (tipo.includes("empresa") && c["Nome do Cliente"]) {
    const nomeCli = extrairTexto(c["Nome do Cliente"]);
    if (isEmpresaValida(nomeCli)) return nomeCli;
  }
  return "";
}

function avaliarDataDocumento(
  raw: any,
  tipoDoc: "Passaporte" | "BI",
  numeroDoc: string,
  agora: Date
) {
  const dataStr =
    raw && typeof raw === "object" && raw.inicio
      ? String(raw.inicio)
      : typeof raw === "string"
      ? raw
      : "";

  if (!dataStr) return null;

  const iso = dataStr.substring(0, 10);
  const validade = new Date(iso);
  if (isNaN(validade.getTime())) return null;

  const diffMs = validade.getTime() - agora.getTime();
  const diasRestantes = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  const prefixo = tipoDoc === "BI" ? "BI · " : "";

  if (diasRestantes < 0) {
    return {
      status: "expirado" as const,
      rotulo: `${prefixo}Expirado`,
      dias: diasRestantes,
      data: iso,
      tipoDoc,
      numeroDoc,
    };
  }
  if (diasRestantes <= 180) {
    return {
      status: "a_expirar" as const,
      rotulo: `${prefixo}Expira em ${diasRestantes}d`,
      dias: diasRestantes,
      data: iso,
      tipoDoc,
      numeroDoc,
    };
  }
  return {
    status: "valido" as const,
    rotulo: `${prefixo}Válido`,
    dias: diasRestantes,
    data: iso,
    tipoDoc,
    numeroDoc,
  };
}

export function verificarPassaporte(c: ClienteCRM, agora: Date = new Date()) {
  const rawPass = c["Validade do Passaporte"] || c["Validade"] || c["Passaporte Validade"];
  const rawBi = c["Validade do BI"] || c.validadeBi;

  const resPass = avaliarDataDocumento(
    rawPass,
    "Passaporte",
    extrairTexto(c["Nº do Passaporte"]),
    agora
  );
  const resBi = avaliarDataDocumento(
    rawBi,
    "BI",
    extrairTexto(c["Nº do BI"]),
    agora
  );

  if (resPass && resBi) {
    if (resPass.status !== "valido") return resPass;
    if (resBi.status !== "valido") return resBi;
    return resPass;
  }

  return resPass || resBi || null;
}

export const CLIENTES_QUERY_KEY = ["clientes", "lista"] as const;
export const EMPRESAS_QUERY_KEY = ["empresas", "lista"] as const;
const CLIENTES_IDB_KEY = "clientes:lista:v1";
const CLIENTES_FRESH_MS = 180_000;
const CLIENTES_MAX_IDB_MS = 12 * 60 * 60_000;

let timerPrefetchClientes: ReturnType<typeof setTimeout> | null = null;

export async function hidratarClientesDeIdb(): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem("lg_clientes_cache_v1");
  } catch {}
  const qc = getQueryClient();
  if (qc.getQueryData(CLIENTES_QUERY_KEY)) return;

  const idb = await idbLer<ClienteCRM[]>(CLIENTES_IDB_KEY);
  if (Array.isArray(idb?.value) && idb.value.length > 0 && Date.now() - idb.updatedAt < CLIENTES_MAX_IDB_MS) {
    qc.setQueryData(CLIENTES_QUERY_KEY, idb.value, { updatedAt: idb.updatedAt });
  }
}

export function lerCacheClientesSessao(): ClienteCRM[] | null {
  if (typeof window === "undefined") return null;
  const dados = getQueryClient().getQueryData<ClienteCRM[]>(CLIENTES_QUERY_KEY);
  return Array.isArray(dados) && dados.length > 0 ? dados : null;
}

export function invalidarCacheClientes() {
  getQueryClient().removeQueries({ queryKey: CLIENTES_QUERY_KEY });
  void idbRemover(CLIENTES_IDB_KEY);
  if (typeof window !== "undefined") {
    try {
      sessionStorage.removeItem("lg_clientes_cache_v1");
    } catch {}
  }
}

export function invalidarCacheEmpresas() {
  getQueryClient().removeQueries({ queryKey: EMPRESAS_QUERY_KEY });
}

async function buscarEmpresasDaRede(): Promise<EmpresaB2B[]> {
  const res = await fetch("/api/empresas", { credentials: "same-origin" });
  if (res.status === 401) throw new Error("sessao");
  if (!res.ok) throw new Error("falha_empresas");
  const dados: any = await res.json();
  const lista: EmpresaB2B[] = Array.isArray(dados)
    ? dados
    : Array.isArray(dados?.items)
    ? dados.items
    : Array.isArray(dados?.empresas)
    ? dados.empresas
    : [];
  getQueryClient().setQueryData(EMPRESAS_QUERY_KEY, lista);
  return lista;
}

export async function carregarEmpresas(forcar = false): Promise<EmpresaB2B[]> {
  const qc = getQueryClient();
  if (forcar) {
    await qc.invalidateQueries({ queryKey: EMPRESAS_QUERY_KEY });
  } else {
    const emRam = qc.getQueryData<EmpresaB2B[]>(EMPRESAS_QUERY_KEY);
    const estado = qc.getQueryState(EMPRESAS_QUERY_KEY);
    if (Array.isArray(emRam)) {
      const idade = estado?.dataUpdatedAt ? Date.now() - estado.dataUpdatedAt : Infinity;
      if (idade < CLIENTES_FRESH_MS) return emRam;
    }
  }
  return qc.fetchQuery({
    queryKey: EMPRESAS_QUERY_KEY,
    queryFn: buscarEmpresasDaRede,
    staleTime: forcar ? 0 : CLIENTES_FRESH_MS,
  });
}

async function buscarClientesDaRede(): Promise<ClienteCRM[]> {
  const lista: ClienteCRM[] = [];
  let cursor: string | null = null;
  for (let i = 0; i < 30; i++) {
    const endpoint: string = "/api/clientes?limit=5000" + (cursor ? "&cursor=" + encodeURIComponent(cursor) : "");
    const res: Response = await fetch(endpoint, { credentials: "same-origin" });
    if (res.status === 401) throw new Error("sessao");
    if (!res.ok) throw new Error("falha");
    const dados: any = await res.json();
    lista.push(...(dados.items || []));
    cursor = dados.nextCursor || null;
    if (!cursor) break;
  }

  getQueryClient().setQueryData(CLIENTES_QUERY_KEY, lista);
  void idbGravar(CLIENTES_IDB_KEY, lista);

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("lg:clientes-atualizados", { detail: lista }));
  }

  return lista;
}

export async function carregarClientes(forcar = false): Promise<ClienteCRM[]> {
  const qc = getQueryClient();

  if (!forcar) {
    const estado = qc.getQueryState(CLIENTES_QUERY_KEY);
    const emRam = qc.getQueryData<ClienteCRM[]>(CLIENTES_QUERY_KEY);

    if (Array.isArray(emRam) && emRam.length > 0) {
      const idade = estado?.dataUpdatedAt ? Date.now() - estado.dataUpdatedAt : Infinity;
      if (idade >= CLIENTES_FRESH_MS) {
        void qc
          .fetchQuery({ queryKey: CLIENTES_QUERY_KEY, queryFn: buscarClientesDaRede, staleTime: 0 })
          .catch(() => {});
      }
      return emRam;
    }

    const idb = await idbLer<ClienteCRM[]>(CLIENTES_IDB_KEY);
    if (Array.isArray(idb?.value) && idb.value.length > 0 && Date.now() - idb.updatedAt < CLIENTES_MAX_IDB_MS) {
      qc.setQueryData(CLIENTES_QUERY_KEY, idb.value, { updatedAt: idb.updatedAt });
      if (Date.now() - idb.updatedAt >= CLIENTES_FRESH_MS) {
        void qc
          .fetchQuery({ queryKey: CLIENTES_QUERY_KEY, queryFn: buscarClientesDaRede, staleTime: 0 })
          .catch(() => {});
      }
      return idb.value;
    }
  } else {
    await qc.invalidateQueries({ queryKey: CLIENTES_QUERY_KEY });
  }

  return qc.fetchQuery({
    queryKey: CLIENTES_QUERY_KEY,
    queryFn: buscarClientesDaRede,
    staleTime: forcar ? 0 : CLIENTES_FRESH_MS,
  });
}

export function prefetchClientes() {
  if (typeof window === "undefined") return;
  const estado = getQueryClient().getQueryState(CLIENTES_QUERY_KEY);
  if (estado?.dataUpdatedAt && Date.now() - estado.dataUpdatedAt < CLIENTES_FRESH_MS) return;
  if (timerPrefetchClientes) return;

  timerPrefetchClientes = setTimeout(() => {
    timerPrefetchClientes = null;
    void carregarClientes(false).catch(() => {});
  }, 90);
}

export function cancelarPrefetchClientes() {
  if (timerPrefetchClientes) {
    clearTimeout(timerPrefetchClientes);
    timerPrefetchClientes = null;
  }
}

export interface ItemConformidadeDoc {
  cliente: ClienteCRM;
  nome: string;
  empresa: string;
  tipoDoc: string;
  numeroDoc: string;
  status: "expirado" | "a_expirar";
  dias: number;
  data: string;
  rotulo: string;
}

export function construirResumoConformidade(clientes: ClienteCRM[], agora: Date = new Date()) {
  const itens: ItemConformidadeDoc[] = [];
  let expirados = 0;
  let criticos30d = 0;
  let aExpirar180d = 0;
  let passaportesEmRisco = 0;
  let biEmRisco = 0;

  for (const c of clientes) {
    const info = verificarPassaporte(c, agora);
    if (!info || (info.status !== "expirado" && info.status !== "a_expirar")) continue;

    if (info.status === "expirado") {
      expirados++;
    } else {
      aExpirar180d++;
      if (info.dias <= 30) criticos30d++;
    }

    const tipoLower = (info.tipoDoc || "").toLowerCase();
    if (tipoLower.includes("bi")) biEmRisco++;
    else passaportesEmRisco++;

    itens.push({
      cliente: c,
      nome: extrairTexto(c["Nome do Cliente"]) || "Cliente sem nome",
      empresa: obterEmpresaCliente(c) || "Particular",
      tipoDoc: info.tipoDoc || "Documento",
      numeroDoc: info.numeroDoc || "Sem número",
      status: info.status,
      dias: info.dias,
      data: info.data,
      rotulo: info.rotulo,
    });
  }

  itens.sort((a, b) => a.dias - b.dias);

  return {
    total: itens.length,
    expirados,
    criticos30d,
    aExpirar180d,
    passaportesEmRisco,
    biEmRisco,
    itens,
  };
}

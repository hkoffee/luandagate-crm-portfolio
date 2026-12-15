import { prisma } from "@/lib/prisma";

export type Perfil = "supervisor" | "agente" | "contabilista" | "assistente_contabilidade";

export const PERFIS_VALIDOS: Perfil[] = [
  "supervisor",
  "agente",
  "contabilista",
  "assistente_contabilidade",
];

export function normalizarPerfil(raw?: string | null): Perfil {
  const v = String(raw || "").trim().toLowerCase();
  if (v === "supervisor") return "supervisor";
  if (v === "contabilista") return "contabilista";
  if (v === "assistente_contabilidade") return "assistente_contabilidade";
  return "agente";
}

export function isPerfilContabilidade(perfil?: string | null): boolean {
  const p = normalizarPerfil(perfil);
  return p === "contabilista" || p === "assistente_contabilidade";
}

export function rotuloPerfil(perfil?: string | null): string {
  const p = normalizarPerfil(perfil);
  if (p === "supervisor") return "Supervisor";
  if (p === "contabilista") return "Contabilista";
  if (p === "assistente_contabilidade") return "Assistente de Contabilidade";
  return "Agente";
}

export function cargoPadraoPorPerfil(perfil: Perfil): string {
  if (perfil === "supervisor") return "Supervisor de Operações";
  if (perfil === "contabilista") return "Contabilista";
  if (perfil === "assistente_contabilidade") return "Assistente de Contabilidade";
  return "Consultor de Viagens";
}

export function departamentoPadraoPorPerfil(perfil: Perfil): string {
  if (perfil === "contabilista" || perfil === "assistente_contabilidade") {
    return "Contabilidade & Finanças";
  }
  return "Operações & Emissões";
}

export function corPadraoPorPerfil(perfil: Perfil): string {
  if (perfil === "supervisor") return "#3b82f6";
  if (perfil === "contabilista") return "#8b5cf6";
  if (perfil === "assistente_contabilidade") return "#f59e0b";
  return "#10b981";
}

export type ModulosVisiveisAgente = {
  hoteis: boolean;
  vistos: boolean;
  seguros: boolean;
  clientes: boolean;
  contabilidade: boolean;
  tarefas: boolean;
  wiki: boolean;
};

export type MetricaExclusivaTipo =
  | "reservas_agente"
  | "conversao_vistos"
  | "margem_propria"
  | "tempo_resposta";

export type PermissoesAgente = {
  verValoresFinanceiros: boolean;
  exportarDados: boolean;
  arquivarPedidos: boolean;
  gerirEmpresasB2B: boolean;
  eliminarRegistros: boolean;
  aprovarAlteracoesSensiveis: boolean;
  alterarEstadosCriticos: boolean;
  gerirEquipa: boolean;
  verAuditoria: boolean;
  verMetricaExclusiva: boolean;
  metricaExclusivaTipo?: MetricaExclusivaTipo;
  notaMetricaExclusiva?: string;
  suspenso?: boolean;
  modulosVisiveis: ModulosVisiveisAgente;
};

export const PERMISSOES_PADRAO_AGENTE: PermissoesAgente = {
  verValoresFinanceiros: true,
  exportarDados: false,
  arquivarPedidos: false,
  gerirEmpresasB2B: true,
  eliminarRegistros: false,
  aprovarAlteracoesSensiveis: false,
  alterarEstadosCriticos: false,
  gerirEquipa: false,
  verAuditoria: false,
  verMetricaExclusiva: false,
  modulosVisiveis: {
    hoteis: true,
    vistos: true,
    seguros: true,
    clientes: true,
    contabilidade: false,
    tarefas: true,
    wiki: true,
  },
};

export const PERMISSOES_PADRAO_SUPERVISOR: PermissoesAgente = {
  verValoresFinanceiros: true,
  exportarDados: true,
  arquivarPedidos: true,
  gerirEmpresasB2B: true,
  eliminarRegistros: true,
  aprovarAlteracoesSensiveis: true,
  alterarEstadosCriticos: true,
  gerirEquipa: true,
  verAuditoria: true,
  verMetricaExclusiva: true,
  modulosVisiveis: {
    hoteis: true,
    vistos: true,
    seguros: true,
    clientes: true,
    contabilidade: true,
    tarefas: true,
    wiki: true,
  },
};

export const PERMISSOES_PADRAO_CONTABILISTA: PermissoesAgente = {
  verValoresFinanceiros: true,
  exportarDados: true,
  arquivarPedidos: false,
  gerirEmpresasB2B: false,
  eliminarRegistros: false,
  aprovarAlteracoesSensiveis: false,
  alterarEstadosCriticos: false,
  gerirEquipa: false,
  verAuditoria: true,
  verMetricaExclusiva: false,
  modulosVisiveis: {
    hoteis: false,
    vistos: false,
    seguros: false,
    clientes: true,
    contabilidade: true,
    tarefas: true,
    wiki: true,
  },
};

export const PERMISSOES_PADRAO_ASSISTENTE_CONTABILIDADE: PermissoesAgente = {
  verValoresFinanceiros: false,
  exportarDados: false,
  arquivarPedidos: false,
  gerirEmpresasB2B: false,
  eliminarRegistros: false,
  aprovarAlteracoesSensiveis: false,
  alterarEstadosCriticos: false,
  gerirEquipa: false,
  verAuditoria: false,
  verMetricaExclusiva: false,
  modulosVisiveis: {
    hoteis: false,
    vistos: false,
    seguros: false,
    clientes: false,
    contabilidade: true,
    tarefas: true,
    wiki: true,
  },
};

export function permissoesPadraoPorPerfil(perfil: Perfil): PermissoesAgente {
  if (perfil === "supervisor") return { ...PERMISSOES_PADRAO_SUPERVISOR };
  if (perfil === "contabilista") return { ...PERMISSOES_PADRAO_CONTABILISTA };
  if (perfil === "assistente_contabilidade") return { ...PERMISSOES_PADRAO_ASSISTENTE_CONTABILIDADE };
  return { ...PERMISSOES_PADRAO_AGENTE };
}

export type Utilizador = {
  email: string;
  nome: string;
  perfil: Perfil;
  hash: string;
  ativo?: boolean;
  cargo?: string;
  departamento?: string;
  telefone?: string;
  corAvatar?: string;
  avatarUrl?: string;
  assinatura?: string;
  permissoes?: PermissoesAgente;
  notionUserId?: string;
  trocarSenha?: boolean;
  tokenVersion?: number;
};

export function parsePermissoes(raw: string | null | undefined, perfil: Perfil): PermissoesAgente {
  const base = permissoesPadraoPorPerfil(perfil);
  if (!raw) return base;
  try {
    const parsed = JSON.parse(raw);
    const mod = parsed?.modulosVisiveis && typeof parsed.modulosVisiveis === "object" ? parsed.modulosVisiveis : {};
    const tiposValidos = ["reservas_agente", "conversao_vistos", "margem_propria", "tempo_resposta"];
    return {
      verValoresFinanceiros: typeof parsed.verValoresFinanceiros === "boolean" ? parsed.verValoresFinanceiros : base.verValoresFinanceiros,
      exportarDados: typeof parsed.exportarDados === "boolean" ? parsed.exportarDados : base.exportarDados,
      arquivarPedidos: typeof parsed.arquivarPedidos === "boolean" ? parsed.arquivarPedidos : base.arquivarPedidos,
      gerirEmpresasB2B: typeof parsed.gerirEmpresasB2B === "boolean" ? parsed.gerirEmpresasB2B : base.gerirEmpresasB2B,
      eliminarRegistros: typeof parsed.eliminarRegistros === "boolean" ? parsed.eliminarRegistros : base.eliminarRegistros,
      aprovarAlteracoesSensiveis: typeof parsed.aprovarAlteracoesSensiveis === "boolean" ? parsed.aprovarAlteracoesSensiveis : base.aprovarAlteracoesSensiveis,
      alterarEstadosCriticos: typeof parsed.alterarEstadosCriticos === "boolean" ? parsed.alterarEstadosCriticos : base.alterarEstadosCriticos,
      gerirEquipa: typeof parsed.gerirEquipa === "boolean" ? parsed.gerirEquipa : base.gerirEquipa,
      verAuditoria: typeof parsed.verAuditoria === "boolean" ? parsed.verAuditoria : base.verAuditoria,
      verMetricaExclusiva: typeof parsed.verMetricaExclusiva === "boolean" ? parsed.verMetricaExclusiva : base.verMetricaExclusiva,
      metricaExclusivaTipo: tiposValidos.includes(parsed.metricaExclusivaTipo) ? parsed.metricaExclusivaTipo : "reservas_agente",
      notaMetricaExclusiva: typeof parsed.notaMetricaExclusiva === "string" ? parsed.notaMetricaExclusiva : "",
      suspenso: typeof parsed.suspenso === "boolean" ? parsed.suspenso : false,
      modulosVisiveis: {
        hoteis: typeof mod.hoteis === "boolean" ? mod.hoteis : base.modulosVisiveis.hoteis,
        vistos: typeof mod.vistos === "boolean" ? mod.vistos : base.modulosVisiveis.vistos,
        seguros: typeof mod.seguros === "boolean" ? mod.seguros : base.modulosVisiveis.seguros,
        clientes: typeof mod.clientes === "boolean" ? mod.clientes : base.modulosVisiveis.clientes,
        contabilidade: typeof mod.contabilidade === "boolean" ? mod.contabilidade : base.modulosVisiveis.contabilidade,
        tarefas: typeof mod.tarefas === "boolean" ? mod.tarefas : base.modulosVisiveis.tarefas,
        wiki: typeof mod.wiki === "boolean" ? mod.wiki : base.modulosVisiveis.wiki,
      },
    };
  } catch {
    return base;
  }
}

function mapearUtilizador(u: {
  id: string;
  email: string;
  nome: string;
  perfil: string;
  senhaHash: string;
  cargo?: string;
  departamento?: string;
  telefone?: string | null;
  corAvatar?: string;
  avatarUrl?: string | null;
  assinatura?: string | null;
  permissoes?: string;
  trocarSenha: boolean;
  tokenVersion?: number;
}): Utilizador {
  const perfilNorm = normalizarPerfil(u.perfil);
  const perms = parsePermissoes(u.permissoes, perfilNorm);
  return {
    email: u.email,
    nome: u.nome,
    perfil: perfilNorm,
    hash: u.senhaHash,
    ativo: !perms.suspenso,
    cargo: u.cargo || cargoPadraoPorPerfil(perfilNorm),
    departamento: u.departamento || departamentoPadraoPorPerfil(perfilNorm),
    telefone: u.telefone || "",
    corAvatar: u.corAvatar || corPadraoPorPerfil(perfilNorm),
    avatarUrl: u.avatarUrl || "",
    assinatura: u.assinatura || "",
    permissoes: perms,
    notionUserId: u.id,
    trocarSenha: u.trocarSenha,
    tokenVersion: u.tokenVersion ?? 1,
  };
}

export async function listUsers(): Promise<Utilizador[]> {
  const registos = await prisma.utilizador.findMany({
    where: { ativo: true },
    orderBy: { nome: "asc" },
  });
  return registos.map(mapearUtilizador);
}

export async function findUser(email: string): Promise<Utilizador | undefined> {
  const e = email.trim().toLowerCase();
  if (!e) return undefined;

  const u = await prisma.utilizador.findUnique({
    where: { email: e },
  });

  if (!u || !u.ativo) return undefined;
  return mapearUtilizador(u);
}

export async function saveUsers(users: Utilizador[]): Promise<void> {
  const emailsAtivos = users.map((u) => u.email.trim().toLowerCase());

  await prisma.$transaction(async (tx) => {
    await tx.utilizador.updateMany({
      where: { email: { notIn: emailsAtivos } },
      data: { ativo: false },
    });

    for (const u of users) {
      const email = u.email.trim().toLowerCase();
      const perfilNorm = normalizarPerfil(u.perfil);
      const permissoesStr = JSON.stringify(
        u.permissoes || permissoesPadraoPorPerfil(perfilNorm)
      );
      await tx.utilizador.upsert({
        where: { email },
        update: {
          nome: u.nome,
          perfil: perfilNorm,
          senhaHash: u.hash,
          cargo: u.cargo || cargoPadraoPorPerfil(perfilNorm),
          departamento: u.departamento || departamentoPadraoPorPerfil(perfilNorm),
          telefone: u.telefone || null,
          corAvatar: u.corAvatar || corPadraoPorPerfil(perfilNorm),
          avatarUrl: u.avatarUrl || null,
          assinatura: u.assinatura || null,
          permissoes: permissoesStr,
          trocarSenha: Boolean(u.trocarSenha),
          tokenVersion: u.tokenVersion ?? 1,
          ativo: true,
        },
        create: {
          nome: u.nome,
          email,
          perfil: perfilNorm,
          senhaHash: u.hash,
          cargo: u.cargo || cargoPadraoPorPerfil(perfilNorm),
          departamento: u.departamento || departamentoPadraoPorPerfil(perfilNorm),
          telefone: u.telefone || null,
          corAvatar: u.corAvatar || corPadraoPorPerfil(perfilNorm),
          avatarUrl: u.avatarUrl || null,
          assinatura: u.assinatura || null,
          permissoes: permissoesStr,
          trocarSenha: Boolean(u.trocarSenha),
          tokenVersion: u.tokenVersion ?? 1,
          ativo: true,
        },
      });
    }
  });
}

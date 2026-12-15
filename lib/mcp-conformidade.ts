import {
  type ClienteCRM,
  construirResumoConformidade,
  obterEmpresaCliente,
} from "@/lib/clientes-helpers";

export interface ParametrosResumoConformidadeB2B {
  empresa?: string;
  diasLimite?: number;
  agora?: Date;
}

export interface ParametrosListarDocumentosEmRisco {
  empresa?: string;
  estado?: "todos" | "expirado" | "critico" | "a_expirar";
  tipoDoc?: "todos" | "passaporte" | "bi";
  limite?: number;
  agora?: Date;
}

export interface ParametrosResumoContaB2B {
  empresa: string;
  agora?: Date;
}

export const DEFINICOES_FERRAMENTAS_MCP_CONFORMIDADE = [
  {
    name: "resumo_conformidade_b2b",
    description:
      "Retorna o resumo consolidado de conformidade documental (passaportes e BI expirados, críticos até 30 dias e a expirar até 180 dias) para uma empresa B2B ou para toda a base.",
    inputSchema: {
      type: "object",
      properties: {
        empresa: { type: "string", description: "Nome da empresa B2B (opcional; vazio ou 'todas' para base completa)." },
        diasLimite: { type: "number", description: "Janela em dias para filtrar documentos a vencer (padrão 180)." },
      },
    },
  },
  {
    name: "listar_documentos_em_risco",
    description:
      "Lista passageiros com passaporte ou BI expirado ou a expirar, ordenados por urgência, com filtros opcionais por empresa, estado e tipo de documento.",
    inputSchema: {
      type: "object",
      properties: {
        empresa: { type: "string" },
        estado: { type: "string", enum: ["todos", "expirado", "critico", "a_expirar"] },
        tipoDoc: { type: "string", enum: ["todos", "passaporte", "bi"] },
        limite: { type: "number" },
      },
    },
  },
  {
    name: "resumo_conta_b2b",
    description:
      "Retorna o panorama de conformidade e volume de passageiros de uma conta corporativa específica.",
    inputSchema: {
      type: "object",
      required: ["empresa"],
      properties: {
        empresa: { type: "string", description: "Nome da conta corporativa B2B." },
      },
    },
  },
] as const;

function filtrarPorEmpresa(clientes: ClienteCRM[], empresa?: string): ClienteCRM[] {
  const termo = (empresa || "").trim().toLowerCase();
  if (!termo || termo === "todas") return clientes;
  return clientes.filter((c) => {
    const emp = (obterEmpresaCliente(c) || String(c.Empresa || "")).trim().toLowerCase();
    return emp === termo || emp.includes(termo);
  });
}

export function ferramentaResumoConformidadeB2B(
  clientes: ClienteCRM[],
  params: ParametrosResumoConformidadeB2B = {}
) {
  const escopo = filtrarPorEmpresa(clientes, params.empresa);
  const agora = params.agora ?? new Date();
  const resumo = construirResumoConformidade(escopo, agora);
  const janelaDias = typeof params.diasLimite === "number" && params.diasLimite > 0 ? params.diasLimite : 180;

  const itensNaJanela = resumo.itens.filter((item) => {
    if (item.status === "expirado") return true;
    return item.dias <= janelaDias;
  });

  return {
    escopoEmpresa: params.empresa && params.empresa.trim() ? params.empresa.trim() : "todas",
    totalPassageirosNoEscopo: escopo.length,
    janelaDias,
    totalEmRisco: itensNaJanela.length,
    expirados: resumo.expirados,
    criticos30d: resumo.criticos30d,
    aExpirarNaJanela: itensNaJanela.filter((i) => i.status === "a_expirar").length,
    passaportesEmRisco: itensNaJanela.filter((i) => !i.tipoDoc.toLowerCase().includes("bi")).length,
    biEmRisco: itensNaJanela.filter((i) => i.tipoDoc.toLowerCase().includes("bi")).length,
  };
}

export function ferramentaListarDocumentosEmRisco(
  clientes: ClienteCRM[],
  params: ParametrosListarDocumentosEmRisco = {}
) {
  const escopo = filtrarPorEmpresa(clientes, params.empresa);
  const agora = params.agora ?? new Date();
  const resumo = construirResumoConformidade(escopo, agora);

  const estado = params.estado ?? "todos";
  const tipoDoc = params.tipoDoc ?? "todos";

  let lista = resumo.itens.filter((item) => {
    if (estado === "expirado" && item.status !== "expirado") return false;
    if (estado === "critico" && (item.status !== "a_expirar" || item.dias > 30)) return false;
    if (estado === "a_expirar" && item.status !== "a_expirar") return false;

    const ehBi = item.tipoDoc.toLowerCase().includes("bi");
    if (tipoDoc === "passaporte" && ehBi) return false;
    if (tipoDoc === "bi" && !ehBi) return false;

    return true;
  });

  if (typeof params.limite === "number" && params.limite > 0) {
    lista = lista.slice(0, params.limite);
  }

  return {
    escopoEmpresa: params.empresa && params.empresa.trim() ? params.empresa.trim() : "todas",
    filtros: { estado, tipoDoc },
    totalResultados: lista.length,
    documentos: lista.map((item) => ({
      nome: item.nome,
      empresa: item.empresa,
      tipoDoc: item.tipoDoc,
      numeroDoc: item.numeroDoc,
      status: item.status,
      dias: item.dias,
      validade: item.data,
      rotulo: item.rotulo,
    })),
  };
}

export function ferramentaResumoContaB2B(
  clientes: ClienteCRM[],
  params: ParametrosResumoContaB2B
) {
  const nomeEmpresa = (params.empresa || "").trim();
  const escopo = filtrarPorEmpresa(clientes, nomeEmpresa);
  const conformidade = ferramentaResumoConformidadeB2B(escopo, {
    empresa: "todas",
    agora: params.agora,
  });

  return {
    empresa: nomeEmpresa || "Não especificada",
    totalPassageiros: escopo.length,
    conformidade,
  };
}

export function executarFerramentaMcpConformidade(
  toolName: string,
  args: Record<string, unknown>,
  clientes: ClienteCRM[]
) {
  switch (toolName) {
    case "resumo_conformidade_b2b":
      return ferramentaResumoConformidadeB2B(clientes, args as ParametrosResumoConformidadeB2B);
    case "listar_documentos_em_risco":
      return ferramentaListarDocumentosEmRisco(clientes, args as ParametrosListarDocumentosEmRisco);
    case "resumo_conta_b2b":
      return ferramentaResumoContaB2B(clientes, args as unknown as ParametrosResumoContaB2B);
    default:
      throw new Error(`Ferramenta MCP desconhecida: ${toolName}`);
  }
}

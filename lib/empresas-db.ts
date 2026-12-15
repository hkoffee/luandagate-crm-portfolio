/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma";

export const EMPRESAS_PARTICULARES = new Set([
  "",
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

export class EmpresaErro extends Error {
  statusCode: number;
  empresaExistente?: { id: string; nome: string; nif: string | null };

  constructor(
    message: string,
    statusCode = 400,
    empresaExistente?: { id: string; nome: string; nif: string | null }
  ) {
    super(message);
    this.name = "EmpresaErro";
    this.statusCode = statusCode;
    this.empresaExistente = empresaExistente;
  }
}

export function extrairErroEmpresa(
  e: unknown,
  mensagemPadrao = "Falha na operação de empresa"
): { status: number; body: Record<string, any> } {
  if (e instanceof EmpresaErro) {
    return {
      status: e.statusCode,
      body: {
        erro: e.message,
        ...(e.empresaExistente ? { empresaExistente: e.empresaExistente } : {}),
      },
    };
  }
  return {
    status: 500,
    body: {
      erro: mensagemPadrao,
      detalhe: (e as any)?.message ?? String(e),
    },
  };
}

export function limparNomeEmpresa(nome: unknown): string {
  if (typeof nome !== "string") return "";
  return nome.trim().replace(/\s+/g, " ");
}

export function normalizarChaveEmpresa(nome: unknown): string {
  return limparNomeEmpresa(nome)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[.,\-_/&()]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function isEmpresaParticular(nome: unknown): boolean {
  const limpo = limparNomeEmpresa(nome);
  if (!limpo) return true;
  return (
    EMPRESAS_PARTICULARES.has(limpo.toLowerCase()) ||
    EMPRESAS_PARTICULARES.has(normalizarChaveEmpresa(limpo))
  );
}

export function normalizarNif(nif: unknown): string | null {
  if (nif === null || nif === undefined) return null;
  const s = String(nif).trim().toUpperCase().replace(/[\s.-]+/g, "");
  return s || null;
}

function normalizarTextoOpcional(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  return s || null;
}

export function formatarEmpresa(e: any) {
  return {
    id: e.id,
    nome: e.nome,
    nif: e.nif ?? null,
    telefonePadrao: e.telefonePadrao ?? null,
    emailCorporativo: e.emailCorporativo ?? null,
    notas: e.notas ?? null,
    criadoEm: e.criadoEm instanceof Date ? e.criadoEm.toISOString() : e.criadoEm ?? null,
    ...(e._count ? { totalClientes: e._count.clientes } : {}),
    ...(Array.isArray(e.clientes)
      ? {
          clientes: e.clientes.map((c: any) => ({
            id: c.id,
            nome: c.nome,
            telefone: c.telefone ?? null,
            email: c.email ?? null,
            tipo: c.tipo,
            numeroPassaporte: c.numeroPassaporte ?? null,
            favorito: Boolean(c.favorito),
          })),
        }
      : {}),
  };
}

async function encontrarEmpresaEquivalente(params: {
  nome?: string;
  nif?: string | null;
  ignorarId?: string;
}): Promise<{ empresa: { id: string; nome: string; nif: string | null }; motivo: "nif" | "nome" } | null> {
  const { nome, nif, ignorarId } = params;
  const whereId = ignorarId ? { id: { not: ignorarId } } : {};

  if (nif && typeof prisma.empresa.findMany === "function") {
    const comNif = await prisma.empresa.findMany({
      where: { ...whereId, nif: { not: null } },
      select: { id: true, nome: true, nif: true },
    });
    const matchNif = comNif.find((e) => normalizarNif(e.nif) === nif);
    if (matchNif) {
      return { empresa: matchNif, motivo: "nif" };
    }
  }

  if (nome) {
    const exata = await prisma.empresa.findFirst({
      where: { ...whereId, nome: { equals: nome, mode: "insensitive" } },
      select: { id: true, nome: true, nif: true },
    });
    if (exata) {
      return { empresa: exata, motivo: "nome" };
    }

    const chaveAlvo = normalizarChaveEmpresa(nome);
    if (chaveAlvo && typeof prisma.empresa.findMany === "function") {
      const todas = await prisma.empresa.findMany({
        where: whereId,
        select: { id: true, nome: true, nif: true },
      });
      const matchNormalizada = todas.find((e) => normalizarChaveEmpresa(e.nome) === chaveAlvo);
      if (matchNormalizada) {
        return { empresa: matchNormalizada, motivo: "nome" };
      }
    }
  }

  return null;
}

export type EntradaResolucaoEmpresa =
  | string
  | null
  | undefined
  | {
      nome?: unknown;
      empresaId?: unknown;
      nif?: unknown;
    };

/**
 * Resolve o ID de uma empresa B2B a partir do ID, NIF ou nome normalizado.
 * Retorna `empresaId: null` e `tipo: "Particular"` para entradas vazias ou genéricas.
 */
export async function resolverEmpresaId(
  entrada: EntradaResolucaoEmpresa,
  opcoes: { permitirCriarEmpresa?: boolean } = {}
): Promise<{ empresaId: string | null; tipo: string }> {
  const permitirCriarEmpresa = opcoes.permitirCriarEmpresa ?? true;

  let rawEmpresaId: unknown = null;
  let rawNome: unknown = entrada;
  let rawNif: unknown = null;

  if (entrada && typeof entrada === "object") {
    rawEmpresaId = entrada.empresaId;
    rawNome = entrada.nome;
    rawNif = entrada.nif;
  }

  if (typeof rawEmpresaId === "string" && rawEmpresaId.trim()) {
    const idLimpo = rawEmpresaId.trim();
    if (typeof prisma.empresa.findUnique === "function") {
      const existentePorId = await prisma.empresa.findUnique({
        where: { id: idLimpo },
        select: { id: true },
      });
      if (existentePorId) {
        return { empresaId: existentePorId.id, tipo: "Corporativo" };
      }
      if (!limparNomeEmpresa(rawNome)) {
        throw new EmpresaErro("Empresa referenciada não encontrada.", 404);
      }
    }
  }

  const limpo = limparNomeEmpresa(rawNome);
  if (!limpo || isEmpresaParticular(limpo)) {
    return { empresaId: null, tipo: "Particular" };
  }

  const nifNorm = normalizarNif(rawNif);
  const match = await encontrarEmpresaEquivalente({ nome: limpo, nif: nifNorm });
  if (match) {
    return { empresaId: match.empresa.id, tipo: "Corporativo" };
  }

  if (!permitirCriarEmpresa) {
    throw new EmpresaErro("Sem permissão para criar novas empresas B2B.", 403);
  }

  try {
    const criada = await prisma.empresa.create({
      data: {
        nome: limpo,
        ...(nifNorm ? { nif: nifNorm } : {}),
      },
      select: { id: true },
    });
    return { empresaId: criada.id, tipo: "Corporativo" };
  } catch (err: any) {
    if (err?.code === "P2002") {
      const corrida = await prisma.empresa.findFirst({
        where: { nome: { equals: limpo, mode: "insensitive" } },
        select: { id: true },
      });
      if (corrida) {
        return { empresaId: corrida.id, tipo: "Corporativo" };
      }
    }
    throw err;
  }
}

export async function listarEmpresas(params: { q?: string; incluirClientes?: boolean } = {}) {
  const q = params.q?.trim() || "";
  const where = q
    ? {
        OR: [
          { nome: { contains: q, mode: "insensitive" as const } },
          { nif: { contains: q, mode: "insensitive" as const } },
          { emailCorporativo: { contains: q, mode: "insensitive" as const } },
          { telefonePadrao: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {};

  const rows = await prisma.empresa.findMany({
    where,
    include: {
      _count: { select: { clientes: true } },
      ...(params.incluirClientes
        ? {
            clientes: {
              orderBy: [{ favorito: "desc" }, { nome: "asc" }],
              select: {
                id: true,
                nome: true,
                telefone: true,
                email: true,
                tipo: true,
                numeroPassaporte: true,
                favorito: true,
              },
            },
          }
        : {}),
    },
    orderBy: { nome: "asc" },
  });

  return rows.map(formatarEmpresa);
}

export async function obterEmpresa(id: string) {
  const emp = await prisma.empresa.findUnique({
    where: { id },
    include: {
      _count: { select: { clientes: true } },
      clientes: {
        orderBy: [{ favorito: "desc" }, { nome: "asc" }],
        select: {
          id: true,
          nome: true,
          telefone: true,
          email: true,
          tipo: true,
          numeroPassaporte: true,
          favorito: true,
        },
      },
    },
  });

  return emp ? formatarEmpresa(emp) : null;
}

export async function criarEmpresa(body: Record<string, any>) {
  const nome = limparNomeEmpresa(body.nome ?? body.Nome);
  if (!nome || isEmpresaParticular(nome)) {
    throw new EmpresaErro("O nome da empresa é obrigatório e não pode ser genérico.", 400);
  }

  const nif = normalizarNif(body.nif ?? body.NIF);
  const duplicado = await encontrarEmpresaEquivalente({ nome, nif });
  if (duplicado) {
    const msg =
      duplicado.motivo === "nif"
        ? `Já existe uma empresa com este NIF (${duplicado.empresa.nome}).`
        : `Já existe uma empresa equivalente registada (${duplicado.empresa.nome}).`;
    throw new EmpresaErro(msg, 409, duplicado.empresa);
  }

  const criada = await prisma.empresa.create({
    data: {
      nome,
      nif,
      telefonePadrao: normalizarTextoOpcional(body.telefonePadrao ?? body.telefone),
      emailCorporativo: normalizarTextoOpcional(body.emailCorporativo ?? body.email),
      notas: normalizarTextoOpcional(body.notas),
    },
    include: {
      _count: { select: { clientes: true } },
    },
  });

  return formatarEmpresa(criada);
}

export async function atualizarEmpresa(id: string, body: Record<string, any>) {
  const atual = await prisma.empresa.findUnique({
    where: { id },
    select: { id: true, nome: true, nif: true },
  });
  if (!atual) {
    throw new EmpresaErro("Empresa não encontrada.", 404);
  }

  const data: Record<string, any> = {};

  let nomeVerificar: string | undefined;
  if ("nome" in body || "Nome" in body) {
    const nome = limparNomeEmpresa(body.nome ?? body.Nome);
    if (!nome || isEmpresaParticular(nome)) {
      throw new EmpresaErro("O nome da empresa é obrigatório e não pode ser genérico.", 400);
    }
    data.nome = nome;
    nomeVerificar = nome;
  }

  let nifVerificar: string | null | undefined;
  if ("nif" in body || "NIF" in body) {
    const nif = normalizarNif(body.nif ?? body.NIF);
    data.nif = nif;
    nifVerificar = nif;
  }

  if (nomeVerificar !== undefined || nifVerificar !== undefined) {
    const duplicado = await encontrarEmpresaEquivalente({
      nome: nomeVerificar,
      nif: nifVerificar,
      ignorarId: id,
    });
    if (duplicado) {
      const msg =
        duplicado.motivo === "nif"
          ? `Já existe outra empresa com este NIF (${duplicado.empresa.nome}).`
          : `Já existe outra empresa equivalente registada (${duplicado.empresa.nome}).`;
      throw new EmpresaErro(msg, 409, duplicado.empresa);
    }
  }

  if ("telefonePadrao" in body || "telefone" in body) {
    data.telefonePadrao = normalizarTextoOpcional(body.telefonePadrao ?? body.telefone);
  }
  if ("emailCorporativo" in body || "email" in body) {
    data.emailCorporativo = normalizarTextoOpcional(body.emailCorporativo ?? body.email);
  }
  if ("notas" in body) {
    data.notas = normalizarTextoOpcional(body.notas);
  }

  const atualizada = await prisma.empresa.update({
    where: { id },
    data,
    include: {
      _count: { select: { clientes: true } },
    },
  });

  return formatarEmpresa(atualizada);
}

export async function eliminarEmpresa(
  id: string,
  opcoes: { modo?: "bloquear" | "desvincular" } = {}
) {
  const modo = opcoes.modo === "desvincular" ? "desvincular" : "bloquear";

  const atual = await prisma.empresa.findUnique({
    where: { id },
    include: { _count: { select: { clientes: true } } },
  });
  if (!atual) {
    throw new EmpresaErro("Empresa não encontrada.", 404);
  }

  const totalClientes = atual._count?.clientes ?? 0;
  if (totalClientes > 0 && modo !== "desvincular") {
    throw new EmpresaErro(
      `A empresa "${atual.nome}" possui ${totalClientes} cliente(s) associado(s). Desvincule ou mescle antes de eliminar.`,
      409
    );
  }

  await prisma.$transaction(async (tx) => {
    if (totalClientes > 0) {
      await tx.cliente.updateMany({
        where: { empresaId: id },
        data: { empresaId: null, tipo: "Particular" },
      });
    }
    await tx.empresa.delete({ where: { id } });
  });

  return {
    ok: true,
    eliminadaId: id,
    clientesDesvinculados: totalClientes,
  };
}

export async function mesclarEmpresas(origemId: string, destinoId: string) {
  if (!origemId || !destinoId || origemId === destinoId) {
    throw new EmpresaErro("Informe empresas de origem e destino distintas.", 400);
  }

  const resultado = await prisma.$transaction(async (tx) => {
    const [origem, destino] = await Promise.all([
      tx.empresa.findUnique({ where: { id: origemId } }),
      tx.empresa.findUnique({ where: { id: destinoId } }),
    ]);

    if (!origem) throw new EmpresaErro("Empresa de origem não encontrada.", 404);
    if (!destino) throw new EmpresaErro("Empresa de destino não encontrada.", 404);

    const movidos = await tx.cliente.updateMany({
      where: { empresaId: origemId },
      data: { empresaId: destinoId, tipo: "Corporativo" },
    });

    const patchDestino: Record<string, any> = {};
    if (!destino.nif && origem.nif) patchDestino.nif = origem.nif;
    if (!destino.telefonePadrao && origem.telefonePadrao) {
      patchDestino.telefonePadrao = origem.telefonePadrao;
    }
    if (!destino.emailCorporativo && origem.emailCorporativo) {
      patchDestino.emailCorporativo = origem.emailCorporativo;
    }
    if (!destino.notas && origem.notas) {
      patchDestino.notas = origem.notas;
    } else if (destino.notas && origem.notas && destino.notas !== origem.notas) {
      patchDestino.notas = `${destino.notas}\n\n[Mesclada de ${origem.nome}]: ${origem.notas}`;
    }

    if (Object.keys(patchDestino).length > 0) {
      await tx.empresa.update({ where: { id: destinoId }, data: patchDestino });
    }

    await tx.empresa.delete({ where: { id: origemId } });

    const final = await tx.empresa.findUnique({
      where: { id: destinoId },
      include: { _count: { select: { clientes: true } } },
    });

    return {
      empresa: formatarEmpresa(final),
      clientesTransferidos: movidos.count,
      origemEliminadaId: origemId,
    };
  });

  return resultado;
}

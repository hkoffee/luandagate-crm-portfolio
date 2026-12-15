import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type CategoriaOcorrencia =
  | "ativa"
  | "proxima"
  | "no_show"
  | "cancelado"
  | "reembolso"
  | "concluida"
  | "outro";

function textoNormalizado(v: unknown): string {
  return String(v ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function classificarPedidoOperacional(
  pedido: {
    estadoOperacional?: string | null;
    statusPedido?: string | null;
    ultimoStatusVoo?: string | null;
    servico?: string | null;
    dataIda?: Date | string | null;
    dataRegresso?: Date | string | null;
  },
  agora: Date = new Date()
): CategoriaOcorrencia {
  const estado = textoNormalizado(pedido.estadoOperacional);
  const status = textoNormalizado(pedido.statusPedido);
  const vooStatus = textoNormalizado(pedido.ultimoStatusVoo);
  const servico = textoNormalizado(pedido.servico);

  const combinado = `${estado} ${status} ${vooStatus} ${servico}`;

  if (
    estado.includes("no-show") ||
    estado.includes("no show") ||
    estado.includes("noshow") ||
    /\bno[\s-]?show\b/.test(combinado)
  ) {
    return "no_show";
  }
  if (
    estado.includes("cancel") ||
    status.includes("cancel") ||
    vooStatus.includes("cancel")
  ) {
    return "cancelado";
  }
  if (
    estado.includes("reembols") ||
    status.includes("reembols") ||
    servico.includes("reembols")
  ) {
    return "reembolso";
  }
  if (
    estado.includes("concluid") ||
    status.includes("concluid") ||
    status.includes("arquivad")
  ) {
    return "concluida";
  }

  const inicio = pedido.dataIda ? new Date(pedido.dataIda) : null;
  const fimRaw = pedido.dataRegresso ? new Date(pedido.dataRegresso) : inicio;
  const inicioValido =
    inicio && !Number.isNaN(inicio.getTime()) ? inicio : null;
  const fimValido =
    fimRaw && !Number.isNaN(fimRaw.getTime()) ? fimRaw : inicioValido;

  if (inicioValido && fimValido) {
    const inicioDia = new Date(inicioValido);
    inicioDia.setHours(0, 0, 0, 0);
    const fimDia = new Date(fimValido);
    fimDia.setHours(23, 59, 59, 999);

    if (agora >= inicioDia && agora <= fimDia) {
      return "ativa";
    }
    if (inicioDia > agora) {
      return "proxima";
    }
    return "concluida";
  }

  if (estado.includes("ativ") || estado.includes("curso")) {
    return "ativa";
  }

  return "outro";
}

export function isPedidoTransfer(pedido: {
  servico?: string | null;
  titulo?: string | null;
  notas?: string | null;
}): boolean {
  const txt = textoNormalizado(
    `${pedido.servico ?? ""} ${pedido.titulo ?? ""} ${pedido.notas ?? ""}`
  );
  return /\btransfer(s)?\b/.test(txt);
}

async function buscarIdsHoteisEmpresa(
  empresaId: string,
  nomeEmpresaLower: string,
  nomesLower: string[]
): Promise<string[]> {
  try {
    const rows = await prisma.$queryRaw<Array<{ id: string }>>(
      nomesLower.length > 0
        ? Prisma.sql`
            SELECT id FROM "ReservaHotel"
            WHERE "empresaId" = ${empresaId}
               OR LOWER(COALESCE("faturadoPara", '')) = ${nomeEmpresaLower}
               OR LOWER("nomeHospede") = ANY(${nomesLower}::text[])
            ORDER BY "checkIn" DESC NULLS LAST, "criadoEm" DESC
            LIMIT 120
          `
        : Prisma.sql`
            SELECT id FROM "ReservaHotel"
            WHERE "empresaId" = ${empresaId}
               OR LOWER(COALESCE("faturadoPara", '')) = ${nomeEmpresaLower}
            ORDER BY "checkIn" DESC NULLS LAST, "criadoEm" DESC
            LIMIT 120
          `
    );
    return rows.map((r) => r.id);
  } catch {
    return [];
  }
}

async function buscarIdsSegurosEmpresa(
  empresaId: string,
  nomesLower: string[],
  passaportesLower: string[]
): Promise<string[]> {
  try {
    if (nomesLower.length === 0 && passaportesLower.length === 0) {
      const rows = await prisma.$queryRaw<Array<{ id: string }>>(Prisma.sql`
        SELECT id FROM "SeguroViagem"
        WHERE "empresaId" = ${empresaId}
        ORDER BY "dataInicio" DESC NULLS LAST, "criadoEm" DESC
        LIMIT 120
      `);
      return rows.map((r) => r.id);
    }
    const nomesArr = nomesLower.length > 0 ? nomesLower : ["__none__"];
    const passArr = passaportesLower.length > 0 ? passaportesLower : ["__none__"];
    const rows = await prisma.$queryRaw<Array<{ id: string }>>(Prisma.sql`
      SELECT id FROM "SeguroViagem"
      WHERE "empresaId" = ${empresaId}
         OR LOWER("nomeCliente") = ANY(${nomesArr}::text[])
         OR LOWER(COALESCE("passaporte", '')) = ANY(${passArr}::text[])
      ORDER BY "dataInicio" DESC NULLS LAST, "criadoEm" DESC
      LIMIT 120
    `);
    return rows.map((r) => r.id);
  } catch {
    return [];
  }
}

async function buscarIdsVistosEmpresa(
  empresaId: string,
  nomesLower: string[],
  passaportesLower: string[]
): Promise<string[]> {
  try {
    if (nomesLower.length === 0 && passaportesLower.length === 0) {
      const rows = await prisma.$queryRaw<Array<{ id: string }>>(Prisma.sql`
        SELECT id FROM "Visto"
        WHERE "empresaId" = ${empresaId}
        ORDER BY "dataViagem" DESC NULLS LAST, "criadoEm" DESC
        LIMIT 120
      `);
      return rows.map((r) => r.id);
    }
    const nomesArr = nomesLower.length > 0 ? nomesLower : ["__none__"];
    const passArr = passaportesLower.length > 0 ? passaportesLower : ["__none__"];
    const rows = await prisma.$queryRaw<Array<{ id: string }>>(Prisma.sql`
      SELECT id FROM "Visto"
      WHERE "empresaId" = ${empresaId}
         OR LOWER("nomeCliente") = ANY(${nomesArr}::text[])
         OR LOWER(COALESCE("passaporte", '')) = ANY(${passArr}::text[])
      ORDER BY "dataViagem" DESC NULLS LAST, "criadoEm" DESC
      LIMIT 120
    `);
    return rows.map((r) => r.id);
  } catch {
    return [];
  }
}

export async function obterOperacoesEmpresa(empresaId: string) {
  const empresa = await prisma.empresa.findUnique({
    where: { id: empresaId },
    select: {
      id: true,
      nome: true,
      nif: true,
      telefonePadrao: true,
      emailCorporativo: true,
      notas: true,
      clientes: {
        select: {
          id: true,
          nome: true,
          telefone: true,
          email: true,
          numeroPassaporte: true,
          validadePassaporte: true,
        },
        orderBy: { nome: "asc" },
      },
    },
  });

  if (!empresa) {
    return null;
  }

  const clienteIds = empresa.clientes.map((c) => c.id);
  const nomeEmpresaLower = empresa.nome.trim().toLowerCase();
  const nomesLower = Array.from(
    new Set(
      empresa.clientes
        .map((c) => c.nome?.trim().toLowerCase())
        .filter((n): n is string => Boolean(n && n.length >= 3))
    )
  );
  const passaportesLower = Array.from(
    new Set(
      empresa.clientes
        .map((c) => c.numeroPassaporte?.trim().toLowerCase())
        .filter((p): p is string => Boolean(p && p.length >= 5))
    )
  );

  // Fase 1: Buscar pedidos indexados + IDs rápidos dos serviços em paralelo (zero OR gigante no Prisma)
  const [pedidos, hotelIds, seguroIds, vistoIds] = await Promise.all([
    prisma.pedido.findMany({
      where: {
        NOT: { statusPedido: "Arquivado" },
        OR: [
          { empresaId },
          ...(clienteIds.length > 0 ? [{ clienteId: { in: clienteIds } }] : []),
        ],
      },
      select: {
        id: true,
        codigoInterno: true,
        pnr: true,
        numeroBilhete: true,
        titulo: true,
        servico: true,
        companhiaAerea: true,
        rota: true,
        dataIda: true,
        dataRegresso: true,
        vooIda: true,
        vooRegresso: true,
        notas: true,
        statusPedido: true,
        estadoOperacional: true,
        ultimoStatusVoo: true,
        statusPagamento: true,
        precoVenda: true,
        cliente: {
          select: { id: true, nome: true },
        },
      },
      orderBy: [{ dataIda: "desc" }, { criadoEm: "desc" }],
      take: 250,
    }),
    buscarIdsHoteisEmpresa(empresaId, nomeEmpresaLower, nomesLower),
    buscarIdsSegurosEmpresa(empresaId, nomesLower, passaportesLower),
    buscarIdsVistosEmpresa(empresaId, nomesLower, passaportesLower),
  ]);

  // Fase 2: Só consulta tabelas secundárias se realmente houver IDs encontrados (95% das empresas = 0 roundtrips extras!)
  const [hoteis, seguros, vistos] = await Promise.all([
    hotelIds.length > 0
      ? prisma.reservaHotel.findMany({
          where: { id: { in: hotelIds } },
          select: {
            id: true,
            codigoInterno: true,
            hotelNome: true,
            cidadePais: true,
            nomeHospede: true,
            faturadoPara: true,
            checkIn: true,
            checkOut: true,
            noites: true,
            regime: true,
            status: true,
            pagamentoStatus: true,
            precoVenda: true,
          },
          orderBy: [{ checkIn: "desc" }, { criadoEm: "desc" }],
        })
      : Promise.resolve([]),
    seguroIds.length > 0
      ? prisma.seguroViagem.findMany({
          where: { id: { in: seguroIds } },
          select: {
            id: true,
            codigoInterno: true,
            seguradora: true,
            plano: true,
            numeroApolice: true,
            nomeCliente: true,
            destino: true,
            dataInicio: true,
            dataFim: true,
            diasCobertura: true,
            status: true,
            pagamentoStatus: true,
            precoVenda: true,
          },
          orderBy: [{ dataInicio: "desc" }, { criadoEm: "desc" }],
        })
      : Promise.resolve([]),
    vistoIds.length > 0
      ? prisma.visto.findMany({
          where: { id: { in: vistoIds } },
          select: {
            id: true,
            codigoInterno: true,
            nomeCliente: true,
            paisDestino: true,
            tipoVisto: true,
            referencia: true,
            dataViagem: true,
            dataEntrevista: true,
            status: true,
            pagamentoStatus: true,
            precoVenda: true,
          },
          orderBy: [{ dataViagem: "desc" }, { criadoEm: "desc" }],
        })
      : Promise.resolve([]),
  ]);

  const agora = new Date();
  const viagensClassificadas = pedidos.map((p) => ({
    ...p,
    categoriaOperacional: classificarPedidoOperacional(p, agora),
    eTransfer: isPedidoTransfer(p),
  }));

  const viagensAtivas = viagensClassificadas.filter(
    (p) => !p.eTransfer && p.categoriaOperacional === "ativa"
  );
  const viagensProximas = viagensClassificadas.filter(
    (p) => !p.eTransfer && p.categoriaOperacional === "proxima"
  );
  const noShows = viagensClassificadas.filter(
    (p) => p.categoriaOperacional === "no_show"
  );
  const cancelados = viagensClassificadas.filter(
    (p) => p.categoriaOperacional === "cancelado"
  );
  const reembolsos = viagensClassificadas.filter(
    (p) => p.categoriaOperacional === "reembolso"
  );
  const transfers = viagensClassificadas.filter((p) => p.eTransfer);

  return {
    empresa: {
      id: empresa.id,
      nome: empresa.nome,
      nif: empresa.nif,
      telefonePadrao: empresa.telefonePadrao,
      emailCorporativo: empresa.emailCorporativo,
      notas: empresa.notas,
    },
    resumo: {
      totalColaboradores: empresa.clientes.length,
      viagensAtivas: viagensAtivas.length,
      viagensProximas: viagensProximas.length,
      noShows: noShows.length,
      cancelados: cancelados.length,
      reembolsos: reembolsos.length,
      hoteis: hoteis.length,
      seguros: seguros.length,
      vistos: vistos.length,
      transfers: transfers.length,
    },
    ocorrencias: {
      noShows,
      cancelados,
      reembolsos,
    },
    viagens: {
      ativas: viagensAtivas,
      proximas: viagensProximas,
      todas: viagensClassificadas.filter((p) => !p.eTransfer),
    },
    servicos: {
      hoteis,
      seguros,
      vistos,
      transfers,
    },
    colaboradores: empresa.clientes,
  };
}

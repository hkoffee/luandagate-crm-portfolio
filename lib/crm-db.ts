/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma";
import { removerFicheiroStorage } from "@/lib/storage";
import {
  EmpresaErro,
  limparNomeEmpresa,
  resolverEmpresaId,
} from "@/lib/empresas-db";
import type { Prisma } from "@prisma/client";

export type CrmResource = "clientes" | "pedidos" | "tarefas";

export function isCrmResource(r: string): r is CrmResource {
  return r === "clientes" || r === "pedidos" || r === "tarefas";
}

function formatarDataSaida(d?: Date | null) {
  if (!d) return null;
  return { inicio: d.toISOString().slice(0, 10), fim: null };
}

function parseDataEntrada(val: any): Date | null {
  if (!val) return null;
  const raw = typeof val === "object" && val.inicio ? val.inicio : val;
  if (!raw) return null;
  const d = new Date(String(raw));
  return isNaN(d.getTime()) ? null : d;
}

function extrairPrimeiroId(val: any): string | null {
  if (!val) return null;
  const item = Array.isArray(val) ? val[0] : val;
  if (!item) return null;
  if (typeof item === "object") return item.id ? String(item.id) : null;
  const s = String(item).trim();
  return s || null;
}

async function resolverUtilizadorId(val: any): Promise<string | null> {
  const raw = Array.isArray(val) ? val[0] : val;
  if (!raw) return null;

  const candidato =
    typeof raw === "object" ? raw.id || raw.email || raw.nome || raw.name : String(raw);
  const limpo = String(candidato || "").trim();
  if (!limpo) return null;

  const user = await prisma.utilizador.findFirst({
    where: {
      OR: [
        { id: limpo },
        { email: { equals: limpo, mode: "insensitive" } },
        { nome: { equals: limpo, mode: "insensitive" } },
      ],
    },
    select: { id: true },
  });

  return user?.id ?? null;
}

function normalizarDocCliente(s?: unknown): string {
  return String(s || "")
    .replace(/[^A-Za-z0-9]/g, "")
    .trim()
    .toUpperCase();
}

function normalizarNomeComparacao(s?: unknown): string {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

async function resolverVinculoEmpresaCliente(
  body: Record<string, any>,
  opcoes: { permitirCriarEmpresa?: boolean } = {}
): Promise<{ alterado: boolean; empresaId: string | null; tipo: string }> {
  const temEmpresaNome = "Empresa" in body;
  const temEmpresaId = "EmpresaId" in body || "empresaId" in body;
  const temEmpresaNif = "EmpresaNif" in body || "empresaNif" in body;
  const temTipo = "Tipo de Cliente" in body || "Tipo" in body || "tipo" in body;

  const tipoRaw = body["Tipo de Cliente"] ?? body["Tipo"] ?? body["tipo"];
  const tipoLimpo = typeof tipoRaw === "string" ? tipoRaw.trim().toLowerCase() : "";
  const tipoExplicitamenteParticular =
    temTipo &&
    (tipoLimpo === "particular" ||
      tipoLimpo === "particulares" ||
      tipoLimpo === "individual" ||
      tipoLimpo === "b2c");

  if (temEmpresaId || temEmpresaNome || temEmpresaNif) {
    const rawId = body["EmpresaId"] ?? body["empresaId"];
    const rawNome = body["Empresa"];
    const rawNif = body["EmpresaNif"] ?? body["empresaNif"];

    if (
      tipoExplicitamenteParticular &&
      !limparNomeEmpresa(rawNome) &&
      !(typeof rawId === "string" && rawId.trim())
    ) {
      return { alterado: true, empresaId: null, tipo: "Particular" };
    }

    const res = await resolverEmpresaId(
      { empresaId: rawId, nome: rawNome, nif: rawNif },
      opcoes
    );
    return { alterado: true, empresaId: res.empresaId, tipo: res.tipo };
  }

  if (tipoExplicitamenteParticular) {
    return { alterado: true, empresaId: null, tipo: "Particular" };
  }

  if (temTipo && (tipoLimpo.includes("corp") || tipoLimpo.includes("empresa"))) {
    return { alterado: false, empresaId: null, tipo: "Corporativo" };
  }

  return { alterado: false, empresaId: null, tipo: "Particular" };
}

async function gerarProximoCodigoPedido(): Promise<string> {
  const ultimo = await prisma.pedido.findFirst({
    where: { codigoInterno: { startsWith: "LG-" } },
    orderBy: { criadoEm: "desc" },
    select: { codigoInterno: true },
  });

  const match = ultimo?.codigoInterno.match(/(\d+)$/);
  let seq = match ? Number(match[1]) + 1 : (await prisma.pedido.count()) + 1;

  while (true) {
    const candidato = `LG-${String(seq).padStart(4, "0")}`;
    const existe = await prisma.pedido.findUnique({
      where: { codigoInterno: candidato },
      select: { id: true },
    });
    if (!existe) return candidato;
    seq++;
  }
}

function mapearAnexos(anexos?: Array<{ nomeFicheiro: string; caminhoUrl: string; tipo: string }>) {
  return (anexos ?? []).map((a) => ({
    nome: a.nomeFicheiro,
    url: a.caminhoUrl,
    tipo: a.tipo,
    externo: true,
  }));
}

// ------------------------------------------------------
// FORMATADORES DE SAÍDA (Compatíveis com lib/flatten.ts)
// ------------------------------------------------------

export function formatarNomeProprio(texto?: string | null): string {
  const bruto = String(texto || "").trim().replace(/\s+/g, " ");
  if (!bruto) return "";
  const particulas = new Set(["de", "da", "do", "dos", "das", "e"]);

  const matchParen = bruto.match(/^(.*?)(\s*\([^)]+\))$/);
  const corpo = matchParen ? matchParen[1].trim() : bruto;
  const sufixo = matchParen ? ` ${matchParen[2].trim().toUpperCase()}` : "";

  const capSegmento = (seg: string, isPrimeiraPalavra: boolean): string => {
    if (!seg) return "";
    if (/\d/.test(seg)) return seg.toUpperCase();
    const lower = seg.toLowerCase();
    if (!isPrimeiraPalavra && particulas.has(lower)) {
      return lower;
    }
    return lower.replace(/(^|[-\x27’])([a-zà-öø-ÿ])/g, (_, sep, letra) => sep + letra.toUpperCase());
  };

  const formatado = corpo
    .split(" ")
    .map((palavra, idx) =>
      palavra
        .split("/")
        .map((sub, subIdx) => capSegmento(sub, idx === 0 && subIdx === 0))
        .join("/")
    )
    .join(" ");

  return `${formatado}${sufixo}`.trim();
}

export function formatarCliente(c: any) {
  const anexos = mapearAnexos(c.anexos);
  return {
    id: c.id,
    url: null,
    criadoEm: c.criadoEm.toISOString(),
    editadoEm: c.atualizadoEm.toISOString(),
    "Nome do Cliente": formatarNomeProprio(c.nome),
    Nome: formatarNomeProprio(c.nome),
    Empresa: c.empresa?.nome ?? null,
    EmpresaId: c.empresaId ?? null,
    EmpresaDados: c.empresa
      ? {
          id: c.empresa.id,
          nome: c.empresa.nome,
          nif: c.empresa.nif ?? null,
          telefonePadrao: c.empresa.telefonePadrao ?? null,
          emailCorporativo: c.empresa.emailCorporativo ?? null,
          notas: c.empresa.notas ?? null,
        }
      : null,
    Tipo: c.tipo,
    "Tipo de Cliente": c.tipo,
    Telefone: c.telefone ?? null,
    Email: c.email ?? null,
    "Nº do Passaporte": c.numeroPassaporte ?? null,
    "Validade do Passaporte": formatarDataSaida(c.validadePassaporte),
    "Nº do BI": c.numeroBi ?? null,
    "Validade do BI": formatarDataSaida(c.validadeBi),
    Apelido: c.apelido ? formatarNomeProprio(c.apelido) : null,
    "Nomes Próprios": c.nomesProprios ? formatarNomeProprio(c.nomesProprios) : null,
    Nacionalidade: c.nacionalidade ?? null,
    "País Emissor": c.paisEmissor ?? null,
    "Data de Nascimento": formatarDataSaida(c.dataNascimento),
    Género: c.genero ?? null,
    Favoritar: Boolean(c.favorito),
    Passaporte: anexos.filter((a) => a.tipo.toLowerCase().includes("passaporte")),
    Documentos: anexos,
    Anexos: anexos,
  };
}

export function isFaseRegressoCheckin(dataIda?: Date | null, dataRegresso?: Date | null): boolean {
  if (!dataIda || !dataRegresso) return false;
  const idaIso = dataIda.toISOString().slice(0, 10);
  const regIso = dataRegresso.toISOString().slice(0, 10);
  if (regIso <= idaIso) return false;
  const luandaHojeIso = new Date(Date.now() + 3600 * 1000).toISOString().slice(0, 10);
  return idaIso < luandaHojeIso;
}

function formatarPedido(p: any) {
  const lucro = Number((p.precoVenda - p.custoFornecedor).toFixed(2));
  const saldoDevedor = Number(Math.max(0, p.precoVenda - p.valorPago).toFixed(2));
  const anexos = mapearAnexos(p.anexos);
  const agenteArr = p.agente ? [{ id: p.agente.id, nome: p.agente.nome }] : [];

  return {
    id: p.id,
    url: null,
    criadoEm: p.criadoEm.toISOString(),
    editadoEm: p.atualizadoEm.toISOString(),
    "Referência": p.codigoInterno,
    "PNR/Ref": p.pnr ?? null,
    "Número do Bilhete": p.numeroBilhete ?? null,
    "Titulo do Pedido": formatarNomeProprio(p.titulo ?? p.cliente?.nome) || p.codigoInterno,
    Requerente: formatarNomeProprio(p.cliente?.nome ?? p.titulo) || null,
    Empresa: p.empresa?.nome ?? p.cliente?.empresa?.nome ?? null,
    EmpresaId: p.empresaId ?? p.cliente?.empresaId ?? null,
    EmpresaDados: (p.empresa ?? p.cliente?.empresa)
      ? {
          id: (p.empresa ?? p.cliente.empresa).id,
          nome: (p.empresa ?? p.cliente.empresa).nome,
          nif: (p.empresa ?? p.cliente.empresa).nif ?? null,
          telefonePadrao: (p.empresa ?? p.cliente.empresa).telefonePadrao ?? null,
          emailCorporativo: (p.empresa ?? p.cliente.empresa).emailCorporativo ?? null,
          notas: (p.empresa ?? p.cliente.empresa).notas ?? null,
        }
      : null,
    "Serviço": p.servico,
    "Companhia Aérea": p.companhiaAerea ?? null,
    Rota: p.rota ?? null,
    "Canal de Emissão": p.canalEmissao,
    "Data de Solicitação": formatarDataSaida(p.dataSolicitacao),
    "Data de Emissão": formatarDataSaida(p.dataEmissao),
    "Data de Ida": formatarDataSaida(p.dataIda),
    "Data de Regresso": formatarDataSaida(p.dataRegresso),
    "Voo Ida": p.vooIda ?? null,
    "Hora Ida": p.horaIda ?? null,
    "Voo Regresso": p.vooRegresso ?? null,
    "Hora Regresso": p.horaRegresso ?? null,
    Bagagem: p.bagagem ?? null,
    Notas: p.notas ?? null,
    NP: p.notas ?? null,
    "Check-in": isFaseRegressoCheckin(p.dataIda, p.dataRegresso) ? Boolean(p.checkinRegressoFeito) : Boolean(p.checkinFeito),
    "Check-in Feito ?": isFaseRegressoCheckin(p.dataIda, p.dataRegresso) ? Boolean(p.checkinRegressoFeito) : Boolean(p.checkinFeito),
    "Check-in Fase": isFaseRegressoCheckin(p.dataIda, p.dataRegresso) ? "Regresso" : "Ida",
    WhatsApp_Enviado_Em: p.whatsappEnviadoEm ? p.whatsappEnviadoEm.toISOString() : null,
    WhatsApp_Destino: p.whatsappDestino ?? null,
    "Status do Pedido": p.statusPedido,
    "Estado Operacional": p.estadoOperacional ?? null,
    "Status de Pagamento": p.statusPagamento,
    "Custo Fornecedor (AOA)": p.custoFornecedor,
    "Preço de Venda (AOA)": p.precoVenda,
    "Total de Receita": p.precoVenda,
    "Valor Pago (AOA)": p.valorPago,
    Lucro: lucro,
    "Saldo Devedor": saldoDevedor,
    Cliente: p.clienteId ? [p.clienteId] : [],
    ClienteNome: p.cliente?.nome ? formatarNomeProprio(p.cliente.nome) : null,
    "Responsável": agenteArr,
    Agente: agenteArr,
    Bilhete: anexos.filter((a) => a.tipo.toLowerCase().includes("bilhete")),
    Bilhetes: anexos.filter((a) => a.tipo.toLowerCase().includes("bilhete")),
    Comprovativo: anexos.filter((a) => a.tipo.toLowerCase().includes("comprovativo")),
    Faturas: anexos.filter((a) => a.tipo.toLowerCase().includes("comprovativo") || a.tipo.toLowerCase().includes("fatura")),
    Anexos: anexos,
  };
}

export function formatarTarefa(t: any) {
  const respArr = t.responsavel ? [{ id: t.responsavel.id, nome: t.responsavel.nome }] : [];
  const pnrRef = t.pedido?.pnr || t.pedido?.codigoInterno || null;
  return {
    id: t.id,
    url: null,
    criadoEm: t.criadoEm.toISOString(),
    editadoEm: t.criadoEm.toISOString(),
    Tarefa: t.titulo,
    "Título": t.titulo,
    Titulo: t.titulo,
    "Nome da tarefa": t.titulo,
    "Nome da Tarefa": t.titulo,
    "Descrição": t.descricao ?? null,
    Notas: t.descricao ?? null,
    Observacoes: t.descricao ?? null,
    Prazo: formatarDataSaida(t.prazo),
    Prioridade: t.prioridade,
    Status: t.status,
    Pedido: t.pedidoId ? [t.pedidoId] : [],
    "Ref do Pedido": pnrRef,
    "PNR/Ref": pnrRef,
    PNR: pnrRef,
    Agente: respArr,
    "Responsável": respArr,
    Responsavel: respArr,
  };
}

// ------------------------------------------------------
// CONSULTAS (LISTAGEM & INDIVIDUAL)
// ------------------------------------------------------

export async function listarRecurso(params: {
  resource: CrmResource;
  cursor?: string;
  limit?: number;
  q?: string;
  ordem?: "asc" | "desc";
  cliente?: string;
  agente?: string;
  escopo?: "ativos" | "historico" | "arquivados";
  incluirContadores?: boolean;
}) {
  const limit = Math.min(Math.max(params.limit || 50, 1), 200);
  const skip = params.cursor ? Math.max(0, parseInt(params.cursor, 10) || 0) : 0;
  const q = params.q?.trim() || "";
  const ordem = params.ordem === "asc" ? "asc" : "desc";

  if (params.resource === "clientes") {
    const where: Prisma.ClienteWhereInput = q
      ? {
          OR: [
            { nome: { contains: q, mode: "insensitive" } },
            { telefone: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { numeroPassaporte: { contains: q, mode: "insensitive" } },
            { empresa: { nome: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {};

    const rows = await prisma.cliente.findMany({
      where,
      include: { empresa: true, anexos: true },
      orderBy: [{ favorito: "desc" }, { atualizadoEm: ordem }],
      skip,
      take: limit + 1,
    });

    const hasMore = rows.length > limit;
    const slice = hasMore ? rows.slice(0, limit) : rows;

    return {
      items: slice.map(formatarCliente),
      nextCursor: hasMore ? String(skip + limit) : null,
    };
  }

  if (params.resource === "pedidos") {
    const baseFilters: Prisma.PedidoWhereInput[] = [];

    if (params.cliente) {
      baseFilters.push({ clienteId: params.cliente });
    }
    if (params.agente) {
      baseFilters.push({ agenteId: params.agente });
    }
    if (q) {
      baseFilters.push({
        OR: [
          { codigoInterno: { contains: q, mode: "insensitive" } },
          { pnr: { contains: q, mode: "insensitive" } },
          { numeroBilhete: { contains: q, mode: "insensitive" } },
          { titulo: { contains: q, mode: "insensitive" } },
          { rota: { contains: q, mode: "insensitive" } },
          { cliente: { nome: { contains: q, mode: "insensitive" } } },
          { cliente: { empresa: { nome: { contains: q, mode: "insensitive" } } } },
        ],
      });
    }

    const hojeIso = new Date().toISOString().slice(0, 10);
    const inicioHojeUtc = new Date(`${hojeIso}T00:00:00.000Z`);

    const filtroArquivados: Prisma.PedidoWhereInput = {
      statusPedido: { equals: "Arquivado", mode: "insensitive" },
    };
    const filtroAtivos: Prisma.PedidoWhereInput = {
      AND: [
        { NOT: { statusPedido: { equals: "Arquivado", mode: "insensitive" } } },
        {
          OR: [
            { AND: [{ dataIda: null }, { dataRegresso: null }] },
            { dataRegresso: { gte: inicioHojeUtc } },
            { AND: [{ dataRegresso: null }, { dataIda: { gte: inicioHojeUtc } }] },
          ],
        },
      ],
    };
    const filtroHistorico: Prisma.PedidoWhereInput = {
      AND: [
        { NOT: { statusPedido: { equals: "Arquivado", mode: "insensitive" } } },
        {
          OR: [
            { dataRegresso: { lt: inicioHojeUtc } },
            { AND: [{ dataRegresso: null }, { dataIda: { lt: inicioHojeUtc } }] },
          ],
        },
      ],
    };

    const andFilters: Prisma.PedidoWhereInput[] = [...baseFilters];
    if (params.escopo === "ativos") andFilters.push(filtroAtivos);
    else if (params.escopo === "historico") andFilters.push(filtroHistorico);
    else if (params.escopo === "arquivados") andFilters.push(filtroArquivados);

    const where: Prisma.PedidoWhereInput = andFilters.length > 0 ? { AND: andFilters } : {};

    const [rows, contadoresEscopo] = await Promise.all([
      prisma.pedido.findMany({
        where,
        include: {
          cliente: { include: { empresa: true } },
          agente: true,
          anexos: true,
        },
        orderBy: [{ atualizadoEm: ordem }, { criadoEm: ordem }],
        skip,
        take: limit + 1,
      }),
      params.incluirContadores && skip === 0
        ? Promise.all([
            prisma.pedido.count({
              where: baseFilters.length > 0 ? { AND: [...baseFilters, filtroAtivos] } : filtroAtivos,
            }),
            prisma.pedido.count({
              where: baseFilters.length > 0 ? { AND: [...baseFilters, filtroHistorico] } : filtroHistorico,
            }),
            prisma.pedido.count({
              where: baseFilters.length > 0 ? { AND: [...baseFilters, filtroArquivados] } : filtroArquivados,
            }),
          ]).then(([ativos, historico, arquivados]) => ({ ativos, historico, arquivados }))
        : Promise.resolve(undefined),
    ]);

    const hasMore = rows.length > limit;
    const slice = hasMore ? rows.slice(0, limit) : rows;

    return {
      items: slice.map(formatarPedido),
      nextCursor: hasMore ? String(skip + limit) : null,
      ...(contadoresEscopo ? { contadoresEscopo } : {}),
    };
  }

  // tarefas
  const andTarefas: Prisma.TarefaWhereInput[] = [];
  if (params.agente) {
    andTarefas.push({ responsavelId: params.agente });
  }
  if (q) {
    andTarefas.push({
      OR: [
        { titulo: { contains: q, mode: "insensitive" } },
        { descricao: { contains: q, mode: "insensitive" } },
      ],
    });
  }

  const rows = await prisma.tarefa.findMany({
    where: andTarefas.length > 0 ? { AND: andTarefas } : {},
    include: { responsavel: true, pedido: true },
    orderBy: [{ criadoEm: ordem }],
    skip,
    take: limit + 1,
  });

  const hasMore = rows.length > limit;
  const slice = hasMore ? rows.slice(0, limit) : rows;

  return {
    items: slice.map(formatarTarefa),
    nextCursor: hasMore ? String(skip + limit) : null,
  };
}

export async function obterRegisto(resource: CrmResource, id: string) {
  if (resource === "clientes") {
    const c = await prisma.cliente.findUnique({
      where: { id },
      include: { empresa: true, anexos: true },
    });
    return c ? formatarCliente(c) : null;
  }

  if (resource === "pedidos") {
    const p = await prisma.pedido.findUnique({
      where: { id },
      include: {
        empresa: true,
        cliente: { include: { empresa: true } },
        agente: true,
        anexos: true,
      },
    });
    return p ? formatarPedido(p) : null;
  }

  const t = await prisma.tarefa.findUnique({
    where: { id },
    include: { responsavel: true, pedido: true },
  });
  return t ? formatarTarefa(t) : null;
}

// ------------------------------------------------------
// ESCRITA (CRIAR, ATUALIZAR & ARQUIVAR)
// ------------------------------------------------------

export function tokensNomePessoa(s?: string | null): string[] {
  const ignorar = new Set([
    "mr", "mrs", "ms", "miss", "mstr", "prof", "dr", "dra", "eng",
    "de", "da", "do", "dos", "das", "e",
  ]);
  const limpo = String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  if (!limpo) return [];
  return limpo
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !ignorar.has(t));
}

export function assinaturaNomePessoa(s?: string | null): string {
  const tokens = tokensNomePessoa(s).sort();
  return tokens.join("|");
}

export function nomesMesmaPessoa(a?: string | null, b?: string | null): boolean {
  const ta = tokensNomePessoa(a);
  const tb = tokensNomePessoa(b);
  if (ta.length < 2 || tb.length < 2) return false;

  const sigA = [...ta].sort().join("|");
  const sigB = [...tb].sort().join("|");
  if (sigA === sigB) return true;

  // Mesmo primeiro nome e mesmo último apelido + todos os nomes da versão curta contidos na versão completa
  if (ta[0] === tb[0] && ta[ta.length - 1] === tb[tb.length - 1]) {
    const [menor, maior] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
    const setMaior = new Set(maior);
    return menor.every((tok) => setMaior.has(tok));
  }
  return false;
}

async function sincronizarPedidosDoCliente(
  clienteId: string,
  nomesCandidatos: Array<string | null | undefined>,
  nomeOficial: string
) {
  const candidatos = Array.from(
    new Set(nomesCandidatos.map((n) => String(n || "").trim()).filter((n) => tokensNomePessoa(n).length >= 2))
  );
  if (!clienteId || candidatos.length === 0 || !nomeOficial.trim()) return;

  const [todosClientes, pedidosAlvo] = await Promise.all([
    prisma.cliente.findMany({ select: { id: true, nome: true } }),
    prisma.pedido.findMany({
      where: {
        statusPedido: { not: "Arquivado" },
        OR: [{ clienteId }, { clienteId: null }],
      },
      select: { id: true, clienteId: true, titulo: true },
    }),
  ]);

  for (const ped of pedidosAlvo) {
    const tituloPed = String(ped.titulo || "").trim();

    if (ped.clienteId === clienteId) {
      const corresponde = !tituloPed || candidatos.some((cand) => nomesMesmaPessoa(tituloPed, cand));
      if (corresponde && tituloPed !== nomeOficial) {
        await prisma.pedido.update({
          where: { id: ped.id },
          data: { titulo: nomeOficial },
        });
      }
      continue;
    }

    // Pedido ainda sem clienteId: associa se corresponder sem ambiguidade a este cliente
    if (!ped.clienteId && tituloPed) {
      const corresponde = candidatos.some((cand) => nomesMesmaPessoa(tituloPed, cand));
      if (!corresponde) continue;

      const outrosClientesIguais = todosClientes.filter(
        (c) => c.id !== clienteId && nomesMesmaPessoa(c.nome, tituloPed)
      );
      if (outrosClientesIguais.length > 0) continue;

      await prisma.pedido.update({
        where: { id: ped.id },
        data: {
          clienteId,
          titulo: nomeOficial,
        },
      });
    }
  }
}

export async function criarClienteComMeta(
  body: Record<string, any>,
  opcoes: { permitirCriarEmpresa?: boolean } = {}
): Promise<{ item: ReturnType<typeof formatarCliente>; criado: boolean }> {
  const nome = formatarNomeProprio(String(body["Nome do Cliente"] ?? body["Nome"] ?? body.nome ?? "").trim());
  if (!nome) throw new EmpresaErro('"Nome do Cliente" é obrigatório', 400);

  const vinculo = await resolverVinculoEmpresaCliente(body, opcoes);
  const empresaId = vinculo.alterado ? vinculo.empresaId : null;
  const tipo = vinculo.alterado ? vinculo.tipo : "Particular";

  const telefoneNovo = body["Telefone"] ? String(body["Telefone"]).trim() : null;
  const emailNovo = body["Email"] ? String(body["Email"]).trim() : null;
  const passaporteRaw = body["Nº do Passaporte"] ?? body["Número do Passaporte"] ?? body.numeroPassaporte;
  const passaporteNovo = passaporteRaw ? String(passaporteRaw).trim().toUpperCase() : null;
  const validadeNova = parseDataEntrada(body["Validade do Passaporte"]);
  const biRaw = body["Nº do BI"] ?? body["Número do BI"] ?? body.numeroBi;
  const biNovo = biRaw ? String(biRaw).replace(/^(?:BI|B\.I\.?)\s*[:\-]?\s*/i, "").trim().toUpperCase() : null;
  const validadeBiNova = parseDataEntrada(body["Validade do BI"]);
  const apelidoNovo = body["Apelido"] ? formatarNomeProprio(String(body["Apelido"]).trim()) : null;
  const nomesPropriosNovo = body["Nomes Próprios"] ? formatarNomeProprio(String(body["Nomes Próprios"]).trim()) : null;
  const nacionalidadeNova = body["Nacionalidade"] ? String(body["Nacionalidade"]).trim().toUpperCase().slice(0, 3) : null;
  const paisEmissorNova = body["País Emissor"] ? String(body["País Emissor"]).trim().toUpperCase().slice(0, 3) : nacionalidadeNova;
  const nascimentoNovo = parseDataEntrada(body["Data de Nascimento"]);
  const generoNovo = body["Género"] ? String(body["Género"]).trim().toUpperCase().slice(0, 1) : null;
  const favoritoNovo = Boolean(body["Favoritar"]);

  // Proteção anti-duplicados unificada (passaporte, BI, nome exato normalizado ou assinatura de pessoa)
  const docPass = normalizarDocCliente(passaporteNovo);
  const docBi = normalizarDocCliente(biNovo);
  const nomeLimpo = normalizarNomeComparacao(nome);
  const sigNovo = assinaturaNomePessoa(nome);

  if (docPass.length >= 5 || docBi.length >= 5 || nomeLimpo.length >= 3 || sigNovo.length >= 3) {
    const todosClientes = await prisma.cliente.findMany({
      include: { empresa: true, anexos: true },
      orderBy: { criadoEm: "asc" },
    });
    const existente = todosClientes.find((c) => {
      const cPass = normalizarDocCliente(c.numeroPassaporte);
      const cBi = normalizarDocCliente(c.numeroBi);
      if (docPass.length >= 5 && cPass === docPass) return true;
      if (docBi.length >= 5 && cBi === docBi) return true;
      if (sigNovo.length >= 3 && assinaturaNomePessoa(c.nome) === sigNovo) return true;
      return nomeLimpo.length >= 3 && normalizarNomeComparacao(c.nome) === nomeLimpo;
    });

    if (existente) {
      const patchCliente: Prisma.ClienteUpdateInput = {};
      if (!existente.telefone && telefoneNovo) patchCliente.telefone = telefoneNovo;
      if (!existente.email && emailNovo) patchCliente.email = emailNovo;
      if (!existente.numeroPassaporte && passaporteNovo) patchCliente.numeroPassaporte = passaporteNovo;
      if (!existente.validadePassaporte && validadeNova) patchCliente.validadePassaporte = validadeNova;
      if (!existente.numeroBi && biNovo) patchCliente.numeroBi = biNovo;
      if (!existente.validadeBi && validadeBiNova) patchCliente.validadeBi = validadeBiNova;
      if (!existente.empresaId && empresaId) {
        patchCliente.empresa = { connect: { id: empresaId } };
        patchCliente.tipo = tipo;
      }
      if (!existente.favorito && favoritoNovo) patchCliente.favorito = true;
      if (!existente.apelido && apelidoNovo) patchCliente.apelido = apelidoNovo;
      if (!existente.nomesProprios && nomesPropriosNovo) patchCliente.nomesProprios = nomesPropriosNovo;
      if (!existente.nacionalidade && nacionalidadeNova) patchCliente.nacionalidade = nacionalidadeNova;
      if (!existente.paisEmissor && paisEmissorNova) patchCliente.paisEmissor = paisEmissorNova;
      if (!existente.dataNascimento && nascimentoNovo) patchCliente.dataNascimento = nascimentoNovo;
      if (!existente.genero && generoNovo) patchCliente.genero = generoNovo;

      if (Object.keys(patchCliente).length > 0) {
        const atualizado = await prisma.cliente.update({
          where: { id: existente.id },
          data: patchCliente,
          include: { empresa: true, anexos: true },
        });
        await sincronizarPedidosDoCliente(atualizado.id, [existente.nome, atualizado.nome], atualizado.nome);
        return { item: formatarCliente(atualizado), criado: false };
      }
      await sincronizarPedidosDoCliente(existente.id, [existente.nome], existente.nome);
      return { item: formatarCliente(existente), criado: false };
    }
  }

  const criado = await prisma.cliente.create({
    data: {
      nome,
      telefone: telefoneNovo,
      email: emailNovo,
      tipo,
      empresaId,
      numeroPassaporte: passaporteNovo,
      validadePassaporte: validadeNova,
      numeroBi: biNovo,
      validadeBi: validadeBiNova,
      apelido: apelidoNovo,
      nomesProprios: nomesPropriosNovo,
      nacionalidade: nacionalidadeNova,
      paisEmissor: paisEmissorNova,
      dataNascimento: nascimentoNovo,
      genero: generoNovo,
      favorito: favoritoNovo,
    },
    include: { empresa: true, anexos: true },
  });

  await sincronizarPedidosDoCliente(criado.id, [criado.nome], criado.nome);
  return { item: formatarCliente(criado), criado: true };
}

export async function criarRegisto(
  resource: CrmResource,
  body: Record<string, any>,
  opcoes: { permitirCriarEmpresa?: boolean } = {}
) {
  if (resource === "clientes") {
    const { item } = await criarClienteComMeta(body, opcoes);
    return item;
  }

  if (resource === "pedidos") {
    const codigoInformado = String(body["Referência"] ?? body["Código"] ?? "").trim();
    const codigoInterno = codigoInformado || (await gerarProximoCodigoPedido());
    let clienteId = extrairPrimeiroId(body["Cliente"]);
    const agenteId = await resolverUtilizadorId(body["Responsável"] ?? body["Agente"]);

    const pnrNovo = body["PNR/Ref"] ? String(body["PNR/Ref"]).trim().toUpperCase() : null;
    const bilheteNovo = body["Número do Bilhete"] ? String(body["Número do Bilhete"]).trim() : null;
    const tituloBruto = body["Titulo do Pedido"]
      ? String(body["Titulo do Pedido"]).trim()
      : body["Requerente"]
      ? String(body["Requerente"]).trim()
      : "";
    const tituloNovo = tituloBruto ? formatarNomeProprio(tituloBruto) : null;
    const servicoNovo = body["Serviço"] ? String(body["Serviço"]).trim() : "Emissão";
    const ciaNova = body["Companhia Aérea"] ? String(body["Companhia Aérea"]).trim() : null;
    const rotaNova = body["Rota"] ? String(body["Rota"]).trim() : null;
    const canalNovo = body["Canal de Emissão"] ? String(body["Canal de Emissão"]).trim() : "IATA / BSP Direto";
    const dataSolicitacaoNova = parseDataEntrada(body["Data de Solicitação"]) ?? new Date();
    const dataEmissaoNova = parseDataEntrada(body["Data de Emissão"]);
    const dataIdaNova = parseDataEntrada(body["Data de Ida"]);
    const dataRegressoNova = parseDataEntrada(body["Data de Regresso"]);
    const vooIdaNovo = body["Voo Ida"] ? String(body["Voo Ida"]).trim().toUpperCase() : null;
    const horaIdaNovo = body["Hora Ida"] ? String(body["Hora Ida"]).trim() : null;
    const vooRegressoNovo = body["Voo Regresso"] ? String(body["Voo Regresso"]).trim().toUpperCase() : null;
    const horaRegressoNovo = body["Hora Regresso"] ? String(body["Hora Regresso"]).trim() : null;
    const bagagemNova = (body["Bagagem"] ?? body["Franquia"]) ? String(body["Bagagem"] ?? body["Franquia"]).trim() : null;
    const notasRaw = body["Notas"] ?? body["NP"] ?? body["Observações"];
    const notasNovas = notasRaw ? String(notasRaw).trim() : null;
    const checkinNovo = Boolean(
      body["Check-in Feito ?"] ?? body["Check-in Feito"] ?? body["Check-in Feit ?"] ?? body["Check-in"]
    );
    const statusPedidoNovo = body["Status do Pedido"] ? String(body["Status do Pedido"]).trim() : "Confirmado";
    const statusPgtoNovo = body["Status de Pagamento"] ? String(body["Status de Pagamento"]).trim() : "Não Pago";
    const custoNovo = Number(body["Custo Fornecedor (AOA)"] ?? body["Custo do Fornecedor"] ?? 0) || 0;
    const vendaNovo = Number(body["Preço de Venda (AOA)"] ?? body["Total de Receita"] ?? 0) || 0;
    const pagoNovo = Number(body["Valor Pago (AOA)"] ?? 0) || 0;

    const sigPax = assinaturaNomePessoa(tituloNovo);

    // Vínculo automático ao Cliente se vier sem clienteId mas o nome coincidir (incluindo nome curto vs completo)
    if (!clienteId && sigPax.length >= 3) {
      const clientesExistentes = await prisma.cliente.findMany({ select: { id: true, nome: true } });
      const matchesCli = clientesExistentes.filter((c) => nomesMesmaPessoa(c.nome, tituloNovo));
      if (matchesCli.length === 1) clienteId = matchesCli[0].id;
    }

    // Proteção anti-duplicados de Pedidos (mesmo PNR + Passageiro + Data de Ida, ou mesmo Nº de Bilhete)
    const orCondicoes: Prisma.PedidoWhereInput[] = [];
    if (pnrNovo && pnrNovo.length >= 4) {
      orCondicoes.push({ pnr: { equals: pnrNovo, mode: "insensitive" } });
    }
    if (bilheteNovo && bilheteNovo.length >= 6) {
      orCondicoes.push({ numeroBilhete: { equals: bilheteNovo, mode: "insensitive" } });
    }

    if (orCondicoes.length > 0) {
      const candidatos = await prisma.pedido.findMany({
        where: {
          statusPedido: { not: "Arquivado" },
          OR: orCondicoes,
        },
        include: {
          cliente: { include: { empresa: true } },
          agente: true,
          anexos: true,
        },
        orderBy: { criadoEm: "asc" },
      });

      const idaNovaStr = dataIdaNova ? dataIdaNova.toISOString().slice(0, 10) : "";

      const pedidoDuplicado = candidatos.find((cand) => {
        if (bilheteNovo && cand.numeroBilhete && cand.numeroBilhete.trim().toLowerCase() === bilheteNovo.toLowerCase()) {
          return true;
        }
        if (pnrNovo && cand.pnr && cand.pnr.trim().toUpperCase() === pnrNovo) {
          const mesmoClienteId = Boolean(clienteId && cand.clienteId && clienteId === cand.clienteId);
          const sigCand = assinaturaNomePessoa(cand.cliente?.nome || cand.titulo);
          const mesmoNome = sigPax.length >= 3 && sigCand.length >= 3 && sigPax === sigCand;
          if (!mesmoClienteId && !mesmoNome) return false;

          const idaCandStr = cand.dataIda ? cand.dataIda.toISOString().slice(0, 10) : "";
          return !idaNovaStr || !idaCandStr || idaNovaStr === idaCandStr;
        }
        return false;
      });

      if (pedidoDuplicado) {
        const patchPedido: Prisma.PedidoUpdateInput = {};
        if (!pedidoDuplicado.clienteId && clienteId) patchPedido.cliente = { connect: { id: clienteId } };
        if (!pedidoDuplicado.agenteId && agenteId) patchPedido.agente = { connect: { id: agenteId } };
        if (!pedidoDuplicado.numeroBilhete && bilheteNovo) patchPedido.numeroBilhete = bilheteNovo;
        if (!pedidoDuplicado.companhiaAerea && ciaNova) patchPedido.companhiaAerea = ciaNova;
        if (!pedidoDuplicado.rota && rotaNova) patchPedido.rota = rotaNova;
        if (!pedidoDuplicado.dataEmissao && dataEmissaoNova) patchPedido.dataEmissao = dataEmissaoNova;
        if (!pedidoDuplicado.dataIda && dataIdaNova) patchPedido.dataIda = dataIdaNova;
        if (!pedidoDuplicado.dataRegresso && dataRegressoNova) patchPedido.dataRegresso = dataRegressoNova;
        if (!pedidoDuplicado.checkinFeito && checkinNovo) patchPedido.checkinFeito = true;
        if (pedidoDuplicado.precoVenda === 0 && vendaNovo > 0) patchPedido.precoVenda = vendaNovo;
        if (pedidoDuplicado.custoFornecedor === 0 && custoNovo > 0) patchPedido.custoFornecedor = custoNovo;
        if (pedidoDuplicado.valorPago === 0 && pagoNovo > 0) patchPedido.valorPago = pagoNovo;
        if (pedidoDuplicado.statusPagamento === "Não Pago" && (statusPgtoNovo === "Pago" || statusPgtoNovo === "Parcial")) {
          patchPedido.statusPagamento = statusPgtoNovo;
        }

        if (Object.keys(patchPedido).length > 0) {
          const atualizado = await prisma.pedido.update({
            where: { id: pedidoDuplicado.id },
            data: patchPedido,
            include: {
              cliente: { include: { empresa: true } },
              agente: true,
              anexos: true,
            },
          });
          return formatarPedido(atualizado);
        }
        return formatarPedido(pedidoDuplicado);
      }
    }

    let criado: any = null;
    let codigoTentativa = codigoInterno;
    for (let tentativa = 0; tentativa < 5; tentativa++) {
      try {
        criado = await prisma.pedido.create({
          data: {
            codigoInterno: codigoTentativa,
            pnr: pnrNovo,
            numeroBilhete: bilheteNovo,
            titulo: tituloNovo,
            servico: servicoNovo,
            companhiaAerea: ciaNova,
            rota: rotaNova,
            canalEmissao: canalNovo,
            dataSolicitacao: dataSolicitacaoNova,
            dataEmissao: dataEmissaoNova,
            dataIda: dataIdaNova,
            dataRegresso: dataRegressoNova,
            vooIda: vooIdaNovo,
            horaIda: horaIdaNovo,
            vooRegresso: vooRegressoNovo,
            horaRegresso: horaRegressoNovo,
            bagagem: bagagemNova,
            notas: notasNovas,
            checkinFeito: checkinNovo,
            statusPedido: statusPedidoNovo,
            estadoOperacional:
              body["Estado Operacional"] ?? body["estadoOperacional"]
                ? String(body["Estado Operacional"] ?? body["estadoOperacional"]).trim()
                : null,
            statusPagamento: statusPgtoNovo,
            custoFornecedor: custoNovo,
            precoVenda: vendaNovo,
            valorPago: pagoNovo,
            clienteId,
            empresaId: await (async () => {
              if ("EmpresaId" in body || "empresaId" in body) {
                const rawEmpId = body["EmpresaId"] ?? body["empresaId"];
                return rawEmpId ? String(rawEmpId).trim() : null;
              }
              if ("Empresa" in body || "empresa" in body) {
                const vinculo = await resolverVinculoEmpresaCliente({
                  Empresa: body["Empresa"] ?? body["empresa"],
                  EmpresaNif: body["EmpresaNif"] ?? body["empresaNif"],
                });
                return vinculo.empresaId;
              }
              if (clienteId) {
                const cli = await prisma.cliente.findUnique({
                  where: { id: clienteId },
                  select: { empresaId: true },
                });
                return cli?.empresaId ?? null;
              }
              return null;
            })(),
            agenteId,
          },
          include: {
            empresa: true,
            cliente: { include: { empresa: true } },
            agente: true,
            anexos: true,
          },
        });
        break;
      } catch (err: any) {
        const isColisaoCodigo =
          err?.code === "P2002" &&
          !codigoInformado &&
          tentativa < 4;
        if (!isColisaoCodigo) throw err;
        codigoTentativa = await gerarProximoCodigoPedido();
      }
    }

    return formatarPedido(criado);
  }

  // tarefas
  const titulo = String(
    body["Tarefa"] ?? body["Título"] ?? body["Titulo"] ?? body["Nome da tarefa"] ?? body["Nome da Tarefa"] ?? ""
  ).trim();
  if (!titulo) throw new Error('"Tarefa" é obrigatório');

  let pedidoId = extrairPrimeiroId(body["Pedido"]);
  const refPedidoRaw = String(body["Ref do Pedido"] ?? body["PNR/Ref"] ?? body["PNR"] ?? "").trim();
  if (!pedidoId && refPedidoRaw) {
    const pedEncontrado = await prisma.pedido.findFirst({
      where: {
        OR: [
          { pnr: { equals: refPedidoRaw, mode: "insensitive" } },
          { codigoInterno: { equals: refPedidoRaw, mode: "insensitive" } },
        ],
      },
      select: { id: true },
    });
    if (pedEncontrado) pedidoId = pedEncontrado.id;
  }

  const responsavelId = await resolverUtilizadorId(
    body["Agente"] ?? body["Responsável"] ?? body["Responsavel"]
  );
  const descRaw = body["Descrição"] ?? body["Notas"] ?? body["Observacoes"];

  const criada = await prisma.tarefa.create({
    data: {
      titulo,
      descricao: descRaw ? String(descRaw).trim() : null,
      prazo: parseDataEntrada(body["Prazo"]),
      prioridade: body["Prioridade"] ? String(body["Prioridade"]).trim() : "Média",
      status: body["Status"] ? String(body["Status"]).trim() : "Por Fazer",
      pedidoId,
      responsavelId,
    },
    include: { responsavel: true, pedido: true },
  });

  return formatarTarefa(criada);
}

export async function atualizarRegisto(
  resource: CrmResource,
  id: string,
  body: Record<string, any>,
  opcoes: { permitirCriarEmpresa?: boolean } = {}
) {
  if (resource === "clientes") {
    const data: Prisma.ClienteUpdateInput = {};

    if ("Nome do Cliente" in body || "Nome" in body) {
      data.nome = formatarNomeProprio(String(body["Nome do Cliente"] ?? body["Nome"] ?? "").trim());
    }
    if ("Telefone" in body) data.telefone = body["Telefone"] ? String(body["Telefone"]).trim() : null;
    if ("Email" in body) data.email = body["Email"] ? String(body["Email"]).trim() : null;
    if ("Nº do Passaporte" in body) {
      data.numeroPassaporte = body["Nº do Passaporte"] ? String(body["Nº do Passaporte"]).trim() : null;
    }
    if ("Validade do Passaporte" in body) {
      data.validadePassaporte = parseDataEntrada(body["Validade do Passaporte"]);
    }
    if ("Nº do BI" in body) {
      data.numeroBi = body["Nº do BI"]
        ? String(body["Nº do BI"]).replace(/^(?:BI|B\.I\.?)\s*[:\-]?\s*/i, "").trim().toUpperCase()
        : null;
    }
    if ("Validade do BI" in body) {
      data.validadeBi = parseDataEntrada(body["Validade do BI"]);
    }
    if ("Apelido" in body) {
      data.apelido = body["Apelido"] ? formatarNomeProprio(String(body["Apelido"]).trim()) : null;
    }
    if ("Nomes Próprios" in body) {
      data.nomesProprios = body["Nomes Próprios"] ? formatarNomeProprio(String(body["Nomes Próprios"]).trim()) : null;
    }
    if ("Nacionalidade" in body) {
      data.nacionalidade = body["Nacionalidade"] ? String(body["Nacionalidade"]).trim().toUpperCase().slice(0, 3) : null;
    }
    if ("País Emissor" in body) {
      data.paisEmissor = body["País Emissor"] ? String(body["País Emissor"]).trim().toUpperCase().slice(0, 3) : null;
    }
    if ("Data de Nascimento" in body) {
      data.dataNascimento = parseDataEntrada(body["Data de Nascimento"]);
    }
    if ("Género" in body) {
      data.genero = body["Género"] ? String(body["Género"]).trim().toUpperCase().slice(0, 1) : null;
    }
    if ("Favoritar" in body) data.favorito = Boolean(body["Favoritar"]);

    const vinculo = await resolverVinculoEmpresaCliente(body, opcoes);
    if (vinculo.alterado) {
      data.tipo = vinculo.tipo;
      data.empresa = vinculo.empresaId ? { connect: { id: vinculo.empresaId } } : { disconnect: true };
    } else if ("Tipo de Cliente" in body || "Tipo" in body || "tipo" in body) {
      const tipoInformado = String(body["Tipo de Cliente"] ?? body["Tipo"] ?? body["tipo"] ?? "").trim().toLowerCase();
      if (tipoInformado.includes("corp") || tipoInformado.includes("empresa")) {
        data.tipo = "Corporativo";
      }
    }

    const anterior = await prisma.cliente.findUnique({
      where: { id },
      select: { nome: true },
    });

    const atualizado = await prisma.cliente.update({
      where: { id },
      data,
      include: { empresa: true, anexos: true },
    });

    await sincronizarPedidosDoCliente(
      atualizado.id,
      [anterior?.nome, atualizado.nome],
      atualizado.nome
    );

    return formatarCliente(atualizado);
  }

  if (resource === "pedidos") {
    const data: Prisma.PedidoUpdateInput = {};

    if ("Referência" in body && body["Referência"]) data.codigoInterno = String(body["Referência"]).trim();
    if ("PNR/Ref" in body) data.pnr = body["PNR/Ref"] ? String(body["PNR/Ref"]).trim() : null;
    if ("Número do Bilhete" in body) {
      data.numeroBilhete = body["Número do Bilhete"] ? String(body["Número do Bilhete"]).trim() : null;
    }
    if ("Titulo do Pedido" in body) {
      data.titulo = body["Titulo do Pedido"] ? String(body["Titulo do Pedido"]).trim() : null;
    }
    if ("Serviço" in body && body["Serviço"]) data.servico = String(body["Serviço"]).trim();
    if ("Companhia Aérea" in body) {
      data.companhiaAerea = body["Companhia Aérea"] ? String(body["Companhia Aérea"]).trim() : null;
    }
    if ("Rota" in body) data.rota = body["Rota"] ? String(body["Rota"]).trim() : null;
    if ("Canal de Emissão" in body && body["Canal de Emissão"]) {
      data.canalEmissao = String(body["Canal de Emissão"]).trim();
    }
    if ("Data de Solicitação" in body) data.dataSolicitacao = parseDataEntrada(body["Data de Solicitação"]);
    if ("Data de Emissão" in body) data.dataEmissao = parseDataEntrada(body["Data de Emissão"]);
    if ("Data de Ida" in body) data.dataIda = parseDataEntrada(body["Data de Ida"]);
    if ("Data de Regresso" in body) data.dataRegresso = parseDataEntrada(body["Data de Regresso"]);
    if ("Voo Ida" in body) data.vooIda = body["Voo Ida"] ? String(body["Voo Ida"]).trim().toUpperCase() : null;
    if ("Hora Ida" in body) data.horaIda = body["Hora Ida"] ? String(body["Hora Ida"]).trim() : null;
    if ("Voo Regresso" in body) data.vooRegresso = body["Voo Regresso"] ? String(body["Voo Regresso"]).trim().toUpperCase() : null;
    if ("Hora Regresso" in body) data.horaRegresso = body["Hora Regresso"] ? String(body["Hora Regresso"]).trim() : null;
    if ("Bagagem" in body || "Franquia" in body) {
      const valBag = body["Bagagem"] ?? body["Franquia"];
      data.bagagem = valBag ? String(valBag).trim() : null;
    }
    if ("Notas" in body || "NP" in body || "Observações" in body) {
      const valNotas = body["Notas"] ?? body["NP"] ?? body["Observações"];
      data.notas = valNotas ? String(valNotas).trim() : null;
    }
    const chavesCk = ["Check-in", "Check-in Feito ?", "Check-in Feito", "Check-in Feit ?"];
    if (chavesCk.some((k) => k in body)) {
      let novoValorCk = false;
      for (const k of chavesCk) {
        if (k in body) novoValorCk = Boolean(body[k]);
      }
      const atualCk = await prisma.pedido.findUnique({
        where: { id },
        select: { dataIda: true, dataRegresso: true },
      });
      const idaFinal = "Data de Ida" in body ? parseDataEntrada(body["Data de Ida"]) : atualCk?.dataIda;
      const regFinal = "Data de Regresso" in body ? parseDataEntrada(body["Data de Regresso"]) : atualCk?.dataRegresso;
      const mesmaData = idaFinal && regFinal && idaFinal.toISOString().slice(0, 10) === regFinal.toISOString().slice(0, 10);
      if (isFaseRegressoCheckin(idaFinal, regFinal)) {
        data.checkinRegressoFeito = novoValorCk;
      } else {
        data.checkinFeito = novoValorCk;
        if (mesmaData || !novoValorCk) data.checkinRegressoFeito = novoValorCk;
      }
    }
    if ("WhatsApp_Enviado_Em" in body) data.whatsappEnviadoEm = parseDataEntrada(body["WhatsApp_Enviado_Em"]);
    if ("WhatsApp_Destino" in body) data.whatsappDestino = body["WhatsApp_Destino"] ? String(body["WhatsApp_Destino"]).trim() : null;
    if ("Status do Pedido" in body && body["Status do Pedido"]) {
      data.statusPedido = String(body["Status do Pedido"]).trim();
    }
    if ("Estado Operacional" in body || "estadoOperacional" in body) {
      const val = body["Estado Operacional"] ?? body["estadoOperacional"];
      data.estadoOperacional = val ? String(val).trim() : null;
    }
    if ("EmpresaId" in body || "empresaId" in body) {
      const rawEmpId = body["EmpresaId"] ?? body["empresaId"];
      (data as any).empresa = rawEmpId
        ? { connect: { id: String(rawEmpId).trim() } }
        : { disconnect: true };
    }
    if ("Status de Pagamento" in body && body["Status de Pagamento"]) {
      data.statusPagamento = String(body["Status de Pagamento"]).trim();
    }
    if ("Custo Fornecedor (AOA)" in body || "Custo do Fornecedor" in body) data.custoFornecedor = Number(body["Custo Fornecedor (AOA)"] ?? body["Custo do Fornecedor"] ?? 0) || 0;
    if ("Preço de Venda (AOA)" in body || "Total de Receita" in body) data.precoVenda = Number(body["Preço de Venda (AOA)"] ?? body["Total de Receita"] ?? 0) || 0;
    if ("Valor Pago (AOA)" in body) data.valorPago = Number(body["Valor Pago (AOA)"] ?? 0) || 0;

    if ("Cliente" in body) {
      const clienteId = extrairPrimeiroId(body["Cliente"]);
      data.cliente = clienteId ? { connect: { id: clienteId } } : { disconnect: true };
    }
    if ("Responsável" in body || "Agente" in body) {
      const agenteId = await resolverUtilizadorId(body["Responsável"] ?? body["Agente"]);
      data.agente = agenteId ? { connect: { id: agenteId } } : { disconnect: true };
    }

    const atualizado = await prisma.pedido.update({
      where: { id },
      data,
      include: {
        cliente: { include: { empresa: true } },
        agente: true,
        anexos: true,
      },
    });
    return formatarPedido(atualizado);
  }

  // tarefas
  const data: Prisma.TarefaUpdateInput = {};
  if ("Tarefa" in body || "Título" in body || "Titulo" in body || "Nome da tarefa" in body || "Nome da Tarefa" in body) {
    const novoTit = String(
      body["Tarefa"] ?? body["Título"] ?? body["Titulo"] ?? body["Nome da tarefa"] ?? body["Nome da Tarefa"] ?? ""
    ).trim();
    if (novoTit) data.titulo = novoTit;
  }
  if ("Descrição" in body || "Notas" in body || "Observacoes" in body) {
    const novaDesc = body["Descrição"] ?? body["Notas"] ?? body["Observacoes"];
    data.descricao = novaDesc ? String(novaDesc).trim() : null;
  }
  if ("Prazo" in body) data.prazo = parseDataEntrada(body["Prazo"]);
  if ("Prioridade" in body && body["Prioridade"]) data.prioridade = String(body["Prioridade"]).trim();
  if ("Status" in body && body["Status"]) data.status = String(body["Status"]).trim();

  if ("Pedido" in body) {
    const pedidoId = extrairPrimeiroId(body["Pedido"]);
    data.pedido = pedidoId ? { connect: { id: pedidoId } } : { disconnect: true };
  } else if ("Ref do Pedido" in body || "PNR/Ref" in body || "PNR" in body) {
    const refPedidoRaw = String(body["Ref do Pedido"] ?? body["PNR/Ref"] ?? body["PNR"] ?? "").trim();
    if (!refPedidoRaw) {
      data.pedido = { disconnect: true };
    } else {
      const pedEncontrado = await prisma.pedido.findFirst({
        where: {
          OR: [
            { pnr: { equals: refPedidoRaw, mode: "insensitive" } },
            { codigoInterno: { equals: refPedidoRaw, mode: "insensitive" } },
          ],
        },
        select: { id: true },
      });
      if (pedEncontrado) data.pedido = { connect: { id: pedEncontrado.id } };
    }
  }
  if ("Agente" in body || "Responsável" in body || "Responsavel" in body) {
    const respId = await resolverUtilizadorId(
      body["Agente"] ?? body["Responsável"] ?? body["Responsavel"]
    );
    data.responsavel = respId ? { connect: { id: respId } } : { disconnect: true };
  }

  const atualizada = await prisma.tarefa.update({
    where: { id },
    data,
    include: { responsavel: true, pedido: true },
  });
  return formatarTarefa(atualizada);
}

export async function arquivarOuEliminarRegisto(resource: CrmResource, id: string) {
  if (resource === "pedidos") {
    await prisma.pedido.update({
      where: { id },
      data: { statusPedido: "Arquivado" },
    });
    return;
  }

  if (resource === "clientes") {
    const anexosCliente = await prisma.anexo.findMany({
      where: { clienteId: id },
      select: { caminhoUrl: true },
    });
    if (anexosCliente.length > 0) {
      await Promise.all(
        anexosCliente.map((a) => removerFicheiroStorage(a.caminhoUrl).catch(() => {}))
      );
    }
    await prisma.cliente.delete({ where: { id } });
    return;
  }

  await prisma.tarefa.deleteMany({ where: { id } });
}
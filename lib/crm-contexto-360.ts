import { MODULOS_WIKI_GDS } from "./wiki-gds";
import { PLAYBOOKS_OFICIAIS } from "./wiki-playbooks";
import { prisma } from "@/lib/prisma";

export interface Contexto360Crm {
  agenteAtual?: { nome: string; primeiroNome: string; perfil: string };
  dataHoraAtual: string;
  empresaFiltro: string | null;
  termosEntidadeDetectados: string[];
  panoramaSite: {
    totalClientes: number;
    totalEmpresas: number;
    totalPedidos: number;
    totalVistos: number;
    totalSeguros: number;
    totalHoteis: number;
    tarefasPendentes: number;
  };
  clientesEncontrados: Array<{
    id: string;
    nome: string;
    tipo: string;
    empresa: string | null;
    telefone: string | null;
    email: string | null;
    numeroPassaporte: string | null;
    validadePassaporte: string | null;
    numeroBi: string | null;
    validadeBi: string | null;
    nacionalidade: string | null;
    foraDoFiltroEmpresa?: boolean;
  }>;
  pedidosBilhetes: Array<{
    codigoInterno: string;
    pnr: string | null;
    numeroBilhete: string | null;
    servico: string;
    companhiaAerea: string | null;
    rota: string | null;
    clienteNome: string | null;
    empresaNome: string | null;
    dataEmissao: string | null;
    dataSolicitacao: string | null;
    dataIda: string | null;
    dataRegresso: string | null;
    vooIda: string | null;
    vooRegresso: string | null;
    criadoEm: string;
    statusPedido: string;
    estadoOperacional: string | null;
    statusPagamento: string;
    precoVendaAoa: number;
    valorPagoAoa: number;
    saldoDevedorAoa: number;
    qtdAnexosBilhete: number;
    notas: string | null;
  }>;
  vistos: Array<{
    codigoInterno: string;
    nomeCliente: string;
    empresaNome: string | null;
    paisDestino: string;
    tipoVisto: string;
    referencia: string | null;
    dataSolicitacao: string | null;
    dataEntrevista: string | null;
    dataViagem: string | null;
    status: string;
    pagamentoStatus: string;
    precoVendaAoa: number;
  }>;
  segurosViagem: Array<{
    codigoInterno: string;
    nomeCliente: string;
    empresaNome: string | null;
    seguradora: string;
    numeroApolice: string | null;
    destino: string | null;
    dataInicio: string | null;
    dataFim: string | null;
    status: string;
    pagamentoStatus: string;
    precoVendaAoa: number;
  }>;
  reservasHotel: Array<{
    codigoInterno: string;
    nomeHospede: string;
    empresaNome: string | null;
    hotelNome: string;
    cidadePais: string;
    localizador: string | null;
    checkIn: string | null;
    checkOut: string | null;
    noites: number;
    status: string;
    pagamentoStatus: string;
    precoVendaAoa: number;
    saldoDevedorAoa: number;
  }>;
  tarefasRelacionadas: Array<{
    titulo: string;
    status: string;
    prioridade: string;
    prazo: string | null;
    pedidoRef: string | null;
    responsavel: string | null;
  }>;
  radarOperacional: {
    pedidosComSaldoAberto: Array<{ codigoInterno: string; clienteNome: string | null; pnr: string | null; saldoDevedorAoa: number; statusPagamento: string }>;
    viagensProximos7Dias: Array<{ codigoInterno: string; clienteNome: string | null; dataIda: string; vooIda: string | null; rota: string | null; checkinFeito: boolean }>;
  };
  resumoFinanceiroMes?: {
    mesReferencia: string;
    totalPedidosMes: number;
    totalVendidoAoa: number;
    totalPagoAoa: number;
    saldoAbertoMesAoa: number;
  };
  resumoFinanceiroAno?: {
    anoReferencia: number;
    totalPedidosAno: number;
    totalVendidoAoa: number;
    totalPagoAoa: number;
    saldoAbertoAnoAoa: number;
    porMes: Array<{
      mes: string;
      pedidos: number;
      vendidoAoa: number;
      pagoAoa: number;
      saldoAbertoAoa: number;
    }>;
  };
  empresasDetalhes: Array<{
    nome: string;
    nif: string | null;
    email: string | null;
    telefone: string | null;
  }>;
  wikiOperacional?: {
    playbooks: Array<{
      titulo: string;
      resumo: string;
      alertaCritico?: string;
      passos: Array<{ titulo: string; instrucao: string; galileo?: string; sabre?: string }>;
      verificacaoFinal?: string;
    }>;
    comandosGds: Array<{
      modulo: string;
      rotulo: string;
      galileo: string;
      sabre?: string;
      regraCurta: string;
    }>;
  };
}

const STOPWORDS_PERGUNTA = new Set([
  "o", "a", "os", "as", "um", "uma", "uns", "umas",
  "de", "da", "do", "das", "dos", "em", "na", "no", "nas", "nos",
  "por", "para", "com", "sem", "sob", "sobre", "ate", "até",
  "e", "ou", "mas", "que", "qual", "quais", "quem", "quando", "onde", "como", "quanto", "quantos", "quantas",
  "foi", "era", "ser", "estar", "esta", "está", "estao", "estão", "tem", "têm", "teve", "tinha", "ha", "há", "houve",
  "fazer", "faz", "fez", "feito", "ver", "veja", "verifique", "verificar", "consulta", "consultar", "mostra", "mostrar", "diga", "dizer", "fala", "falar", "preciso", "quero", "gostaria", "pode", "podes", "consegue",
  "ultima", "última", "ultimo", "último", "ultimos", "últimos", "ultimas", "últimas", "vez", "vezes", "recente", "recentes", "atual", "atuais", "hoje", "ontem", "amanha", "amanhã", "ano", "mes", "mês", "dia", "dias", "data", "datas",
  "cliente", "clientes", "passageiro", "passageiros", "empresa", "empresas", "conta", "contas", "corporativo", "particular",
  "comprou", "compra", "compras", "comprar", "adquiriu", "emitiu", "emitido", "emitidos", "emissao", "emissão",
  "bilhete", "bilhetes", "passagem", "passagens", "voo", "voos", "viagem", "viagens", "pedido", "pedidos", "reserva", "reservas",
  "hotel", "hoteis", "hotéis", "hospedagem", "visto", "vistos", "seguro", "seguros", "tarefa", "tarefas",
  "passaporte", "passaportes", "bi", "identidade", "documento", "documentos", "validade", "vencido", "vencidos", "expirado", "expirados", "critico", "crítico", "criticos", "críticos", "alerta", "alertas", "risco", "conformidade",
  "fatura", "faturas", "pagamento", "pagamentos", "pago", "pagou", "pendente", "pendentes", "divida", "dívida", "saldo", "valor", "preco", "preço",
  "algum", "alguma", "alguns", "algumas", "nenhum", "nenhuma", "todo", "toda", "todos", "todas", "tudo",
  "registado", "registada", "registados", "registadas", "registrado", "cadastrado", "sistema", "site", "crm", "ficha", "historico", "histórico", "resumo", "panorama", "geral", "situacao", "situação", "estado", "status", "aviso", "rh", "rascunho", "mensagem", "whatsapp",
  "ja", "já", "ainda", "nao", "não", "sim", "viaja", "viajam", "viajar", "checkin", "check-in", "proximo", "próximo", "proximos", "próximos", "aberto", "abertos", "devedor", "devedores", "ele", "ela", "eles", "elas", "dele", "dela", "deles", "delas", "esse", "essa", "este", "esta", "isso", "isto"
]);

export function normalizarBusca360(valor: unknown): string {
  return String(valor ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9@._/-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extrairTermosEntidade360(pergunta: string, empresaFiltro?: string): string[] {
  const norm = normalizarBusca360(pergunta);
  if (!norm) return [];

  const empTokens = new Set(
    normalizarBusca360(empresaFiltro || "")
      .split(" ")
      .filter((t) => t.length >= 3)
  );

  const tokens = norm.split(" ").filter((tok) => {
    if (tok.length < 2) return false;
    if (STOPWORDS_PERGUNTA.has(tok)) return false;
    if (empTokens.has(tok)) return false;
    return true;
  });

  return Array.from(new Set(tokens)).slice(0, 6);
}

function fmtData(d: Date | string | null | undefined): string | null {
  if (!d) return null;
  const dt = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(dt.getTime())) return String(d);
  return dt.toISOString().slice(0, 10);
}


function normalizarTextoWiki(v: string): string {
  return v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function buscarConhecimentoWiki(pergunta?: string) {
  const texto = normalizarTextoWiki(pergunta || "").trim();
  if (!texto) return undefined;

  const palavras = texto
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !["como", "faco", "fazer", "qual", "quais", "para", "sobre", "regra", "regras", "posso", "onde", "aqui", "isso", "esse", "esta", "este", "com", "sem", "por", "uma", "uns", "das", "dos"].includes(w));
  if (palavras.length === 0) return undefined;

  const playbooks = PLAYBOOKS_OFICIAIS
    .map((pb) => {
      const alvo = normalizarTextoWiki([pb.titulo, pb.perguntaGatilho || "", pb.resumo, pb.dominio, ...pb.tags].join(" "));
      let score = 0;
      for (const w of palavras) {
        if (alvo.includes(w)) score += w.length >= 5 ? 2 : 1;
      }
      return { pb, score };
    })
    .filter((x) => x.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map(({ pb }) => ({
      titulo: pb.titulo,
      resumo: pb.resumo,
      alertaCritico: pb.alertaCritico,
      passos: pb.passos.slice(0, 6).map((p) => ({
        titulo: p.titulo,
        instrucao: p.instrucao,
        galileo: p.galileo,
        sabre: p.sabre,
      })),
      verificacaoFinal: pb.verificacaoFinal,
    }));

  const comandosGds = MODULOS_WIKI_GDS
    .flatMap((mod) =>
      mod.comandos.map((cmd) => {
        const alvo = normalizarTextoWiki([mod.titulo, cmd.rotulo, cmd.regraCurta, cmd.galileo, cmd.sabre || "", ...cmd.tags].join(" "));
        let score = 0;
        for (const w of palavras) {
          if (alvo.includes(w)) score += w.length >= 5 ? 2 : 1;
        }
        return { modulo: mod.titulo, cmd, score };
      })
    )
    .filter((x) => x.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(({ modulo, cmd }) => ({
      modulo,
      rotulo: cmd.rotulo,
      galileo: cmd.galileo,
      sabre: cmd.sabre,
      regraCurta: cmd.regraCurta,
    }));

  if (playbooks.length === 0 && comandosGds.length === 0) return undefined;
  return { playbooks, comandosGds };
}

export async function carregarContexto360Crm(params: {
  pergunta?: string;
  empresa?: string;
  agora?: Date;
  historico?: Array<{ role: "user" | "assistant"; content: string }>;
  incluirFinanceiro?: boolean;
  agenteNome?: string;
  agentePerfil?: string;
}): Promise<Contexto360Crm> {
  const agora = params.agora ?? new Date();
  const empresaLimpa = (params.empresa || "").trim() || null;
  const termosDiretos = extrairTermosEntidade360(params.pergunta || "", empresaLimpa || undefined);
  const codigosHistorico =
    termosDiretos.length === 0 && Array.isArray(params.historico)
      ? Array.from(
          new Set(
            params.historico
              .slice(-4)
              .flatMap((m) => {
                const txt = String(m.content || "");
                const matches = txt.match(/\b(?:LG|VST|HTL|SEG)-\d+\b|\b\d{10,15}\b|\b[A-Z0-9]{6}\b/g) || [];
                return matches.filter((c) => /\d/.test(c));
              })
          )
        ).slice(0, 3)
      : [];
  const termosHistorico =
    termosDiretos.length === 0 && Array.isArray(params.historico)
      ? Array.from(
          new Set([
            ...codigosHistorico,
            ...params.historico
              .slice(-4)
              .flatMap((m) => extrairTermosEntidade360(m.content || "", empresaLimpa || undefined)),
          ])
        ).slice(0, 6)
      : [];
  const termos = termosDiretos.length > 0 ? termosDiretos : termosHistorico;

  const [
    totalClientes,
    totalEmpresas,
    totalPedidos,
    totalVistos,
    totalSeguros,
    totalHoteis,
    tarefasPendentes,
  ] = await Promise.all([
    prisma.cliente.count(),
    prisma.empresa.count(),
    prisma.pedido.count(),
    prisma.visto.count(),
    prisma.seguroViagem.count(),
    prisma.reservaHotel.count(),
    prisma.tarefa.count({ where: { status: { notIn: ["Concluída", "Concluida", " Arquivada"] } } }),
  ]);

  // 1. Clientes candidatos (prioriza termos na empresa filtrada, mas também encontra fora dela indicando foraDoFiltroEmpresa)
  let clientesDb: any[] = [];
  if (termos.length > 0) {
    const orTermos = termos.flatMap((t) => [
      { nome: { contains: t, mode: "insensitive" as const } },
      { email: { contains: t, mode: "insensitive" as const } },
      { telefone: { contains: t, mode: "insensitive" as const } },
      { numeroPassaporte: { contains: t, mode: "insensitive" as const } },
      { numeroBi: { contains: t, mode: "insensitive" as const } },
    ]);

    clientesDb = await prisma.cliente.findMany({
      where: { OR: orTermos },
      include: { empresa: { select: { nome: true } } },
      take: 25,
      orderBy: { atualizadoEm: "desc" },
    });

    // Ordena por maior quantidade de termos correspondentes + prioridade para a empresa filtrada
    const empNorm = normalizarBusca360(empresaLimpa);
    clientesDb.sort((a, b) => {
      const txtA = normalizarBusca360(`${a.nome} ${a.email || ""} ${a.numeroPassaporte || ""} ${a.numeroBi || ""}`);
      const txtB = normalizarBusca360(`${b.nome} ${b.email || ""} ${b.numeroPassaporte || ""} ${b.numeroBi || ""}`);
      const scoreA =
        termos.reduce((acc, t) => acc + (txtA.includes(t) ? 2 : 0), 0) +
        (empNorm && normalizarBusca360(a.empresa?.nome).includes(empNorm) ? 3 : 0);
      const scoreB =
        termos.reduce((acc, t) => acc + (txtB.includes(t) ? 2 : 0), 0) +
        (empNorm && normalizarBusca360(b.empresa?.nome).includes(empNorm) ? 3 : 0);
      return scoreB - scoreA;
    });
    clientesDb = clientesDb.slice(0, 10);
  } else if (empresaLimpa) {
    clientesDb = await prisma.cliente.findMany({
      where: { empresa: { nome: { contains: empresaLimpa, mode: "insensitive" } } },
      include: { empresa: { select: { nome: true } } },
      take: 10,
      orderBy: { atualizadoEm: "desc" },
    });
  }

  const empNormFiltro = normalizarBusca360(empresaLimpa);
  const clientesEncontrados = clientesDb.map((c) => {
    const empNome = c.empresa?.nome ?? null;
    const fora =
      Boolean(empNormFiltro) &&
      (!empNome || !normalizarBusca360(empNome).includes(empNormFiltro));
    return {
      id: c.id,
      nome: c.nome,
      tipo: c.tipo,
      empresa: empNome,
      telefone: c.telefone ?? null,
      email: c.email ?? null,
      numeroPassaporte: c.numeroPassaporte ?? null,
      validadePassaporte: fmtData(c.validadePassaporte),
      numeroBi: c.numeroBi ?? null,
      validadeBi: fmtData(c.validadeBi),
      nacionalidade: c.nacionalidade ?? null,
      ...(fora ? { foraDoFiltroEmpresa: true } : {}),
    };
  });

  const idsClientes = clientesEncontrados.map((c) => c.id);
  const nomesBuscaServicos = Array.from(
    new Set([
      ...clientesEncontrados.map((c) => c.nome),
      ...termos.filter((t) => t.length >= 3),
    ])
  ).slice(0, 8);

  // 2. Pedidos / Bilhetes
  const orPedidos: any[] = [];
  if (idsClientes.length > 0) {
    orPedidos.push({ clienteId: { in: idsClientes } });
  }
  for (const t of termos) {
    orPedidos.push({ codigoInterno: { contains: t, mode: "insensitive" } });
    orPedidos.push({ pnr: { contains: t, mode: "insensitive" } });
    orPedidos.push({ numeroBilhete: { contains: t, mode: "insensitive" } });
    orPedidos.push({ titulo: { contains: t, mode: "insensitive" } });
    orPedidos.push({ cliente: { nome: { contains: t, mode: "insensitive" } } });
  }
  if (orPedidos.length === 0 && empresaLimpa) {
    orPedidos.push({ empresa: { nome: { contains: empresaLimpa, mode: "insensitive" } } });
    orPedidos.push({ cliente: { empresa: { nome: { contains: empresaLimpa, mode: "insensitive" } } } });
  }

  const pedidosDb = await prisma.pedido.findMany({
    where: orPedidos.length > 0 ? { OR: orPedidos } : undefined,
    include: {
      cliente: { select: { nome: true, empresa: { select: { nome: true } } } },
      empresa: { select: { nome: true } },
      anexos: { select: { tipo: true } },
    },
    orderBy: [{ dataEmissao: "desc" }, { criadoEm: "desc" }],
    take: 15,
  });

  const pedidosBilhetes = pedidosDb.map((p) => {
    const preco = Number(p.precoVenda || 0);
    const pago = Number(p.valorPago || 0);
    const qtdBilhetes = Array.isArray(p.anexos)
      ? p.anexos.filter((a) => String(a.tipo || "").toLowerCase().includes("bilhete")).length
      : 0;
    return {
      codigoInterno: p.codigoInterno,
      pnr: p.pnr ?? null,
      numeroBilhete: p.numeroBilhete ?? null,
      servico: p.servico,
      companhiaAerea: p.companhiaAerea ?? null,
      rota: p.rota ?? null,
      clienteNome: p.cliente?.nome ?? p.titulo ?? null,
      empresaNome: p.empresa?.nome ?? p.cliente?.empresa?.nome ?? null,
      dataEmissao: fmtData(p.dataEmissao),
      dataSolicitacao: fmtData(p.dataSolicitacao),
      dataIda: fmtData(p.dataIda),
      dataRegresso: fmtData(p.dataRegresso),
      vooIda: p.vooIda ?? null,
      vooRegresso: p.vooRegresso ?? null,
      criadoEm: fmtData(p.criadoEm) || p.criadoEm.toISOString().slice(0, 10),
      statusPedido: p.statusPedido,
      estadoOperacional: p.estadoOperacional ?? null,
      statusPagamento: p.statusPagamento,
      precoVendaAoa: preco,
      valorPagoAoa: pago,
      saldoDevedorAoa: Math.max(0, preco - pago),
      qtdAnexosBilhete: qtdBilhetes,
      notas: p.notas ?? null,
    };
  });

  // 3. Vistos, Seguros, Hotéis e Tarefas em paralelo
  const orVistos: any[] = nomesBuscaServicos.map((n) => ({
    nomeCliente: { contains: n, mode: "insensitive" },
  }));
  if (orVistos.length === 0 && empresaLimpa) {
    orVistos.push({ empresa: { nome: { contains: empresaLimpa, mode: "insensitive" } } });
  }

  const orHoteis: any[] = nomesBuscaServicos.map((n) => ({
    nomeHospede: { contains: n, mode: "insensitive" },
  }));
  if (orHoteis.length === 0 && empresaLimpa) {
    orHoteis.push({ empresa: { nome: { contains: empresaLimpa, mode: "insensitive" } } });
  }

  const idsPedidos = pedidosDb.map((p) => p.id);
  const limite7Dias = new Date(agora.getTime() + 7 * 24 * 60 * 60 * 1000);
  const inicioMes = new Date(agora.getFullYear(), agora.getMonth(), 1);
  const inicioAno = new Date(agora.getFullYear(), 0, 1);
  const incluirFinanceiro = params.incluirFinanceiro === true;
  const [pedidosMesDb, pedidosAnoDb, empresasDetalhesDb] = await Promise.all([
    incluirFinanceiro ? prisma.pedido.findMany({
      where: {
        criadoEm: { gte: inicioMes },
        statusPedido: { not: "Arquivado" },
        ...(empresaLimpa
          ? { OR: [{ empresa: { nome: { contains: empresaLimpa, mode: "insensitive" as const } } }, { cliente: { empresa: { nome: { contains: empresaLimpa, mode: "insensitive" as const } } } }] }
          : {}),
      },
      select: { precoVenda: true, valorPago: true },
    }) : Promise.resolve([]),
    incluirFinanceiro ? prisma.pedido.findMany({
      where: {
        criadoEm: { gte: inicioAno },
        statusPedido: { not: "Arquivado" },
        ...(empresaLimpa
          ? { OR: [{ empresa: { nome: { contains: empresaLimpa, mode: "insensitive" as const } } }, { cliente: { empresa: { nome: { contains: empresaLimpa, mode: "insensitive" as const } } } }] }
          : {}),
      },
      select: { precoVenda: true, valorPago: true, criadoEm: true },
    }) : Promise.resolve([]),
    prisma.empresa.findMany({
      where: empresaLimpa
        ? { nome: { contains: empresaLimpa, mode: "insensitive" as const } }
        : termos.length > 0
          ? { OR: termos.map((t) => ({ nome: { contains: t, mode: "insensitive" as const } })) }
          : undefined,
      select: { nome: true, nif: true, emailCorporativo: true, telefonePadrao: true },
      take: 5,
    }),
  ]);
  const totalVendidoAoa = pedidosMesDb.reduce((acc, p) => acc + Number(p.precoVenda || 0), 0);
  const totalPagoAoa = pedidosMesDb.reduce((acc, p) => acc + Number(p.valorPago || 0), 0);
  const totalVendidoAnoAoa = pedidosAnoDb.reduce((acc, p) => acc + Number(p.precoVenda || 0), 0);
  const totalPagoAnoAoa = pedidosAnoDb.reduce((acc, p) => acc + Number(p.valorPago || 0), 0);
  const mapaMeses = new Map<string, { pedidos: number; vendidoAoa: number; pagoAoa: number }>();
  if (incluirFinanceiro) {
    for (const p of pedidosAnoDb as Array<{ precoVenda: any; valorPago: any; criadoEm: Date }>) {
      const dt = p.criadoEm instanceof Date ? p.criadoEm : new Date(p.criadoEm);
      const chave = `${String(dt.getMonth() + 1).padStart(2, "0")}/${dt.getFullYear()}`;
      const atual = mapaMeses.get(chave) || { pedidos: 0, vendidoAoa: 0, pagoAoa: 0 };
      atual.pedidos += 1;
      atual.vendidoAoa += Number(p.precoVenda || 0);
      atual.pagoAoa += Number(p.valorPago || 0);
      mapaMeses.set(chave, atual);
    }
  }
  const porMes = Array.from(mapaMeses.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([mes, d]) => ({
      mes,
      pedidos: d.pedidos,
      vendidoAoa: d.vendidoAoa,
      pagoAoa: d.pagoAoa,
      saldoAbertoAoa: Math.max(0, d.vendidoAoa - d.pagoAoa),
    }));
  const resumoFinanceiroAno = incluirFinanceiro
    ? {
        anoReferencia: agora.getFullYear(),
        totalPedidosAno: pedidosAnoDb.length,
        totalVendidoAoa: totalVendidoAnoAoa,
        totalPagoAoa: totalPagoAnoAoa,
        saldoAbertoAnoAoa: Math.max(0, totalVendidoAnoAoa - totalPagoAnoAoa),
        porMes,
      }
    : undefined;
  const resumoFinanceiroMes = incluirFinanceiro
    ? {
        mesReferencia: `${String(agora.getMonth() + 1).padStart(2, "0")}/${agora.getFullYear()}`,
        totalPedidosMes: pedidosMesDb.length,
        totalVendidoAoa,
        totalPagoAoa,
        saldoAbertoMesAoa: Math.max(0, totalVendidoAoa - totalPagoAoa),
      }
    : undefined;
  const empresasDetalhes = empresasDetalhesDb.map((e) => ({
    nome: e.nome,
    nif: e.nif ?? null,
    email: e.emailCorporativo ?? null,
    telefone: e.telefonePadrao ?? null,
  }));
  const [pedidosAbertosDb, viagensProximasDb] = await Promise.all([
    prisma.pedido.findMany({
      where: {
        statusPedido: { not: "Arquivado" },
        ...(empresaLimpa
          ? { OR: [{ empresa: { nome: { contains: empresaLimpa, mode: "insensitive" as const } } }, { cliente: { empresa: { nome: { contains: empresaLimpa, mode: "insensitive" as const } } } }] }
          : {}),
      },
      include: { cliente: { select: { nome: true } } },
      orderBy: { criadoEm: "desc" },
      take: 40,
    }),
    prisma.pedido.findMany({
      where: {
        dataIda: { gte: agora, lte: limite7Dias },
        statusPedido: { not: "Arquivado" },
        ...(empresaLimpa
          ? { OR: [{ empresa: { nome: { contains: empresaLimpa, mode: "insensitive" as const } } }, { cliente: { empresa: { nome: { contains: empresaLimpa, mode: "insensitive" as const } } } }] }
          : {}),
      },
      include: { cliente: { select: { nome: true } } },
      orderBy: { dataIda: "asc" },
      take: 10,
    }),
  ]);
  const pedidosComSaldoAberto = pedidosAbertosDb
    .map((p) => {
      const saldo = Math.max(0, Number(p.precoVenda || 0) - Number(p.valorPago || 0));
      return {
        codigoInterno: p.codigoInterno,
        clienteNome: p.cliente?.nome ?? p.titulo ?? null,
        pnr: p.pnr ?? null,
        saldoDevedorAoa: saldo,
        statusPagamento: p.statusPagamento,
      };
    })
    .filter((item) => item.saldoDevedorAoa > 0)
    .slice(0, 10);
  const viagensProximos7Dias = viagensProximasDb.map((p) => ({
    codigoInterno: p.codigoInterno,
    clienteNome: p.cliente?.nome ?? p.titulo ?? null,
    dataIda: fmtData(p.dataIda) || "",
    vooIda: p.vooIda ?? null,
    rota: p.rota ?? null,
    checkinFeito: Boolean(p.checkinFeito),
  }));

  const [vistosDb, segurosDb, hoteisDb, tarefasDb] = await Promise.all([
    prisma.visto.findMany({
      where: orVistos.length > 0 ? { OR: orVistos } : undefined,
      include: { empresa: { select: { nome: true } } },
      orderBy: { criadoEm: "desc" },
      take: 8,
    }),
    prisma.seguroViagem.findMany({
      where: orVistos.length > 0 ? { OR: orVistos } : undefined,
      include: { empresa: { select: { nome: true } } },
      orderBy: { criadoEm: "desc" },
      take: 8,
    }),
    prisma.reservaHotel.findMany({
      where: orHoteis.length > 0 ? { OR: orHoteis } : undefined,
      include: { empresa: { select: { nome: true } } },
      orderBy: { criadoEm: "desc" },
      take: 8,
    }),
    prisma.tarefa.findMany({
      where:
        idsPedidos.length > 0
          ? { pedidoId: { in: idsPedidos } }
          : termos.length > 0
          ? {
              OR: termos.map((t) => ({
                titulo: { contains: t, mode: "insensitive" as const },
              })),
            }
          : { status: { notIn: ["Concluída", "Concluida"] } },
      include: {
        pedido: { select: { codigoInterno: true, pnr: true } },
        responsavel: { select: { nome: true } },
      },
      orderBy: { criadoEm: "desc" },
      take: 8,
    }),
  ]);

  return {
    dataHoraAtual: agora.toISOString().slice(0, 10),
    empresaFiltro: empresaLimpa,
    termosEntidadeDetectados: termos,
    panoramaSite: {
      totalClientes,
      totalEmpresas,
      totalPedidos,
      totalVistos,
      totalSeguros,
      totalHoteis,
      tarefasPendentes,
    },
    clientesEncontrados,
    pedidosBilhetes,
    vistos: vistosDb.map((v) => ({
      codigoInterno: v.codigoInterno,
      nomeCliente: v.nomeCliente,
      empresaNome: v.empresa?.nome ?? null,
      paisDestino: v.paisDestino,
      tipoVisto: v.tipoVisto,
      referencia: v.referencia ?? null,
      dataSolicitacao: fmtData(v.dataSolicitacao),
      dataEntrevista: fmtData(v.dataEntrevista),
      dataViagem: fmtData(v.dataViagem),
      status: v.status,
      pagamentoStatus: v.pagamentoStatus,
      precoVendaAoa: Number(v.precoVenda || 0),
    })),
    segurosViagem: segurosDb.map((s) => ({
      codigoInterno: s.codigoInterno,
      nomeCliente: s.nomeCliente,
      empresaNome: s.empresa?.nome ?? null,
      seguradora: s.seguradora,
      numeroApolice: s.numeroApolice ?? null,
      destino: s.destino ?? null,
      dataInicio: fmtData(s.dataInicio),
      dataFim: fmtData(s.dataFim),
      status: s.status,
      pagamentoStatus: s.pagamentoStatus,
      precoVendaAoa: Number(s.precoVenda || 0),
    })),
    reservasHotel: hoteisDb.map((h) => {
      const preco = Number(h.precoVenda || 0);
      const pago = Number(h.valorPago || 0);
      return {
        codigoInterno: h.codigoInterno,
        nomeHospede: h.nomeHospede,
        empresaNome: h.empresa?.nome ?? null,
        hotelNome: h.hotelNome,
        cidadePais: h.cidadePais,
        localizador: h.localizador ?? null,
        checkIn: fmtData(h.checkIn),
        checkOut: fmtData(h.checkOut),
        noites: h.noites,
        status: h.status,
        pagamentoStatus: h.pagamentoStatus,
        precoVendaAoa: preco,
        saldoDevedorAoa: Math.max(0, preco - pago),
      };
    }),
    tarefasRelacionadas: tarefasDb.map((t) => ({
      titulo: t.titulo,
      status: t.status,
      prioridade: t.prioridade,
      prazo: fmtData(t.prazo),
      pedidoRef: t.pedido?.pnr || t.pedido?.codigoInterno || null,
      responsavel: t.responsavel?.nome ?? null,
    })),
    radarOperacional: {
      pedidosComSaldoAberto: incluirFinanceiro ? pedidosComSaldoAberto : [],
      viagensProximos7Dias,
    },
    resumoFinanceiroMes,
    resumoFinanceiroAno,
    empresasDetalhes,
    wikiOperacional: buscarConhecimentoWiki(params.pergunta),
    agenteAtual: params.agenteNome
      ? {
          nome: params.agenteNome,
          primeiroNome: params.agenteNome.trim().split(/\s+/)[0] || params.agenteNome,
          perfil: params.agentePerfil || "agente",
        }
      : undefined,
  };
}

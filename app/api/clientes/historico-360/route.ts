/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { autorizar } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const IGNORAR_PARTICULAS = new Set([
  "de", "da", "do", "dos", "das", "e", "y", "del", "la", "las", "los",
  "mr", "mrs", "ms", "mstr", "miss", "chd", "inf", "dr", "dra",
]);

function normalizarAscii(s?: string | null): string {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[çÇ]/g, "c")
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function tokensSignificativos(s?: string | null): string[] {
  return normalizarAscii(s)
    .split(" ")
    .filter((p) => p.length >= 2 && !IGNORAR_PARTICULAS.has(p));
}

function normalizarDoc(s?: string | null): string {
  return String(s || "")
    .replace(/^(?:PASSAPORTE|PASSAPOR|PASSPORT|BI|B\.I\.?|IDENTIDADE|CC)\s*[:\-]?\s*/i, "")
    .replace(/[^A-Za-z0-9]/g, "")
    .trim()
    .toUpperCase();
}

function correspondeNome(textoAlvo: string | null | undefined, tokensRef: string[]): boolean {
  if (tokensRef.length === 0) return false;
  const tokensAlvo = new Set(tokensSignificativos(textoAlvo));
  if (tokensAlvo.size === 0) return false;

  if (tokensRef.length === 1) {
    return tokensAlvo.has(tokensRef[0]) && tokensAlvo.size === 1;
  }

  const primeiro = tokensRef[0];
  const ultimo = tokensRef[tokensRef.length - 1];
  if (!tokensAlvo.has(primeiro) || !tokensAlvo.has(ultimo)) return false;

  if (tokensRef.length === 2) return true;

  let coincidencias = 0;
  for (const t of tokensRef) {
    if (tokensAlvo.has(t)) coincidencias++;
  }
  return coincidencias >= Math.max(2, Math.ceil(tokensRef.length * 0.7));
}

function parseDataIso(val?: string | null): Date | null {
  if (!val) return null;
  const s = String(val).trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T12:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function GET(req: Request) {
  const check = await (autorizar as any)(req, {});
  if (!check.ok) return check.resposta;

  const url = new URL(req.url);
  const clienteIdParam = url.searchParams.get("clienteId")?.trim() || "";
  const nomeParam = url.searchParams.get("nome")?.trim() || "";
  const passaporteParam = url.searchParams.get("passaporte")?.trim() || "";

  let cliente: any = null;

  if (clienteIdParam) {
    cliente = await prisma.cliente.findUnique({
      where: { id: clienteIdParam },
      include: { empresa: true, anexos: { orderBy: { criadoEm: "desc" } } },
    });
  }

  const docBuscaInicial = normalizarDoc(passaporteParam);
  const tokensBuscaInicial = tokensSignificativos(nomeParam);

  if (!cliente && (docBuscaInicial.length >= 5 || tokensBuscaInicial.length >= 2)) {
    const orCliente: any[] = [];
    if (docBuscaInicial.length >= 5) {
      orCliente.push({ numeroPassaporte: { contains: docBuscaInicial, mode: "insensitive" } });
      orCliente.push({ numeroBi: { contains: docBuscaInicial, mode: "insensitive" } });
    }
    if (tokensBuscaInicial.length >= 2) {
      const rawTokens = nomeParam.trim().split(/\s+/).filter((t) => t.length >= 2);
      const tPrimeiroRaw = rawTokens[0] || tokensBuscaInicial[0];
      const tUltimoRaw = rawTokens[rawTokens.length - 1] || tokensBuscaInicial[tokensBuscaInicial.length - 1];
      orCliente.push({ nome: { contains: tPrimeiroRaw, mode: "insensitive" } });
      orCliente.push({ nome: { contains: tokensBuscaInicial[0], mode: "insensitive" } });
      orCliente.push({ nome: { contains: tUltimoRaw, mode: "insensitive" } });
    }

    if (orCliente.length > 0) {
      const candidatos = await prisma.cliente.findMany({
        where: { OR: orCliente },
        include: { empresa: true, anexos: { orderBy: { criadoEm: "desc" } } },
        take: 40,
      });

      cliente =
        candidatos.find((c) => {
          const dp = normalizarDoc(c.numeroPassaporte);
          const db = normalizarDoc(c.numeroBi);
          return docBuscaInicial.length >= 5 && (dp === docBuscaInicial || db === docBuscaInicial);
        }) ||
        candidatos.find((c) => normalizarAscii(c.nome) === normalizarAscii(nomeParam)) ||
        candidatos.find((c) => correspondeNome(c.nome, tokensBuscaInicial)) ||
        null;
    }
  }

  const idEfetivo = cliente?.id || clienteIdParam || "";
  const nomeBase: string = String(cliente?.nome || nomeParam || "");
  const tokensRef = tokensSignificativos(nomeBase);
  const rawPartes = nomeBase.trim().split(/\s+/).filter((p: string) => p.length >= 2);

  const termosTexto = Array.from(
    new Set(
      [
        tokensRef[0],
        tokensRef[tokensRef.length - 1],
        rawPartes[0],
        rawPartes[rawPartes.length - 1],
      ].filter((x): x is string => Boolean(x && x.length >= 2))
    )
  );

  const docsValidos = Array.from(
    new Set(
      [
        normalizarDoc(cliente?.numeroPassaporte),
        normalizarDoc(cliente?.numeroBi),
        docBuscaInicial,
      ].filter((d) => d.length >= 5)
    )
  );

  // 1. Pedidos (Bilhética)
  const orPedidos: any[] = [];
  if (idEfetivo) orPedidos.push({ clienteId: idEfetivo });
  for (const t of termosTexto) {
    orPedidos.push({ titulo: { contains: t, mode: "insensitive" } });
  }

  // 2. Vistos
  const orVistos: any[] = [];
  for (const d of docsValidos) {
    orVistos.push({ passaporte: { contains: d, mode: "insensitive" } });
  }
  for (const t of termosTexto) {
    orVistos.push({ nomeCliente: { contains: t, mode: "insensitive" } });
  }

  // 3. Hotéis
  const orHoteis: any[] = [];
  for (const t of termosTexto) {
    orHoteis.push({ nomeHospede: { contains: t, mode: "insensitive" } });
  }

  // 4. Seguros
  const orSeguros: any[] = [];
  for (const d of docsValidos) {
    orSeguros.push({ passaporte: { contains: d, mode: "insensitive" } });
  }
  for (const t of termosTexto) {
    orSeguros.push({ nomeCliente: { contains: t, mode: "insensitive" } });
  }

  const [candPedidos, candVistos, candHoteis, candSeguros] = await Promise.all([
    orPedidos.length > 0
      ? prisma.pedido.findMany({ where: { OR: orPedidos }, orderBy: { criadoEm: "desc" }, take: 80 })
      : Promise.resolve([]),
    orVistos.length > 0
      ? prisma.visto.findMany({ where: { OR: orVistos }, orderBy: { criadoEm: "desc" }, take: 60 })
      : Promise.resolve([]),
    orHoteis.length > 0
      ? prisma.reservaHotel.findMany({ where: { OR: orHoteis }, orderBy: { criadoEm: "desc" }, take: 60 })
      : Promise.resolve([]),
    orSeguros.length > 0
      ? prisma.seguroViagem.findMany({ where: { OR: orSeguros }, orderBy: { criadoEm: "desc" }, take: 60 })
      : Promise.resolve([]),
  ]);

  const docsSet = new Set(docsValidos);

  const pedidos = candPedidos.filter(
    (p) => (idEfetivo && p.clienteId === idEfetivo) || correspondeNome(p.titulo, tokensRef)
  );
  const vistos = candVistos.filter((v) => {
    const dv = normalizarDoc(v.passaporte);
    return (dv.length >= 5 && docsSet.has(dv)) || correspondeNome(v.nomeCliente, tokensRef);
  });
  const hoteis = candHoteis.filter((h) => correspondeNome(h.nomeHospede, tokensRef));
  const seguros = candSeguros.filter((s) => {
    const ds = normalizarDoc(s.passaporte);
    return (ds.length >= 5 && docsSet.has(ds)) || correspondeNome(s.nomeCliente, tokensRef);
  });

  return NextResponse.json({
    cliente: cliente
      ? {
          id: cliente.id,
          nome: cliente.nome,
          apelido: cliente.apelido,
          nomesProprios: cliente.nomesProprios,
          telefone: cliente.telefone,
          email: cliente.email,
          tipo: cliente.tipo,
          empresaId: cliente.empresaId || null,
          empresaNome: cliente.empresa?.nome || null,
          empresa: cliente.empresa
            ? {
                id: cliente.empresa.id,
                nome: cliente.empresa.nome,
                nif: cliente.empresa.nif ?? null,
                telefonePadrao: cliente.empresa.telefonePadrao ?? null,
                emailCorporativo: cliente.empresa.emailCorporativo ?? null,
                notas: cliente.empresa.notas ?? null,
              }
            : null,
          numeroPassaporte: cliente.numeroPassaporte,
          validadePassaporte: cliente.validadePassaporte ? cliente.validadePassaporte.toISOString().slice(0, 10) : null,
          numeroBi: cliente.numeroBi,
          validadeBi: cliente.validadeBi ? cliente.validadeBi.toISOString().slice(0, 10) : null,
          nacionalidade: cliente.nacionalidade,
          paisEmissor: cliente.paisEmissor,
          dataNascimento: cliente.dataNascimento ? cliente.dataNascimento.toISOString().slice(0, 10) : null,
          genero: cliente.genero,
          favorito: cliente.favorito,
          anexosCount: cliente.anexos?.length || 0,
        }
      : null,
    pedidos: pedidos.map((p) => ({
      id: p.id,
      codigoInterno: p.codigoInterno,
      pnr: p.pnr,
      numeroBilhete: p.numeroBilhete,
      titulo: p.titulo,
      servico: p.servico,
      companhiaAerea: p.companhiaAerea,
      rota: p.rota,
      dataIda: p.dataIda ? p.dataIda.toISOString().slice(0, 10) : null,
      dataRegresso: p.dataRegresso ? p.dataRegresso.toISOString().slice(0, 10) : null,
      statusPedido: p.statusPedido,
      statusPagamento: p.statusPagamento,
      precoVenda: p.precoVenda,
      criadoEm: p.criadoEm.toISOString(),
    })),
    vistos: vistos.map((v) => ({
      id: v.id,
      codigoInterno: v.codigoInterno,
      referencia: v.referencia,
      paisDestino: v.paisDestino,
      tipoVisto: v.tipoVisto,
      passaporte: v.passaporte,
      dataViagem: v.dataViagem ? v.dataViagem.toISOString().slice(0, 10) : null,
      dataEntrevista: v.dataEntrevista ? v.dataEntrevista.toISOString().slice(0, 10) : null,
      status: v.status,
      pagamentoStatus: v.pagamentoStatus,
      precoVenda: v.precoVenda,
      criadoEm: v.criadoEm.toISOString(),
    })),
    hoteis: hoteis.map((h) => ({
      id: h.id,
      codigoInterno: h.codigoInterno,
      hotelNome: h.hotelNome,
      cidadePais: h.cidadePais,
      localizador: h.localizador,
      regime: h.regime,
      checkIn: h.checkIn ? h.checkIn.toISOString().slice(0, 10) : null,
      checkOut: h.checkOut ? h.checkOut.toISOString().slice(0, 10) : null,
      noites: h.noites,
      status: h.status,
      pagamentoStatus: h.pagamentoStatus,
      precoVenda: h.precoVenda,
      criadoEm: h.criadoEm.toISOString(),
    })),
    seguros: seguros.map((s) => ({
      id: s.id,
      codigoInterno: s.codigoInterno,
      seguradora: s.seguradora,
      numeroApolice: s.numeroApolice,
      plano: s.plano,
      destino: s.destino,
      dataInicio: s.dataInicio ? s.dataInicio.toISOString().slice(0, 10) : null,
      dataFim: s.dataFim ? s.dataFim.toISOString().slice(0, 10) : null,
      diasCobertura: s.diasCobertura,
      status: s.status,
      pagamentoStatus: s.pagamentoStatus,
      precoVenda: s.precoVenda,
      criadoEm: s.criadoEm.toISOString(),
    })),
  });
}

// Criar ficha rápida de Cliente quando aberto a partir de Vistos/Hotéis/Seguros sem registo prévio
export async function POST(req: Request) {
  const check = await (autorizar as any)(req, {});
  if (!check.ok) return check.resposta;

  const body = await req.json().catch(() => ({}));
  const nome = String(body.nome || "").trim();
  if (!nome) {
    return NextResponse.json({ erro: "Nome obrigatório para criar ficha." }, { status: 400 });
  }

  const docLimpo = normalizarDoc(body.passaporte);
  const ehBiAngola = /^\d{7,9}[A-Z]{2}\d{3}$/.test(docLimpo);

  const novo = await prisma.cliente.create({
    data: {
      nome,
      telefone: body.contacto ? String(body.contacto).trim() : null,
      email: body.email ? String(body.email).trim() : null,
      numeroPassaporte: docLimpo && !ehBiAngola ? docLimpo : null,
      numeroBi: docLimpo && ehBiAngola ? docLimpo : null,
      nacionalidade: ehBiAngola ? "AGO" : null,
    },
  });

  return NextResponse.json({ id: novo.id, ok: true });
}

// Guardar atualização rápida vinda do botão "Sincronizar IA" dentro da Gaveta 360º
export async function PATCH(req: Request) {
  const check = await (autorizar as any)(req, {});
  if (!check.ok) return check.resposta;

  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "").trim();
  if (!id) {
    return NextResponse.json({ erro: "ID do cliente em falta." }, { status: 400 });
  }

  const data: Record<string, any> = {};
  if (body.nome) data.nome = String(body.nome).trim();
  if (body.nomesProprios) data.nomesProprios = String(body.nomesProprios).trim();
  if (body.apelido) data.apelido = String(body.apelido).trim();
  if (body.nacionalidade) data.nacionalidade = String(body.nacionalidade).trim().toUpperCase();
  if (body.genero) data.genero = String(body.genero).trim().toUpperCase();

  const dtNasc = parseDataIso(body.dataNascimento);
  if (dtNasc) data.dataNascimento = dtNasc;

  const numDoc = normalizarDoc(body.numeroDocumento);
  const dtVal = parseDataIso(body.validadeDocumento);
  const ehBi =
    String(body.tipoDocumento || "").toLowerCase().includes("bi") ||
    /^\d{7,9}[A-Z]{2}\d{3}$/.test(numDoc);

  if (numDoc) {
    if (ehBi) {
      data.numeroBi = numDoc;
      if (dtVal) data.validadeBi = dtVal;
    } else {
      data.numeroPassaporte = numDoc;
      if (dtVal) data.validadePassaporte = dtVal;
    }
  }

  await prisma.cliente.update({ where: { id }, data });
  return NextResponse.json({ ok: true });
}

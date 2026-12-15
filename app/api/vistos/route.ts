/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { autorizar, temPermissao, removerCamposCustoEntrada, sanitizarCustosResposta } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
async function resolverEmpresaIdServico(opts: {
  empresaId?: unknown;
  nomeCliente?: string | null;
  passaporte?: string | null;
  faturadoPara?: string | null;
}): Promise<string | null> {
  if (typeof opts.empresaId === "string" && opts.empresaId.trim()) {
    const emp = await prisma.empresa.findUnique({
      where: { id: opts.empresaId.trim() },
      select: { id: true },
    });
    if (emp) return emp.id;
  }

  if (opts.faturadoPara && opts.faturadoPara.trim()) {
    const empPorFatura = await prisma.empresa.findFirst({
      where: { nome: { equals: opts.faturadoPara.trim(), mode: "insensitive" } },
      select: { id: true },
    });
    if (empPorFatura) return empPorFatura.id;
  }

  const filtrosCliente: any[] = [];
  if (opts.passaporte && opts.passaporte.trim()) {
    filtrosCliente.push({ numeroPassaporte: { equals: opts.passaporte.trim(), mode: "insensitive" } });
  }
  if (opts.nomeCliente && opts.nomeCliente.trim()) {
    filtrosCliente.push({ nome: { equals: opts.nomeCliente.trim(), mode: "insensitive" } });
  }

  if (filtrosCliente.length > 0) {
    const cli = await prisma.cliente.findFirst({
      where: { OR: filtrosCliente, empresaId: { not: null } },
      select: { empresaId: true },
    });
    if (cli?.empresaId) return cli.empresaId;
  }

  return null;
}

import { gerarProximoCodigo, importarLoteVistos } from "@/lib/servicosSeparados";

export async function GET(req: Request) {
  const check = await autorizar(req, { modulo: "vistos" });
  if (!check.ok) return check.resposta;
  const { auth } = check;

  const url = new URL(req.url);
  const pais = url.searchParams.get("pais")?.trim() || "";
  const status = url.searchParams.get("status")?.trim() || "";
  const q = url.searchParams.get("q")?.trim() || "";

  const where: any = {};
  if (pais && pais !== "TODOS") where.paisDestino = pais.toUpperCase();
  if (status && status !== "TODOS") where.status = status;
  if (q) {
    where.OR = [
      { nomeCliente: { contains: q, mode: "insensitive" } },
      { passaporte: { contains: q, mode: "insensitive" } },
      { referencia: { contains: q, mode: "insensitive" } },
      { codigoInterno: { contains: q, mode: "insensitive" } },
      { pessoaContacto: { contains: q, mode: "insensitive" } },
      { contacto: { contains: q, mode: "insensitive" } },
    ];
  }

  const items = await prisma.visto.findMany({
    where,
    orderBy: [{ dataSolicitacao: "desc" }, { criadoEm: "desc" }],
  });

  return NextResponse.json(sanitizarCustosResposta(auth, { items }));
}

export async function POST(req: Request) {
  const check = await autorizar(req, { modulo: "vistos" });
  if (!check.ok) return check.resposta;
  const { auth } = check;

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ erro: "JSON inválido" }, { status: 400 });

  if (Array.isArray(body.importarLote)) {
    const resultado = await importarLoteVistos(removerCamposCustoEntrada(auth, body.importarLote));
    return NextResponse.json(sanitizarCustosResposta(auth, resultado), { status: 201 });
  }

  const nomeCliente = String(body.nomeCliente || "").trim();
  if (!nomeCliente) {
    return NextResponse.json({ erro: "Nome completo do requerente é obrigatório." }, { status: 400 });
  }

  const codigoInterno = await gerarProximoCodigo("VST");
  const empresaIdResolvida = await resolverEmpresaIdServico({
    empresaId: body.empresaId,
    nomeCliente,
    passaporte: body.passaporte,
  });
  const criado = await prisma.visto.create({
    data: {
      codigoInterno,
      referencia: body.referencia ? String(body.referencia).trim() : null,
      paisDestino: String(body.paisDestino || "AO").trim().toUpperCase(),
      tipoVisto: String(body.tipoVisto || "Turístico").trim(),
      nomeCliente,
      passaporte: body.passaporte ? String(body.passaporte).trim().toUpperCase() : null,
      empresaId: empresaIdResolvida,
      pessoaContacto: body.pessoaContacto ? String(body.pessoaContacto).trim() : null,
      contacto: body.contacto ? String(body.contacto).trim() : null,
      dataSolicitacao: body.dataSolicitacao ? new Date(body.dataSolicitacao) : new Date(),
      documentosRecebidos: Boolean(body.documentosRecebidos),
      dataEntrevista: body.dataEntrevista ? new Date(body.dataEntrevista) : null,
      dataViagem: body.dataViagem ? new Date(body.dataViagem) : null,
      senhaAcesso: body.senhaAcesso ? String(body.senhaAcesso).trim() : null,
      status: String(body.status || "Pendente").trim(),
      pagamentoStatus: String(body.pagamentoStatus || "Não Pago").trim(),
      custoFornecedor: temPermissao(auth, "verValoresFinanceiros") ? Number(body.custoFornecedor || 0) : 0,
      precoVenda: Number(body.precoVenda || 0),
      feitoPor: body.feitoPor ? String(body.feitoPor).trim() : auth.sessao?.nome || null,
      notas: body.notas ? String(body.notas).trim() : null,
    },
  });

  return NextResponse.json(sanitizarCustosResposta(auth, criado), { status: 201 });
}

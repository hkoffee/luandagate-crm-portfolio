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

import { gerarProximoCodigo } from "@/lib/servicosSeparados";

export async function GET(req: Request) {
  const check = await autorizar(req, { modulo: "seguros" });
  if (!check.ok) return check.resposta;
  const { auth } = check;

  const items = await prisma.seguroViagem.findMany({
    orderBy: [{ criadoEm: "desc" }],
  });
  return NextResponse.json(sanitizarCustosResposta(auth, { items }));
}

export async function POST(req: Request) {
  const check = await autorizar(req, { modulo: "seguros" });
  if (!check.ok) return check.resposta;
  const { auth } = check;

  const body = await req.json().catch(() => null);
  if (!body || !String(body.nomeCliente || "").trim()) {
    return NextResponse.json({ erro: "Nome do segurado é obrigatório." }, { status: 400 });
  }

  const codigoInterno = await gerarProximoCodigo("SEG");
  const empresaIdResolvida = await resolverEmpresaIdServico({
    empresaId: body.empresaId,
    nomeCliente: body.nomeCliente,
    passaporte: body.passaporte,
  });
  const criado = await prisma.seguroViagem.create({
    data: {
      codigoInterno,
      seguradora: String(body.seguradora || "Sanlam Angola").trim(),
      numeroApolice: body.numeroApolice ? String(body.numeroApolice).trim().toUpperCase() : null,
      plano: String(body.plano || "Schengen / Internacional").trim(),
      destino: body.destino ? String(body.destino).trim() : null,
      nomeCliente: String(body.nomeCliente).trim(),
      passaporte: body.passaporte ? String(body.passaporte).trim().toUpperCase() : null,
      empresaId: empresaIdResolvida,
      contacto: body.contacto ? String(body.contacto).trim() : null,
      dataInicio: body.dataInicio ? new Date(body.dataInicio) : null,
      dataFim: body.dataFim ? new Date(body.dataFim) : null,
      diasCobertura: Math.max(1, Number(body.diasCobertura || 1)),
      status: String(body.status || "Emitido").trim(),
      pagamentoStatus: String(body.pagamentoStatus || "Não Pago").trim(),
      custoFornecedor: temPermissao(auth, "verValoresFinanceiros") ? Number(body.custoFornecedor || 0) : 0,
      precoVenda: Number(body.precoVenda || 0),
      feitoPor: body.feitoPor ? String(body.feitoPor).trim() : auth.sessao?.nome || null,
      notas: body.notas ? String(body.notas).trim() : null,
    },
  });

  return NextResponse.json(sanitizarCustosResposta(auth, criado), { status: 201 });
}

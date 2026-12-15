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
  const check = await autorizar(req, { modulo: "hoteis" });
  if (!check.ok) return check.resposta;
  const { auth } = check;

  const items = await prisma.reservaHotel.findMany({
    orderBy: [{ criadoEm: "desc" }],
  });
  return NextResponse.json(sanitizarCustosResposta(auth, { items }));
}

export async function POST(req: Request) {
  const check = await autorizar(req, { modulo: "hoteis" });
  if (!check.ok) return check.resposta;
  const { auth } = check;

  const body = await req.json().catch(() => null);
  if (!body || !String(body.nomeHospede || "").trim() || !String(body.hotelNome || "").trim()) {
    return NextResponse.json({ erro: "Hóspede e nome do hotel são obrigatórios." }, { status: 400 });
  }

  const codigoInterno = await gerarProximoCodigo("HTL");
  const empresaIdResolvida = await resolverEmpresaIdServico({
    empresaId: body.empresaId,
    nomeCliente: body.nomeHospede,
    faturadoPara: body.faturadoPara,
  });
  const criado = await prisma.reservaHotel.create({
    data: {
      codigoInterno,
      hotelNome: String(body.hotelNome).trim(),
      cidadePais: String(body.cidadePais || "").trim(),
      provincia: body.provincia ? String(body.provincia).trim() : null,
      localizador: body.localizador ? String(body.localizador).trim().toUpperCase() : null,
      fornecedor: String(body.fornecedor || "Booking / Direto").trim(),
      regime: String(body.regime || "Pequeno-Almoço").trim(),
      tipologiaQuarto: body.tipologiaQuarto ? String(body.tipologiaQuarto).trim() : null,
      nomeHospede: String(body.nomeHospede).trim(),
      contacto: body.contacto ? String(body.contacto).trim() : null,
      checkIn: body.checkIn ? new Date(body.checkIn) : null,
      checkOut: body.checkOut ? new Date(body.checkOut) : null,
      noites: Math.max(1, Number(body.noites || 1)),
      qtdHospedes: Math.max(1, Number(body.qtdHospedes || 1)),
      status: String(body.status || "Confirmado").trim(),
      pagamentoStatus: String(body.pagamentoStatus || "Não Pago").trim(),
      custoFornecedor: temPermissao(auth, "verValoresFinanceiros") ? Number(body.custoFornecedor || 0) : 0,
      precoVenda: Number(body.precoVenda || 0),
      valorPago: Number(body.valorPago || 0),
      metodoPagamento: body.metodoPagamento ? String(body.metodoPagamento).trim() : null,
      numeroFactura: body.numeroFactura ? String(body.numeroFactura).trim().toUpperCase() : null,
      faturadoPara: body.faturadoPara ? String(body.faturadoPara).trim() : null,
      empresaId: empresaIdResolvida,
      faturaArquivada: Boolean(body.faturaArquivada),
      feitoPor: body.feitoPor ? String(body.feitoPor).trim() : auth.sessao?.nome || null,
      notas: body.notas ? String(body.notas).trim() : null,
    },
  });

  return NextResponse.json(sanitizarCustosResposta(auth, criado), { status: 201 });
}

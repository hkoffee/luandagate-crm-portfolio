/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { autorizar, temPermissao, sanitizarCustosResposta } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const check = await autorizar(req, { modulo: "hoteis" });
  if (!check.ok) return check.resposta;
  const { auth } = check;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ erro: "JSON inválido" }, { status: 400 });

  const estadosCriticos = ["cancelado", "concluido", "concluído", "emitido", "aprovado", "recusado", "arquivado"];
  if ("status" in body && body.status !== undefined && body.status !== null) {
    const novoStatus = String(body.status).trim();
    const atual = await prisma.reservaHotel.findUnique({ where: { id }, select: { status: true } });
    if (!atual) return NextResponse.json({ erro: "Registo não encontrado" }, { status: 404 });
    const mudouStatus = novoStatus !== String(atual.status || "").trim();
    const ehCritico = estadosCriticos.includes(novoStatus.toLowerCase()) || estadosCriticos.includes(String(atual.status || "").trim().toLowerCase());
    if (mudouStatus && ehCritico && !temPermissao(auth, "alterarEstadosCriticos")) {
      return NextResponse.json({ erro: "Sem permissão para alterar estados críticos." }, { status: 403 });
    }
  }

  const data: any = {};
  if ("hotelNome" in body) data.hotelNome = String(body.hotelNome || "").trim();
  if ("cidadePais" in body) data.cidadePais = String(body.cidadePais || "").trim();
  if ("provincia" in body) data.provincia = body.provincia ? String(body.provincia).trim() : null;
  if ("localizador" in body) data.localizador = body.localizador ? String(body.localizador).trim().toUpperCase() : null;
  if ("fornecedor" in body) data.fornecedor = String(body.fornecedor || "").trim();
  if ("regime" in body) data.regime = String(body.regime || "").trim();
  if ("tipologiaQuarto" in body) data.tipologiaQuarto = body.tipologiaQuarto ? String(body.tipologiaQuarto).trim() : null;
  if ("nomeHospede" in body) data.nomeHospede = String(body.nomeHospede || "").trim();
  if ("contacto" in body) data.contacto = body.contacto ? String(body.contacto).trim() : null;
  if ("checkIn" in body) data.checkIn = body.checkIn ? new Date(body.checkIn) : null;
  if ("checkOut" in body) data.checkOut = body.checkOut ? new Date(body.checkOut) : null;
  if ("noites" in body) data.noites = Math.max(1, Number(body.noites || 1));
  if ("qtdHospedes" in body) data.qtdHospedes = Math.max(1, Number(body.qtdHospedes || 1));
  if ("status" in body) data.status = String(body.status).trim();
  if ("pagamentoStatus" in body) data.pagamentoStatus = String(body.pagamentoStatus).trim();
  if ("custoFornecedor" in body && temPermissao(auth, "verValoresFinanceiros")) data.custoFornecedor = Number(body.custoFornecedor || 0);
  if ("precoVenda" in body) data.precoVenda = Number(body.precoVenda || 0);
  if ("valorPago" in body) data.valorPago = Number(body.valorPago || 0);
  if ("metodoPagamento" in body) data.metodoPagamento = body.metodoPagamento ? String(body.metodoPagamento).trim() : null;
  if ("numeroFactura" in body) data.numeroFactura = body.numeroFactura ? String(body.numeroFactura).trim().toUpperCase() : null;
  if ("faturadoPara" in body) data.faturadoPara = body.faturadoPara ? String(body.faturadoPara).trim() : null;
  if ("faturaArquivada" in body) data.faturaArquivada = Boolean(body.faturaArquivada);
  if ("notas" in body) data.notas = body.notas ? String(body.notas).trim() : null;

  const atualizado = await prisma.reservaHotel.update({ where: { id }, data });
  return NextResponse.json(sanitizarCustosResposta(auth, atualizado));
}

export async function DELETE(req: Request, { params }: Ctx) {
  const check = await autorizar(req, { modulo: "hoteis", permissao: "eliminarRegistros", mensagemErro: "Sem permissão para eliminar registos." });
  if (!check.ok) return check.resposta;
  void check.auth;
  const { id } = await params;
  await prisma.reservaHotel.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

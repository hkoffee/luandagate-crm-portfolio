/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { autorizar, temPermissao, sanitizarCustosResposta } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const check = await autorizar(req, { modulo: "seguros" });
  if (!check.ok) return check.resposta;
  const { auth } = check;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ erro: "JSON inválido" }, { status: 400 });

  const estadosCriticos = ["cancelado", "concluido", "concluído", "emitido", "aprovado", "recusado", "arquivado"];
  if ("status" in body && body.status !== undefined && body.status !== null) {
    const novoStatus = String(body.status).trim();
    const atual = await prisma.seguroViagem.findUnique({ where: { id }, select: { status: true } });
    if (!atual) return NextResponse.json({ erro: "Registo não encontrado" }, { status: 404 });
    const mudouStatus = novoStatus !== String(atual.status || "").trim();
    const ehCritico = estadosCriticos.includes(novoStatus.toLowerCase()) || estadosCriticos.includes(String(atual.status || "").trim().toLowerCase());
    if (mudouStatus && ehCritico && !temPermissao(auth, "alterarEstadosCriticos")) {
      return NextResponse.json({ erro: "Sem permissão para alterar estados críticos." }, { status: 403 });
    }
  }

  const data: any = {};
  if ("seguradora" in body) data.seguradora = String(body.seguradora || "").trim();
  if ("numeroApolice" in body) data.numeroApolice = body.numeroApolice ? String(body.numeroApolice).trim().toUpperCase() : null;
  if ("plano" in body) data.plano = String(body.plano || "").trim();
  if ("destino" in body) data.destino = body.destino ? String(body.destino).trim() : null;
  if ("nomeCliente" in body) data.nomeCliente = String(body.nomeCliente || "").trim();
  if ("passaporte" in body) data.passaporte = body.passaporte ? String(body.passaporte).trim().toUpperCase() : null;
  if ("contacto" in body) data.contacto = body.contacto ? String(body.contacto).trim() : null;
  if ("dataInicio" in body) data.dataInicio = body.dataInicio ? new Date(body.dataInicio) : null;
  if ("dataFim" in body) data.dataFim = body.dataFim ? new Date(body.dataFim) : null;
  if ("diasCobertura" in body) data.diasCobertura = Math.max(1, Number(body.diasCobertura || 1));
  if ("status" in body) data.status = String(body.status).trim();
  if ("pagamentoStatus" in body) data.pagamentoStatus = String(body.pagamentoStatus).trim();
  if ("custoFornecedor" in body && temPermissao(auth, "verValoresFinanceiros")) data.custoFornecedor = Number(body.custoFornecedor || 0);
  if ("precoVenda" in body) data.precoVenda = Number(body.precoVenda || 0);
  if ("notas" in body) data.notas = body.notas ? String(body.notas).trim() : null;

  const atualizado = await prisma.seguroViagem.update({ where: { id }, data });
  return NextResponse.json(sanitizarCustosResposta(auth, atualizado));
}

export async function DELETE(req: Request, { params }: Ctx) {
  const check = await autorizar(req, { modulo: "seguros", permissao: "eliminarRegistros", mensagemErro: "Sem permissão para eliminar registos." });
  if (!check.ok) return check.resposta;
  void check.auth;
  const { id } = await params;
  await prisma.seguroViagem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

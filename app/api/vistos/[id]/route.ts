/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { autorizar, temPermissao, sanitizarCustosResposta } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const check = await autorizar(req, { modulo: "vistos" });
  if (!check.ok) return check.resposta;
  const { auth } = check;

  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ erro: "JSON inválido" }, { status: 400 });

  const estadosCriticos = ["cancelado", "concluido", "concluído", "emitido", "aprovado", "recusado", "arquivado"];
  if ("status" in body && body.status !== undefined && body.status !== null) {
    const novoStatus = String(body.status).trim();
    const atual = await prisma.visto.findUnique({ where: { id }, select: { status: true } });
    if (!atual) return NextResponse.json({ erro: "Registo não encontrado" }, { status: 404 });
    const mudouStatus = novoStatus !== String(atual.status || "").trim();
    const ehCritico = estadosCriticos.includes(novoStatus.toLowerCase()) || estadosCriticos.includes(String(atual.status || "").trim().toLowerCase());
    if (mudouStatus && ehCritico && !temPermissao(auth, "alterarEstadosCriticos")) {
      return NextResponse.json({ erro: "Sem permissão para alterar estados críticos." }, { status: 403 });
    }
  }

  const data: any = {};
  if ("referencia" in body) data.referencia = body.referencia ? String(body.referencia).trim() : null;
  if ("paisDestino" in body && body.paisDestino) data.paisDestino = String(body.paisDestino).trim().toUpperCase();
  if ("tipoVisto" in body && body.tipoVisto) data.tipoVisto = String(body.tipoVisto).trim();
  if ("nomeCliente" in body && body.nomeCliente) data.nomeCliente = String(body.nomeCliente).trim();
  if ("passaporte" in body) data.passaporte = body.passaporte ? String(body.passaporte).trim().toUpperCase() : null;
  if ("pessoaContacto" in body) data.pessoaContacto = body.pessoaContacto ? String(body.pessoaContacto).trim() : null;
  if ("contacto" in body) data.contacto = body.contacto ? String(body.contacto).trim() : null;
  if ("dataSolicitacao" in body) data.dataSolicitacao = body.dataSolicitacao ? new Date(body.dataSolicitacao) : null;
  if ("documentosRecebidos" in body) data.documentosRecebidos = Boolean(body.documentosRecebidos);
  if ("dataEntrevista" in body) data.dataEntrevista = body.dataEntrevista ? new Date(body.dataEntrevista) : null;
  if ("dataViagem" in body) data.dataViagem = body.dataViagem ? new Date(body.dataViagem) : null;
  if ("senhaAcesso" in body) data.senhaAcesso = body.senhaAcesso ? String(body.senhaAcesso).trim() : null;
  if ("status" in body && body.status) data.status = String(body.status).trim();
  if ("pagamentoStatus" in body && body.pagamentoStatus) data.pagamentoStatus = String(body.pagamentoStatus).trim();
  if ("custoFornecedor" in body && temPermissao(auth, "verValoresFinanceiros")) data.custoFornecedor = Number(body.custoFornecedor || 0);
  if ("precoVenda" in body) data.precoVenda = Number(body.precoVenda || 0);
  if ("feitoPor" in body) data.feitoPor = body.feitoPor ? String(body.feitoPor).trim() : null;
  if ("notas" in body) data.notas = body.notas ? String(body.notas).trim() : null;

  const atualizado = await prisma.visto.update({ where: { id }, data });
  return NextResponse.json(sanitizarCustosResposta(auth, atualizado));
}

export async function DELETE(req: Request, { params }: Ctx) {
  const check = await autorizar(req, { modulo: "vistos", permissao: "eliminarRegistros", mensagemErro: "Sem permissão para eliminar registos." });
  if (!check.ok) return check.resposta;
  void check.auth;
  const { id } = await params;
  await prisma.visto.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { autorizar, temPermissao } from "@/lib/auth";
import { serverCache } from "@/lib/cache";
import { extrairErroEmpresa, mesclarEmpresas } from "@/lib/empresas-db";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const check = await autorizar(req, {
    modulo: "clientes",
    permissao: "gerirEmpresasB2B",
    mensagemErro: "Sem permissão para gerir empresas B2B.",
  });
  if (!check.ok) return check.resposta;

  if (!temPermissao(check.auth, "eliminarRegistros")) {
    return NextResponse.json({ erro: "Sem permissão para eliminar/mesclar empresas." }, { status: 403 });
  }

  const { id: origemId } = await params;

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ erro: "JSON inválido" }, { status: 400 });
  }

  const destinoId = typeof body?.destinoId === "string" ? body.destinoId.trim() : "";
  if (!destinoId) {
    return NextResponse.json({ erro: "O campo destinoId é obrigatório." }, { status: 400 });
  }

  try {
    const resultado = await mesclarEmpresas(origemId, destinoId);
    serverCache.invalidarRecurso("empresas");
    serverCache.invalidarRecurso("clientes");
    serverCache.invalidarRecurso("pedidos");
    return NextResponse.json(resultado);
  } catch (e: any) {
    const { status, body: erroBody } = extrairErroEmpresa(e, "Falha ao mesclar empresas");
    return NextResponse.json(erroBody, { status });
  }
}

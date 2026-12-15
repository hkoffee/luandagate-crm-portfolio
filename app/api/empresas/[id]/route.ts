/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { autorizar, temPermissao } from "@/lib/auth";
import { serverCache } from "@/lib/cache";
import {
  atualizarEmpresa,
  eliminarEmpresa,
  extrairErroEmpresa,
  obterEmpresa,
} from "@/lib/empresas-db";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const check = await autorizar(req, { modulo: "clientes" });
  if (!check.ok) return check.resposta;

  const { id } = await params;

  try {
    const empresa = await obterEmpresa(id);
    if (!empresa) {
      return NextResponse.json({ erro: "Empresa não encontrada." }, { status: 404 });
    }
    return NextResponse.json(empresa);
  } catch (e: any) {
    const { status, body } = extrairErroEmpresa(e, "Falha ao obter empresa");
    return NextResponse.json(body, { status });
  }
}

export async function PATCH(req: Request, { params }: Ctx) {
  const check = await autorizar(req, {
    modulo: "clientes",
    permissao: "gerirEmpresasB2B",
    mensagemErro: "Sem permissão para gerir empresas B2B.",
  });
  if (!check.ok) return check.resposta;

  const { id } = await params;

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ erro: "JSON inválido" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ erro: "O corpo do pedido deve ser um objeto JSON" }, { status: 400 });
  }

  try {
    const atualizada = await atualizarEmpresa(id, body);
    serverCache.invalidarRecurso("empresas");
    serverCache.invalidarRecurso("clientes");
    serverCache.invalidarRecurso("pedidos");
    return NextResponse.json(atualizada);
  } catch (e: any) {
    const { status, body: erroBody } = extrairErroEmpresa(e, "Falha ao atualizar empresa");
    return NextResponse.json(erroBody, { status });
  }
}

export async function DELETE(req: Request, { params }: Ctx) {
  const check = await autorizar(req, {
    modulo: "clientes",
    permissao: "gerirEmpresasB2B",
    mensagemErro: "Sem permissão para gerir empresas B2B.",
  });
  if (!check.ok) return check.resposta;

  if (!temPermissao(check.auth, "eliminarRegistros")) {
    return NextResponse.json({ erro: "Sem permissão para eliminar registos." }, { status: 403 });
  }

  const { id } = await params;
  const url = new URL(req.url);
  const modo = url.searchParams.get("modo") === "desvincular" ? "desvincular" : "bloquear";

  try {
    const resultado = await eliminarEmpresa(id, { modo });
    serverCache.invalidarRecurso("empresas");
    serverCache.invalidarRecurso("clientes");
    serverCache.invalidarRecurso("pedidos");
    return NextResponse.json(resultado);
  } catch (e: any) {
    const { status, body: erroBody } = extrairErroEmpresa(e, "Falha ao eliminar empresa");
    return NextResponse.json(erroBody, { status });
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { autorizar } from "@/lib/auth";
import { serverCache } from "@/lib/cache";
import {
  criarEmpresa,
  extrairErroEmpresa,
  listarEmpresas,
} from "@/lib/empresas-db";

export async function GET(req: Request) {
  const check = await autorizar(req, { modulo: "clientes" });
  if (!check.ok) return check.resposta;

  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  const incluirClientes = url.searchParams.get("incluirClientes") === "1";

  const chaveCache = `empresas:${q}:${incluirClientes ? "1" : "0"}`;
  const hit = serverCache.get(chaveCache);
  if (hit) {
    return NextResponse.json(hit);
  }

  try {
    const items = await listarEmpresas({ q, incluirClientes });
    const payload = { items, total: items.length };
    serverCache.set(chaveCache, payload, 20);
    return NextResponse.json(payload);
  } catch (e: any) {
    const { status, body } = extrairErroEmpresa(e, "Falha ao listar empresas");
    return NextResponse.json(body, { status });
  }
}

export async function POST(req: Request) {
  const check = await autorizar(req, {
    modulo: "clientes",
    permissao: "gerirEmpresasB2B",
    mensagemErro: "Sem permissão para gerir empresas B2B.",
  });
  if (!check.ok) return check.resposta;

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
    const criada = await criarEmpresa(body);
    serverCache.invalidarRecurso("empresas");
    return NextResponse.json(criada, { status: 201 });
  } catch (e: any) {
    const { status, body: erroBody } = extrairErroEmpresa(e, "Falha ao criar empresa");
    return NextResponse.json(erroBody, { status });
  }
}

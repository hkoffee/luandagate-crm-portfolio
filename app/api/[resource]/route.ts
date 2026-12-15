/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { authenticate, podeAcederModulo, removerCamposCustoEntrada, sanitizarCustosResposta, temPermissao } from "@/lib/auth";
import { serverCache } from "@/lib/cache";
import {
  isCrmResource,
  listarRecurso,
  criarRegisto,
  criarClienteComMeta,
} from "@/lib/crm-db";
import { EmpresaErro } from "@/lib/empresas-db";

type Ctx = { params: Promise<{ resource: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const auth = await authenticate(req);
  if (!auth) return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });

  const { resource } = await params;
  if (!isCrmResource(resource)) {
    return NextResponse.json({ erro: "Recurso inexistente" }, { status: 404 });
  }
  if ((resource === "clientes" || resource === "tarefas") && !podeAcederModulo(auth, resource)) {
    return NextResponse.json({ erro: `Sem permissão de acesso ao módulo "${resource}".` }, { status: 403 });
  }

  const url = new URL(req.url);
  const cursor = url.searchParams.get("cursor") ?? "";
  const limit = Math.min(Number(url.searchParams.get("limit") ?? 50), 200);
  const q = url.searchParams.get("q")?.trim() ?? "";
  const ordem = url.searchParams.get("ordem") === "asc" ? "asc" : "desc";
  const cliente = url.searchParams.get("cliente") ?? "";
  const agenteParam = url.searchParams.get("agente") ?? "";
  const agenteId = agenteParam === "me" ? auth.sessao?.notionUserId ?? "" : agenteParam;

  const escopoParam = url.searchParams.get("escopo") ?? "";
  const escopo =
    escopoParam === "ativos" || escopoParam === "historico" || escopoParam === "arquivados"
      ? escopoParam
      : undefined;
  const incluirContadores = url.searchParams.get("incluirContadores") === "1";

  const formatarSaida = (dados: any) => {
    if (resource !== "pedidos") return dados;
    const sanitizado = sanitizarCustosResposta(auth, dados);
    if (dados?.contadoresEscopo && !sanitizado?.contadoresEscopo) {
      return { ...sanitizado, contadoresEscopo: dados.contadoresEscopo };
    }
    return sanitizado;
  };

  const chaveCache = `${resource}:${agenteId}:${cliente}:${q}:${cursor}:${limit}:${ordem}:${escopo ?? "todos"}:${incluirContadores ? "1" : "0"}`;
  const hit = serverCache.get(chaveCache);
  if (hit) {
    return NextResponse.json(formatarSaida(hit));
  }

  try {
    const payloadRetorno = await listarRecurso({
      resource,
      cursor,
      limit,
      q,
      ordem,
      cliente: cliente || undefined,
      agente: agenteId || undefined,
      escopo,
      incluirContadores,
    });

    serverCache.set(chaveCache, payloadRetorno, 15);
    return NextResponse.json(formatarSaida(payloadRetorno));
  } catch (e: any) {
    return NextResponse.json(
      { erro: "Falha ao consultar a base de dados"},
      { status: 500 }
    );
  }
}

export async function POST(req: Request, { params }: Ctx) {
  const auth = await authenticate(req);
  if (!auth) return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });

  const { resource } = await params;
  if (!isCrmResource(resource)) {
    return NextResponse.json({ erro: "Recurso inexistente" }, { status: 404 });
  }
  if ((resource === "clientes" || resource === "tarefas") && !podeAcederModulo(auth, resource)) {
    return NextResponse.json({ erro: `Sem permissão de acesso ao módulo "${resource}".` }, { status: 403 });
  }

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
    if (resource === "pedidos" && auth.sessao?.notionUserId && !body["Responsável"] && !body["Agente"]) {
      body["Responsável"] = [auth.sessao.notionUserId];
    }

    if (resource === "tarefas" && auth.role !== "supervisor" && !body["Agente"] && !body["Responsável"]) {
      if (auth.sessao?.notionUserId) body["Agente"] = [auth.sessao.notionUserId];
    }

    if (resource === "clientes") {
      const { item, criado } = await criarClienteComMeta(body, {
        permitirCriarEmpresa: temPermissao(auth, "gerirEmpresasB2B"),
      });
      serverCache.invalidarRecurso("clientes");
      serverCache.invalidarRecurso("pedidos");
      serverCache.invalidarRecurso("empresas");
      return NextResponse.json(item, { status: criado ? 201 : 200 });
    }

    if (resource === "pedidos") body = removerCamposCustoEntrada(auth, body);
    const criado = await criarRegisto(resource, body);
    serverCache.invalidarRecurso(resource);

    return NextResponse.json(resource === "pedidos" ? sanitizarCustosResposta(auth, criado) : criado, { status: 201 });
  } catch (e: any) {
    if (e instanceof EmpresaErro) {
      return NextResponse.json(
        {
          erro: "Pedido inválido.",
          ...(e.empresaExistente ? { empresaExistente: e.empresaExistente } : {}),
        },
        { status: e.statusCode }
      );
    }
    return NextResponse.json(
      { erro: "Falha ao criar registo"},
      { status: 400 }
    );
  }
}
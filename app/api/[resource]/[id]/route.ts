/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { authenticate, podeAcederModulo, temPermissao, removerCamposCustoEntrada, sanitizarCustosResposta } from "@/lib/auth";
import { serverCache } from "@/lib/cache";
import {
  isCrmResource,
  obterRegisto,
  atualizarRegisto,
  arquivarOuEliminarRegisto,
} from "@/lib/crm-db";
import { EmpresaErro } from "@/lib/empresas-db";

type Ctx = { params: Promise<{ resource: string; id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const auth = await authenticate(req);
  if (!auth) {
    return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });
  }

  const { resource, id } = await params;
  if (!isCrmResource(resource)) {
    return NextResponse.json({ erro: "Recurso inexistente" }, { status: 404 });
  }
  if ((resource === "clientes" || resource === "tarefas") && !podeAcederModulo(auth, resource)) {
    return NextResponse.json({ erro: `Sem permissão de acesso ao módulo "${resource}".` }, { status: 403 });
  }

  try {
    const item = await obterRegisto(resource, id);
    if (!item) return NextResponse.json({ erro: "Registo não encontrado" }, { status: 404 });
    return NextResponse.json(resource === "pedidos" ? sanitizarCustosResposta(auth, item) : item);
  } catch (e: any) {
    return NextResponse.json(
      { erro: "Registo não encontrado"},
      { status: 404 }
    );
  }
}

export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await authenticate(req);
  if (!auth) return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });

  const { resource, id } = await params;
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
    return NextResponse.json({ erro: "JSON inválido" }, { status: 400 });
  }

  try {
    if (resource === "pedidos" && body?.["Status do Pedido"] === "Arquivado" && !temPermissao(auth, "arquivarPedidos")) {
      return NextResponse.json({ erro: "Sem permissão para arquivar pedidos." }, { status: 403 });
    }
    if (resource === "tarefas" && ("Agente" in body || "Responsável" in body) && auth.role !== "supervisor") {
      return NextResponse.json({ erro: "Só supervisores podem atribuir tarefas" }, { status: 403 });
    }

    const existe = await obterRegisto(resource, id);
    if (!existe) return NextResponse.json({ erro: "Registo não encontrado" }, { status: 404 });

    let payloadFinal = body;
    if (auth.role === "contabilista" || auth.role === "assistente_contabilidade") {
      if (resource !== "pedidos") {
        return NextResponse.json({ erro: "Perfil de Contabilidade só pode atualizar pagamentos em pedidos." }, { status: 403 });
      }
      const permitido: any = {};
      if ("Status de Pagamento" in body) permitido["Status de Pagamento"] = body["Status de Pagamento"];
      if ("Valor Pago (AOA)" in body) permitido["Valor Pago (AOA)"] = body["Valor Pago (AOA)"];
      if (auth.role === "contabilista") {
        if ("Custo Fornecedor (AOA)" in body) permitido["Custo Fornecedor (AOA)"] = body["Custo Fornecedor (AOA)"];
        if ("Custo do Fornecedor (AOA)" in body) permitido["Custo do Fornecedor (AOA)"] = body["Custo do Fornecedor (AOA)"];
        if ("Preço de Venda (AOA)" in body) permitido["Preço de Venda (AOA)"] = body["Preço de Venda (AOA)"];
      }
      payloadFinal = permitido;
    }

    if (resource === "pedidos") payloadFinal = removerCamposCustoEntrada(auth, payloadFinal);
    const atualizado =
      resource === "clientes"
        ? await atualizarRegisto(resource, id, payloadFinal, {
            permitirCriarEmpresa: temPermissao(auth, "gerirEmpresasB2B"),
          })
        : await atualizarRegisto(resource, id, payloadFinal);
    serverCache.invalidarRecurso(resource);
    if (resource === "clientes") {
      serverCache.invalidarRecurso("pedidos");
      serverCache.invalidarRecurso("empresas");
    }

    return NextResponse.json(resource === "pedidos" ? sanitizarCustosResposta(auth, atualizado) : atualizado);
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
      { erro: "Falha ao atualizar registo"},
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request, { params }: Ctx) {
  const auth = await authenticate(req);
  if (!auth) return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });
  if (!temPermissao(auth, "eliminarRegistros")) {
    return NextResponse.json({ erro: "Sem permissão para eliminar registos." }, { status: 403 });
  }

  const { resource, id } = await params;
  if (!isCrmResource(resource)) {
    return NextResponse.json({ erro: "Recurso inexistente" }, { status: 404 });
  }
  if ((resource === "clientes" || resource === "tarefas") && !podeAcederModulo(auth, resource)) {
    return NextResponse.json({ erro: `Sem permissão de acesso ao módulo "${resource}".` }, { status: 403 });
  }

  try {
    const existe = await obterRegisto(resource, id);
    if (!existe) return NextResponse.json({ erro: "Registo não encontrado" }, { status: 404 });

    await arquivarOuEliminarRegisto(resource, id);
    serverCache.invalidarRecurso(resource);
    if (resource === "clientes") {
      serverCache.invalidarRecurso("empresas");
      serverCache.invalidarRecurso("pedidos");
    }

    return NextResponse.json({ ok: true, arquivado: id });
  } catch (e: any) {
    return NextResponse.json(
      { erro: "Falha ao arquivar registo"},
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from "next/server";
import { lerSessao } from "@/lib/session";
import { listarRecurso } from "@/lib/crm-db";
import {
  DEFINICOES_FERRAMENTAS_MCP_CONFORMIDADE,
  executarFerramentaMcpConformidade,
} from "@/lib/mcp-conformidade";
import type { ClienteCRM } from "@/lib/clientes-helpers";

export async function GET(_req: NextRequest) {
  const sessao = await lerSessao();
  if (!sessao) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  return NextResponse.json({
    dominio: "conformidade_b2b",
    tools: DEFINICOES_FERRAMENTAS_MCP_CONFORMIDADE,
  });
}

export async function POST(req: NextRequest) {
  const sessao = await lerSessao();
  if (!sessao) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const toolName = String(body?.tool || body?.name || "").trim();
    const args =
      body?.arguments && typeof body.arguments === "object"
        ? (body.arguments as Record<string, unknown>)
        : body?.args && typeof body.args === "object"
          ? (body.args as Record<string, unknown>)
          : {};

    if (!toolName) {
      return NextResponse.json(
        { error: "Campo 'tool' é obrigatório." },
        { status: 400 }
      );
    }

    const listagem = await listarRecurso({
      resource: "clientes",
      limit: 1000,
    });
    const clientes = (Array.isArray(listagem?.items) ? listagem.items : []) as unknown as ClienteCRM[];

    const resultado = executarFerramentaMcpConformidade(toolName, args, clientes);
    return NextResponse.json({
      tool: toolName,
      ok: true,
      result: resultado,
    });
  } catch (err: any) {
    const mensagem = err?.message || "Erro ao executar ferramenta MCP.";
    const status = mensagem.includes("desconhecida") ? 400 : 500;
    return NextResponse.json({ error: mensagem }, { status });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { lerSessao } from "@/lib/session";
import { listarRecurso } from "@/lib/crm-db";
import { responderPerguntaConformidade } from "@/lib/mcp-assistente-conformidade";
import { carregarContexto360Crm } from "@/lib/crm-contexto-360";
import type { ClienteCRM } from "@/lib/clientes-helpers";

export async function POST(req: NextRequest) {
  const sessao = await lerSessao();
  if (!sessao) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const pergunta = typeof body?.pergunta === "string" ? body.pergunta : undefined;
    const empresa = typeof body?.empresa === "string" ? body.empresa : undefined;
    const historicoRaw = Array.isArray(body?.historico) ? body.historico : Array.isArray(body?.mensagens) ? body.mensagens : [];
    const historicoSanitizado = historicoRaw
      .slice(-6)
      .map((item: any) => ({
        role: item?.role === "assistant" ? ("assistant" as const) : ("user" as const),
        content: String(item?.content ?? item?.texto ?? "").trim().slice(0, 400),
      }))
      .filter((m: { content: string }) => m.content.length > 0);

    const perfilSessao = String((sessao as any)?.perfil || "").toLowerCase().trim();
    const nomeSessao = String((sessao as any)?.nome || (sessao as any)?.name || "").trim();
    const podeVerFinanceiro = ["supervisor", "admin", "administrador", "direcao", "direção", "financeiro"].includes(perfilSessao);

    const [listagemClientes, listagemPedidos, contexto360] = await Promise.all([
      listarRecurso({ resource: "clientes", limit: 1000 }),
      listarRecurso({ resource: "pedidos", limit: 1000 }).catch(() => ({ items: [] })),
      carregarContexto360Crm({ pergunta, empresa, historico: historicoSanitizado, incluirFinanceiro: podeVerFinanceiro, agenteNome: nomeSessao || undefined, agentePerfil: perfilSessao || undefined }).catch((err) => {
        console.warn("[assistente-route] Falha ao carregar contexto360:", err?.message || err);
        return undefined;
      }),
    ]);

    const clientes = (Array.isArray(listagemClientes?.items)
      ? listagemClientes.items
      : []) as unknown as ClienteCRM[];
    const pedidos = (Array.isArray(listagemPedidos?.items)
      ? listagemPedidos.items
      : []) as Record<string, unknown>[];

    const resultado = await responderPerguntaConformidade(clientes, {
      pergunta,
      empresa,
      estado: body?.estado,
      tipoDoc: body?.tipoDoc,
      diasLimite: typeof body?.diasLimite === "number" ? body.diasLimite : undefined,
      limiteItens: typeof body?.limiteItens === "number" ? body.limiteItens : undefined,
      pedidos,
      contexto360,
      historico: historicoSanitizado,
    });

    return NextResponse.json({
      ok: true,
      ...resultado,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Erro ao consultar o assistente do CRM." },
      { status: 500 }
    );
  }
}

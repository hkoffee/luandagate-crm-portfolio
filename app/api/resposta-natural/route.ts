import { NextRequest, NextResponse } from "next/server";
import { lerSessao } from "@/lib/session";
import { formatarRespostaNatural } from "@/lib/resposta-natural";

export async function POST(req: NextRequest) {
  const sessao = await lerSessao();
  if (!sessao) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const textoBase = typeof body?.textoBase === "string" ? body.textoBase : "";
    const contextoFactos =
      typeof body?.contextoFactos === "string" ? body.contextoFactos : textoBase;
    const tom =
      body?.tom === "rh" || body?.tom === "executivo" || body?.tom === "conversa"
        ? body.tom
        : "conversa";

    if (!textoBase.trim()) {
      return NextResponse.json(
        { error: "O campo 'textoBase' é obrigatório." },
        { status: 400 }
      );
    }

    const resultado = await formatarRespostaNatural({
      textoBase,
      contextoFactos,
      tom,
    });

    return NextResponse.json({
      ok: true,
      ...resultado,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Erro ao formatar resposta natural." },
      { status: 500 }
    );
  }
}

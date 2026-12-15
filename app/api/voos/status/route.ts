import { NextRequest, NextResponse } from "next/server";
import { authenticate } from "@/lib/auth";
import { consultarEstadoVoo, flightTrackerConfigurado } from "@/lib/flightTrackerService";

export async function GET(req: NextRequest) {
  if (!(await authenticate(req))) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }

  try {
    const voo = (req.nextUrl.searchParams.get("voo") || "").trim();
    const data = (req.nextUrl.searchParams.get("data") || "").trim().slice(0, 10);
    const hora = (req.nextUrl.searchParams.get("hora") || "").trim();

    if (!voo || !data) {
      return NextResponse.json(
        { erro: "Indica o número do voo e a data." },
        { status: 400 }
      );
    }

    if (!flightTrackerConfigurado()) {
      return NextResponse.json({
        ativo: false,
        encontrado: false,
        voo,
        data,
        status: "UNKNOWN",
        resumo: "Chave RAPIDAPI_KEY não configurada no servidor.",
      });
    }

    const resultado = await consultarEstadoVoo({
      voo,
      dataIso: data,
      horaPrevista: hora || null,
    });

    return NextResponse.json(resultado);
  } catch (err) {
    console.error("[GET /api/voos/status]:", err);
    return NextResponse.json(
      { erro: "Falha ao consultar estado do voo." },
      { status: 500 }
    );
  }
}

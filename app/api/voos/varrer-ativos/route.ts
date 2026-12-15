import { NextRequest, NextResponse } from "next/server";
import { authenticate } from "@/lib/auth";
import { consultarEstadoVoo, flightTrackerConfigurado, type ResultadoEstadoVoo } from "@/lib/flightTrackerService";

interface TrechoEntrada {
  pedidoId: string;
  ref: string;
  pax: string;
  rota: string;
  trecho: "Ida" | "Regresso";
  voo: string;
  dataIso: string;
  horaPrevista?: string | null;
}

export async function POST(req: NextRequest) {
  if (!(await authenticate(req))) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const trechos: TrechoEntrada[] = Array.isArray(body?.trechos) ? body.trechos : [];

    if (!flightTrackerConfigurado()) {
      return NextResponse.json({
        ativo: false,
        resultados: [],
        resumo: {
          totalVerificados: 0,
          alteracoesDetectadas: 0,
          atrasosDetectados: 0,
          cancelamentosDetectados: 0,
        },
      });
    }

    const cachePorVooData = new Map<string, ResultadoEstadoVoo>();
    const unicos: { chave: string; voo: string; dataIso: string; horaPrevista?: string | null }[] = [];

    for (const t of trechos.slice(0, 40)) {
      const vooLimpo = String(t.voo || "").trim().toUpperCase();
      const dataLimpa = String(t.dataIso || "").trim().slice(0, 10);
      if (!vooLimpo || !dataLimpa) continue;
      const chave = `${vooLimpo}|${dataLimpa}`;
      if (!cachePorVooData.has(chave) && !unicos.some((u) => u.chave === chave)) {
        unicos.push({ chave, voo: vooLimpo, dataIso: dataLimpa, horaPrevista: t.horaPrevista });
      }
    }

    for (let i = 0; i < unicos.length; i += 4) {
      const lote = unicos.slice(i, i + 4);
      const respostas = await Promise.all(
        lote.map((item) =>
          consultarEstadoVoo({
            voo: item.voo,
            dataIso: item.dataIso,
            horaPrevista: item.horaPrevista || null,
          })
        )
      );
      lote.forEach((item, idx) => {
        cachePorVooData.set(item.chave, respostas[idx]);
      });
    }

    let alteracoesDetectadas = 0;
    let atrasosDetectados = 0;
    let cancelamentosDetectados = 0;

    const resultados = trechos.slice(0, 40).map((t) => {
      const vooLimpo = String(t.voo || "").trim().toUpperCase();
      const dataLimpa = String(t.dataIso || "").trim().slice(0, 10);
      const chave = `${vooLimpo}|${dataLimpa}`;
      const info = cachePorVooData.get(chave);

      const horaCrm = (t.horaPrevista || "").trim();
      const horaNova = info?.horaEstimada || "";
      const houveMudancaHora = Boolean(
        info?.encontrado &&
        horaNova &&
        horaCrm &&
        horaNova !== horaCrm
      );

      const statusFinal =
        info?.status === "CANCELLED"
          ? "CANCELLED"
          : info?.status === "DELAYED"
          ? "DELAYED"
          : houveMudancaHora || info?.status === "SCHEDULE_CHANGE"
          ? "SCHEDULE_CHANGE"
          : info?.encontrado
          ? "ON_TIME"
          : "UNKNOWN";

      if (statusFinal === "SCHEDULE_CHANGE") alteracoesDetectadas++;
      if (statusFinal === "DELAYED") atrasosDetectados++;
      if (statusFinal === "CANCELLED") cancelamentosDetectados++;

      return {
        ...t,
        voo: vooLimpo,
        dataIso: dataLimpa,
        horaCrm,
        horaCompanhia: horaNova || horaCrm || "—",
        status: statusFinal,
        encontrado: Boolean(info?.encontrado),
        provedor: info?.provedor || null,
        resumo: info?.resumo || "Sem dados publicados para esta data.",
        temAlerta: statusFinal === "SCHEDULE_CHANGE" || statusFinal === "DELAYED" || statusFinal === "CANCELLED",
      };
    });

    return NextResponse.json({
      ativo: true,
      resultados,
      resumo: {
        totalVerificados: resultados.length,
        alteracoesDetectadas,
        atrasosDetectados,
        cancelamentosDetectados,
      },
    });
  } catch (e: unknown) {
    return NextResponse.json(
      { erro: e instanceof Error ? e.message : "Erro ao varrer voos." },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { autorizar } from "@/lib/auth";

export async function GET(req: Request) {
  const check = await autorizar(req, {
    apenasSupervisor: true,
    mensagemErro: "Apenas supervisores podem consultar a auditoria de segurança.",
  });
  if (!check.ok) return check.resposta;

  const registos = await prisma.automacaoLog.findMany({
    where: { chave: { startsWith: "SEC:" } },
    orderBy: { executadoEm: "desc" },
    take: 150,
  });

  const logs = registos.map((r) => {
    const partes = r.chave.split(":");
    const evento = partes[1] || "EVENTO_SEGURANCA";
    return {
      id: r.chave,
      evento,
      detalhes: r.detalhes || "",
      executadoEm: r.executadoEm.toISOString(),
    };
  });

  return NextResponse.json({ logs });
}

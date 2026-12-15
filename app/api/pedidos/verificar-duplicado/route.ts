/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { authenticate } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  if (!(await authenticate(req))) {
    return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const bilheteCru = searchParams.get("bilhete") || "";
    const pnrCru = searchParams.get("pnr") || "";

    const bilheteLimpo = bilheteCru.replace(/[^\d]/g, "").trim();
    const pnrLimpo = pnrCru.toUpperCase().trim();

    if (!bilheteLimpo && !pnrLimpo) {
      return NextResponse.json({ existe: false });
    }

    const condicoes: any[] = [];

    if (bilheteLimpo) {
      condicoes.push({
        numeroBilhete: { contains: bilheteLimpo, mode: "insensitive" },
      });
    }

    if (pnrLimpo && pnrLimpo.length >= 4) {
      condicoes.push(
        { pnr: { equals: pnrLimpo, mode: "insensitive" } },
        { codigoInterno: { equals: pnrLimpo, mode: "insensitive" } }
      );
    }

    if (condicoes.length === 0) {
      return NextResponse.json({ existe: false });
    }

    const pedidoExistente = await prisma.pedido.findFirst({
      where: {
        statusPedido: { not: "Arquivado" },
        OR: condicoes,
      },
      include: { cliente: true },
      orderBy: { criadoEm: "desc" },
    });

    if (pedidoExistente) {
      return NextResponse.json({
        existe: true,
        pedido: {
          id: pedidoExistente.id,
          ref: pedidoExistente.codigoInterno || pedidoExistente.id,
          pnr: pedidoExistente.pnr || "S/Ref",
          pax: pedidoExistente.cliente?.nome || pedidoExistente.titulo || "Passageiro",
          bilhete: pedidoExistente.numeroBilhete || "—",
          rota: pedidoExistente.rota || "—",
          statusPagamento: pedidoExistente.statusPagamento || "Não Pago",
          dataEmissao: pedidoExistente.dataEmissao
            ? pedidoExistente.dataEmissao.toISOString().slice(0, 10)
            : "—",
        },
      });
    }

    return NextResponse.json({ existe: false });
  } catch (err: any) {
    console.error("[Erro Anti-Duplicação]:", err.message);
    return NextResponse.json({ existe: false });
  }
}
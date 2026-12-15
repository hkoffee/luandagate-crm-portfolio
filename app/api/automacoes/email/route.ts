/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { authenticate } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { gerarUrlAssinadaStorage } from "@/lib/storage";
import { despacharParaWebhookEmail } from "@/lib/emailService";

export async function POST(req: NextRequest) {
  if (!(await authenticate(req))) {
    return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { pedido } = body;

    if (!pedido) {
      return NextResponse.json({ erro: "Dados do pedido não fornecidos." }, { status: 400 });
    }

    const pedidoDb = pedido.id
      ? await prisma.pedido.findUnique({
          where: { id: String(pedido.id) },
          include: {
            cliente: true,
            anexos: { orderBy: { criadoEm: "asc" } },
          },
        })
      : null;

    const emailDestino =
      body.email ||
      pedido.Email ||
      pedido.email ||
      pedidoDb?.cliente?.email ||
      "";

    if (!emailDestino) {
      return NextResponse.json(
        { erro: "O passageiro não tem endereço de e-mail associado." },
        { status: 400 }
      );
    }

    let pdfUrl = body.pdfUrl || pedido.pdfUrl || null;
    let nomeFicheiro = body.nomeFicheiro || pedido.nomeFicheiro;

    if (!pdfUrl && pedidoDb?.anexos?.length) {
      const anexoBilhete =
        pedidoDb.anexos.find((a) => a.tipo.toLowerCase().includes("bilhete")) ||
        pedidoDb.anexos[pedidoDb.anexos.length - 1];

      if (anexoBilhete) {
        pdfUrl = anexoBilhete.caminhoUrl;
        nomeFicheiro = nomeFicheiro || anexoBilhete.nomeFicheiro;
      }
    }

    const pnrReal =
      pedido["PNR/Ref"] ||
      pedido.PNR ||
      pedido.pnr ||
      pedidoDb?.pnr ||
      pedido.Referência ||
      pedidoDb?.codigoInterno ||
      "S/Ref";

    const dataIdaFallback = pedidoDb?.dataIda ? pedidoDb.dataIda.toISOString().slice(0, 10) : "";
    const dataVoltaFallback = pedidoDb?.dataRegresso ? pedidoDb.dataRegresso.toISOString().slice(0, 10) : "";

    const pdfUrlAssinada = pdfUrl ? await gerarUrlAssinadaStorage(pdfUrl, 300) : null;

    const resultado = await despacharParaWebhookEmail({
      id: pedido.id || pedidoDb?.id || "manual",
      codigoInterno: pedido.Referência || pedidoDb?.codigoInterno || "",
      pnr: pnrReal,
      pax:
        pedido.Requerente ||
        pedido["Titulo do Pedido"] ||
        pedidoDb?.cliente?.nome ||
        pedidoDb?.titulo ||
        "Passageiro",
      email: emailDestino,
      telefone:
        pedido.Telefone ||
        pedido.Contacto ||
        pedidoDb?.cliente?.telefone ||
        "",
      rota: pedido.Rota || pedidoDb?.rota || "—",
      companhia: pedido["Companhia Aérea"] || pedidoDb?.companhiaAerea || "",
      bilhete: pedido["Número do Bilhete"] || pedidoDb?.numeroBilhete || "",
      franquia: pedido.Bagagem || pedidoDb?.bagagem || "",
      dataIda: pedido["Data de Ida"]?.inicio || pedido["Data de Ida"] || dataIdaFallback,
      dataVolta: pedido["Data de Regresso"]?.inicio || pedido["Data de Regresso"] || dataVoltaFallback,
      pdfUrl: pdfUrlAssinada,
      nomeFicheiro,
    });

    return NextResponse.json({ ok: true, resultado, pdfEnviado: !!pdfUrl });
  } catch (err: any) {
    console.error("[API Email Make Error]:", err.message);
    return NextResponse.json({ erro: "Falha no disparo para o Make." }, { status: 500 });
  }
}

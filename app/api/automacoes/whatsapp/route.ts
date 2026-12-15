/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { authenticate } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { gerarUrlAssinadaStorage } from "@/lib/storage";
import { despacharParaWebhookWhatsApp, TipoEventoWhatsApp } from "@/lib/whatsappService";

export async function POST(req: NextRequest) {
  if (!(await authenticate(req))) {
    return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { tipo = "EMISSAO_BILHETE", pedido } = body;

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

    const tel =
      body.telefone ||
      pedido.Telefone ||
      pedido.Contacto ||
      pedidoDb?.cliente?.telefone ||
      "";

    if (!tel) {
      return NextResponse.json({ erro: "O passageiro não tem telefone associado." }, { status: 400 });
    }

    const pnrReal =
      pedido["PNR/Ref"] ||
      pedido.PNR ||
      pedido.pnr ||
      pedidoDb?.pnr ||
      pedido.Referência ||
      pedidoDb?.codigoInterno ||
      "S/Ref";

    const textoCustom = body.mensagemPersonalizada || body.mensagem || pedido.mensagemPersonalizada || "";

    let pdfUrl = body.pdfUrl !== undefined ? body.pdfUrl : (pedido.pdfUrl ?? null);
    let nomeFicheiro = body.nomeFicheiro || pedido.nomeFicheiro;

    const deveProcurarPdf =
      pdfUrl === null &&
      body.pdfUrl !== null &&
      pedido.pdfUrl !== null &&
      tipo === "EMISSAO_BILHETE";

    if (deveProcurarPdf && pedidoDb?.anexos?.length) {
      const anexoBilhete =
        pedidoDb.anexos.find((a) => a.tipo.toLowerCase().includes("bilhete")) ||
        pedidoDb.anexos[0];

      if (anexoBilhete) {
        pdfUrl = anexoBilhete.caminhoUrl;
        nomeFicheiro =
          nomeFicheiro ||
          (/^\d{10,}-/.test(anexoBilhete.nomeFicheiro)
            ? `Bilhete_${pnrReal}.pdf`
            : anexoBilhete.nomeFicheiro);
      }
    }

    if (pdfUrl && typeof pdfUrl === "string") {
      try {
        pdfUrl = await gerarUrlAssinadaStorage(pdfUrl, 300);
      } catch (e: any) {
        console.warn("[API WhatsApp] Aviso ao assinar URL do ficheiro:", e?.message || e);
      }
    }

    const dataIdaFallback = pedidoDb?.dataIda ? pedidoDb.dataIda.toISOString().slice(0, 10) : "";
    const dataVoltaFallback = pedidoDb?.dataRegresso ? pedidoDb.dataRegresso.toISOString().slice(0, 10) : "";

    const resultado = await despacharParaWebhookWhatsApp(tipo as TipoEventoWhatsApp, {
      id: pedido.id || pedidoDb?.id || "manual",
      ref: pnrReal,
      pax:
        pedido.Requerente ||
        pedido["Titulo do Pedido"] ||
        pedidoDb?.cliente?.nome ||
        pedidoDb?.titulo ||
        "Passageiro",
      telefone: tel,
      email: pedido.Email || pedidoDb?.cliente?.email || "",
      rota: pedido.Rota || pedidoDb?.rota || "—",
      companhia: pedido["Companhia Aérea"] || pedidoDb?.companhiaAerea || "",
      bilhete: pedido["Número do Bilhete"] || pedidoDb?.numeroBilhete || "",
      franquia: pedido.Bagagem || pedidoDb?.bagagem || "",
      dataIda: pedido["Data de Ida"]?.inicio || pedido["Data de Ida"] || dataIdaFallback,
      dataVolta: pedido["Data de Regresso"]?.inicio || pedido["Data de Regresso"] || dataVoltaFallback,
      pdfUrl,
      nomeFicheiro,
      mensagemPersonalizada: textoCustom,
      mensagem: textoCustom,
    });

    const enviadoEm = new Date();
    const idPedidoReal = pedidoDb?.id || (pedido.id ? String(pedido.id) : null);
    if (idPedidoReal) {
      await prisma.pedido
        .update({
          where: { id: idPedidoReal },
          data: {
            whatsappEnviadoEm: enviadoEm,
            whatsappDestino: resultado.telefone,
          },
        })
        .catch((e) => console.warn("[API WhatsApp] Aviso ao persistir estado:", e.message));
    }

    return NextResponse.json({
      ok: true,
      resultado,
      pdfEnviado: !!pdfUrl,
      whatsappEnviadoEm: enviadoEm.toISOString(),
    });
  } catch (err: any) {
    console.error("[API WhatsApp Error]:", err.message);
    return NextResponse.json({ erro: "Falha no envio." }, { status: 500 });
  }
}
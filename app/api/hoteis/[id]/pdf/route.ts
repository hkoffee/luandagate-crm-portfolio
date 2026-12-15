/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { autorizar } from "@/lib/auth";
import { prisma, comRetryDb } from "@/lib/prisma";
import { uploadFicheiroStorage, gerarUrlAssinadaStorage } from "@/lib/storage";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  const check = await autorizar(req, { modulo: "hoteis" });
  if (!check.ok) return check.resposta;
  const { id } = await params;
  const url = new URL(req.url);
  const modo = url.searchParams.get("modo");

  const hotel = await comRetryDb(() => prisma.reservaHotel.findUnique({ where: { id } }));
  if (!hotel || !hotel.voucherUrl) {
    return NextResponse.json({ erro: "Voucher PDF não encontrado" }, { status: 404 });
  }

  const nome = hotel.voucherNome || `Voucher_${hotel.localizador || hotel.codigoInterno}.pdf`;

  try {
    if (hotel.voucherUrl.startsWith("data:")) {
      const base64 = hotel.voucherUrl.split(",")[1] || "";
      const bin = Buffer.from(base64, "base64");
      return new NextResponse(bin, {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `${modo === "baixar" ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(nome)}`,
          "Cache-Control": "no-store",
        },
      });
    }

    const destino = await gerarUrlAssinadaStorage(hotel.voucherUrl, 60);
    if (!modo) {
      const r = NextResponse.redirect(destino, 302);
      r.headers.set("Cache-Control", "no-store");
      return r;
    }

    const origem = await fetch(destino);
    if (!origem.ok || !origem.body) {
      return NextResponse.json({ erro: "Não foi possível obter o PDF" }, { status: 502 });
    }

    return new NextResponse(origem.body, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${modo === "baixar" ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(nome)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return NextResponse.json({ erro: "Falha ao abrir voucher PDF"}, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: Ctx) {
  const check = await autorizar(req, { modulo: "hoteis" });
  if (!check.ok) return check.resposta;
  const { id } = await params;

  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ erro: "Ficheiro PDF inválido" }, { status: 400 });
    }

    let caminhoFinal = "";
    try {
      const { caminhoPrivado } = await uploadFicheiroStorage(file, file.name, "hoteis", "application/pdf");
      caminhoFinal = caminhoPrivado;
    } catch {
      if (file.size > 4.5 * 1024 * 1024) {
        return NextResponse.json({ erro: "PDF acima de 4.5MB sem Supabase Storage configurado." }, { status: 413 });
      }
      const buf = Buffer.from(await file.arrayBuffer());
      caminhoFinal = `data:application/pdf;base64,${buf.toString("base64")}`;
    }

    const atualizado = await comRetryDb(() =>
      prisma.reservaHotel.update({
        where: { id },
        data: {
          voucherUrl: caminhoFinal,
          voucherNome: file.name,
        },
      })
    );

    return NextResponse.json({ ok: true, item: atualizado }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ erro: "Falha ao guardar voucher PDF"}, { status: 500 });
  }
}

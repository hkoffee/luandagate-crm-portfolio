/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { autorizar } from "@/lib/auth";
import { prisma, comRetryDb } from "@/lib/prisma";
import { uploadFicheiroStorage, gerarUrlAssinadaStorage } from "@/lib/storage";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  const check = await autorizar(req, { modulo: "seguros" });
  if (!check.ok) return check.resposta;
  const { id } = await params;
  const url = new URL(req.url);
  const modo = url.searchParams.get("modo");

  const seg = await comRetryDb(() => prisma.seguroViagem.findUnique({ where: { id } }));
  if (!seg || !seg.pdfUrl) {
    return NextResponse.json({ erro: "PDF da apólice não encontrado" }, { status: 404 });
  }

  const nome = seg.pdfNome || `Apolice_${seg.numeroApolice || seg.codigoInterno}.pdf`;

  try {
    // Caso guardado como data:application/pdf;base64,... no PostgreSQL
    if (seg.pdfUrl.startsWith("data:")) {
      const base64 = seg.pdfUrl.split(",")[1] || "";
      const bin = Buffer.from(base64, "base64");
      return new NextResponse(bin, {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `${modo === "baixar" ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(nome)}`,
          "Cache-Control": "no-store",
        },
      });
    }

    const destino = await gerarUrlAssinadaStorage(seg.pdfUrl, 60);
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
    return NextResponse.json({ erro: "Falha ao abrir PDF"}, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: Ctx) {
  const check = await autorizar(req, { modulo: "seguros" });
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
      const { caminhoPrivado } = await uploadFicheiroStorage(file, file.name, "seguros", "application/pdf");
      caminhoFinal = caminhoPrivado;
    } catch {
      // Fallback garantido no PostgreSQL se o bucket/service_role não estiver ativo (até 4MB)
      if (file.size > 4.5 * 1024 * 1024) {
        return NextResponse.json({ erro: "PDF acima de 4.5MB sem Supabase Storage configurado." }, { status: 413 });
      }
      const buf = Buffer.from(await file.arrayBuffer());
      caminhoFinal = `data:application/pdf;base64,${buf.toString("base64")}`;
    }

    const atualizado = await comRetryDb(() =>
      prisma.seguroViagem.update({
        where: { id },
        data: {
          pdfUrl: caminhoFinal,
          pdfNome: file.name,
        },
      })
    );

    return NextResponse.json({ ok: true, item: atualizado }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ erro: "Falha ao guardar PDF da apólice"}, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { authenticate } from "@/lib/auth";
import { uploadFicheiroStorage } from "@/lib/storage";

export async function POST(req: Request) {
  const auth = await authenticate(req);
  if (auth?.role !== "supervisor") {
    return NextResponse.json({ erro: "Acesso negado" }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || typeof (file as Blob).arrayBuffer !== "function") {
      return NextResponse.json({ erro: "Nenhuma imagem válida enviada." }, { status: 400 });
    }

    const blob = file as Blob;
    const contentType = blob.type || "image/jpeg";
    if (!contentType.startsWith("image/")) {
      return NextResponse.json({ erro: "Envie apenas ficheiros de imagem (JPG, PNG, WEBP)." }, { status: 400 });
    }

    if (blob.size > 4 * 1024 * 1024) {
      return NextResponse.json({ erro: "A imagem deve ter no máximo 4 MB." }, { status: 400 });
    }

    const nomeOriginal = (file as File).name || "avatar.jpg";

    try {
      const { urlPublica } = await uploadFicheiroStorage(blob, nomeOriginal, "avatares", contentType);
      return NextResponse.json({ ok: true, urlPublica });
    } catch {
      // Fallback seguro: guarda diretamente como Data URL otimizada caso as chaves Storage não estejam na Vercel
      const buffer = Buffer.from(await blob.arrayBuffer());
      const base64 = buffer.toString("base64");
      const urlPublica = `data:${contentType};base64,${base64}`;
      return NextResponse.json({ ok: true, urlPublica });
    }
  } catch (err) {
    return NextResponse.json(
      { erro: "Falha ao processar avatar."},
      { status: 500 }
    );
  }
}

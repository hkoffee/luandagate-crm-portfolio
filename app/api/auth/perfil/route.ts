import { NextResponse } from "next/server";
import { authenticate, invalidarCacheSessao } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { removerFicheiroStorage } from "@/lib/storage";

export async function POST(req: Request) {
  const auth = await authenticate(req);
  const email = String(auth?.sessao?.email || "").trim().toLowerCase();
  if (!auth || !email) {
    return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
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

    const atual = await prisma.utilizador.findUnique({ where: { email } });
    if (!atual || !atual.ativo) {
      return NextResponse.json({ erro: "Utilizador não encontrado." }, { status: 404 });
    }

    const buffer = Buffer.from(await blob.arrayBuffer());
    const urlPublica = `data:${contentType};base64,${buffer.toString("base64")}`;

    if (atual.avatarUrl && !atual.avatarUrl.startsWith("data:")) {
      try {
        await removerFicheiroStorage(atual.avatarUrl);
      } catch {}
    }

    await prisma.utilizador.update({
      where: { email },
      data: { avatarUrl: urlPublica },
    });

    invalidarCacheSessao(email);
    return NextResponse.json({ ok: true, avatarUrl: urlPublica });
  } catch (err) {
    return NextResponse.json(
      { erro: "Falha ao atualizar foto de perfil."},
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const auth = await authenticate(req);
  const email = String(auth?.sessao?.email || "").trim().toLowerCase();
  if (!auth || !email) {
    return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const atual = await prisma.utilizador.findUnique({ where: { email } });
    if (!atual || !atual.ativo) {
      return NextResponse.json({ erro: "Utilizador não encontrado." }, { status: 404 });
    }

    const dataUpdate: Record<string, unknown> = {};

    if (body.avatarUrl !== undefined) {
      const novoAvatar = String(body.avatarUrl || "").trim();
      if (atual.avatarUrl && !atual.avatarUrl.startsWith("data:") && atual.avatarUrl !== novoAvatar) {
        try {
          await removerFicheiroStorage(atual.avatarUrl);
        } catch {}
      }
      dataUpdate.avatarUrl = novoAvatar || null;
    }

    if (typeof body.corAvatar === "string" && body.corAvatar.trim()) {
      dataUpdate.corAvatar = body.corAvatar.trim();
    }

    if (typeof body.corBanner === "string" && body.corBanner.trim()) {
      let permsObj: Record<string, unknown> = {};
      try {
        permsObj = atual.permissoes ? JSON.parse(atual.permissoes) : {};
      } catch {}
      permsObj.corBanner = body.corBanner.trim();
      dataUpdate.permissoes = JSON.stringify(permsObj);
    }

    await prisma.utilizador.update({
      where: { email },
      data: dataUpdate,
    });

    invalidarCacheSessao(email);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { erro: "Falha ao guardar preferências de perfil."},
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { lerSessao } from "@/lib/session";
import { gerarUrlAssinadaStorage, extrairCaminhoStorage } from "@/lib/storage";
import {
  findUser,
  normalizarPerfil,
  cargoPadraoPorPerfil,
  departamentoPadraoPorPerfil,
  corPadraoPorPerfil,
} from "@/lib/users";

export async function GET() {
  const s = await lerSessao();
  if (!s) return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });

  const dbUser = await findUser(s.email);
  if (dbUser && (dbUser.ativo === false || dbUser.permissoes?.suspenso)) {
    return NextResponse.json({ autenticado: false, erro: "Conta suspensa" }, { status: 403 });
  }
  const perfilNorm = normalizarPerfil(dbUser?.perfil || s.perfil);
  let corBanner = "";
  try {
    const rawUser = await (await import("@/lib/prisma")).prisma.utilizador.findUnique({
      where: { email: s.email.trim().toLowerCase() },
      select: { permissoes: true },
    });
    if (rawUser?.permissoes) {
      const parsed = JSON.parse(rawUser.permissoes);
      if (typeof parsed?.corBanner === "string") corBanner = parsed.corBanner;
    }
  } catch {}

  return NextResponse.json({
    ...s,
    nome: dbUser?.nome || s.nome,
    perfil: perfilNorm,
    cargo: dbUser?.cargo || cargoPadraoPorPerfil(perfilNorm),
    departamento: dbUser?.departamento || departamentoPadraoPorPerfil(perfilNorm),
    telefone: dbUser?.telefone || "",
    corAvatar: dbUser?.corAvatar || corPadraoPorPerfil(perfilNorm),
    corBanner,
    avatarUrl: dbUser?.avatarUrl && extrairCaminhoStorage(dbUser.avatarUrl) ? await gerarUrlAssinadaStorage(dbUser.avatarUrl, 86400).catch(() => "") : (dbUser?.avatarUrl || ""),
    assinatura: dbUser?.assinatura || "",
    permissoes: dbUser?.permissoes,
  });
}

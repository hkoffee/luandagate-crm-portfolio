import { NextResponse } from "next/server";
import { authenticate, autorizar } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const CHAVE_POLITICAS = "politicas_crm";

const POLITICAS_PADRAO = {
  exigirDominioLuandagate: true,
  exigirSenhaForte: true,
  validacaoEstritaFormularios: true,
  diasAlertaVencimento: 7,
};

function sanitizarPoliticas(raw: unknown) {
  const p = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    exigirDominioLuandagate:
      typeof p.exigirDominioLuandagate === "boolean"
        ? p.exigirDominioLuandagate
        : POLITICAS_PADRAO.exigirDominioLuandagate,
    exigirSenhaForte:
      typeof p.exigirSenhaForte === "boolean"
        ? p.exigirSenhaForte
        : POLITICAS_PADRAO.exigirSenhaForte,
    validacaoEstritaFormularios:
      typeof p.validacaoEstritaFormularios === "boolean"
        ? p.validacaoEstritaFormularios
        : POLITICAS_PADRAO.validacaoEstritaFormularios,
    diasAlertaVencimento: Number.isFinite(Number(p.diasAlertaVencimento))
      ? Math.max(1, Math.min(60, Math.round(Number(p.diasAlertaVencimento))))
      : POLITICAS_PADRAO.diasAlertaVencimento,
  };
}

export async function GET(req: Request) {
  const auth = await authenticate(req);
  if (!auth) return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });

  try {
    const reg = await prisma.configuracaoSistema.findUnique({
      where: { chave: CHAVE_POLITICAS },
    });
    return NextResponse.json(sanitizarPoliticas(reg?.valor));
  } catch {
    return NextResponse.json(POLITICAS_PADRAO);
  }
}

export async function POST(req: Request) {
  const check = await autorizar(req, {
    apenasSupervisor: true,
    mensagemErro: "Apenas supervisores podem alterar políticas.",
  });
  if (!check.ok) return check.resposta;
  const s = check.auth.sessao ?? { email: "demo@exemplo.ao", nome: "API", perfil: check.auth.role };
  void s;

  try {
    const body = await req.json();
    const dados = sanitizarPoliticas(body);

    await prisma.configuracaoSistema.upsert({
      where: { chave: CHAVE_POLITICAS },
      create: {
        chave: CHAVE_POLITICAS,
        valor: dados,
        atualizadoPor: s.email,
      },
      update: {
        valor: dados,
        atualizadoPor: s.email,
      },
    });

    return NextResponse.json(dados);
  } catch {
    return NextResponse.json({ erro: "Falha ao gravar políticas na base de dados." }, { status: 500 });
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { lerSessao, criarSessao } from "@/lib/session";
import { findUser, normalizarPerfil } from "@/lib/users";
import { registarEventoSeguranca } from "@/lib/securityAudit";
import { bloqueado, registarFalha, limpar } from "@/lib/ratelimit";
import {
  avaliarJanela2FA,
  gerarOtpEmail,
  gerarSegredoBase32,
  montarOtpAuthUri,
  verificarOtpEmail,
  verificarTotp,
} from "@/lib/twoFactor";

async function enviarCodigoPorEmail(destino: string, nome: string, codigo: string, metodo: string) {
  const webhookUrl = (
    process.env.MAKE_EMAIL_WEBHOOK_URL ||
    "https://hook.eu1.make.com/cc5xx96u3q4i1d365sg2bawku2y9o4mb"
  ).trim();
  if (!webhookUrl) return;
  await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      evento: "CODIGO_2FA_CRM",
      origem: "luandagate-crm",
      email: destino,
      passageiro: nome,
      codigo_2fa: codigo,
      metodo,
      enviado_em: new Date().toISOString(),
    }),
  }).catch(() => {});
}


async function validarPreAuth2FA(emailEsperado: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get("crm_2fa_pendente")?.value;
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  const secret = process.env.SESSION_SECRET || "crm-2fa";
  const esperado = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  if (sig.length !== esperado.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(esperado))) {
    return null;
  }
  try {
    const dados = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!dados?.email || !dados?.exp || Date.now() > Number(dados.exp)) return null;
    if (String(dados.email).toLowerCase() !== emailEsperado.toLowerCase()) return null;
    return dados as { email: string; lembrar: boolean; exp: number };
  } catch {
    return null;
  }
}

export async function GET() {
  const s = await lerSessao();
  if (!s) return NextResponse.json({ erro: "Sem sessão" }, { status: 401 });

  const u = await prisma.utilizador.findUnique({
    where: { email: s.email },
    select: {
      email: true,
      twoFactorEnabled: true,
      twoFactorMethod: true,
      twoFactorInicioEm: true,
      twoFactorAdiadoDia: true,
    },
  });

  if (!u) {
    return NextResponse.json({
      twoFactorEnabled: false,
      twoFactorMethod: null,
      exigido: false,
      obrigatorio: false,
      diasRestantes: 4,
    });
  }

  const janela = avaliarJanela2FA({
    twoFactorEnabled: u.twoFactorEnabled,
    twoFactorInicioEm: u.twoFactorInicioEm,
    twoFactorAdiadoDia: u.twoFactorAdiadoDia,
  });

  return NextResponse.json({
    twoFactorEnabled: u.twoFactorEnabled,
    twoFactorMethod: u.twoFactorMethod,
    ...janela,
  });
}

export async function POST(req: Request) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ erro: "JSON inválido" }, { status: 400 });
  }

  const acao = String(body?.acao || "");

  if (acao === "reenviar_login") {
    const email = String(body?.email || "").trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ erro: "Email é obrigatório" }, { status: 400 });
    }
    const preAuth = await validarPreAuth2FA(email);
    if (!preAuth) {
      return NextResponse.json({ erro: "Sessão de verificação expirada. Volte a iniciar sessão." }, { status: 401 });
    }
    const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
    const kEmail = `2fa-reenvio:${email}`;
    const kIp = `2fa-reenvio-ip:${ip}`;
    const espera = Math.max(bloqueado(kEmail, 5), bloqueado(kIp, 15));
    if (espera > 0) {
      return NextResponse.json(
        { erro: `Demasiados pedidos de reenvio. Tenta novamente dentro de ${Math.ceil(espera / 60)} minuto(s).` },
        { status: 429 }
      );
    }
    registarFalha(kEmail);
    registarFalha(kIp);
    const dbUser = await prisma.utilizador.findUnique({ where: { email } });
    if (!dbUser || !dbUser.twoFactorEnabled || dbUser.twoFactorMethod !== "email") {
      return NextResponse.json({ erro: "OTP por e-mail não está ativo para este utilizador" }, { status: 400 });
    }
    const otp = gerarOtpEmail();
    await prisma.utilizador.update({
      where: { id: dbUser.id },
      data: {
        twoFactorOtpHash: otp.hash,
        twoFactorOtpExpiraEm: otp.expiraEm,
      },
    });
    await enviarCodigoPorEmail(dbUser.email, dbUser.nome, otp.codigo, "email");
    return NextResponse.json({
      ok: true,
      mensagem: `Novo código de 6 dígitos enviado para ${dbUser.email}`,
    });
  }

  if (acao === "verificar_login") {
    const email = String(body?.email || "").trim().toLowerCase();
    const codigo = String(body?.codigo || "").trim();
    if (!email || !codigo) {
      return NextResponse.json({ erro: "Email e código são obrigatórios" }, { status: 400 });
    }
    const preAuth = await validarPreAuth2FA(email);
    if (!preAuth) {
      return NextResponse.json({ erro: "Sessão de verificação expirada. Volte a iniciar sessão." }, { status: 401 });
    }
    const lembrar = preAuth.lembrar !== false;
    const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
    const kEmail = `2fa-verificar:${email}`;
    const kIp = `2fa-verificar-ip:${ip}`;
    const espera = Math.max(bloqueado(kEmail, 5), bloqueado(kIp, 15));
    if (espera > 0) {
      return NextResponse.json(
        { erro: `Demasiadas tentativas de código 2FA. Tenta novamente dentro de ${Math.ceil(espera / 60)} minuto(s).` },
        { status: 429 }
      );
    }

    const dbUser = await prisma.utilizador.findUnique({ where: { email } });
    if (!dbUser || !dbUser.twoFactorEnabled || !dbUser.twoFactorMethod) {
      return NextResponse.json({ erro: "2FA não ativo para este utilizador" }, { status: 400 });
    }

    const valido =
      dbUser.twoFactorMethod === "totp"
        ? verificarTotp(dbUser.twoFactorSecret || "", codigo)
        : verificarOtpEmail(codigo, dbUser.twoFactorOtpHash, dbUser.twoFactorOtpExpiraEm);

    if (!valido) {
      registarFalha(kEmail);
      registarFalha(kIp);
      return NextResponse.json({ erro: "Código de verificação inválido ou expirado" }, { status: 401 });
    }
    limpar(kEmail);

    await prisma.utilizador.update({
      where: { id: dbUser.id },
      data: { twoFactorOtpHash: null, twoFactorOtpExpiraEm: null },
    });

    const userLib = await findUser(email);
    const sessao = {
      email: dbUser.email,
      nome: dbUser.nome,
      perfil: (userLib?.perfil || dbUser.perfil) as any,
      notionUserId: userLib?.notionUserId,
      trocarSenha: dbUser.trocarSenha,
      tokenVersion: dbUser.tokenVersion,
    };
    await criarSessao(sessao, lembrar);
    const resOk = NextResponse.json(sessao);
    resOk.cookies.delete("crm_2fa_pendente");
    return resOk;
  }

  const s = await lerSessao();
  if (!s) return NextResponse.json({ erro: "Sem sessão" }, { status: 401 });

  const dbUser = await prisma.utilizador.findUnique({ where: { email: s.email } });
  if (!dbUser) return NextResponse.json({ erro: "Utilizador não encontrado" }, { status: 404 });

  if (acao === "iniciar_totp") {
    const secret = dbUser.twoFactorSecret || gerarSegredoBase32();
    await prisma.utilizador.update({
      where: { id: dbUser.id },
      data: {
        twoFactorSecret: secret,
        twoFactorInicioEm: dbUser.twoFactorInicioEm || new Date(),
      },
    });
    return NextResponse.json({
      ok: true,
      metodo: "totp",
      secret,
      otpauthUri: montarOtpAuthUri(dbUser.email, secret),
    });
  }

  if (acao === "iniciar_email") {
    const otp = gerarOtpEmail();
    await prisma.utilizador.update({
      where: { id: dbUser.id },
      data: {
        twoFactorOtpHash: otp.hash,
        twoFactorOtpExpiraEm: otp.expiraEm,
        twoFactorInicioEm: dbUser.twoFactorInicioEm || new Date(),
      },
    });
    await enviarCodigoPorEmail(dbUser.email, dbUser.nome, otp.codigo, "email");
    return NextResponse.json({
      ok: true,
      metodo: "email",
      mensagem: `Código de 6 dígitos enviado para ${dbUser.email}`,
    });
  }

  if (acao === "confirmar_ativacao") {
    const metodo = body?.metodo === "email" ? "email" : "totp";
    const codigo = String(body?.codigo || "").trim();

    const valido =
      metodo === "totp"
        ? verificarTotp(dbUser.twoFactorSecret || "", codigo)
        : verificarOtpEmail(codigo, dbUser.twoFactorOtpHash, dbUser.twoFactorOtpExpiraEm);

    if (!valido) {
      return NextResponse.json({ erro: "Código inválido ou expirado. Tente novamente." }, { status: 400 });
    }

    await prisma.utilizador.update({
      where: { id: dbUser.id },
      data: {
        twoFactorEnabled: true,
        twoFactorMethod: metodo,
        twoFactorOtpHash: null,
        twoFactorOtpExpiraEm: null,
        twoFactorAdiadoDia: null,
      },
    });

    return NextResponse.json({ ok: true, twoFactorEnabled: true, twoFactorMethod: metodo });
  }

  if (acao === "adiar") {
    const janela = avaliarJanela2FA({
      twoFactorEnabled: dbUser.twoFactorEnabled,
      twoFactorInicioEm: dbUser.twoFactorInicioEm,
      twoFactorAdiadoDia: dbUser.twoFactorAdiadoDia,
    });
    if (janela.obrigatorio) {
      return NextResponse.json(
        { erro: "O prazo de 4 dias terminou. A ativação do 2FA é agora obrigatória." },
        { status: 403 }
      );
    }
    const hojeIso = new Date().toISOString().slice(0, 10);
    await prisma.utilizador.update({
      where: { id: dbUser.id },
      data: {
        twoFactorInicioEm: dbUser.twoFactorInicioEm || new Date(),
        twoFactorAdiadoDia: hojeIso,
      },
    });
    return NextResponse.json({ ok: true, adiadoAte: hojeIso });
  }


  if (acao === "resetar_usuario") {
    const perfilSolicitante = normalizarPerfil(s.perfil || dbUser.perfil);
    if (perfilSolicitante !== "supervisor") {
      return NextResponse.json(
        { erro: "Apenas supervisores podem reiniciar o 2FA de um utilizador." },
        { status: 403 }
      );
    }

    const emailAlvo = String(body?.emailAlvo || "").trim().toLowerCase();
    if (!emailAlvo) {
      return NextResponse.json({ erro: "Indique o e-mail do utilizador a reiniciar." }, { status: 400 });
    }

    const alvo = await prisma.utilizador.findUnique({ where: { email: emailAlvo } });
    if (!alvo) {
      return NextResponse.json({ erro: "Utilizador alvo não encontrado." }, { status: 404 });
    }

    await prisma.utilizador.update({
      where: { id: alvo.id },
      data: {
        twoFactorEnabled: false,
        twoFactorMethod: null,
        twoFactorSecret: null,
        twoFactorOtpHash: null,
        twoFactorOtpExpiraEm: null,
        twoFactorInicioEm: new Date(),
        twoFactorAdiadoDia: null,
      },
    });

    await registarEventoSeguranca(
      "2FA_REINICIADO",
      `Alvo: ${alvo.email} | Por supervisor: ${s.email}`
    ).catch(() => {});

    return NextResponse.json({ ok: true, emailAlvo: alvo.email, twoFactorEnabled: false });
  }

  return NextResponse.json({ erro: "Ação 2FA inválida" }, { status: 400 });
}

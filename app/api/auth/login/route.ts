/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { findUser } from "@/lib/users";
import { comRetryDb } from "@/lib/prisma";
import { criarSessao } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { bloqueado, registarFalha, limpar } from "@/lib/ratelimit";
import { registarEventoSeguranca } from "@/lib/securityAudit";
import { gerarOtpEmail } from "@/lib/twoFactor";


function assinarPreAuth2FA(email: string, lembrar: boolean) {
  const secret = process.env.SESSION_SECRET || "crm-2fa";
  const exp = Date.now() + 10 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ email, lembrar, exp })).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export async function POST(req: Request) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ erro: "JSON inválido" }, { status: 400 });
  }
  const { email, senha, lembrar } = body ?? {};
  if (typeof email !== "string" || typeof senha !== "string")
    return NextResponse.json({ erro: "Email e senha são obrigatórios" }, { status: 400 });

  const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const kEmail = `email:${email.trim().toLowerCase()}`;
  const kIp = `ip:${ip}`;
  const espera = Math.max(bloqueado(kEmail, 5), bloqueado(kIp, 20));
  if (espera > 0) {
    await registarEventoSeguranca("LOGIN_BLOQUEADO", `Email: ${email.trim().toLowerCase()} | IP: ${ip}`);
    return NextResponse.json(
      { erro: `Demasiadas tentativas. Tenta de novo dentro de ${Math.ceil(espera / 60)} minuto(s).` },
      { status: 429 }
    );
  }

  try {
    const u = await comRetryDb(() => findUser(email), 3);
    if (!u || !(await bcrypt.compare(senha, u.hash))) {
      registarFalha(kEmail);
      registarFalha(kIp);
      return NextResponse.json({ erro: "Email ou senha incorretos" }, { status: 401 });
    }

    if (u.ativo === false || u.permissoes?.suspenso) {
      await registarEventoSeguranca("LOGIN_CONTA_SUSPENSA", `Email: ${u.email} | IP: ${ip}`);
      return NextResponse.json(
        { erro: "A sua conta encontra-se temporariamente suspensa. Contacte a supervisão." },
        { status: 403 }
      );
    }
    limpar(kEmail);
    const dbUser = await prisma.utilizador.findUnique({
      where: { email: u.email },
      select: { twoFactorEnabled: true, twoFactorMethod: true },
    }).catch(() => null);
    if (dbUser?.twoFactorEnabled && (dbUser.twoFactorMethod === "totp" || dbUser.twoFactorMethod === "email")) {
      if (dbUser.twoFactorMethod === "email") {
        const otp = gerarOtpEmail();
        await prisma.utilizador.update({
          where: { email: u.email },
          data: {
            twoFactorOtpHash: otp.hash,
            twoFactorOtpExpiraEm: otp.expiraEm,
          },
        });
        const webhookUrl = (
          process.env.MAKE_EMAIL_WEBHOOK_URL ||
          "https://hook.eu1.make.com/cc5xx96u3q4i1d365sg2bawku2y9o4mb"
        ).trim();
        if (webhookUrl) {
          await fetch(webhookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              evento: "CODIGO_2FA_CRM",
              origem: "luandagate-crm",
              email: u.email,
              passageiro: u.nome,
              codigo_2fa: otp.codigo,
              metodo: "email",
              enviado_em: new Date().toISOString(),
            }),
          }).catch(() => {});
        }
      }
      const res2fa = NextResponse.json({
        requer2fa: true,
        metodo: dbUser.twoFactorMethod,
        email: u.email,
        nome: u.nome,
        perfil: u.perfil,
        lembrar: lembrar !== false,
      });
      res2fa.cookies.set("crm_2fa_pendente", assinarPreAuth2FA(u.email, lembrar !== false), {
        httpOnly: true,
        sameSite: "lax",
        secure: true,
        path: "/",
        maxAge: 600,
      });
      return res2fa;
    }
    const sessao = {
      email: u.email,
      nome: u.nome,
      perfil: u.perfil,
      notionUserId: u.notionUserId,
      trocarSenha: u.trocarSenha ?? false,
      tokenVersion: u.tokenVersion ?? 1,
    };
    await criarSessao(sessao, lembrar !== false);
    return NextResponse.json(sessao);
  } catch (e: any) {
    console.error("Erro no login:", e?.message || e);
    return NextResponse.json(
      { erro: "Falha temporária de ligação ao servidor. Tenta novamente." },
      { status: 503 }
    );
  }
}

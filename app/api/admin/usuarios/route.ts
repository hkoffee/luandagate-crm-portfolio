import { lerPoliticasCrm } from "@/lib/politicas";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import {
  listUsers,
  saveUsers,
  normalizarPerfil,
  cargoPadraoPorPerfil,
  departamentoPadraoPorPerfil,
  corPadraoPorPerfil,
  permissoesPadraoPorPerfil,
} from "@/lib/users";
import { authenticate, invalidarCacheSessao } from "@/lib/auth";
import { registarEventoSeguranca, validarForcaSenha } from "@/lib/securityAudit";
import { prisma } from "@/lib/prisma";
import { removerFicheiroStorage } from "@/lib/storage";

export async function GET(req: Request) {
  const auth = await authenticate(req);
  if (auth?.role !== "supervisor") return NextResponse.json({ erro: "Acesso negado" }, { status: 403 });

  const rawUsers = await listUsers();
  const estados2FA = await prisma.utilizador.findMany({
    select: {
      email: true,
      twoFactorEnabled: true,
      twoFactorMethod: true,
    },
  });
  const mapa2FA = new Map(
    estados2FA.map((r) => [
      r.email.trim().toLowerCase(),
      {
        twoFactorEnabled: Boolean(r.twoFactorEnabled),
        twoFactorMethod: r.twoFactorMethod ?? null,
      },
    ])
  );

  const users = rawUsers.map(({ hash, ...u }) => {
    const estado = mapa2FA.get(u.email.trim().toLowerCase());
    return {
      ...u,
      twoFactorEnabled: estado?.twoFactorEnabled ?? false,
      twoFactorMethod: estado?.twoFactorMethod ?? null,
    };
  });
  return NextResponse.json(users);
}

export async function POST(req: Request) {
  const auth = await authenticate(req);
  if (auth?.role !== "supervisor") return NextResponse.json({ erro: "Acesso negado" }, { status: 403 });

  const body = await req.json();
  const {
    acao,
    email,
    emailOriginal,
    nome,
    perfil,
    cargo,
    departamento,
    telefone,
    corAvatar,
    avatarUrl,
    assinatura,
    permissoes,
    novaSenha,
    trocarSenha,
  } = body;

  const users = await listUsers();

  try {
    const politicas = await lerPoliticasCrm();
    if (acao === "criar") {
      const emailNorm = String(email || "").trim().toLowerCase();
      const nomeNorm = String(nome || "").trim();
      if (!emailNorm || !nomeNorm) {
        return NextResponse.json({ erro: "Nome e email são obrigatórios." }, { status: 400 });
      }
      if (politicas.exigirDominioLuandagate && !emailNorm.endsWith("@luandagate.com")) {
        return NextResponse.json(
          { erro: "A política de segurança exige emails corporativos @luandagate.com." },
          { status: 400 }
        );
      }
      if (users.find((u) => u.email === emailNorm)) {
        return NextResponse.json({ erro: "Já existe um utilizador ativo com este email." }, { status: 400 });
      }
      const perfilNorm = normalizarPerfil(perfil);
      const senhaInicial = String(novaSenha || "").trim() || "LGate@2026";
      const erroForca = (politicas.exigirSenhaForte ? validarForcaSenha(senhaInicial) : null);
      if (erroForca) {
        return NextResponse.json({ erro: erroForca }, { status: 400 });
      }

      users.push({
        email: emailNorm,
        nome: nomeNorm,
        perfil: perfilNorm,
        cargo: String(cargo || "").trim() || cargoPadraoPorPerfil(perfilNorm),
        departamento: String(departamento || "").trim() || departamentoPadraoPorPerfil(perfilNorm),
        telefone: String(telefone || "").trim(),
        corAvatar: String(corAvatar || "").trim() || corPadraoPorPerfil(perfilNorm),
        avatarUrl: String(avatarUrl || "").trim(),
        assinatura: String(assinatura || "").trim(),
        permissoes: permissoes || permissoesPadraoPorPerfil(perfilNorm),
        hash: await bcrypt.hash(senhaInicial, 12),
        trocarSenha: trocarSenha !== undefined ? Boolean(trocarSenha) : true,
      });

      await saveUsers(users);
      await registarEventoSeguranca("UTILIZADOR_CRIADO", `Alvo: ${emailNorm} (${perfilNorm}) por ${auth.sessao?.email || "API"}`);
      return NextResponse.json({ ok: true, mensagem: "Utilizador criado com sucesso." });
    }

    if (acao === "editar") {
      const alvoEmail = String(emailOriginal || email || "").trim().toLowerCase();
      const novoEmail = String(email || alvoEmail).trim().toLowerCase();
      const idx = users.findIndex((u) => u.email === alvoEmail);
      if (idx === -1) {
        return NextResponse.json({ erro: "Utilizador não encontrado." }, { status: 404 });
      }

      if (novoEmail !== alvoEmail && users.some((u) => u.email === novoEmail)) {
        return NextResponse.json({ erro: "O novo email já está associado a outro utilizador." }, { status: 400 });
      }

      const perfilNorm = normalizarPerfil(perfil);
      const atual = users[idx];
      const atorEmail = String(auth.sessao?.email || "").toLowerCase();
      const bloqueioOutroSupervisor =
        atual.perfil === "supervisor" &&
        alvoEmail !== "demo@exemplo.ao" &&
        atorEmail !== "demo@exemplo.ao";

      if (bloqueioOutroSupervisor && (perfilNorm !== atual.perfil || JSON.stringify(permissoes || atual.permissoes) !== JSON.stringify(atual.permissoes))) {
        return NextResponse.json(
          { erro: "Supervisores não podem alterar o perfil ou as permissões de outros supervisores." },
          { status: 403 }
        );
      }
      if (typeof body.ativo === "boolean" && alvoEmail === "demo@exemplo.ao" && body.ativo === false) {
        return NextResponse.json(
          { erro: "A conta principal da administração não pode ser suspensa." },
          { status: 400 }
        );
      }

      if (novoEmail !== alvoEmail) {
        await prisma.utilizador.update({
          where: { email: alvoEmail },
          data: { email: novoEmail },
        });
        atual.email = novoEmail;
      }

      const novoAvatar = avatarUrl !== undefined ? String(avatarUrl || "").trim() : (atual.avatarUrl || "");
      if (atual.avatarUrl && atual.avatarUrl !== novoAvatar) {
        try {
          await removerFicheiroStorage(atual.avatarUrl);
        } catch {}
      }

      atual.nome = String(nome || atual.nome).trim();
      atual.perfil = perfilNorm;
      atual.cargo = String(cargo ?? atual.cargo ?? cargoPadraoPorPerfil(perfilNorm)).trim();
      atual.departamento = String(departamento ?? atual.departamento ?? departamentoPadraoPorPerfil(perfilNorm)).trim();
      atual.telefone = String(telefone ?? atual.telefone ?? "").trim();
      atual.corAvatar = String(corAvatar ?? atual.corAvatar ?? corPadraoPorPerfil(perfilNorm)).trim();
      atual.avatarUrl = novoAvatar;
      atual.assinatura = String(assinatura ?? atual.assinatura ?? "").trim();
      const permBase = permissoes
        ? { ...(atual.permissoes || permissoesPadraoPorPerfil(perfilNorm)), ...permissoes }
        : { ...(atual.permissoes || permissoesPadraoPorPerfil(perfilNorm)) };

      if (typeof body.ativo === "boolean") {
        permBase.suspenso = !body.ativo;
        atual.ativo = body.ativo;
      }
      atual.permissoes = bloqueioOutroSupervisor
        ? { ...(atual.permissoes || permissoesPadraoPorPerfil(atual.perfil)), suspenso: permBase.suspenso }
        : permBase;
      if (typeof trocarSenha === "boolean") {
        atual.trocarSenha = trocarSenha;
      }
      atual.tokenVersion = (atual.tokenVersion ?? 1) + 1;

      await saveUsers(users);
      invalidarCacheSessao(alvoEmail);
      invalidarCacheSessao(novoEmail);
      return NextResponse.json({ ok: true, mensagem: "Perfil do utilizador atualizado." });
    }

    if (acao === "resetar") {
      const emailNorm = String(email || "").trim().toLowerCase();
      const u = users.find((u) => u.email === emailNorm);
      if (!u) return NextResponse.json({ erro: "Utilizador não encontrado." }, { status: 404 });
      const senhaReset = String(novaSenha || "").trim() || "LGate@2026";
      const erroForcaReset = (politicas.exigirSenhaForte ? validarForcaSenha(senhaReset) : null);
      if (erroForcaReset) return NextResponse.json({ erro: erroForcaReset }, { status: 400 });
      u.hash = await bcrypt.hash(senhaReset, 12);
      u.trocarSenha = true;
      u.tokenVersion = (u.tokenVersion ?? 1) + 1;
      await saveUsers(users);
      invalidarCacheSessao(emailNorm);
      await registarEventoSeguranca("SENHA_REPOSTA", `Alvo: ${emailNorm} por ${auth.sessao?.email || "API"}`);
      return NextResponse.json({ ok: true, mensagem: "Palavra-passe reposta." });
    }

    if (acao === "remover") {
      const emailNorm = String(email || "").trim().toLowerCase();
      if (emailNorm === "demo@exemplo.ao") {
        return NextResponse.json({ erro: "Não é possível remover o administrador principal." }, { status: 400 });
      }
      const alvo = users.find((u) => u.email === emailNorm);
      if (alvo?.avatarUrl) {
        try {
          await removerFicheiroStorage(alvo.avatarUrl);
        } catch {}
      }
      const filtrados = users.filter((u) => u.email !== emailNorm);
      await saveUsers(filtrados);
      invalidarCacheSessao(emailNorm);
      await registarEventoSeguranca("UTILIZADOR_REMOVIDO", `Alvo: ${emailNorm} por ${auth.sessao?.email || "API"}`);
      return NextResponse.json({ ok: true, mensagem: "Utilizador removido." });
    }

    return NextResponse.json({ erro: "Ação não reconhecida." }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ erro: "Erro ao processar a gestão de utilizadores."}, { status: 500 });
  }
}

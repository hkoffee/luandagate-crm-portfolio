/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { listUsers, saveUsers } from "@/lib/users";
import { lerSessao, criarSessao } from "@/lib/session";
import { invalidarCacheSessao } from "@/lib/auth";
import { registarEventoSeguranca, validarForcaSenha } from "@/lib/securityAudit";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const s = await lerSessao();
  if (!s) return NextResponse.json({ erro: "Sem sessão" }, { status: 401 });

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ erro: "JSON inválido" }, { status: 400 });
  }
  const { senhaAtual, novaSenha } = body ?? {};
  if (typeof senhaAtual !== "string" || typeof novaSenha !== "string")
    return NextResponse.json({ erro: "Senha atual e nova senha são obrigatórias" }, { status: 400 });

  const erroForca = validarForcaSenha(novaSenha);
  if (erroForca) return NextResponse.json({ erro: erroForca }, { status: 400 });
  if (novaSenha === senhaAtual)
    return NextResponse.json({ erro: "A nova senha deve ser diferente da atual" }, { status: 400 });

  const users = await listUsers();
  const i = users.findIndex((u) => u.email === s.email);
  if (i < 0 || !(await bcrypt.compare(senhaAtual, users[i].hash)))
    return NextResponse.json({ erro: "Senha atual incorreta" }, { status: 401 });

  const novaVersao = (users[i].tokenVersion ?? 1) + 1;
  users[i] = {
    ...users[i],
    hash: await bcrypt.hash(novaSenha, 12),
    trocarSenha: false,
    tokenVersion: novaVersao,
  };
  await saveUsers(users);
  await prisma.utilizador.updateMany({
    where: { email: s.email, twoFactorInicioEm: null },
    data: { twoFactorInicioEm: new Date() },
  }).catch(() => {});
  invalidarCacheSessao(s.email);
  await registarEventoSeguranca("SENHA_ALTERADA", `Utilizador: ${s.email}`);

  const sessao = {
    email: s.email,
    nome: s.nome,
    perfil: s.perfil,
    notionUserId: s.notionUserId,
    trocarSenha: false,
    tokenVersion: novaVersao,
  };
  await criarSessao(sessao);
  return NextResponse.json(sessao);
}

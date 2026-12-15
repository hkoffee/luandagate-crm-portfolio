import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { Perfil } from "./users";

const COOKIE = "crm_sessao";
const OITO_HORAS = 8 * 3600;

export type Sessao = { email: string; nome: string; perfil: Perfil; notionUserId?: string; trocarSenha?: boolean; tokenVersion?: number };

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 20) throw new Error("SESSION_SECRET em falta ou demasiado curto");
  return new TextEncoder().encode(s);
}

export async function criarSessao(s: Sessao, manterConectado = true) {
  const duracaoSegundos = manterConectado ? 7 * 24 * 3600 : 12 * 3600;
  const expiracaoJwt = manterConectado ? "7d" : "12h";
  const token = await new SignJWT({ ...s })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiracaoJwt)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: duracaoSegundos,
  });
}

export async function lerSessao(): Promise<Sessao | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as unknown as Sessao;
  } catch {
    return null;
  }
}

export async function terminarSessao() {
  (await cookies()).delete(COOKIE);
}

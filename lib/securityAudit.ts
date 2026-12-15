import { prisma } from "@/lib/prisma";

export async function registarEventoSeguranca(evento: string, detalhes: string) {
  try {
    const chave = `SEC:${evento}:${Date.now()}:${Math.random().toString(36).slice(2, 6)}`;
    await prisma.automacaoLog.create({
      data: {
        chave,
        detalhes: detalhes.slice(0, 500),
      },
    });
  } catch {
    // Nunca bloqueia o fluxo operacional se o registo de auditoria falhar
  }
}

export function validarForcaSenha(senha: string): string | null {
  if (senha.length < 10) return "A senha deve ter pelo menos 10 caracteres.";
  if (!/[A-Za-zÀ-ÿ]/.test(senha) || !/\d/.test(senha)) {
    return "A senha deve incluir pelo menos uma letra e um número.";
  }
  return null;
}

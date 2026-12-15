import { prisma } from "@/lib/prisma";

export const CHAVE_POLITICAS = "politicas_crm";

export const POLITICAS_PADRAO = {
  exigirDominioLuandagate: true,
  exigirSenhaForte: true,
  validacaoEstritaFormularios: true,
  diasAlertaVencimento: 7,
};

export type PoliticasCrm = typeof POLITICAS_PADRAO;

export function sanitizarPoliticas(raw: unknown): PoliticasCrm {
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

export async function lerPoliticasCrm(): Promise<PoliticasCrm> {
  try {
    const reg = await prisma.configuracaoSistema.findUnique({
      where: { chave: CHAVE_POLITICAS },
    });
    return sanitizarPoliticas(reg?.valor);
  } catch {
    return POLITICAS_PADRAO;
  }
}

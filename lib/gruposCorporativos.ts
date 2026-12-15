export interface GrupoCorporativoB2B {
  empresa: string;
  aliases: string[];
  grupoNome: string;
  jid: string;
}

export const GRUPOS_CORPORATIVOS_B2B: GrupoCorporativoB2B[] = [
  {
    empresa: "Empresa Alpha Lda",
    aliases: ["alpha", "empresa alpha"],
    grupoNome: "Viagens Alpha - Demo CRM",
    jid: "120363000000000001@g.us",
  },
  {
    empresa: "Grupo Beta Logística",
    aliases: ["beta", "beta logistica"],
    grupoNome: "Bilhetes Beta - Demo CRM",
    jid: "120363000000000002@g.us",
  },
  {
    empresa: "Horizonte Energia SA",
    aliases: ["horizonte", "horizonte energia"],
    grupoNome: "Emissões Horizonte - Demo CRM",
    jid: "120363000000000003@g.us",
  },
];

function normalizarTexto(s: string): string {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function resolverGrupoCorporativo(nomeEmpresa?: string | null): GrupoCorporativoB2B | null {
  const termo = normalizarTexto(nomeEmpresa || "");
  if (!termo || termo.length < 3) return null;

  for (const g of GRUPOS_CORPORATIVOS_B2B) {
    const empNorm = normalizarTexto(g.empresa);
    if (termo.includes(empNorm) || empNorm.includes(termo)) return g;
    if (g.aliases.some((a) => termo.includes(normalizarTexto(a)))) return g;
  }
  return null;
}

export function obterNomeGrupoPorJid(jid?: string | null): string | null {
  const limpo = String(jid || "").trim();
  if (!limpo) return null;
  const encontrado = GRUPOS_CORPORATIVOS_B2B.find((g) => g.jid === limpo);
  return encontrado ? encontrado.grupoNome : null;
}

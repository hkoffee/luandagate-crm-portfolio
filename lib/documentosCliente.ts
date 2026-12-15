export type DocIdentificacao = {
  tipoDocumento: "Passaporte" | "BI";
  numeroDocumento: string;
  validadeDocumento?: string;
  nacionalidade?: string;
};

type EntradaParsed = {
  tipo: "Passaporte" | "BI";
  num: string;
  nac: string;
};

export function construirEtiquetaDocumento(tipoDocumento: "Passaporte" | "BI", nacionalidade?: string): string {
  const nac = String(nacionalidade || "")
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 3);
  if (tipoDocumento === "BI") {
    return nac ? `BI ${nac}` : "BI";
  }
  return nac ? `Passaporte ${nac}` : "Passaporte";
}

export function nomeFicheiroComEtiqueta(nomeOriginal: string, tipoDocumento: "Passaporte" | "BI", nacionalidade?: string): string {
  const tag = construirEtiquetaDocumento(tipoDocumento, nacionalidade);
  const limpo = nomeOriginal.replace(/^\[[^\]]+\]\s*/, "").trim();
  return `[${tag}] ${limpo}`;
}

function parseNumerosExistentes(raw?: string | null): EntradaParsed[] {
  const s = String(raw || "").trim();
  if (!s) return [];

  const partes = s
    .split(/\s*[·\/|;]\s*/)
    .map((p) => p.trim())
    .filter(Boolean);

  const lista: EntradaParsed[] = [];
  for (const parte of partes) {
    const isBi = /^bi\s*:/i.test(parte);
    const semPrefixo = parte.replace(/^(?:bi|passaporte|pp)\s*:\s*/i, "").trim();
    const matchNac = semPrefixo.match(/^([A-Z0-9-]+)\s*(?:\(([A-Z]{2,3})\))?$/i);
    if (matchNac) {
      lista.push({
        tipo: isBi ? "BI" : "Passaporte",
        num: matchNac[1].toUpperCase(),
        nac: (matchNac[2] || "").toUpperCase(),
      });
    } else if (semPrefixo) {
      lista.push({
        tipo: isBi ? "BI" : "Passaporte",
        num: semPrefixo.toUpperCase(),
        nac: "",
      });
    }
  }
  return lista;
}

export function mesclarNumerosDocumentos(
  atualRaw: string | null | undefined,
  novo: DocIdentificacao
): string {
  const novoNum = String(novo.numeroDocumento || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .trim();
  if (!novoNum) return String(atualRaw || "").trim();

  const nac = String(novo.nacionalidade || "")
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 3);

  const entradas = parseNumerosExistentes(atualRaw);

  if (novo.tipoDocumento === "BI") {
    const idxBi = entradas.findIndex((e) => e.tipo === "BI" || e.num === novoNum);
    if (idxBi >= 0) {
      entradas[idxBi] = { tipo: "BI", num: novoNum, nac: "" };
    } else {
      entradas.push({ tipo: "BI", num: novoNum, nac: "" });
    }
  } else {
    // Passaporte: substitui se for o mesmo número ou a mesma nacionalidade explícita; caso contrário mantém ambos (dupla nacionalidade)
    const idxMesmo = entradas.findIndex(
      (e) =>
        e.tipo === "Passaporte" &&
        (e.num === novoNum || (nac && e.nac && e.nac === nac))
    );
    if (idxMesmo >= 0) {
      entradas[idxMesmo] = { tipo: "Passaporte", num: novoNum, nac: nac || entradas[idxMesmo].nac };
    } else {
      entradas.push({ tipo: "Passaporte", num: novoNum, nac });
    }
  }

  const passaportes = entradas.filter((e) => e.tipo === "Passaporte");
  const bis = entradas.filter((e) => e.tipo === "BI");

  const textoPassaportes = passaportes
    .map((p) => (passaportes.length > 1 && p.nac ? `${p.num} (${p.nac})` : p.num))
    .join(" / ");

  const textoBis = bis.map((b) => `BI: ${b.num}`).join(" / ");

  return [textoPassaportes, textoBis].filter(Boolean).join(" · ");
}

export function escolherMelhorValidade(
  validadeAtualRaw: any,
  atualNumeroRaw: string | null | undefined,
  novo: DocIdentificacao
): string {
  const atualIso =
    typeof validadeAtualRaw === "object" && validadeAtualRaw?.inicio
      ? String(validadeAtualRaw.inicio).slice(0, 10)
      : typeof validadeAtualRaw === "string"
      ? validadeAtualRaw.slice(0, 10)
      : "";

  const novaIso = String(novo.validadeDocumento || "").slice(0, 10);
  if (!novaIso) return atualIso;
  if (!atualIso) return novaIso;

  const entradas = parseNumerosExistentes(atualNumeroRaw);
  const temPassaporte = entradas.some((e) => e.tipo === "Passaporte");

  // Se o cliente já tem Passaporte e estamos apenas a juntar o BI, mantém a validade do Passaporte
  if (novo.tipoDocumento === "BI" && temPassaporte) {
    return atualIso;
  }

  // Se o cliente só tinha BI e agora adicionou Passaporte, a validade passa a ser a do Passaporte
  if (novo.tipoDocumento === "Passaporte" && !temPassaporte) {
    return novaIso;
  }

  // Dois Passaportes: se um estiver expirado e o novo válido, usa o válido
  const hojeIso = new Date().toISOString().slice(0, 10);
  if (atualIso < hojeIso && novaIso >= hojeIso) {
    return novaIso;
  }

  return novaIso;
}

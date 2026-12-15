/* eslint-disable @typescript-eslint/no-explicit-any */

export type TipoGds = "sabre" | "galileo";
export type TipoPaxGds = "ADT" | "CHD" | "INF";
export type TituloGds = "MR" | "MRS" | "MSTR" | "MISS";

export interface DadosPassageiroSabre {
  nomeCompleto: string;
  apelido?: string | null;
  nomesProprios?: string | null;
  nacionalidade?: string | null;
  paisEmissor?: string | null;
  numeroDocumento?: string | null;
  tipoDocumento?: "Passaporte" | "BI" | string | null;
  incluirFoid?: boolean;
  validadeDocumento?: string | null;
  dataNascimento?: string | null;
  genero?: string | null;
  telefone?: string | null;
  email?: string | null;
  paxIndex?: string;
  tipoPax?: TipoPaxGds;
  tituloManual?: TituloGds | null;
  gds?: TipoGds;
  ciaGalileo?: string;
}

export interface ResultadoDivisaoNome {
  palavras: string[];
  indiceInicioApelido: number;
  nomesProprios: string;
  apelido: string;
  sugestaoConfianca: "mrz" | "alta" | "revisar";
  notaSugestao: string;
}

const PARTICULAS_APELIDO = new Set([
  "da", "de", "do", "dos", "das", "e", "y", "del", "la", "las", "los", "van", "von", "di", "du", "al",
]);

const SUFIXOS_NOME = new Set(["jr", "junior", "júnior", "filho", "neto", "sobrinho", "ii", "iii", "iv"]);

const PAISES_DOIS_APELIDOS = new Set([
  "CUB", "ESP", "MEX", "COL", "VEN", "PER", "CHL", "ARG", "DOM", "GTM", "HND", "SLV", "NIC", "CRI", "PAN", "BOL", "PRY", "URY", "ECU",
]);

const PAISES_MULTI_APELIDO_REVISAR = new Set(["PRT", "BRA", "CPV", "MOZ", "GNB", "STP"]);

const MESES_IATA = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

export function sanitizarAsciiSabre(texto?: string | null): string {
  if (!texto) return "";
  return String(texto)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[çÇ]/g, "C")
    .replace(/[^A-Za-z0-9\s/-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

export function normalizarCodigoPaisIso3(pais?: string | null): string {
  const limpo = sanitizarAsciiSabre(pais).replace(/[^A-Z]/g, "");
  if (!limpo) return "";
  const mapa: Record<string, string> = {
    AO: "AGO", AGO: "AGO", ANGOLA: "AGO",
    PT: "PRT", PRT: "PRT", PORTUGAL: "PRT",
    BR: "BRA", BRA: "BRA", BRASIL: "BRA",
    CU: "CUB", CUB: "CUB", CUBA: "CUB",
    ZA: "ZAF", ZAF: "ZAF", AFRICA: "ZAF",
    CV: "CPV", CPV: "CPV",
    MZ: "MOZ", MOZ: "MOZ",
    ES: "ESP", ESP: "ESP",
    FR: "FRA", FRA: "FRA",
    GB: "GBR", UK: "GBR", GBR: "GBR",
    US: "USA", USA: "USA",
    NA: "NAM", NAM: "NAM",
    CD: "COD", COD: "COD",
  };
  return mapa[limpo] || (limpo.length === 3 ? limpo : limpo.slice(0, 3));
}

export function formatarDataSabreDDMMMYY(dataEntrada?: any): string {
  if (!dataEntrada) return "";
  const raw = typeof dataEntrada === "object" && dataEntrada?.inicio ? String(dataEntrada.inicio) : String(dataEntrada);
  const limpo = raw.trim().slice(0, 10);
  if (!limpo) return "";

  let ano2 = "";
  let mesNum = 0;
  let dia2 = "";

  const isoMatch = limpo.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const ptMatch = limpo.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

  if (isoMatch) {
    ano2 = isoMatch[1].slice(2);
    mesNum = Number(isoMatch[2]);
    dia2 = isoMatch[3];
  } else if (ptMatch) {
    dia2 = ptMatch[1];
    mesNum = Number(ptMatch[2]);
    ano2 = ptMatch[3].slice(2);
  } else {
    return "";
  }

  const mesIdx = mesNum - 1;
  if (mesIdx < 0 || mesIdx > 11) return "";
  return `${dia2}${MESES_IATA[mesIdx]}${ano2}`;
}

export function calcularIdadeAnosEMeses(dataEntrada?: any): { anos: number; meses: number } | null {
  if (!dataEntrada) return null;
  const raw = typeof dataEntrada === "object" && dataEntrada?.inicio ? String(dataEntrada.inicio) : String(dataEntrada);
  const limpo = raw.trim().slice(0, 10);
  const m = limpo.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const nasc = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(nasc.getTime())) return null;
  const hoje = new Date();
  let mesesTotais = (hoje.getFullYear() - nasc.getFullYear()) * 12 + (hoje.getMonth() - nasc.getMonth());
  if (hoje.getDate() < nasc.getDate()) mesesTotais--;
  if (mesesTotais < 0) mesesTotais = 0;
  return { anos: Math.floor(mesesTotais / 12), meses: mesesTotais };
}

export function inferirTipoPaxPorNascimento(dataEntrada?: any): TipoPaxGds {
  const idade = calcularIdadeAnosEMeses(dataEntrada);
  if (!idade) return "ADT";
  if (idade.anos < 2) return "INF";
  if (idade.anos < 12) return "CHD";
  return "ADT";
}

export function tokensNomeLimpos(nomeCompleto?: string | null): string[] {
  return String(nomeCompleto || "")
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .filter(Boolean);
}

export function resolverDivisaoNomePassageiro(params: {
  nomeCompleto?: string | null;
  nacionalidade?: string | null;
  apelidoGuardado?: string | null;
  nomesPropriosGuardados?: string | null;
  indiceManual?: number | null;
}): ResultadoDivisaoNome {
  const palavras = tokensNomeLimpos(params.nomeCompleto);
  const nac = normalizarCodigoPaisIso3(params.nacionalidade);

  if (palavras.length === 0) {
    return { palavras: [], indiceInicioApelido: 0, nomesProprios: "", apelido: "", sugestaoConfianca: "alta", notaSugestao: "" };
  }

  if (palavras.length === 1) {
    return { palavras, indiceInicioApelido: 0, nomesProprios: "", apelido: palavras[0], sugestaoConfianca: "alta", notaSugestao: "Nome único tratado como apelido." };
  }

  if (typeof params.indiceManual === "number" && params.indiceManual >= 0 && params.indiceManual < palavras.length) {
    const idx = params.indiceManual;
    return {
      palavras,
      indiceInicioApelido: idx,
      nomesProprios: palavras.slice(0, idx).join(" "),
      apelido: palavras.slice(idx).join(" "),
      sugestaoConfianca: "mrz",
      notaSugestao: "Corte definido manualmente pelo agente.",
    };
  }

  const apSalvoNorm = sanitizarAsciiSabre(params.apelidoGuardado);
  const npSalvoNorm = sanitizarAsciiSabre(params.nomesPropriosGuardados);
  if (apSalvoNorm) {
    const tokensAp = apSalvoNorm.split(" ").filter(Boolean);
    const idxEncontrado = palavras.length - tokensAp.length;
    if (tokensAp.length > 0 && idxEncontrado >= 0 && idxEncontrado < palavras.length) {
      return {
        palavras,
        indiceInicioApelido: idxEncontrado,
        nomesProprios: npSalvoNorm || palavras.slice(0, idxEncontrado).join(" "),
        apelido: palavras.slice(idxEncontrado).join(" "),
        sugestaoConfianca: "mrz",
        notaSugestao: "Validado pela zona MRZ / ficha do passageiro.",
      };
    }
  }

  let idxSugerido = palavras.length - 1;

  while (idxSugerido > 1 && SUFIXOS_NOME.has(palavras[idxSugerido].toLowerCase().replace(/\./g, ""))) {
    idxSugerido--;
  }

  if (PAISES_DOIS_APELIDOS.has(nac) && palavras.length >= 3) {
    idxSugerido = Math.max(1, palavras.length - 2);
  }

  while (idxSugerido > 1 && PARTICULAS_APELIDO.has(palavras[idxSugerido - 1].toLowerCase())) {
    idxSugerido--;
  }

  let confianca: "alta" | "revisar" = "alta";
  let nota = "Sugestão automática aplicada.";

  if (PAISES_DOIS_APELIDOS.has(nac)) {
    nota = `Nacionalidade ${nac}: sugeridos 2 apelidos. Clique numa palavra para ajustar.`;
  } else if (PAISES_MULTI_APELIDO_REVISAR.has(nac) && palavras.length >= 3) {
    confianca = "revisar";
    nota = `Nacionalidade ${nac} pode ter 2+ apelidos — confira ou clique onde começa o apelido.`;
  } else if (nac === "AGO" || nac === "ZAF") {
    nota = `Padrão ${nac} aplicado. Clique na palavra inicial se tiver 2 apelidos.`;
  }

  return {
    palavras,
    indiceInicioApelido: idxSugerido,
    nomesProprios: palavras.slice(0, idxSugerido).join(" "),
    apelido: palavras.slice(idxSugerido).join(" "),
    sugestaoConfianca: confianca,
    notaSugestao: nota,
  };
}

export function inferirGeneroSabre(genero?: string | null, nomeCompleto?: string | null, tituloManual?: TituloGds | null): "M" | "F" {
  if (tituloManual === "MRS" || tituloManual === "MISS") return "F";
  if (tituloManual === "MR" || tituloManual === "MSTR") return "M";

  const g = sanitizarAsciiSabre(genero);
  if (["F", "FEMALE", "FEMININO", "FEM", "MULHER", "MS", "MRS", "MISS"].includes(g)) return "F";
  if (["M", "MALE", "MASCULINO", "MASC", "HOMEM", "MR", "MSTR"].includes(g)) return "M";

  const primeiroNome = (tokensNomeLimpos(nomeCompleto)[0] || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  if (primeiroNome.endsWith("a") && !["luca", "nikita", "sasha", "boa"].includes(primeiroNome)) {
    return "F";
  }
  return "M";
}

export function inferirTituloSabre(
  genero?: string | null,
  nomeCompleto?: string | null,
  tipoPax: TipoPaxGds = "ADT",
  tituloManual?: TituloGds | null
): TituloGds {
  if (tituloManual) return tituloManual;
  const g = inferirGeneroSabre(genero, nomeCompleto);
  if (tipoPax === "CHD" || tipoPax === "INF") {
    return g === "F" ? "MISS" : "MSTR";
  }
  return g === "F" ? "MRS" : "MR";
}

function formatarEmailParaSabre(email?: string | null): string {
  const limpo = String(email || "").trim().toUpperCase();
  if (!limpo || !limpo.includes("@")) return "";
  const [userPart, domainPart] = limpo.split("@");
  const limparParte = (parte: string) =>
    parte
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/_/g, "..")
      .replace(/-/g, "./")
      .replace(/[^A-Z0-9./]/g, "");
  const u = limparParte(userPart);
  const d = limparParte(domainPart);
  if (!u || !d) return "";
  return `${u}//${d}`;
}

function formatarTelefoneParaSabre(telefone?: string | null): string {
  const digitos = String(telefone || "").replace(/\D+/g, "");
  if (!digitos) return "";
  if (digitos.length === 9 && (digitos.startsWith("9") || digitos.startsWith("2"))) {
    return `244${digitos}`;
  }
  return digitos;
}

export interface PacoteComandosSabre {
  valido: boolean;
  avisos: string[];
  linhaNome: string;
  linhaSsrIdade: string;
  linhaDocs: string;
  linhaFoid: string;
  linhaCtcm: string;
  linhaCtce: string;
  linhas: string[];
  textoEnter: string;
  textoCrossOfLorraine: string;
}

export function gerarComandosSabre(
  dados: DadosPassageiroSabre,
  divisao: ResultadoDivisaoNome
): PacoteComandosSabre {
  const avisos: string[] = [];
  const gds: TipoGds = dados.gds || "sabre";
  const cia = (sanitizarAsciiSabre(dados.ciaGalileo || "DT").replace(/[^A-Z0-9]/g, "") || "DT").slice(0, 2);
  const paxSabre = dados.paxIndex || "1.1";
  const paxNum = Number(paxSabre.split(".")[0]) || 1;
  const paxGalileo = `P${paxNum}`;
  const tipoPax: TipoPaxGds = dados.tipoPax || "ADT";

  const apelidoSabre = sanitizarAsciiSabre(divisao.apelido);
  const nomesSabre = sanitizarAsciiSabre(divisao.nomesProprios);
  const titulo = inferirTituloSabre(dados.genero, dados.nomeCompleto, tipoPax, dados.tituloManual);
  const generoBase = inferirGeneroSabre(dados.genero, dados.nomeCompleto, dados.tituloManual);
  const generoDocs = tipoPax === "INF" ? (generoBase === "F" ? "FI" : "MI") : generoBase;

  if (!apelidoSabre) avisos.push("Apelido (Surname) em falta");
  if (!nomesSabre) avisos.push("Nome(s) próprio(s) em falta");

  const idadeCalc = calcularIdadeAnosEMeses(dados.dataNascimento);
  const idadeChdStr = String(Math.min(11, Math.max(2, idadeCalc?.anos ?? 8))).padStart(2, "0");
  const idadeInfMesesStr = String(Math.min(23, Math.max(1, idadeCalc?.meses ?? 6))).padStart(2, "0");
  const nascSabre = formatarDataSabreDDMMMYY(dados.dataNascimento);

  let linhaNome = "";
  let linhaSsrIdade = "";

  if (apelidoSabre) {
    const nomesFinal = nomesSabre || apelidoSabre;
    if (gds === "sabre") {
      if (tipoPax === "CHD") {
        linhaNome = `-${apelidoSabre}/${nomesFinal} ${titulo}*C${idadeChdStr}`;
        if (nascSabre) linhaSsrIdade = `3CHLD/${nascSabre}-${paxSabre}`;
      } else if (tipoPax === "INF") {
        linhaNome = `-I/${apelidoSabre}/${nomesFinal} ${titulo}*I${idadeInfMesesStr}`;
        linhaSsrIdade = `3INFT/${apelidoSabre}/${nomesFinal}/${nascSabre || "01JAN25"}-${paxSabre}`;
      } else {
        linhaNome = `-${apelidoSabre}/${nomesFinal} ${titulo}`;
      }
    } else {
      if (tipoPax === "CHD") {
        linhaNome = `N.${apelidoSabre}/${nomesFinal} ${titulo}*P-C${idadeChdStr}`;
        if (nascSabre) linhaSsrIdade = `SI.${paxGalileo}/SSR CHLD ${cia} HK1/${nascSabre}`;
      } else if (tipoPax === "INF") {
        linhaNome = `N.I/${apelidoSabre}/${nomesFinal} ${titulo}*${nascSabre || "01JAN25"}`;
        linhaSsrIdade = `SI.${paxGalileo}/SSR INFT ${cia} HK1/${apelidoSabre}/${nomesFinal} ${nascSabre || "01JAN25"}`;
      } else {
        linhaNome = `N.${apelidoSabre}/${nomesFinal} ${titulo}`;
      }
    }
  }

  const nacIso = normalizarCodigoPaisIso3(dados.nacionalidade);
  const emissorIso = normalizarCodigoPaisIso3(dados.paisEmissor) || nacIso;

  const docSemPrefixo = String(dados.numeroDocumento || "")
    .replace(/^(?:PASSAPORTE|PASSAPOR|PASSPORT|BI|B\.I\.?|IDENTIDADE|CC)\s*[:\-]?\s*/i, "")
    .trim();
  const docLimpo = sanitizarAsciiSabre(docSemPrefixo).replace(/[^A-Z0-9]/g, "");
  const isBi =
    String(dados.tipoDocumento || "").toLowerCase().includes("bi") ||
    /^(?:BI|B\.I\.?|IDENTIDADE)\s*[:\-]/i.test(String(dados.numeroDocumento || "")) ||
    /\d{7,9}[A-Z]{2}\d{3}$/i.test(docLimpo);
  const docTipoSabre = isBi ? "I" : "P";
  const valSabre = formatarDataSabreDDMMMYY(dados.validadeDocumento);

  if (!nacIso) avisos.push("Nacionalidade ISO-3");
  if (!docLimpo) avisos.push(isBi ? "Nº do BI" : "Nº do Passaporte");
  if (!nascSabre) avisos.push("Data de Nascimento");
  if (!valSabre) avisos.push(isBi ? "Validade do BI" : "Validade do Passaporte");

  let linhaDocs = "";
  if (apelidoSabre && docLimpo) {
    if (gds === "sabre") {
      linhaDocs = `3DOCS/${docTipoSabre}/${nacIso || "AGO"}/${docLimpo}/${emissorIso || nacIso || "AGO"}/${nascSabre || "01JAN90"}/${generoDocs}/${valSabre || "01JAN30"}/${apelidoSabre}/${nomesSabre || apelidoSabre}-${paxSabre}`;
    } else {
      linhaDocs = `SI.${paxGalileo}/SSR DOCS ${cia} HK1/${docTipoSabre}/${nacIso || "AGO"}/${docLimpo}/${emissorIso || nacIso || "AGO"}/${nascSabre || "01JAN90"}/${generoDocs}/${valSabre || "01JAN30"}/${apelidoSabre}/${nomesSabre || apelidoSabre}`;
    }
  }

  const foidTipo = isBi ? "NI" : "PP";
  let linhaFoid = "";
  if (dados.incluirFoid && docLimpo && tipoPax !== "INF") {
    linhaFoid =
      gds === "sabre"
        ? `3FOID/${foidTipo}${docLimpo}-${paxSabre}`
        : `SI.${paxGalileo}/SSR FOID ${cia} HK1/${foidTipo}${docLimpo}`;
  }

  const telSabre = formatarTelefoneParaSabre(dados.telefone);
  const linhaCtcm =
    telSabre && tipoPax !== "INF"
      ? gds === "sabre"
        ? `3CTCM/${telSabre}-${paxSabre}`
        : `SI.${paxGalileo}/SSRCTCM ${cia} HK1/${telSabre}`
      : "";

  const emailSabre = formatarEmailParaSabre(dados.email);
  const linhaCtce =
    emailSabre && tipoPax !== "INF"
      ? gds === "sabre"
        ? `3CTCE/${emailSabre}-${paxSabre}`
        : `SI.${paxGalileo}/SSRCTCE ${cia} HK1/${emailSabre}`
      : "";

  const sep = gds === "galileo" ? "+" : "§";
  const linhas = [linhaNome, linhaSsrIdade, linhaDocs, linhaFoid, linhaCtcm, linhaCtce].filter(Boolean);

  return {
    valido: Boolean(linhaNome && docLimpo && nacIso && nascSabre && valSabre),
    avisos,
    linhaNome,
    linhaSsrIdade,
    linhaDocs,
    linhaFoid,
    linhaCtcm,
    linhaCtce,
    linhas,
    textoEnter: linhas.join("\n"),
    textoCrossOfLorraine: linhas.join(sep),
  };
}

export interface PassageiroLoteGds {
  id: string;
  nomeCompleto: string;
  apelido?: string | null;
  nomesProprios?: string | null;
  nacionalidade?: string | null;
  paisEmissor?: string | null;
  numeroPassaporte?: string | null;
  validadePassaporte?: string | null;
  numeroBi?: string | null;
  validadeBi?: string | null;
  dataNascimento?: string | null;
  genero?: string | null;
  telefone?: string | null;
  email?: string | null;
  empresa?: string | null;
  tipoPax?: TipoPaxGds;
  tituloManual?: TituloGds | null;
}

export interface ResultadoLoteGds {
  gds: TipoGds;
  separador: string;
  linhaNomes: string;
  blocosApisFoid: { titulo: string; texto: string; linhas: string[] }[];
  textoContactos: string;
  statusPorPax: { id: string; paxLabel: string; alertas: string[] }[];
}

export function gerarLoteGds(params: {
  passageiros: PassageiroLoteGds[];
  gds: TipoGds;
  docPreferido: "Passaporte" | "BI";
  incluirFoid: boolean;
  ciaGalileo?: string;
  contactoUnico: boolean;
  telefoneUnico?: string;
  emailUnico?: string;
  usarEnter?: boolean;
}): ResultadoLoteGds {
  const lista = params.passageiros.slice(0, 9);
  const sep = params.usarEnter ? "\n" : params.gds === "galileo" ? "+" : "§";
  const cia = (sanitizarAsciiSabre(params.ciaGalileo || "DT").replace(/[^A-Z0-9]/g, "") || "DT").slice(0, 2);

  const nomesLinhas: string[] = [];
  const apisPorPax: { idxLabel: string; linhas: string[] }[] = [];
  const contactosIndividuais: string[] = [];
  const statusPorPax: { id: string; paxLabel: string; alertas: string[] }[] = [];

  let contadorAssento = 0;

  lista.forEach((p) => {
    const tipoPax: TipoPaxGds = p.tipoPax || inferirTipoPaxPorNascimento(p.dataNascimento);
    // INF associa-se ao 1.1 (ou primeiro adulto), sem ocupar assento próprio
    let numAssento = 1;
    if (tipoPax !== "INF") {
      contadorAssento++;
      numAssento = contadorAssento;
    }

    const paxSabre = `${numAssento}.1`;
    const paxLabel = tipoPax === "INF" ? `INF→${paxSabre}` : paxSabre;

    const divisao = resolverDivisaoNomePassageiro({
      nomeCompleto: p.nomeCompleto,
      nacionalidade: p.nacionalidade,
      apelidoGuardado: p.apelido,
      nomesPropriosGuardados: p.nomesProprios,
    });

    const usarBi =
      params.docPreferido === "BI"
        ? Boolean(p.numeroBi || !p.numeroPassaporte)
        : Boolean(!p.numeroPassaporte && p.numeroBi);

    const rawDoc = usarBi ? p.numeroBi || p.numeroPassaporte : p.numeroPassaporte || p.numeroBi;
    const rawVal = usarBi ? p.validadeBi || p.validadePassaporte : p.validadePassaporte || p.validadeBi;

    const pacote = gerarComandosSabre(
      {
        nomeCompleto: p.nomeCompleto,
        apelido: p.apelido,
        nomesProprios: p.nomesProprios,
        nacionalidade: p.nacionalidade,
        paisEmissor: p.paisEmissor,
        numeroDocumento: rawDoc,
        tipoDocumento: usarBi ? "BI" : "Passaporte",
        incluirFoid: params.incluirFoid,
        validadeDocumento: rawVal,
        dataNascimento: p.dataNascimento,
        genero: p.genero,
        telefone: p.telefone,
        email: p.email,
        paxIndex: paxSabre,
        tipoPax,
        tituloManual: p.tituloManual,
        gds: params.gds,
        ciaGalileo: cia,
      },
      divisao
    );

    if (pacote.linhaNome) nomesLinhas.push(pacote.linhaNome);

    const linhasPax = [pacote.linhaSsrIdade, pacote.linhaDocs, pacote.linhaFoid].filter(Boolean);
    if (linhasPax.length > 0) {
      apisPorPax.push({ idxLabel: paxLabel, linhas: linhasPax });
    }

    if (!params.contactoUnico) {
      if (pacote.linhaCtcm) contactosIndividuais.push(pacote.linhaCtcm);
      if (pacote.linhaCtce) contactosIndividuais.push(pacote.linhaCtce);
    }

    const alertas: string[] = [];
    if (!rawDoc) alertas.push("Sem Doc");
    if (rawVal) {
      const isoVal = typeof rawVal === "object" && (rawVal as any)?.inicio ? String((rawVal as any).inicio) : String(rawVal);
      const dtVal = new Date(isoVal.slice(0, 10));
      if (!Number.isNaN(dtVal.getTime()) && dtVal < new Date()) {
        alertas.push("Doc Expirado");
      }
    }
    if (!formatarDataSabreDDMMMYY(p.dataNascimento)) alertas.push("Sem Nasc.");
    statusPorPax.push({ id: p.id, paxLabel, alertas });
  });

  const blocosApisFoid: { titulo: string; texto: string; linhas: string[] }[] = [];
  const tamanhoBloco = 3;
  for (let i = 0; i < apisPorPax.length; i += tamanhoBloco) {
    const fatia = apisPorPax.slice(i, i + tamanhoBloco);
    const linhas = fatia.flatMap((f) => f.linhas);
    blocosApisFoid.push({
      titulo:
        fatia.length === 1
          ? `Pax ${fatia[0].idxLabel}`
          : `Pax ${fatia[0].idxLabel} a ${fatia[fatia.length - 1].idxLabel}`,
      linhas,
      texto: linhas.join(sep),
    });
  }

  let linhasContactos: string[] = [];
  if (params.contactoUnico) {
    const tel = formatarTelefoneParaSabre(params.telefoneUnico);
    const email = formatarEmailParaSabre(params.emailUnico);
    if (params.gds === "sabre") {
      if (tel) linhasContactos.push(`3CTCM/${tel}`);
      if (email) linhasContactos.push(`3CTCE/${email}`);
    } else {
      if (tel) linhasContactos.push(`SI.SSRCTCM ${cia} HK1/${tel}`);
      if (email) linhasContactos.push(`SI.SSRCTCE ${cia} HK1/${email}`);
    }
  } else {
    linhasContactos = contactosIndividuais;
  }

  return {
    gds: params.gds,
    separador: sep,
    linhaNomes: nomesLinhas.join(sep),
    blocosApisFoid,
    textoContactos: linhasContactos.join(sep),
    statusPorPax,
  };
}

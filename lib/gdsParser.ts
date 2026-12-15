/* eslint-disable @typescript-eslint/no-explicit-any */

export type DadosPassageiroGDS = {
  nome: string;
  ticket?: string;
  preco?: number;
};

export type SegmentoVooGDS = {
  companhia: string;
  numeroVoo: string;
  data: string;
  origem: string;
  destino: string;
  horaPartida?: string;
  horaChegada?: string;
};

export type DadosBilheteExtraidos = {
  pnr: string;
  numeroBilhete: string;
  passageiro: string;
  passageiros: DadosPassageiroGDS[];
  servico: "Emissão" | "Reserva";
  companhia: string;
  rota: string;
  dataIda: string;
  dataVolta: string;
  vooIda?: string;
  horaIda?: string;
  vooVolta?: string;
  horaVolta?: string;
  bagagem?: string;
  segmentos?: SegmentoVooGDS[];
  preco: number | null;
  telefone: string;
  email: string;
  textoOriginal?: string;
};

const AIRLINE_CODES: Record<string, { nome: string; prefix: string }> = {
  AF: { nome: "Air France", prefix: "057" },
  DT: { nome: "TAAG", prefix: "118" },
  TP: { nome: "TAP Air Portugal", prefix: "047" },
  TK: { nome: "Turkish Airlines", prefix: "235" },
  EK: { nome: "Emirates", prefix: "176" },
  QR: { nome: "Qatar Airways", prefix: "157" },
  ET: { nome: "Ethiopian Airlines", prefix: "071" },
  LH: { nome: "Lufthansa", prefix: "220" },
  SN: { nome: "Brussels Airlines", prefix: "082" },
  KL: { nome: "KLM", prefix: "074" },
  AT: { nome: "Royal Air Maroc", prefix: "147" },
  SA: { nome: "South African Airways", prefix: "083" },
  IB: { nome: "Iberia", prefix: "075" },
  "4Z": { nome: "Airlink", prefix: "749" },
  LA: { nome: "LATAM Airlines", prefix: "045" },
  JJ: { nome: "LATAM Brasil", prefix: "957" },
  BA: { nome: "British Airways", prefix: "125" },
  DL: { nome: "Delta Air Lines", prefix: "006" },
  AA: { nome: "American Airlines", prefix: "001" },
  UA: { nome: "United Airlines", prefix: "016" },
  KQ: { nome: "Kenya Airways", prefix: "706" },
  EQ: { nome: "Fly Angola", prefix: "000" },
  KP: { nome: "ASKY Airlines", prefix: "032" },
};

const PREFIX_TO_AIRLINE: Record<string, string> = {
  "057": "Air France",
  "118": "TAAG",
  "047": "TAP Air Portugal",
  "235": "Turkish Airlines",
  "176": "Emirates",
  "157": "Qatar Airways",
  "071": "Ethiopian Airlines",
  "220": "Lufthansa",
  "082": "Brussels Airlines",
  "074": "KLM",
  "147": "Royal Air Maroc",
  "083": "South African Airways",
  "075": "Iberia",
  "749": "Airlink",
  "745": "Airlink",
  "045": "LATAM Airlines",
  "957": "LATAM Brasil",
  "125": "British Airways",
  "006": "Delta Air Lines",
  "001": "American Airlines",
  "016": "United Airlines",
  "706": "Kenya Airways",
  "032": "ASKY Airlines",
};

const ALL_AIRPORTS = new Set([
  "MAD", "CDG", "NBJ", "LIS", "OPO", "FAO", "FNC", "PDL", "HAV", "GRU", "GIG", "BSB", "CNF", "SSA", "REC", "FOR",
  "DXB", "AUH", "DOH", "BEY", "JED", "RUH", "CAI", "JNB", "CPT", "DUR", "BUQ", "HRE", "VFA", "MUB", "WDH", "GBE", "MPM",
  "LUN", "NLA", "BOG", "LIM", "PTY", "MEX", "CUN", "SCL", "EZE", "MVD", "UIO", "CCS",
  "VHC", "CAB", "SDD", "SOY", "CBT", "BUG", "NOV", "MSZ", "LAD", "LUO", "SPP", "SVP", "MEG", "UGO", "GXG", "KNP", "NDF", "VPE",
  "FRA", "MUC", "BER", "DUS", "HAM", "IST", "SAW", "AYT", "BRU", "AMS", "ZRH", "GVA", "VIE", "MXP", "LIN", "FCO", "VCE", "NAP",
  "BCN", "AGP", "VLC", "PMI", "ORY", "LYS", "MRS", "NCE", "CMN", "RAK", "ALG", "TUN",
  "MIA", "LHR", "LGW", "MAN", "EDI", "BHX", "DUB", "JFK", "EWR", "IAD", "DCA", "BOS", "ORD", "IAH", "HOU", "DFW", "LAX", "SFO", "ATL", "MCO", "YYZ", "YUL", "YVR",
  "ADD", "NBO", "DAR", "EBB", "KGL", "LOS", "ABV", "ACC", "DKR", "ABJ", "FIH", "BZV", "DLA", "NSI", "LBV", "SSG", "TMS", "RAI", "SID", "VXE", "OXB",
  "CAN", "HKG", "PEK", "PKX", "PVG", "ICN", "NRT", "HND", "SIN", "BKK", "KUL", "DEL", "BOM", "SYD", "MEL", "TNR", "MRU", "SEZ"
]);

const HUBS_CONEXAO = new Set([
  "DXB", "ADD", "CDG", "FRA", "MUC", "IST", "BRU", "AMS", "CMN", "DOH", "LHR", "LIS", "PTY"
]);

const MONTHS_EXCLUDE = new Set([
  "JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"
]);

const PALAVRAS_IGNORADAS_PNR = new Set([
  "LUANDA", "ELECTR", "TICKET", "BILHET", "FLIGHT", "NUMBER", "STATUS",
  "DEPART", "ARRIVE", "RETURN", "SYSTEM", "PERSON", "CLIENT", "AGENCY",
  "TRAVEL", "RECEIP", "RECORD", "NOTICE", "ANGOLA", "EMIRAT", "AIRLIN",
  "AIRFRA", "ERENCE", "ISSUED", "PSEUDO", "CARRIE", "BRDOFF", "TOTAL",
  "PHONES", "EMAIL", "REMARK", "ORDERS", "EXISTS", "SABRE", "GALILE"
]);

const MAPA_MESES: Record<string, string> = {
  jan: "01", fev: "02", mar: "03", abr: "04", mai: "05", jun: "06",
  jul: "07", ago: "08", set: "09", out: "10", nov: "11", dez: "12",
  janeiro: "01", fevereiro: "02", março: "03", marco: "03", abril: "04",
  maio: "05", junho: "06", julho: "07", agosto: "08", setembro: "09",
  outubro: "10", novembro: "11", dezembro: "12",
  january: "01", february: "02", march: "03", april: "04", may: "05", june: "06",
  july: "07", august: "08", september: "09", october: "10", november: "11", december: "12",
  sep: "09", oct: "10", dec: "12", aug: "08", apr: "04", feb: "02"
};

const CITY_TO_IATA: Record<string, string> = {
  JOHANNESBURG: "JNB",
  BULAWAYO: "BUQ",
  HARARE: "HRE",
  BOGOTA: "BOG",
  BOGOTÁ: "BOG",
  HAVANA: "HAV",
  LUANDA: "NBJ",
  LISBOA: "LIS",
  LISBON: "LIS",
  MADRID: "MAD",
  MADRI: "MAD",
  PARIS: "CDG",
  "SAO PAULO": "GRU",
  "SÃO PAULO": "GRU",
  LONDON: "LHR",
  MIAMI: "MIA",
  DUBAI: "DXB",
  "ADDIS ABABA": "ADD",
  ANTALYA: "AYT",
  FRANKFURT: "FRA",
  "CAPE TOWN": "CPT",
  SAURIMO: "VHC",
  WINDHOEK: "WDH"
};

function capitalizarNome(str: string): string {
  if (!str) return "";
  const preposicoes = new Set(["de", "da", "do", "dos", "das", "e"]);
  return str
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w, idx) => (idx > 0 && preposicoes.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

function formatarNomeGDS(raw: string): string {
  if (!raw) return "";
  const limpo = raw
    .replace(/^(?:Ticket Number|N[úu]mero do bilhete|Passageiro|Passenger name|Name)\s*[:\|]?\s*/i, "")
    .replace(/\b(MR|MRS|MS|MSTR|MISS|CHD|INF|DR|DRA|PROF|ENG)\b/gi, "")
    .replace(/(MR|MRS|MS|MSTR|MISS)$/i, "")
    .replace(/[\(\)\*\:]/g, "")
    .replace(/Issued by.*/i, "")
    .replace(/Check-in.*/i, "")
    .replace(/Adulto.*/i, "")
    .replace(/Adult.*/i, "")
    .trim();

  if (limpo.includes("/")) {
    const [apelidoRaw, nomesRaw] = limpo.split("/").map((p) => p.trim());
    const sobrenome = apelidoRaw.replace(/(MR|MRS|MS|MSTR|MISS)$/i, "").trim();
    const nome = (nomesRaw || "").replace(/(MR|MRS|MS|MSTR|MISS)$/i, "").trim();
    return capitalizarNome(`${nome} ${sobrenome}`);
  }
  if (limpo.includes(",")) {
    const [apelidoRaw, nomesRaw] = limpo.split(",").map((p) => p.trim());
    const sobrenome = apelidoRaw.replace(/(MR|MRS|MS|MSTR|MISS)$/i, "").trim();
    const nome = (nomesRaw || "").replace(/(MR|MRS|MS|MSTR|MISS)$/i, "").trim();
    return capitalizarNome(`${nome} ${sobrenome}`);
  }
  return capitalizarNome(limpo);
}

function normalizarHoraGDS(raw?: string): string | undefined {
  if (!raw) return undefined;
  const s = raw.trim().toUpperCase();
  const mAmPm = s.match(/^(\d{1,2})(\d{2})([AP])$/);
  if (mAmPm) {
    let h = parseInt(mAmPm[1], 10);
    const min = mAmPm[2];
    const ap = mAmPm[3];
    if (ap === "P" && h < 12) h += 12;
    if (ap === "A" && h === 12) h = 0;
    return `${String(h).padStart(2, "0")}:${min}`;
  }
  const m24 = s.match(/^(\d{2}):?(\d{2})$/);
  if (m24) return `${m24[1]}:${m24[2]}`;
  return undefined;
}

function normalizarPrecoAOA(strVal: string): number {
  const s = strVal.trim().replace(/\s+/g, "");
  if (/\.\d{2}$/.test(s)) return parseFloat(s.replace(/,/g, ""));
  if (/,\d{2}$/.test(s)) return parseFloat(s.replace(/\./g, "").replace(",", "."));
  return parseFloat(s.replace(/[.,]/g, ""));
}

function calcularRotaDePares(pares: Array<{ orig: string; dest: string }>): string {
  if (pares.length === 0) return "";
  const norm = (c: string) => (c === "LAD" || c === "NOJ" ? "NBJ" : c);
  const origInicial = norm(pares[0].orig);
  const destFinal = norm(pares[pares.length - 1].dest);

  if (pares.length === 1) {
    return origInicial !== destFinal ? `${origInicial}/${destFinal}` : "";
  }

  // Ida e volta (regressa ao aeroporto inicial)
  if (origInicial === destFinal) {
    const destinosIntermedios = pares
      .map((p) => norm(p.dest))
      .filter((c) => c !== origInicial);
    const semHubs = destinosIntermedios.filter((c) => !HUBS_CONEXAO.has(c));
    const destinoPrincipal =
      semHubs.length > 0
        ? semHubs[0]
        : destinosIntermedios[Math.floor(destinosIntermedios.length / 2)] || destinosIntermedios[0];
    return destinoPrincipal ? `${origInicial}/${destinoPrincipal}/${origInicial}` : "";
  }

  // Só ida (com ou sem escalas)
  return `${origInicial}/${destFinal}`;
}

function extrairDatasDeSecao(
  bloco: string,
  anoRef: number,
  mesRef: number,
  isoEmissao?: string
): string[] {
  const datas: string[] = [];
  const resolverAno = (mesNumStr: string) => {
    const mNum = Number(mesNumStr);
    if (!isNaN(mNum) && mNum < mesRef) return String(anoRef + 1);
    return String(anoRef);
  };

  for (const m of bloco.matchAll(/\b(\d{1,2})(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)(20\d{2})\b/gi)) {
    const mes = MAPA_MESES[m[2].toLowerCase()];
    if (mes) {
      const iso = `${m[3]}-${mes}-${m[1].padStart(2, "0")}`;
      if (iso !== isoEmissao && !datas.includes(iso)) datas.push(iso);
    }
  }

  for (const m of bloco.matchAll(/\b(\d{1,2})\s*(?:de\s+)?(janeiro|fevereiro|março|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|january|february|march|april|may|june|july|august|september|october|november|december|jan|fev|feb|mar|abr|apr|mai|may|jun|jul|ago|aug|set|sep|out|oct|nov|dez|dec)(?:\s+(20\d{2}))?\b/gi)) {
    const mes = MAPA_MESES[m[2].toLowerCase()];
    if (mes) {
      const ano = m[3] || resolverAno(mes);
      const iso = `${ano}-${mes}-${m[1].padStart(2, "0")}`;
      if (iso !== isoEmissao && !datas.includes(iso)) datas.push(iso);
    }
  }

  for (const m of bloco.matchAll(/\b(\d{1,2})(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\b/gi)) {
    const mes = MAPA_MESES[m[2].toLowerCase()];
    if (mes) {
      const iso = `${resolverAno(mes)}-${mes}-${m[1].padStart(2, "0")}`;
      if (iso !== isoEmissao && !datas.includes(iso)) datas.push(iso);
    }
  }

  for (const m of bloco.matchAll(/\b(\d{1,2})[\/\-](\d{1,2})[\/\-](20\d{2})\b/g)) {
    const iso = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    if (iso !== isoEmissao && !datas.includes(iso)) datas.push(iso);
  }

  return datas;
}

function normalizarFranquiaBagagem(raw?: string): string | undefined {
  if (!raw) return undefined;
  const s = raw.toUpperCase().replace(/\s+/g, " ").trim();
  if (/\b(?:0\s*PC|0P|NIL|NO\s*BAG(?:GAGE)?|SEM\s*BAGAGEM|0\s*VOLUME)\b/.test(s)) {
    return "Sem bagagem despachada (0 PC)";
  }
  const mPecas = s.match(/\b([1-4])\s*(?:PC|PIECES?|VOLUMES?|MALAS?|BAGS?|BAGAGENS?)\b/);
  if (mPecas) {
    const qtd = Number(mPecas[1]);
    const peso = s.includes("32") ? "32 kg" : s.includes("20") ? "20 kg" : "23 kg";
    return qtd === 1 ? `1 Volume (${peso})` : `${qtd} Volumes (${peso} cada)`;
  }
  const mMult = s.match(/\b([1-4])\s*[X×]\s*(20|23|30|32)\s*KG\b/);
  if (mMult) {
    const qtd = Number(mMult[1]);
    const peso = `${mMult[2]} kg`;
    return qtd === 1 ? `1 Volume (${peso})` : `${qtd} Volumes (${peso} cada)`;
  }
  const mPeso = s.match(/\b(20|23|30|32|40|46)\s*K(?:G|GS)?\b/);
  if (mPeso) {
    return `${mPeso[1]} kg`;
  }
  return undefined;
}

function extrairBagagemDoTexto(texto: string): string | undefined {
  const ctxMatches = texto.matchAll(
    /(?:CHECKED\s*BAGGAGE|BAGGAGE\s*ALLOWANCE|BAGAGEM\s*(?:DE\s*POR[ÃA]O|AUTORIZADA|INCLU[ÍI]DA)?|FRANQUIA(?:\s*DE\s*BAGAGEM)?|ALLOWANCE|BAGGAGE|BAG)[:\s|.-]+([^\n]{1,45})/gi
  );
  for (const m of ctxMatches) {
    const norm = normalizarFranquiaBagagem(m[1]);
    if (norm) return norm;
  }
  const gdsCol = texto.match(/\b(?:OK|HK1|RR)\s+(?:\d{3,4}[AP]?\s+\d{3,4}[AP]?\s+)?(?:[A-Z0-9]{1,8}\s+)?(0PC|1PC|2PC|3PC|0P|1P|2P|3P|NIL|20K|23K|30K|32K|40K|20KG|23KG|30KG|32KG|40KG)\b/i);
  if (gdsCol) {
    const norm = normalizarFranquiaBagagem(gdsCol[1]);
    if (norm) return norm;
  }
  const pecasDireto = texto.match(/\b([0-3]\s*(?:PC|PIECES?|VOLUMES?|MALAS?|BAGS?)|[1-3]\s*[X×]\s*(?:20|23|30|32)\s*KG)\b/i);
  if (pecasDireto) {
    return normalizarFranquiaBagagem(pecasDireto[1]);
  }
  return undefined;
}

export function parsearTextoGDS(texto: string): DadosBilheteExtraidos {
  const textoLimpo = (texto || "")
    .replace(/\r\n/g, "\n")
    .replace(/\xa0/g, " ")
    .replace(/\u202f/g, " ")
    .trim();
  const linhas = textoLimpo.split("\n").map((l) => l.trim()).filter(Boolean);

  // 0. Referência de Data de Emissão (para acertar viragem de ano ex: ISSUED: 13OCT26 -> voo 22FEB = 2027)
  const agora = new Date();
  let anoRef = agora.getFullYear();
  let mesRef = agora.getMonth() + 1;
  let isoEmissao: string | undefined;

  const issuedGds = textoLimpo.match(/\bISSUED[\s:]+(\d{1,2})(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)(\d{2,4})\b/i);
  if (issuedGds) {
    const mStr = MAPA_MESES[issuedGds[2].toLowerCase()];
    const yRaw = issuedGds[3];
    anoRef = yRaw.length === 2 ? 2000 + Number(yRaw) : Number(yRaw);
    mesRef = Number(mStr);
    isoEmissao = `${anoRef}-${mStr}-${issuedGds[1].padStart(2, "0")}`;
  } else {
    const matchEmissao = textoLimpo.match(/Data\s+de\s+Emiss[aã]o[\s:|]*(\d{1,2})[\/\-](\d{1,2})[\/\-](20\d{2})/i);
    if (matchEmissao) {
      anoRef = Number(matchEmissao[3]);
      mesRef = Number(matchEmissao[2]);
      isoEmissao = `${matchEmissao[3]}-${matchEmissao[2].padStart(2, "0")}-${matchEmissao[1].padStart(2, "0")}`;
    }
  }

  const resolverDataCurta = (diaStr: string, mesStr: string): string => {
    const m = MAPA_MESES[mesStr.toLowerCase()] || "01";
    const a = Number(m) < mesRef ? anoRef + 1 : anoRef;
    return `${a}-${m}-${diaStr.padStart(2, "0")}`;
  };

  if (!isoEmissao) {
    const anyFullDateGds = textoLimpo.match(/\b(\d{1,2})\s*(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*\s*(20\d{2})\b/i);
    if (anyFullDateGds) {
      anoRef = Number(anyFullDateGds[3]);
      mesRef = Number(MAPA_MESES[anyFullDateGds[2].toLowerCase()] || mesRef);
    } else {
      const anyFullDateNum = textoLimpo.match(/\b(\d{1,2})[\/\-](\d{1,2})[\/\-](20\d{2})\b/);
      if (anyFullDateNum) {
        anoRef = Number(anyFullDateNum[3]);
        mesRef = Number(anyFullDateNum[2]);
      }
    }
  }

  // 1. PNR / Localizador (Galileo, Sabre, Amadeus e Vouchers)
  let pnr = "";

  // 1.1 Galileo RLOC explícito: "RLOC 1G JD126P"
  const galileoRloc = textoLimpo.match(/\bRLOC\s+(?:1G|1A|1S)\s+([A-Z0-9]{6})\b/i);
  if (galileoRloc && !PALAVRAS_IGNORADAS_PNR.has(galileoRloc[1].toUpperCase())) {
    pnr = galileoRloc[1].toUpperCase();
  }

  // 1.2 Cabeçalho Galileo não emitido: "JD126P/66 QSBSB ..."
  if (!pnr && linhas.length > 0) {
    const galileoHead = linhas[0].match(/^([A-Z0-9]{6})(?:\/[A-Z0-9]{2})?(?:\s|$)/i);
    if (galileoHead && !PALAVRAS_IGNORADAS_PNR.has(galileoHead[1].toUpperCase()) && /[A-Z]/i.test(galileoHead[1])) {
      pnr = galileoHead[1].toUpperCase();
    }
  }

  // 1.3 Amadeus cabeçalho: "RP/LAD.../ 1A/SU ... 9IFFVE"
  if (!pnr && linhas.length > 0 && /^RP\//i.test(linhas[0])) {
    const amadeusHead = linhas[0].match(/\b([A-Z0-9]{6})\s*$/i);
    if (amadeusHead && !PALAVRAS_IGNORADAS_PNR.has(amadeusHead[1].toUpperCase())) {
      pnr = amadeusHead[1].toUpperCase();
    }
  }

  // 1.4 Chaves textuais de Vouchers / E-tickets PDF
  if (!pnr) {
    const pnrRefMatch = textoLimpo.match(
      /(?:O\s+SEU\s+C[ÓO]DIGO\s+DE\s+RESERVA|YOUR\s+BOOKING\s+REFERENCE|RESERVATION\s+CODE|R[ÉE]F[ÉE]RENCE\s+DE\s+VOTRE\s+R[ÉE]SERVATION|AIRLINE\s+(?:RESERVATION|BOOKING)\s+CODE|AIRLINE\s+BOOKING\s+REFERENCE|C[ÓO]DIGO\s+D[AE]\s+RESERVA|BOOKING\s+REFERENCE|RECORD\s+LOCATOR|BOOKING\s+REF)[\s:|]+([A-Z0-9]{6})\b/i
    );
    if (pnrRefMatch && !PALAVRAS_IGNORADAS_PNR.has(pnrRefMatch[1].toUpperCase())) {
      pnr = pnrRefMatch[1].toUpperCase();
    }
  }

  // 1.5 Rodapé Sabre: "0802/09NOV26 QKJCRO H"
  if (!pnr) {
    const footerMatch = textoLimpo.match(/\b([A-Z0-9]{6})\s+H\b/);
    if (footerMatch && !PALAVRAS_IGNORADAS_PNR.has(footerMatch[1].toUpperCase())) {
      pnr = footerMatch[1].toUpperCase();
    }
  }

  // 1.6 Trip.com / bilhete seguido de PNR
  if (!pnr) {
    const tktPnrMatch = textoLimpo.match(/\b\d{3}[- ]?\d{10}\s+([A-Z0-9]{6})\b/);
    if (tktPnrMatch && !PALAVRAS_IGNORADAS_PNR.has(tktPnrMatch[1].toUpperCase())) {
      pnr = tktPnrMatch[1].toUpperCase();
    }
  }

  if (!pnr) {
    const kwMatch = textoLimpo.match(/\b(?:RLOC|PNR|LOCALIZADOR|RESERVA)[\s:|]+([A-Z0-9]{6})\b/i);
    if (kwMatch && !PALAVRAS_IGNORADAS_PNR.has(kwMatch[1].toUpperCase())) {
      pnr = kwMatch[1].toUpperCase();
    }
  }

  // 2. Passageiros (Suporta múltiplos passageiros Sabre/Galileo/Amadeus e PDFs)
  const listaPax: DadosPassageiroGDS[] = [];
  const TITLES_CLEAN = /\b(?:MR|MRS|MS|MSTR|MISS|CHD|INF|DR|DRA|PROF|ENG|ADULT|ADULTS|ADULTE|ADULTES|ADULTO|ADULTOS)\b/gi;

  const adicionarPax = (nomeFormatado: string, ticket?: string, preco?: number) => {
    const limpo = nomeFormatado.trim();
    if (!limpo || limpo.length < 3) return;
    const existente = listaPax.find((p) => p.nome.toLowerCase() === limpo.toLowerCase());
    if (!existente) {
      listaPax.push({ nome: limpo, ticket, preco });
    } else {
      if (ticket && !existente.ticket) existente.ticket = ticket;
      if (preco != null && existente.preco == null) existente.preco = preco;
    }
  };

  // 2.1 Linhas numeradas Sabre / Galileo / Amadeus: "1.1OTERO RODRIGUEZ/ISELA MRS" ou "1.DOMINGUEZ/YADIRA MRS"
  const patternGdsPax = /(?:^|\s)(?:\d+\.I\/\d+|\d+\.\d+|\d+\.)\s*([A-ZÀ-Ú][A-ZÀ-Ú\s'-]{1,35}?)\s*\/\s*([A-ZÀ-Ú][A-ZÀ-Ú\s'-]{1,35}?)(?=\s+(?:MR|MRS|MS|MSTR|MISS|CHD|INF|DR)\b|\*|\(|\s+\d+\.|\n|\r|$)/gm;
    for (const m of textoLimpo.matchAll(patternGdsPax)) {
      const apelido = m[1].trim();
      const nomes = m[2].trim();
      if (ALL_AIRPORTS.has(apelido) && ALL_AIRPORTS.has(nomes)) continue;
      const formatado = formatarNomeGDS(`${apelido}/${nomes}`);
      if (formatado.split(/\s+/).length >= 2) {
        adicionarPax(formatado);
      }
    }

  // 2.2 Galileo E-Ticket: "NAME: OTERO RODRIGUEZ/ISELA MRS"
  if (listaPax.length === 0) {
    const patternGdsName = /\b(?:NAME|PASSAGEIRO|PASSENGER|PAX|CLIENTE)[\s:|]+([A-ZÀ-Ú][A-ZÀ-Ú\s'-]{1,35}?)\s*\/\s*([A-ZÀ-Ú][A-ZÀ-Ú\s'-]{1,35}?)(?=\s+(?:MR|MRS|MS|MSTR|MISS|CHD|INF|DR)\b|\s*\(|\n|\r|$)/gi;
    for (const m of textoLimpo.matchAll(patternGdsName)) {
      const formatado = formatarNomeGDS(`${m[1].trim()}/${m[2].trim()}`);
      if (formatado.split(/\s+/).length >= 2) {
        adicionarPax(formatado);
      }
    }
  }

  // 2.3 Travelport ViewTrip: "SANTOS, WENDY FRANCISCO GOMES DOS MR 1185889992400"
  if (listaPax.length === 0) {
    const patternViewTrip = /\b([A-ZÀ-Ú]{2,}(?:\s+[A-ZÀ-Ú]{2,})*),\s*([A-ZÀ-Ú\s]{2,40}?)(?:\s+(?:MR|MRS|MS|MSTR|MISS|CHD|INF|DR|PROF))?\s+\b(\d{3})[-\s]?(\d{10})\b/g;
    for (const m of textoLimpo.matchAll(patternViewTrip)) {
      const formatado = formatarNomeGDS(`${m[1].trim()}, ${m[2].replace(TITLES_CLEAN, "").trim()}`);
      adicionarPax(formatado, `${m[3]}-${m[4]}`);
    }
  }

  // 2.4 Emirates: "Passenger name\nSANCHEZGOMEZ/\nEDILBERTOMR"
  if (listaPax.length === 0) {
    const mEmirates = textoLimpo.match(/Passenger\s+name[\s\n:]*([A-ZÀ-Úa-z]+)\s*\/\s*\n?\s*([A-ZÀ-Úa-z]+)/i);
    if (mEmirates) {
      adicionarPax(formatarNomeGDS(`${mEmirates[1]}/${mEmirates[2]}`));
    }
  }

  // 2.5 Sabre / Air France PDF: "PREPARED FOR / PREPARADO PARA"
  if (listaPax.length === 0) {
    const mPrepBlock = textoLimpo.match(/(?:PREPARED\s+FOR|PREPARADO\s+PARA)\s+([\s\S]*?)(?:RESERVATION\s+CODE|C[ÓO]DIGO\s+D[AE]\s+RESERVA|AIRLINE|SAÍDA|DEPARTURE|$)/i);
    if (mPrepBlock) {
      const block = mPrepBlock[1];
      for (const p of block.matchAll(/\b([A-ZÀ-Úa-z]+(?:\s+[A-ZÀ-Úa-z]+)?)\s*\/\s*([A-ZÀ-Úa-z]+(?:\s+[A-ZÀ-Úa-z]+)*?)(?:\s+(?:MR|MRS|MS|MSTR|MISS|CHD|INF))\b/gi)) {
        adicionarPax(formatarNomeGDS(`${p[1]}/${p[2]}`));
      }
    }
  }

  // 2.6 Trip.com "(First name) ... (Last name)"
  if (listaPax.length === 0) {
    const mTrip = textoLimpo.match(/([A-ZÀ-Úa-z\s]+?)\s*\(First\s*name\)\s*([A-ZÀ-Úa-z\s]+?)\s*\(Last\s*name\)/i);
    if (mTrip) {
      const fn = mTrip[1].replace(/^(?:.*?\b(?:Reference|Name|Class|Number|Bulawayo|Johannesburg)\b\s*)+/gi, "").trim();
      adicionarPax(capitalizarNome(`${fn} ${mTrip[2].trim()}`));
    }
  }

  // 2.7 Air France "(Adult / Adulte)"
  if (listaPax.length === 0) {
    const patternAdult = /(?:\b(?:PASSENGERS?|PASSAGERS?|PASSAGEIROS?|Ticket\s*Number|Num[ée]ro\s*d[eo]\s*billet)\b[\s/:]*)+([A-ZÀ-Úa-z\s]{3,45})\s*\((?:Adult|Adulto|Adulte|Adults|Child|Enfant)/gi;
    for (const m of textoLimpo.matchAll(patternAdult)) {
      const raw = m[1].replace(TITLES_CLEAN, "").trim();
      if (raw.split(/\s+/).length >= 2) adicionarPax(capitalizarNome(raw));
    }
  }

  // 3. Bilhetes Eletrónicos & Accounting Data (Sabre / Galileo / Amadeus / PDF)
  const tickets: string[] = [];
  const precos: number[] = [];

  // 3.1 Sabre ACCOUNTING DATA:
  // "1.  AF¥2310255518/   0.00/AOA 1534869.00/  477702.00/ONE/CA 1\n    .1DOMINGUEZ ZAYAS YADIRA/1/F/E"
  let accSeqIdx = 0;
  const sabreAccMatches = textoLimpo.matchAll(
    /\b([A-Z0-9]{2})[¥*](\d{10})\s*\/[^\/\n]*\/\s*(?:AOA|KZ)?\s*([0-9.,]+)\s*\/[^\n]*\n\s*\.\d+([A-ZÀ-Ú\s'-]+?)(?=\/|\n|$)/gi
  );
  for (const acc of sabreAccMatches) {
    const ciaCode = acc[1].toUpperCase();
    const prefix = AIRLINE_CODES[ciaCode]?.prefix || "";
    const tktNum = prefix ? `${prefix}-${acc[2]}` : acc[2];
    const valorAOA = normalizarPrecoAOA(acc[3]);
    const nomeAccTokens = acc[4].trim().toLowerCase().split(/\s+/).filter((t) => t.length >= 2);

    if (!tickets.includes(tktNum)) tickets.push(tktNum);
    if (!isNaN(valorAOA) && valorAOA > 0) precos.push(valorAOA);

    const paxAlvo =
      listaPax.find((p) => {
        const pTokens = p.nome.toLowerCase().split(/\s+/);
        return nomeAccTokens.length > 0 && nomeAccTokens.every((t) => pTokens.includes(t));
      }) || listaPax[accSeqIdx];

    if (paxAlvo) {
      paxAlvo.ticket = tktNum;
      if (!isNaN(valorAOA) && valorAOA > 0) paxAlvo.preco = valorAOA;
    }
    accSeqIdx++;
  }

  // 3.2 Galileo / PDF com espaços: "TKT: 047 0000 000000" ou "057 000 000 000 0"
  if (tickets.length === 0) {
    const tktSpacedMatches = textoLimpo.matchAll(
      /\b(057|118|047|235|176|157|071|045|749|220|082|074|147|083|075|125|006|001|016)[-\s]*(\d[\d\s-]{8,15}\d)\b/g
    );
    for (const sm of tktSpacedMatches) {
      const pref = sm[1];
      const digitos = sm[2].replace(/\D/g, "");
      if (digitos.length >= 10) {
        const t = `${pref}-${digitos.substring(0, 10)}`;
        if (!tickets.includes(t)) tickets.push(t);
      }
    }
  }

  // 3.3 Amadeus FA PAX: "FA PAX 057-2310255518/ETAF/..."
  if (tickets.length === 0) {
    for (const fa of textoLimpo.matchAll(/\bFA\s+PAX\s+(\d{3})-(\d{10})\b/gi)) {
      const t = `${fa[1]}-${fa[2]}`;
      if (!tickets.includes(t)) tickets.push(t);
    }
  }

  // 3.4 Labels explícitos de PDF
  if (tickets.length === 0) {
    const tktPdfMatches = textoLimpo.matchAll(
      /(?:N[ÚU]MERO\s+DO\s+BILHETE\s+ELETR[ÓO]NICO|RECIBO\(S\)\s+DE\s+BILHETE\(S\)[^\d]*|TICKET\s+NUMBER|NUM[ÉE]RO\s+DE\s+BILLET|E-TICKET\s+NO\.?)[\s:|]*(\d{3})[- ]?(\d{10})\b/gi
    );
    for (const t of tktPdfMatches) {
      const formatado = `${t[1]}-${t[2]}`;
      if (!tickets.includes(formatado)) tickets.push(formatado);
    }
  }

  // Associa o primeiro bilhete ao passageiro 0 caso ainda não tenha bilhete
  if (listaPax.length > 0 && tickets.length > 0 && !listaPax[0].ticket) {
    listaPax[0].ticket = tickets[0];
  }

  // 4. Preço Total em Kwanzas (AOA)
  if (precos.length === 0) {
    const costMatch =
      textoLimpo.match(/\bTOTAL\s+AOA\s+([0-9.,\s]+?)(?=\s|\n|$)/i) ||
      textoLimpo.match(/(?:Total\s+fare\s*\(Incl\.\s*TFC\)|Total\s+fare|Total\s+cost|Montant\s+total|TOTAL|VALOR|TARIFA)[^\d\n]*AOA\s*([0-9.,]+)/i) ||
      textoLimpo.match(/(?:tarifa|valor|pre[cç]o)[:\s]+([0-9.,\s]+)(?:AOA|KZ)/i);
    if (costMatch) {
      const v = normalizarPrecoAOA(costMatch[1]);
      if (!isNaN(v) && v > 0) precos.push(v);
    }
  }

  // 5. Extração Estruturada de Segmentos de Voo (Galileo *TE, Galileo *R, Sabre *A, Amadeus *A)
  const segmentos: SegmentoVooGDS[] = [];
  const regexSegmentoGDS =
      /(?:^|\n)\s*(?:OPEN|ARPT|CKIN|\d+\s*\.?)\s+([A-Z0-9]{2})\s*(\d{1,4})[A-Z]?\s+(?:[A-Z]\s+)?(\d{1,2})(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\s+(?:(?:[A-Z]{2}|[A-Z0-9])\s+)?([A-Z]{3})\s*([A-Z]{3})\b(?:\s+(?:OK|[A-Z]{2}\d\*?))?(?:\s+[#+-]?(\d{3,4}[AP]?))?(?:\s+[#+-]?(\d{3,4}[AP]?))?/gi;

  for (const seg of textoLimpo.matchAll(regexSegmentoGDS)) {
    const ciaCode = seg[1].toUpperCase();
    const vooNum = `${ciaCode} ${seg[2]}`;
    const dataIso = resolverDataCurta(seg[3], seg[4]);
    const orig = seg[5].toUpperCase();
    const dest = seg[6].toUpperCase();
    if (ALL_AIRPORTS.has(orig) && ALL_AIRPORTS.has(dest) && !MONTHS_EXCLUDE.has(orig) && !MONTHS_EXCLUDE.has(dest)) {
      segmentos.push({
        companhia: ciaCode,
        numeroVoo: vooNum,
        data: dataIso,
        origem: orig,
        destino: dest,
        horaPartida: normalizarHoraGDS(seg[7]),
        horaChegada: normalizarHoraGDS(seg[8]),
      });
    }
  }

  // 5.2 Vouchers PDF (ex: "16 Novembro 22:55 H Luanda ... 07:30 H ... LH0561 ... Duração 08:35 H")
  if (segmentos.length === 0) {
    const voucherLegRegex =
      /(\d{1,2})\s+(janeiro|fevereiro|março|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{2}:\d{2})\s*H\s+([A-Za-zÀ-ÿ\s.-]{2,35}?)\s+(\d{2}:\d{2})\s*H[\s\S]{1,120}?\b([A-Z0-9]{2})\s*0?(\d{2,4})\b/gi;
    for (const vm of textoLimpo.matchAll(voucherLegRegex)) {
      const dia = vm[1].padStart(2, "0");
      const mes = MAPA_MESES[vm[2].toLowerCase()] || "01";
      const ano = Number(mes) < mesRef ? anoRef + 1 : anoRef;
      const dataIso = `${ano}-${mes}-${dia}`;
      const horaPart = vm[3];
      const horaCheg = vm[5];
      const ciaCode = vm[6].toUpperCase();
      const vooNum = `${ciaCode} ${vm[7]}`;
      if (AIRLINE_CODES[ciaCode]) {
        segmentos.push({
          companhia: ciaCode,
          numeroVoo: vooNum,
          data: dataIso,
          origem: "",
          destino: "",
          horaPartida: horaPart,
          horaChegada: horaCheg,
        });
      }
    }
  }

  // 5.3 Bilhete Eletrónico Air France / KLM PDF (ex: "14OCT 16:40 Madri MAD ... 18:45 Paris CDG ... AF1601")
  if (segmentos.length === 0) {
    const afPdfRegex =
      /\b(\d{1,2})(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\s+(\d{2}:\d{2})\s+[A-Za-zÀ-ÿ\s.-]{2,30}?\b([A-Z]{3})\b[\s\S]{1,90}?\b(\d{2}:\d{2})(?:\s*\([^)]+\))?\s+[A-Za-zÀ-ÿ\s.-]{2,35}?\b([A-Z]{3})\b[\s\S]{1,80}?\b([A-Z0-9]{2})0?(\d{2,4})\b/gi;
    for (const afm of textoLimpo.matchAll(afPdfRegex)) {
      const dataIso = resolverDataCurta(afm[1], afm[2]);
      const horaPart = afm[3];
      const orig = afm[4].toUpperCase() === "LAD" ? "NBJ" : afm[4].toUpperCase();
      const horaCheg = afm[5];
      const dest = afm[6].toUpperCase() === "LAD" ? "NBJ" : afm[6].toUpperCase();
      const ciaCode = afm[7].toUpperCase();
      const vooNum = `${ciaCode} ${afm[8]}`;
      if (ALL_AIRPORTS.has(orig) && ALL_AIRPORTS.has(dest) && AIRLINE_CODES[ciaCode]) {
        segmentos.push({
          companhia: ciaCode,
          numeroVoo: vooNum,
          data: dataIso,
          origem: orig,
          destino: dest,
          horaPartida: horaPart,
          horaChegada: horaCheg,
        });
      }
    }
  }

  // 5.4 Travelport ViewTrip PDF (ex: "Deutsche Lufthansa AG (LH) 5577 ... PARTIDA 17:30 BRU ... CHEGADA 18:45 FRA")
  if (segmentos.length === 0) {
    const viewTripPdfRegex =
      /\(([A-Z0-9]{2})\)\s*0?(\d{2,4})\b[\s\S]{1,140}?\bPARTIDA\s+(\d{2}:\d{2})\s+([A-Z]{3})\b[\s\S]{1,90}?\bCHEGADA\s+(\d{2}:\d{2})\s+([A-Z]{3})\b/gi;
    for (const vtm of textoLimpo.matchAll(viewTripPdfRegex)) {
      const ciaCode = vtm[1].toUpperCase();
      const vooNum = `${ciaCode} ${vtm[2]}`;
      const horaPart = vtm[3];
      const orig = vtm[4].toUpperCase() === "LAD" ? "NBJ" : vtm[4].toUpperCase();
      const horaCheg = vtm[5];
      const dest = vtm[6].toUpperCase() === "LAD" ? "NBJ" : vtm[6].toUpperCase();
      if (ALL_AIRPORTS.has(orig) && ALL_AIRPORTS.has(dest) && AIRLINE_CODES[ciaCode]) {
        segmentos.push({
          companhia: ciaCode,
          numeroVoo: vooNum,
          data: "",
          origem: orig,
          destino: dest,
          horaPartida: horaPart,
          horaChegada: horaCheg,
        });
      }
    }
  }

  // 6. Companhia Aérea
  let companhia = "";
  if (tickets.length > 0) {
    const pref = tickets[0].substring(0, 3);
    if (PREFIX_TO_AIRLINE[pref]) companhia = PREFIX_TO_AIRLINE[pref];
  }
  if (!companhia) {
    const platingMatch = textoLimpo.match(/PLATING\s+CARRIER[\s:]+([A-Z0-9]{2})\b/i);
    if (platingMatch && AIRLINE_CODES[platingMatch[1].toUpperCase()]) {
      companhia = AIRLINE_CODES[platingMatch[1].toUpperCase()].nome;
    }
  }
  if (!companhia && segmentos.length > 0) {
    const code = segmentos[0].companhia;
    if (AIRLINE_CODES[code]) companhia = AIRLINE_CODES[code].nome;
  }
  if (!companhia) {
    if (textoLimpo.includes("ETHIOPIAN AIRLINES") || textoLimpo.includes("(ET)")) companhia = "Ethiopian Airlines";
    else if (textoLimpo.includes("Emirates") || /\bEK\s*\d{2,4}\b/i.test(textoLimpo)) companhia = "Emirates";
    else if (textoLimpo.includes("Lufthansa") || /\bLH\s*\d{2,4}\b/i.test(textoLimpo)) companhia = "Lufthansa";
    else if (textoLimpo.includes("LATAM") || /\bLA\s*\d{3,4}\b/i.test(textoLimpo)) companhia = "LATAM Airlines";
    else if (textoLimpo.includes("Airlink") || /\b4Z\s*\d{2,4}\b/i.test(textoLimpo)) companhia = "Airlink";
    else if (textoLimpo.includes("Air France") || textoLimpo.includes("AIRFRANCE") || /\bAF\s*\d{2,4}\b/i.test(textoLimpo)) companhia = "Air France";
    else if (textoLimpo.includes("Angola Airlines") || textoLimpo.includes("TAAG") || /\bDT\s*\d{2,4}\b/i.test(textoLimpo)) companhia = "TAAG";
    else if (textoLimpo.includes("TAP") || /\bTP\s*\d{2,4}\b/i.test(textoLimpo)) companhia = "TAP Air Portugal";
    else if (textoLimpo.includes("Turkish") || /\bTK\s*\d{2,4}\b/i.test(textoLimpo)) companhia = "Turkish Airlines";
    else if (textoLimpo.includes("Qatar") || /\bQR\s*\d{2,4}\b/i.test(textoLimpo)) companhia = "Qatar Airways";
  }

  // 7. Rota IATA
  let rota = "";
  const textoNorm = textoLimpo.replace(/\bLAD\b/g, "NBJ").replace(/\bNOJ\b/g, "NBJ");

  // 7.1 Se extraiu segmentos de voo GDS, calcula rota exata ignorando escalas
  const segsComIata = segmentos.filter((s) => s.origem && s.destino);
  if (segsComIata.length > 0) {
    rota = calcularRotaDePares(segsComIata.map((s) => ({ orig: s.origem, dest: s.destino })));
  }

  // 7.2 Vouchers direcionais: "LUANDA (NBJ) → ANTALYA (AYT)"
  const dirHeaders = [...textoNorm.matchAll(/([A-Za-zÀ-ÿ\s]{2,35})\(([A-Z]{3})\)\s*[→➔\->]+\s*([A-Za-zÀ-ÿ\s]{2,35})\(([A-Z]{3})\)/g)]
    .filter((m) => ALL_AIRPORTS.has(m[2].toUpperCase()) && ALL_AIRPORTS.has(m[4].toUpperCase()));

  if (!rota && dirHeaders.length > 0) {
    rota = calcularRotaDePares(
      dirHeaders.map((m) => ({ orig: m[2].toUpperCase(), dest: m[4].toUpperCase() }))
    );
  }

  // 7.3 Emirates Legs
  if (!rota) {
    const emiratesLegs = [...textoNorm.matchAll(/Leg\s*\d+\s*of\s*\d+\s*\|\s*[A-Za-z\s]+\(([A-Z]{3})\)\s*to\s*[A-Za-z\s]+\(([A-Z]{3})\)/gi)];
    if (emiratesLegs.length > 0) {
      rota = calcularRotaDePares(
        emiratesLegs.map((m) => ({ orig: m[1].toUpperCase(), dest: m[2].toUpperCase() }))
      );
    }
  }

  // 7.4 Pares IATA de 6 letras no texto (ex: MADLIS, NBJCDG)
  if (!rota) {
    const pares6: Array<{ orig: string; dest: string }> = [];
    for (const m of textoNorm.matchAll(/\b([A-Z]{3})([A-Z]{3})\b/g)) {
      const o = m[1].toUpperCase();
      const d = m[2].toUpperCase();
      if (o !== d && ALL_AIRPORTS.has(o) && ALL_AIRPORTS.has(d) && !MONTHS_EXCLUDE.has(o) && !MONTHS_EXCLUDE.has(d)) {
        pares6.push({ orig: o, dest: d });
      }
    }
    if (pares6.length > 0) {
      rota = calcularRotaDePares(pares6);
    }
  }

  // 7.5 Parênteses IATA "(NBJ) ... (LIS)"
  if (!rota) {
    const validParen = [...textoNorm.matchAll(/\(([A-Z]{3})\)/g)]
      .map((m) => m[1].toUpperCase())
      .filter((c) => ALL_AIRPORTS.has(c) && !MONTHS_EXCLUDE.has(c));
    if (validParen.length >= 2) {
      const orig = validParen[0];
      const ultimo = validParen[validParen.length - 1];
      if (orig === ultimo) {
        const intermediarios = validParen.slice(1, -1).filter((x) => x !== orig && !HUBS_CONEXAO.has(x));
        const destino = intermediarios.length > 0 ? intermediarios[0] : validParen[1];
        rota = `${orig}/${destino}/${orig}`;
      } else {
        rota = `${orig}/${ultimo}`;
      }
    }
  }

  // 7.6 Nomes de cidades (Trip.com / vouchers)
  if (!rota) {
    const dashMatches = [...textoLimpo.matchAll(/\b(Johannesburg|Bulawayo|Cape Town|Harare|Luanda|Lisbon|Lisboa|Dubai|Miami|Paris|Madrid|Saurimo|Windhoek|Sao Paulo|Antalya)\b\s*-\s*\b(Johannesburg|Bulawayo|Cape Town|Harare|Luanda|Lisbon|Lisboa|Dubai|Miami|Paris|Madrid|Saurimo|Windhoek|Sao Paulo|Antalya)\b/gi)];
    if (dashMatches.length > 0) {
      const paresCidades = dashMatches
        .map((m) => ({
          orig: CITY_TO_IATA[m[1].toUpperCase()] || "",
          dest: CITY_TO_IATA[m[2].toUpperCase()] || "",
        }))
        .filter((p) => p.orig && p.dest);
      if (paresCidades.length > 0) rota = calcularRotaDePares(paresCidades);
    }
  }

  // 8. Datas de Ida & Regresso + Voos/Horários
  let dataIda = "";
  let dataVolta = "";
  let vooIda: string | undefined;
  let horaIda: string | undefined;
  let vooVolta: string | undefined;
  let horaVolta: string | undefined;

  if (segmentos.length > 0) {
    if (segmentos[0].data) dataIda = segmentos[0].data;
    vooIda = segmentos[0].numeroVoo;
    horaIda = segmentos[0].horaPartida;

    const isRoundTrip = Boolean(rota && rota.split("/").length === 3);
    if (isRoundTrip && segmentos.length >= 2) {
      const destinoPrincipal = rota.split("/")[1];
      const segRetorno =
        segmentos.find((s, idx) => idx > 0 && s.origem === destinoPrincipal) ||
        segmentos[Math.floor(segmentos.length / 2)];
      if (segRetorno) {
        if (segRetorno.data) dataVolta = segRetorno.data;
        vooVolta = segRetorno.numeroVoo;
        horaVolta = segRetorno.horaPartida;
      }
    }
  }

  // Fallback PDF para número de voo e hora (ex: DT 650 ... 22:30)
  if (!vooIda || !horaIda) {
    const pdfVoos: Array<{ voo: string; hora?: string }> = [];
    for (const m of textoLimpo.matchAll(/\b([A-Z0-9]{2})\s*(\d{2,4})\b[\s\S]{0,90}?\b([01]\d|2[0-3]):([0-5]\d)\b/g)) {
      const cia = m[1].toUpperCase();
      if (AIRLINE_CODES[cia]) {
        const vooCode = `${cia} ${m[2]}`;
        const horaStr = `${m[3]}:${m[4]}`;
        if (!pdfVoos.some((v) => v.voo === vooCode && v.hora === horaStr)) {
          pdfVoos.push({ voo: vooCode, hora: horaStr });
        }
      }
    }
    if (pdfVoos.length > 0) {
      if (!vooIda) vooIda = pdfVoos[0].voo;
      if (!horaIda) horaIda = pdfVoos[0].hora;
      const isRoundTripPdf = Boolean(rota && rota.split("/").length === 3);
      if (isRoundTripPdf && pdfVoos.length >= 2) {
        const ret = pdfVoos[Math.floor(pdfVoos.length / 2)];
        if (!vooVolta) vooVolta = ret.voo;
        if (!horaVolta) horaVolta = ret.hora;
      }
    }
  }

  if (!dataIda && dirHeaders.length >= 2) {
    const idxIda = dirHeaders[0].index ?? 0;
    const idxVolta = dirHeaders[1].index ?? idxIda;
    const datasIda = extrairDatasDeSecao(textoLimpo.slice(idxIda, idxVolta), anoRef, mesRef, isoEmissao);
    const datasVolta = extrairDatasDeSecao(textoLimpo.slice(idxVolta), anoRef, mesRef, isoEmissao);
    if (datasIda.length > 0) dataIda = datasIda[0];
    if (datasVolta.length > 0) dataVolta = datasVolta[0];
  }

  if (!dataIda) {
    const mLegs = [...textoLimpo.matchAll(/Leg\s*(\d+)\s*of\s*(\d+)\s*\|[^\n]*?Departure\s*(\d{1,2})([A-Za-z]{3})(\d{4})/gi)];
    if (mLegs.length > 0) {
      const totalLegs = parseInt(mLegs[0][2], 10);
      const d1 = parseInt(mLegs[0][3], 10);
      const m1 = MAPA_MESES[mLegs[0][4].toLowerCase()] || "12";
      dataIda = `${mLegs[0][5]}-${m1}-${d1 < 10 ? `0${d1}` : d1}`;

      if (totalLegs >= 2 && mLegs.length >= Math.floor(totalLegs / 2) + 1) {
        const retLeg = mLegs[Math.floor(totalLegs / 2)];
        const dv = parseInt(retLeg[3], 10);
        const mv = MAPA_MESES[retLeg[4].toLowerCase()] || "01";
        dataVolta = `${retLeg[5]}-${mv}-${dv < 10 ? `0${dv}` : dv}`;
      }
    }
  }

  if (!dataIda) {
    const datasGerais = extrairDatasDeSecao(textoLimpo, anoRef, mesRef, isoEmissao);
    const isRoundTrip = Boolean(rota && rota.split("/").length === 3);

    if (datasGerais.length === 1) {
      dataIda = datasGerais[0];
    } else if (datasGerais.length >= 2) {
      dataIda = datasGerais[0];
      if (isRoundTrip) {
        dataVolta = datasGerais.length === 2 ? datasGerais[1] : datasGerais[Math.floor(datasGerais.length / 2)];
      }
    }
  }

  if (dataIda && dataVolta && dataVolta < dataIda) {
    const anoIda = Number(dataIda.slice(0, 4));
    const restoVolta = dataVolta.slice(4);
    const candidataMesmoAno = `${anoIda}${restoVolta}`;
    dataVolta = candidataMesmoAno >= dataIda ? candidataMesmoAno : `${anoIda + 1}${restoVolta}`;
  }

  // 9. Contactos (Sabre PHONES / EMAIL ADDRESS com quebra de linha, Amadeus APM/APE, PDFs)
  let telefone = "";
  const matchTel = textoLimpo.match(/(?:LAD|AO)?244[-\s]?(\d{9})|\b(\+244\s*9\d{8})\b|\b(9\d{8})\b/);
  if (matchTel) {
    const rawTel = matchTel[1] || matchTel[2] || matchTel[3] || "";
    const digitos = rawTel.replace(/\D/g, "");
    const telCand = digitos.length === 9 ? `+244${digitos}` : rawTel;
    if (!/(924777171|946909181|939276496)$/.test(digitos)) telefone = telCand;
  }

  let email = "";
  // Reconstrói e-mails Sabre delimitados por ¥...¥ mesmo que quebrem de linha a meio
  const sabreEmailBlock = textoLimpo.match(/¥([a-zA-Z0-9._%+\-\s\n]+@[a-zA-Z0-9.\-\s\n]+\.[a-zA-Z]{2,6})¥/);
  if (sabreEmailBlock) {
    email = sabreEmailBlock[1].replace(/\s+/g, "").toLowerCase();
  } else {
    const matchEmail = textoLimpo.match(/\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/);
    if (matchEmail && !matchEmail[1].toLowerCase().endsWith("@luandagate.com")) email = matchEmail[1].toLowerCase();
  }

  const bagagemDetectada = extrairBagagemDoTexto(textoLimpo);
  const primeiroPax = listaPax[0]?.nome || "";
  const primeiroTkt = listaPax[0]?.ticket || tickets[0] || "";
  const precoFinal = listaPax[0]?.preco ?? (precos.length > 0 ? precos[0] : null);
  const servicoDetectado: "Emissão" | "Reserva" = primeiroTkt ? "Emissão" : "Reserva";

  return {
    pnr,
    numeroBilhete: primeiroTkt,
    passageiro: primeiroPax,
    passageiros: listaPax,
    servico: servicoDetectado,
    companhia,
    rota,
    dataIda,
    dataVolta,
    vooIda,
    horaIda,
    vooVolta,
    horaVolta,
    bagagem: bagagemDetectada,
    segmentos,
    preco: precoFinal,
    telefone,
    email,
    textoOriginal: texto,
  };
}

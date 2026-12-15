"use client";
import DatePickerCustom from "@/components/DatePickerCustom";
import SelectCustom from "@/components/SelectCustom";
import { useEscapeModal } from "@/lib/useEscapeModal";
import { GRUPOS_CORPORATIVOS_B2B, resolverGrupoCorporativo, obterNomeGrupoPorJid } from "@/lib/gruposCorporativos";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useMemo, useRef, useEffect } from "react";
import { parsearTextoGDS, type DadosPassageiroGDS } from "@/lib/gdsParser";
import { useToast } from "@/components/ToastProvider";

const Icons = {
  Terminal: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="4 17 10 11 4 5" />
      <line x1="12" y1="19" x2="20" y2="19" />
    </svg>
  ),
  UploadCloud: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
      <path d="M12 12v9" /><path d="m16 16-4-4-4 4" />
    </svg>
  ),
  Close: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Check: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  UserCheck: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <polyline points="16 11 18 13 22 9" />
    </svg>
  ),
  UserPlus: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <line x1="19" y1="8" x2="19" y2="14" />
      <line x1="22" y1="11" x2="16" y2="11" />
    </svg>
  ),
  Users: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  Building: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="16" height="20" x="4" y="2" rx="2" ry="2" />
      <path d="M9 22v-4h6v4" /><path d="M8 6h.01" /><path d="M16 6h.01" /><path d="M8 10h.01" /><path d="M16 10h.01" /><path d="M8 14h.01" /><path d="M16 14h.01" />
    </svg>
  ),
  AlertTriangle: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  LayerGroup: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" />
    </svg>
  ),
  Loader: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "gdsSpin 0.8s linear infinite" }}>
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  ),
};

const MESES_MAP: Record<string, string> = {
  jan: "01", janeiro: "01", january: "01",
  fev: "02", fevereiro: "02", february: "02", feb: "02",
  mar: "03", março: "03", marco: "03", march: "03",
  abr: "04", abril: "04", april: "04", apr: "04",
  mai: "05", maio: "05", may: "05",
  jun: "06", junho: "06", june: "06",
  jul: "07", julho: "07", july: "07",
  ago: "08", agosto: "08", august: "08", aug: "08",
  set: "09", setembro: "09", september: "09", sep: "09",
  out: "10", outubro: "10", october: "10", oct: "10",
  nov: "11", novembro: "11", november: "11",
  dez: "12", dezembro: "12", december: "12", dec: "12",
};

const AEROPORTOS_NOMES: Record<string, string> = {
  johannesburg: "JNB", bulawayo: "BUQ", luanda: "NBJ", lisbon: "LIS",
  lisboa: "LIS", dubai: "DXB", miami: "MIA", paris: "CDG", madrid: "MAD",
  madri: "MAD", havana: "HAV", panama: "PTY", "cape town": "CPT", saurimo: "VHC",
  antalya: "AYT", frankfurt: "FRA"
};

const PALAVRAS_IGNORADAS_PNR = new Set([
  "LUANDA", "ELECTR", "TICKET", "BILHET", "FLIGHT", "NUMBER", "STATUS",
  "DEPART", "ARRIVE", "RETURN", "SYSTEM", "PERSON", "CLIENT", "AGENCY",
  "TRAVEL", "RECEIP", "RECORD", "NOTICE", "ANGOLA", "EMIRAT", "AIRLIN", "AIRFRA"
]);

type CandidatoCliente = {
  id: string;
  nome: string;
  telefone?: string;
  email?: string;
  score: number;
};

function capitalizarNome(str: string): string {
  if (!str) return "";
  return str
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      if (["de", "da", "do", "dos", "das", "e"].includes(w)) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(" ");
}

function formatarNomeGDS(raw: string): string {
  if (!raw) return "";
  const limpo = raw
    .replace(/^(?:Ticket Number|N[úu]mero do bilhete|Passageiro|Passenger name|Name)\s*[:\|]?\s*/i, "")
    .replace(/\b(MR|MRS|MS|MSTR|MISS|DR|PROF)\b/gi, "")
    .replace(/(MR|MRS|MS|MSTR|MISS)$/i, "")
    .replace(/[\(\)\*\:]/g, "")
    .replace(/Issued by.*/i, "")
    .replace(/Check-in.*/i, "")
    .replace(/Adulto.*/i, "")
    .replace(/Adult.*/i, "")
    .trim();

  if (limpo.includes("/")) {
    const partes = limpo.split("/").map((p) => p.trim());
    const sobrenome = partes[0].replace(/(MR|MRS|MS|MSTR|MISS)$/i, "").trim();
    const nome = (partes[1] || "").replace(/(MR|MRS|MS|MSTR|MISS)$/i, "").trim();
    return capitalizarNome(`${nome} ${sobrenome}`);
  }
  if (limpo.includes(",")) {
    const partes = limpo.split(",").map((p) => p.trim());
    const sobrenome = partes[0].replace(/(MR|MRS|MS|MSTR|MISS)$/i, "").trim();
    const nome = (partes[1] || "").replace(/(MR|MRS|MS|MSTR|MISS)$/i, "").trim();
    return capitalizarNome(`${nome} ${sobrenome}`);
  }
  return capitalizarNome(limpo);
}

function extrairPassageiroMultiFormato(texto: string): string {
  const matchTrip = texto.match(/([A-Z\s]+?)\s*\(First name\)\s*([A-Z\s]+?)\s*\(Last name\)/i);
  if (matchTrip) {
    return capitalizarNome(`${matchTrip[1].trim()} ${matchTrip[2].trim()}`);
  }

  const matchAfKathy = texto.match(/PASSAGEIROS\s+PASSENGERS[\s\S]*?(?:Ticket Number|N[úu]mero do bilhete)?\s+([A-Z\s]+?)\s*\((?:Adulto|Adult)/i);
  if (matchAfKathy) {
    return formatarNomeGDS(matchAfKathy[1].trim());
  }

  const matchAfYordanka = texto.match(/(?:PREPARADO PARA|PREPARED FOR)\s+([A-Z\s\/]+?)(?:\s+C[OÓ]DIGO|\s+AIRLINE|\n|\r|$)/i);
  if (matchAfYordanka) {
    return formatarNomeGDS(matchAfYordanka[1].trim());
  }

  const matchEmirates = texto.match(/Passenger name\s+([A-Z\s\/]+?)(?:\s+Your booking|\s+Issued by|\s+AGT|\n|\r|$)/i);
  if (matchEmirates) {
    return formatarNomeGDS(matchEmirates[1].trim());
  }

  const matchTravelport = texto.match(/PASSAGEIROS\s+Nome(?:\s+N[úu]mero do bilhete eletr[oó]nico)?\s+([A-Z\s,]+?)(?:\s+MR|\s+MRS|\s+MS|\d{13}|\n|\r|$)/i);
  if (matchTravelport) {
    return formatarNomeGDS(matchTravelport[1].trim());
  }

  const matchPadrao = texto.match(/Passageiro[:\s\|]+([A-Z\s\/]{3,45})(?:\s+MR|\s+MRS|\s+MS|\s+LUANDA|\s+SAURIMO|\s+NBJ|\s+VHC|\n|\r|$)/i);
  if (matchPadrao) {
    return formatarNomeGDS(matchPadrao[1].trim());
  }

  return "";
}

function extrairPnrMultiFormato(texto: string): string {
  const matchChave =
    texto.match(/(?:Your booking reference|C[oó]digo de Reserva|Booking reference|Airline reservation code|Airline Booking Reference|Localizador|Booking ref|O seu c[oó]digo de reserva|R[eé]f[eé]rence de votre r[eé]servation)[:\s\|]+([A-Z0-9]{5,8})\b/i) ||
    texto.match(/CODIGO DA RESERVA[:\s\|]+([A-Z0-9]{5,8})\b/i);

  if (matchChave) {
    const cand = matchChave[1].toUpperCase().trim();
    if (!PALAVRAS_IGNORADAS_PNR.has(cand)) return cand;
  }

  const matchTripPnr = texto.match(/Economy\s+\d{3}[-\s]?\d{10}\s+([A-Z0-9]{6})\b/i);
  if (matchTripPnr && !PALAVRAS_IGNORADAS_PNR.has(matchTripPnr[1].toUpperCase())) {
    return matchTripPnr[1].toUpperCase();
  }

  const matchTerminal = texto.match(/\b([A-Z0-9]{6})\b/g);
  if (matchTerminal) {
    for (const c of matchTerminal) {
      const up = c.toUpperCase();
      if (!PALAVRAS_IGNORADAS_PNR.has(up) && !/^\d+$/.test(up) && /[A-Z]/.test(up) && /[0-9]/.test(up)) {
        return up;
      }
    }
  }

  return "";
}

function extrairBilheteMultiFormato(texto: string): string {
  const matchAfEspacado = texto.match(/\b(057|176|118|047|749|202|074|006|220)\s+(\d{3})\s+(\d{3})\s+(\d{3})\s+(\d)\b/);
  if (matchAfEspacado) {
    const raw = matchAfEspacado[0].replace(/\s+/g, "");
    return `${raw.substring(0, 3)}-${raw.substring(3, 13)}`;
  }

  const match =
    texto.match(/N[úu]mero do bilhete eletr[óo]nico[:\s\|]+(\d{3}[-\s]?\d{10})/i) ||
    texto.match(/(?:e-?ticket(?:\s*no\.?)?|ticket number|bilhete|ticket)[:\s\|]+(\d{3}[-\s]?\d{10}|\d{13,14})/i) ||
    texto.match(/\b(118|047|176|057|202|074|006|749|220)[-\s]?(\d{10})\b/) ||
    texto.match(/\b\d{13,14}\b/);

  if (!match) return "";
  const dig = match[0].replace(/\D/g, "");
  if (dig.length >= 13) {
    return `${dig.substring(0, 3)}-${dig.substring(3, 13)}`;
  }
  return match[0].trim();
}

function extrairCompanhiaMultiFormato(texto: string, bilhete: string): string {
  const bLimpo = bilhete.replace(/\D/g, "");
  if (bLimpo.startsWith("176") || /Emirates|EK\s*\d/i.test(texto)) return "Emirates";
  if (bLimpo.startsWith("057") || /Air France|AF\s*\d/i.test(texto)) return "Air France";
  if (bLimpo.startsWith("749") || /Airlink|4Z\s*\d/i.test(texto)) return "Airlink";
  if (bLimpo.startsWith("047") || /TAP|TP\s*\d/i.test(texto)) return "TAP Air Portugal";
  if (bLimpo.startsWith("118") || /TAAG|Angola Airlines|DT\s*\d/i.test(texto)) return "TAAG";
  if (bLimpo.startsWith("220") || /Lufthansa|LH\s*\d/i.test(texto)) return "Lufthansa";
  if (/Ethiopian|ET\s*\d/i.test(texto)) return "Ethiopian Airlines";
  if (/Turkish|TK\s*\d/i.test(texto)) return "Turkish Airlines";
  if (/Qatar|QR\s*\d/i.test(texto)) return "Qatar Airways";
  return "TAAG";
}

function extrairRotaMultiFormato(texto: string): string {
  if (!texto) return "";

  const emiratesLegs = [...texto.matchAll(/Leg \d of \d\s*\|\s*([A-Za-z\s]+)\s*\(([A-Z]{3})\)\s*to\s*([A-Za-z\s]+)\s*\(([A-Z]{3})\)/gi)];
  if (emiratesLegs.length >= 2) {
    const orig = emiratesLegs[0][2].toUpperCase() === "LAD" ? "NBJ" : emiratesLegs[0][2].toUpperCase();
    const midIdx = Math.floor(emiratesLegs.length / 2) - 1;
    const turnaround = emiratesLegs[midIdx >= 0 ? midIdx : 0][4].toUpperCase();
    const finalDest = emiratesLegs[emiratesLegs.length - 1][4].toUpperCase() === "LAD" ? "NBJ" : emiratesLegs[emiratesLegs.length - 1][4].toUpperCase();
    if (orig === finalDest) return `${orig}/${turnaround}/${orig}`;
    return `${orig}/${turnaround}`;
  }

  const matchFareCalc = texto.match(/Fare calculation[\s\S]*?\b(LAD|NBJ)\b[\s\S]*?\b(MIA|DXB|JNB|LIS|OPO|GRU|HAV|CPT|AYT)\b[\s\S]*?\b(LAD|NBJ)\b/i);
  if (matchFareCalc) {
    const dest = matchFareCalc[2].toUpperCase();
    return `NBJ/${dest}/NBJ`;
  }

  const tripCities = [...texto.matchAll(/\b(Johannesburg|Bulawayo|Harare|Luanda|Lisbon|Lisboa|Dubai|Miami|Paris|Madrid|Cape Town|Saurimo|Windhoek|Sao Paulo|Antalya)\s*-\s*(Johannesburg|Bulawayo|Harare|Luanda|Lisbon|Lisboa|Dubai|Miami|Paris|Madrid|Cape Town|Saurimo|Windhoek|Sao Paulo|Antalya)\b/gi)];
  if (tripCities.length >= 2) {
    const c1 = AEROPORTOS_NOMES[tripCities[0][1].toLowerCase()];
    const c2 = AEROPORTOS_NOMES[tripCities[0][2].toLowerCase()];
    const c3 = AEROPORTOS_NOMES[tripCities[1][1].toLowerCase()];
    const c4 = AEROPORTOS_NOMES[tripCities[1][2].toLowerCase()];
    if (c1 && c2 && c3 && c4) {
      if (c1 === c4 && c2 === c3) return `${c1}/${c2}/${c1}`;
    }
  } else if (tripCities.length === 1) {
    const c1 = AEROPORTOS_NOMES[tripCities[0][1].toLowerCase()];
    const c2 = AEROPORTOS_NOMES[tripCities[0][2].toLowerCase()];
    if (c1 && c2) return `${c1}/${c2}`;
  }

  if (/AIR\s*FRANCE|AF\d{3,4}|A[ée]roport Charles de Gaulle/i.test(texto)) {
    const afIatas = [...texto.matchAll(/\b(MAD|CDG|NBJ|LIS|HAV|PTY|JNB|LAD)\b/g)]
      .map((m) => (m[1].toUpperCase() === "LAD" ? "NBJ" : m[1].toUpperCase()));

    const distinctAf: string[] = [];
    for (const code of afIatas) {
      if (distinctAf.length === 0 || distinctAf[distinctAf.length - 1] !== code) {
        distinctAf.push(code);
      }
    }

    if (distinctAf.includes("MAD") && distinctAf.includes("NBJ")) {
      if (distinctAf[0] === "MAD" && distinctAf[distinctAf.length - 1] === "MAD") return "MAD/NBJ/MAD";
      return "NBJ/MAD/NBJ";
    }
    if (distinctAf.includes("LIS") && distinctAf.includes("NBJ")) {
      if (distinctAf[0] === "LIS" && distinctAf[distinctAf.length - 1] === "LIS") return "LIS/NBJ/LIS";
      if (distinctAf[0] === "NBJ" && distinctAf[distinctAf.length - 1] === "NBJ") return "NBJ/LIS/NBJ";
      return `${distinctAf[0]}/${distinctAf[distinctAf.length - 1]}`;
    }
    if (distinctAf.includes("HAV") && distinctAf.includes("NBJ")) {
      return "NBJ/HAV/NBJ";
    }
  }

  const matchAte = texto.match(/\(([A-Z]{3})\)\s*at[ée]\s*.*?\(([A-Z]{3})\)/i);
  if (matchAte) {
    return `${matchAte[1].toUpperCase()}/${matchAte[2].toUpperCase()}`;
  }

  const textoNorm = texto.replace(/\bNOJ\b/g, "NBJ");
  const matchVoucherPairs = [...textoNorm.matchAll(/([A-Za-zÀ-ÿ\s]+)\s*\(([A-Z]{3})\)\s*[→➔\->\/\s]*\s*([A-Za-zÀ-ÿ\s]+)\s*\(([A-Z]{3})\)/gi)];
  const validPairs = matchVoucherPairs.filter((m) => {
    const c1 = m[2].toUpperCase();
    const c2 = m[4].toUpperCase();
    return c1 !== c2 && /^[A-Z]{3}$/.test(c1) && /^[A-Z]{3}$/.test(c2);
  });

  if (validPairs.length >= 2) {
    const s1Orig = validPairs[0][2].toUpperCase();
    const s1Dest = validPairs[0][4].toUpperCase();
    const s2Orig = validPairs[1][2].toUpperCase();
    const s2Dest = validPairs[1][4].toUpperCase();
    if (s1Orig === s2Dest && s1Dest === s2Orig) {
      return `${s1Orig}/${s1Dest}/${s1Orig}`;
    }
    return `${s1Orig}/${s1Dest}`;
  } else if (validPairs.length === 1) {
    return `${validPairs[0][2].toUpperCase()}/${validPairs[0][4].toUpperCase()}`;
  }

  // Formato Travelport/ViewTrip: "Confirmed NBJ LUANDA DR A NETO, ANGOLA CPT CAPE TOWN, SOUTH AFRICA"
  const travelportBlocks = [
    ...texto.matchAll(
      /\b(?:Confirmed|Confirmado)\s+([A-Z]{3})\s+[A-Z]{3,}(?:[\s,]+[A-Z.]{2,}){1,6}\s+([A-Z]{3})\s+[A-Z]{3,}/g
    ),
  ];
  if (travelportBlocks.length >= 2) {
    const o1 = travelportBlocks[0][1] === "LAD" ? "NBJ" : travelportBlocks[0][1];
    const d1 = travelportBlocks[0][2] === "LAD" ? "NBJ" : travelportBlocks[0][2];
    const d2 = travelportBlocks[travelportBlocks.length - 1][2] === "LAD" ? "NBJ" : travelportBlocks[travelportBlocks.length - 1][2];
    if (o1 === d2 && o1 !== d1) return `${o1}/${d1}/${o1}`;
    if (o1 !== d1) return `${o1}/${d1}`;
  } else if (travelportBlocks.length === 1) {
    const o1 = travelportBlocks[0][1] === "LAD" ? "NBJ" : travelportBlocks[0][1];
    const d1 = travelportBlocks[0][2] === "LAD" ? "NBJ" : travelportBlocks[0][2];
    if (o1 !== d1) return `${o1}/${d1}`;
  }

  const matchIataSlash = texto.match(/\b([A-Z]{3})\s*[\/\-➔→]\s*([A-Z]{3})\b/);
  if (matchIataSlash) {
    return `${matchIataSlash[1].toUpperCase()}/${matchIataSlash[2].toUpperCase()}`;
  }

  return "";
}

function extrairListaDatasBloco(
  bloco: string,
  anoRef: number,
  mesRef: number,
  isoEmissao?: string
): string[] {
  const datasIso: string[] = [];

  const resolverAno = (mesStr: string): string => {
    const mNum = Number(mesStr);
    if (!isNaN(mNum) && mNum < mesRef) return String(anoRef + 1);
    return String(anoRef);
  };

  const regexGdsFull = /\b(\d{1,2})(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)(202[4-9])\b/gi;
  let m;
  while ((m = regexGdsFull.exec(bloco)) !== null) {
    const dia = m[1].padStart(2, "0");
    const mes = MESES_MAP[m[2].toLowerCase()];
    const iso = `${m[3]}-${mes}-${dia}`;
    if (iso !== isoEmissao && !datasIso.includes(iso)) datasIso.push(iso);
  }

  const regexGdsShort = /\b(\d{1,2})(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\b/gi;
  while ((m = regexGdsShort.exec(bloco)) !== null) {
    const dia = m[1].padStart(2, "0");
    const mes = MESES_MAP[m[2].toLowerCase()];
    const iso = `${resolverAno(mes)}-${mes}-${dia}`;
    if (iso !== isoEmissao && !datasIso.includes(iso)) datasIso.push(iso);
  }

  const regexEn = /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),\s+(202[4-9])\b/gi;
  while ((m = regexEn.exec(bloco)) !== null) {
    const mes = MESES_MAP[m[1].toLowerCase()];
    const dia = m[2].padStart(2, "0");
    const iso = `${m[3]}-${mes}-${dia}`;
    if (iso !== isoEmissao && !datasIso.includes(iso)) datasIso.push(iso);
  }

  const regexPt = /\b(\d{1,2})\s*(?:de\s+)?(janeiro|fevereiro|março|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)(?:\s+(202[4-9]))?\b/gi;
  while ((m = regexPt.exec(bloco)) !== null) {
    const dia = m[1].padStart(2, "0");
    const mes = MESES_MAP[m[2].toLowerCase()];
    if (mes) {
      const ano = m[3] || resolverAno(mes);
      const iso = `${ano}-${mes}-${dia}`;
      if (iso !== isoEmissao && !datasIso.includes(iso)) datasIso.push(iso);
    }
  }

  const regexNum = /\b(\d{1,2})[\/\-](\d{1,2})[\/\-](202[4-9])\b/g;
  while ((m = regexNum.exec(bloco)) !== null) {
    const dia = m[1].padStart(2, "0");
    const mes = m[2].padStart(2, "0");
    const iso = `${m[3]}-${mes}-${dia}`;
    if (iso !== isoEmissao && !datasIso.includes(iso)) datasIso.push(iso);
  }

  return datasIso;
}

function extrairDatasMultiFormato(texto: string): { ida?: string; volta?: string } {
  const agora = new Date();
  let anoRef = agora.getFullYear();
  let mesRef = agora.getMonth() + 1;
  let isoEmissao: string | undefined;

  const matchEmissao = texto.match(/Data de Emiss[aã]o[:\s\|]+(\d{1,2})[\/\-](\d{1,2})[\/\-](202[4-9])/i);
  if (matchEmissao) {
    anoRef = Number(matchEmissao[3]);
    mesRef = Number(matchEmissao[2]);
    isoEmissao = `${matchEmissao[3]}-${matchEmissao[2].padStart(2, "0")}-${matchEmissao[1].padStart(2, "0")}`;
  }

  // 1. Vouchers com cabeçalhos direcionais (ex: "LUANDA (NBJ) → ANTALYA (AYT)" e "ANTALYA (AYT) → LUANDA (NBJ)")
  const regexCabecalhoDirecional = /[A-Za-zÀ-ÿ\s]{2,35}\([A-Z]{3}\)\s*[→➔\->]+\s*[A-Za-zÀ-ÿ\s]{2,35}\([A-Z]{3}\)/g;
  const cabecalhos = [...texto.matchAll(regexCabecalhoDirecional)];
  if (cabecalhos.length >= 2) {
    const idxIda = cabecalhos[0].index ?? 0;
    const idxVolta = cabecalhos[1].index ?? idxIda;
    const blocoIda = texto.slice(idxIda, idxVolta);
    const blocoVolta = texto.slice(idxVolta);

    const datasIda = extrairListaDatasBloco(blocoIda, anoRef, mesRef, isoEmissao);
    const datasVolta = extrairListaDatasBloco(blocoVolta, anoRef, mesRef, isoEmissao);

    if (datasIda.length > 0 && datasVolta.length > 0) {
      return { ida: datasIda[0], volta: datasVolta[0] };
    }
  }

  // 2. Bilhetes Emirates com "Leg 1 of N" ... "Leg N of N"
  const emiratesLegs = [...texto.matchAll(/Leg (\d+) of (\d+)\s*\|\s*([A-Za-z\s]+)\s*\(([A-Z]{3})\)\s*to\s*([A-Za-z\s]+)\s*\(([A-Z]{3})\)/gi)];
  if (emiratesLegs.length >= 2) {
    const idxLeg1 = emiratesLegs[0].index ?? 0;
    const idxRetorno = emiratesLegs[Math.floor(emiratesLegs.length / 2)].index ?? idxLeg1;
    const datasIda = extrairListaDatasBloco(texto.slice(idxLeg1, idxRetorno), anoRef, mesRef, isoEmissao);
    const datasVolta = extrairListaDatasBloco(texto.slice(idxRetorno), anoRef, mesRef, isoEmissao);
    if (datasIda.length > 0 && datasVolta.length > 0) {
      return { ida: datasIda[0], volta: datasVolta[0] };
    }
  }

  // 3. Linhas brutas de GDS Terminal com pares IATA de 6 letras (ex: 16NOV ... NBJFRA / 22NOV ... AYTFRA)
  const segsGds = [...texto.matchAll(/\b(\d{1,2})(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\b[\s\S]{0,25}?\b([A-Z]{3})([A-Z]{3})\b/gi)];
  if (segsGds.length >= 2) {
    const toIso = (diaStr: string, mesStr: string) => {
      const m = MESES_MAP[mesStr.toLowerCase()];
      const a = Number(m) < mesRef ? anoRef + 1 : anoRef;
      return `${a}-${m}-${diaStr.padStart(2, "0")}`;
    };
    const origInicial = segsGds[0][3].toUpperCase();
    const destFinal = segsGds[segsGds.length - 1][4].toUpperCase();
    const dataPrimeira = toIso(segsGds[0][1], segsGds[0][2]);

    if (origInicial === destFinal) {
      const idxMeio = Math.floor(segsGds.length / 2);
      const dataVoltaGds = toIso(segsGds[idxMeio][1], segsGds[idxMeio][2]);
      return { ida: dataPrimeira, volta: dataVoltaGds };
    }
  }

  // 4. Fallback geral (trata escalas noturnas quando há 3+ datas num bilhete de ida e volta)
  const voos = extrairListaDatasBloco(texto, anoRef, mesRef, isoEmissao);
  if (voos.length === 0) return {};
  if (voos.length === 1) return { ida: voos[0], volta: undefined };
  if (voos.length === 2) return { ida: voos[0], volta: voos[1] };

  // Com 3+ datas (ex: partida + escala noturna + regresso), a data de regresso está na segunda metade
  const idxRetornoGeral = Math.floor(voos.length / 2);
  return { ida: voos[0], volta: voos[idxRetornoGeral] };
}

function normalizarTokens(s?: string): string[] {
  if (!s) return [];
  const limpo = s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ");
  const stopWords = new Set(["de", "da", "do", "dos", "das", "e"]);
  return limpo.split(/\s+/).filter((w) => w.length >= 2 && !stopWords.has(w));
}

function pontuarSimilaridade(nomeBusca: string, nomeCand: string): number {
  const tb = normalizarTokens(nomeBusca);
  const tc = normalizarTokens(nomeCand);
  if (tb.length === 0 || tc.length === 0) return 0.0;
  if (tb.join(" ") === tc.join(" ")) return 1.0;

  const setC = new Set(tc);
  const inter = tb.filter((x) => setC.has(x));

  if (tb[0] === tc[0] && tb[tb.length - 1] === tc[tc.length - 1] && tb.length >= 2) return 0.95;
  if (inter.length >= 2) return 0.7 + 0.25 * (inter.length / Math.max(tb.length, tc.length));
  return 0.0;
}

async function carregarPdfJs(): Promise<any> {
  if ((window as any).pdfjsLib) return (window as any).pdfjsLib;
  const fontes = [
    {
      script: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
      worker: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js",
    },
    {
      script: "https://unpkg.com/pdfjs-dist@3.11.174/legacy/build/pdf.min.js",
      worker: "https://unpkg.com/pdfjs-dist@3.11.174/legacy/build/pdf.worker.min.js",
    },
  ];

  for (const fonte of fontes) {
    try {
      await new Promise<void>((resolve, reject) => {
        const existente = document.querySelector(`script[src="${fonte.script}"]`) as HTMLScriptElement | null;
        if (existente) {
          if ((window as any).pdfjsLib) return resolve();
          existente.addEventListener("load", () => resolve(), { once: true });
          existente.addEventListener("error", () => reject(new Error("Falha ao carregar motor PDF.js.")), { once: true });
          return;
        }
        const script = document.createElement("script");
        script.src = fonte.script;
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("Falha ao carregar motor PDF.js."));
        document.head.appendChild(script);
      });

      const lib = (window as any).pdfjsLib;
      if (lib) {
        lib.GlobalWorkerOptions.workerSrc = fonte.worker;
        return lib;
      }
    } catch {
      // tenta a próxima fonte
    }
  }
  throw new Error("Falha ao carregar motor PDF.js.");
}

export default function ModalLeitorGDS({
  aberto,
  onFechar,
  onPedidoCriado,
}: {
  aberto: boolean;
  onFechar: () => void;
  onPedidoCriado: (pedido: any) => void;
}) {
  const { mostrarToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [textoGds, setTextoGds] = useState("");
  const [ficheiroPdf, setFicheiroPdf] = useState<File | null>(null);
  const [aSubmeter, setASubmeter] = useState(false);
  useEscapeModal(onFechar, aSubmeter);
  const [progressoLote, setProgressoLote] = useState({ atual: 0, total: 0 });
  const [aProcessarPdf, setAProcessarPdf] = useState(false);
  const [arrastando, setArrastando] = useState(false);
  const [mostrarTerminalMobile, setMostrarTerminalMobile] = useState(false);
  const [erro, setErro] = useState("");
  const [estadoIa, setEstadoIa] = useState<"idle" | "a_analisar" | "concluido" | "indisponivel">("idle");
  const [motivoIa, setMotivoIa] = useState("");
  const iaSeqRef = useRef(0);
  const iaTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [pnr, setPnr] = useState("");
  const [numeroBilhete, setNumeroBilhete] = useState("");
  const [passageiro, setPassageiro] = useState("");
  const [passageirosDetetados, setPassageirosDetetados] = useState<DadosPassageiroGDS[]>([]);
  const [passageiroSelecionadoIdx, setPassageiroSelecionadoIdx] = useState<number>(0);

  const [servico, setServico] = useState<"Emissão" | "Reserva">("Emissão");
  const [companhia, setCompanhia] = useState("");
  const [rota, setRota] = useState("");
  const [dataIda, setDataIda] = useState("");
  const [dataVolta, setDataVolta] = useState("");
  const [vooIda, setVooIda] = useState("");
  const [horaIda, setHoraIda] = useState("");
  const [vooVolta, setVooVolta] = useState("");
  const [horaVolta, setHoraVolta] = useState("");
  const [bagagem, setBagagem] = useState("");
  const [preco, setPreco] = useState<string>("");

  // Tipo de Cliente, Empresa e Contactos
  const [tipoCliente, setTipoCliente] = useState<"Particular" | "Empresa">("Particular");
  const [empresaNome, setEmpresaNome] = useState("");
  const [telefoneGrupo, setTelefoneGrupo] = useState("");
  const [emailGrupo, setEmailGrupo] = useState("");
  const [empresasExistentes, setEmpresasExistentes] = useState<any[]>([]);

  const [clienteAssociado, setClienteAssociado] = useState<CandidatoCliente | null>(null);
  const [, setCandidatosSimilares] = useState<CandidatoCliente[]>([]);
  const [, setRejeitouSugestao] = useState(false);
  const [, setAVerificarCliente] = useState(false);
  const [criarClienteAuto] = useState(true);

  const [pedidosExistentesCRM, setPedidosExistentesCRM] = useState<any[]>([]);
  const [schemaPedidos, setSchemaPedidos] = useState<any[]>([]);

  useEffect(() => {
    if (aberto) {
      fetch("/api/pedidos/schema")
        .then((r) => r.json())
        .then((d) => {
          if (d?.campos && Array.isArray(d.campos)) setSchemaPedidos(d.campos);
        })
        .catch(() => {});

      fetch("/api/pedidos?limit=300", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          const lista = d?.items || (Array.isArray(d) ? d : []);
          setPedidosExistentesCRM(lista);
        })
        .catch(() => {});

      fetch("/api/clientes?limit=150", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          const lista = d?.items || (Array.isArray(d) ? d : []);
          const empresas = lista.filter(
            (c: any) =>
              c["Tipo de Cliente"] === "Empresa" ||
              c.tipo === "Empresa" ||
              (c.Empresa && c.Empresa.trim() !== "" && c.Empresa.trim().toLowerCase() !== "geral")
          );

          const mapa = new Map<string, any>();
          empresas.forEach((e: any) => {
            const nome = e.Empresa || e["Nome do Cliente"] || e.nome;
            if (nome && nome.trim().toLowerCase() !== "geral" && !mapa.has(nome.toLowerCase())) {
              mapa.set(nome.toLowerCase(), {
                id: e.id,
                nome,
                telefone: e.Telefone || e.telefone || "",
                email: e.Email || e.email || "",
              });
            }
          });
          setEmpresasExistentes(Array.from(mapa.values()));
        })
        .catch(() => {});
    }
  }, [aberto]);

  function limparTudo() {
    setTextoGds("");
    setFicheiroPdf(null);
    setPnr("");
    setNumeroBilhete("");
    setPassageiro("");
    setPassageirosDetetados([]);
    setPassageiroSelecionadoIdx(0);
    setServico("Emissão");
    setCompanhia("");
    setRota("");
    setDataIda("");
    setDataVolta("");
    setVooIda("");
    setHoraIda("");
    setVooVolta("");
    setHoraVolta("");
    setBagagem("");
    setPreco("");
    setTipoCliente("Particular");
    setEmpresaNome("");
    setTelefoneGrupo("");
    setEmailGrupo("");
    setErro("");
    iaSeqRef.current++;
    if (iaTimerRef.current) clearTimeout(iaTimerRef.current);
    setEstadoIa("idle");
    setMotivoIa("");
    setMostrarTerminalMobile(false);
    setClienteAssociado(null);
    setCandidatosSimilares([]);
    setRejeitouSugestao(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function verificarClienteNoCrm(nomePax: string) {
    if (!nomePax || nomePax.trim().length < 3) {
      setClienteAssociado(null);
      setCandidatosSimilares([]);
      return;
    }

    const tokens = normalizarTokens(nomePax);
    if (tokens.length === 0) return;

    setAVerificarCliente(true);
    setRejeitouSugestao(false);

    try {
      const termos = new Set<string>();
      termos.add(tokens[0]);
      if (tokens.length > 1) termos.add(tokens[tokens.length - 1]);

      const endpoints = [...termos].map((t) => `/api/clientes?q=${encodeURIComponent(t)}&limit=15`);
      const respostas = await Promise.all(
        endpoints.map((ep) => fetch(ep).then((r) => r.json()).catch(() => ({ items: [] })))
      );

      const mapa = new Map<string, any>();
      respostas.forEach((res) => {
        const itens: any[] = res.items || res || [];
        itens.forEach((c) => {
          if (c?.id) mapa.set(c.id, c);
        });
      });

      const pontuados: CandidatoCliente[] = [];
      mapa.forEach((c) => {
        const nomeCli = c["Nome do Cliente"] || c.nome || "";
        const score = pontuarSimilaridade(nomePax, nomeCli);
        if (score >= 0.7) {
          pontuados.push({
            id: c.id,
            nome: nomeCli,
            telefone: c.Telefone || c.telefone || "",
            email: c.Email || c.email || "",
            score,
          });
        }
      });

      pontuados.sort((a, b) => b.score - a.score);

      if (pontuados.length > 0) {
        if (pontuados[0].score >= 0.9) {
          setClienteAssociado(pontuados[0]);
          setCandidatosSimilares([]);
          if (pontuados[0].nome) setPassageiro(pontuados[0].nome);
          if (pontuados[0].telefone) setTelefoneGrupo((prev) => prev || pontuados[0].telefone || "");
          if (pontuados[0].email) setEmailGrupo((prev) => prev || pontuados[0].email || "");
        } else {
          setClienteAssociado(null);
          setCandidatosSimilares(pontuados);
        }
      } else {
        setClienteAssociado(null);
        setCandidatosSimilares([]);
      }
    } catch {
      setClienteAssociado(null);
      setCandidatosSimilares([]);
    } finally {
      setAVerificarCliente(false);
    }
  }

  async function refinarDadosComIA(textoParaIa: string) {
    if (!textoParaIa || textoParaIa.trim().length < 25) return;
    const seq = ++iaSeqRef.current;
    setEstadoIa("a_analisar");

    try {
      const res = await fetch("/api/bilhetes/extrair-ia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto: textoParaIa }),
      });
      const d = await res.json();
      if (seq !== iaSeqRef.current) return;

      if (!res.ok || !d?.ok || !d?.dados) {
        setMotivoIa(d?.motivo || d?.erro || "Erro ao contactar IA");
        setEstadoIa("indisponivel");
        return;
      }

      const ia = d.dados;
      if (ia.pnr) setPnr(ia.pnr);
      if (ia.rota) setRota(ia.rota);
      if (ia.companhia) setCompanhia(ia.companhia);
      if (ia.dataIda) setDataIda(ia.dataIda);
      if (ia.dataVolta) setDataVolta(ia.dataVolta);
      if (ia.vooIda) setVooIda(ia.vooIda);
      if (ia.horaIda) setHoraIda(ia.horaIda);
      if (ia.vooVolta) setVooVolta(ia.vooVolta);
      if (ia.horaVolta) setHoraVolta(ia.horaVolta);
      if (ia.bagagem) setBagagem(ia.bagagem);
      if (ia.preco != null && Number(ia.preco) > 0) setPreco(String(ia.preco));
      if (ia.telefone && !/(924777171|946909181|939276496)/.test(ia.telefone.replace(/\D/g, ""))) setTelefoneGrupo((prev) => prev || ia.telefone);
      if (ia.email && !ia.email.toLowerCase().endsWith("@luandagate.com")) setEmailGrupo((prev) => prev || ia.email);

      if (Array.isArray(ia.passageiros) && ia.passageiros.length > 0) {
        setPassageirosDetetados(ia.passageiros);
        setPassageiroSelecionadoIdx(0);
        setPassageiro(ia.passageiros[0].nome);
        setNumeroBilhete(ia.passageiros[0].ticket || "");
        setServico(ia.passageiros[0].ticket ? "Emissão" : "Reserva");
        verificarClienteNoCrm(ia.passageiros[0].nome);
      }

      setEstadoIa("concluido");
    } catch (e: any) {
      if (seq === iaSeqRef.current) {
        setMotivoIa(e?.message || "Falha de rede");
        setEstadoIa("indisponivel");
      }
    }
  }

  function analisarTextosCompletos(textoGeral: string, paginas?: string[], imediatoIa: boolean = false) {
    setTextoGds(textoGeral);
    setErro("");

    const gdsExtraido = parsearTextoGDS(textoGeral);
    const mapaPax = new Map<string, DadosPassageiroGDS>();

    if (gdsExtraido.passageiros && gdsExtraido.passageiros.length > 0) {
      gdsExtraido.passageiros.forEach((p) => {
        mapaPax.set(p.nome.toLowerCase(), { ...p });
      });
    }

    if (mapaPax.size === 0 && paginas && paginas.length > 1) {
      paginas.forEach((pagTexto) => {
        const pNome = extrairPassageiroMultiFormato(pagTexto);
        const pTkt = extrairBilheteMultiFormato(pagTexto);
        if (pNome) {
          const key = pNome.toLowerCase();
          if (!mapaPax.has(key)) {
            mapaPax.set(key, { nome: pNome, ticket: pTkt, preco: undefined });
          } else if (pTkt && !mapaPax.get(key)!.ticket) {
            mapaPax.get(key)!.ticket = pTkt;
          }
        }
      });
    }

    if (mapaPax.size === 0 && /Passageiro[:\s\|]/i.test(textoGeral)) {
      const blocos = textoGeral.split(/(?=Passageiro[:\s\|])/i);
      blocos.forEach((bloco) => {
        const pNome = extrairPassageiroMultiFormato(bloco);
        const pTkt = extrairBilheteMultiFormato(bloco);
        if (pNome) {
          const key = pNome.toLowerCase();
          if (!mapaPax.has(key)) {
            mapaPax.set(key, { nome: pNome, ticket: pTkt, preco: undefined });
          }
        }
      });
    }

    if (mapaPax.size === 0) {
      const paxNome = gdsExtraido.passageiro || extrairPassageiroMultiFormato(textoGeral);
      const paxTkt = (gdsExtraido.numeroBilhete || extrairBilheteMultiFormato(textoGeral) || "").replace(/^(\d{3})\s+(\d{10})$/, "$1-$2");
      if (paxNome) {
        mapaPax.set(paxNome.toLowerCase(), {
          nome: paxNome,
          ticket: paxTkt,
          preco: gdsExtraido.preco ?? undefined,
        });
      }
    }

    const listaPax = Array.from(mapaPax.values());

    const pnrDetectado = gdsExtraido.pnr || extrairPnrMultiFormato(textoGeral);
    const rotaDetectada = gdsExtraido.rota || extrairRotaMultiFormato(textoGeral);
    const datasFallback = !gdsExtraido.dataIda ? extrairDatasMultiFormato(textoGeral) : {};
    const dataIdaFinal = gdsExtraido.dataIda || datasFallback.ida || "";
    const dataVoltaFinal = gdsExtraido.dataVolta || datasFallback.volta || "";

    const bilheteDetectado = listaPax[0]?.ticket || gdsExtraido.numeroBilhete || extrairBilheteMultiFormato(textoGeral);
    const ciaDetectada = gdsExtraido.companhia || extrairCompanhiaMultiFormato(textoGeral, bilheteDetectado);
    const precoPrimeiro = listaPax[0]?.preco ?? gdsExtraido.preco;

    setPnr(pnrDetectado);
    setRota(rotaDetectada);
    setCompanhia(ciaDetectada);
    setPreco(precoPrimeiro != null && precoPrimeiro > 0 ? String(precoPrimeiro) : "");
    setDataIda(dataIdaFinal);
    setDataVolta(dataVoltaFinal);
    const voosMatch = [...textoGeral.matchAll(/\b(DT|EK|AF|TP|4Z|ET|TK|QR|LH|KL|BA|IB|SA|TM)\s*(\d{2,4})\b/g)]
      .map((m) => `${m[1]} ${m[2]}`);
    const horasMatch = [
      ...textoGeral.matchAll(/(?:Departing(?:\s+At)?|Departure|Partida|Depart|Dep|Sa[íi]da)[:\s|]*(\d{2}:\d{2})\b/gi),
    ].map((m) => m[1]);
    const bagMatch = textoGeral.match(
      /Checked\s+Baggage[:\s]+(?:Adult[,:\s]*)?([0-9]+\s*x\s*[0-9]+\s*kg|[0-9]+\s*PC)/i
    );

    setVooIda(gdsExtraido.vooIda || voosMatch[0] || "");
    setHoraIda(gdsExtraido.horaIda || horasMatch[0] || "");
    setVooVolta(gdsExtraido.vooVolta || (dataVoltaFinal ? voosMatch[1] || "" : ""));
    setHoraVolta(gdsExtraido.horaVolta || (dataVoltaFinal ? horasMatch[1] || "" : ""));
    setBagagem(gdsExtraido.bagagem || (bagMatch ? bagMatch[1].replace(/\s+/g, "") : ""));

    if (gdsExtraido.telefone && !telefoneGrupo) setTelefoneGrupo(gdsExtraido.telefone);
    if (gdsExtraido.email && !emailGrupo) setEmailGrupo(gdsExtraido.email);

    setPassageirosDetetados(listaPax);

    if (listaPax.length > 0) {
      setPassageiroSelecionadoIdx(0);
      setPassageiro(listaPax[0].nome);
      setNumeroBilhete(listaPax[0].ticket || "");
      setServico(listaPax[0].ticket ? "Emissão" : "Reserva");
      verificarClienteNoCrm(listaPax[0].nome);
    }

    if (iaTimerRef.current) clearTimeout(iaTimerRef.current);
    if (!textoGeral || textoGeral.trim().length < 25) {
      setEstadoIa("idle");
    } else if (imediatoIa) {
      refinarDadosComIA(textoGeral);
    } else {
      iaTimerRef.current = setTimeout(() => {
        refinarDadosComIA(textoGeral);
      }, 650);
    }
  }

  async function processarFicheiroPDF(file: File) {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setErro("Por favor selecione um ficheiro com extensão .PDF.");
      return;
    }

    setFicheiroPdf(file);
    setAProcessarPdf(true);
    setErro("");

    try {
      const pdfjs = await carregarPdfJs();
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
      const pdfDoc = await loadingTask.promise;

      const paginas: string[] = [];
      let textoTotal = "";

      for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
        const page = await pdfDoc.getPage(pageNum);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map((item: any) => item.str).join(" ");
        paginas.push(pageText);
        textoTotal += "\n" + pageText;
      }

      if (!textoTotal.trim()) {
        throw new Error("O ficheiro PDF não contém texto legível.");
      }

      analisarTextosCompletos(textoTotal, paginas, true);
      mostrarToast(`Bilhete lido com sucesso!`, "sucesso");
    } catch (err: any) {
      setErro(err.message || "Erro ao processar o bilhete PDF.");
      mostrarToast("Erro ao processar o bilhete PDF.", "erro");
    } finally {
      setAProcessarPdf(false);
    }
  }

  const duplicadoNoCRM = useMemo(() => {
    const bLimpo = numeroBilhete.replace(/\D/g, "");
    const pnrLimpo = pnr.toUpperCase().replace(/[^A-Z0-9]/g, "").trim();

    if (!bLimpo && !pnrLimpo) return null;

    return pedidosExistentesCRM.find((p) => {
      const bCRM = String(p["Número do Bilhete"] || p.bilhete || "").replace(/\D/g, "");
      if (bLimpo.length >= 10 && bCRM.length >= 10 && (bLimpo === bCRM || bCRM.endsWith(bLimpo) || bLimpo.endsWith(bCRM))) {
        return true;
      }
      const pnrCRM = String(p["PNR/Ref"] || p.PNR || p.Referência || p.ref || "").toUpperCase().replace(/[^A-Z0-9]/g, "").trim();
      if (pnrLimpo.length >= 5 && pnrCRM === pnrLimpo) {
        return true;
      }
      return false;
    });
  }, [numeroBilhete, pnr, pedidosExistentesCRM]);

  function selecionarPassageiro(idx: number) {
    const p = passageirosDetetados[idx];
    if (!p) return;
    setPassageiroSelecionadoIdx(idx);
    setPassageiro(p.nome);
    setNumeroBilhete(p.ticket || "");
    setPreco(p.preco != null ? String(p.preco) : preco);
    setServico(p.ticket ? "Emissão" : "Reserva");
    verificarClienteNoCrm(p.nome);
  }

  const contagemCampos = useMemo(() => {
    let c = 0;
    if (pnr) c++;
    if (numeroBilhete) c++;
    if (passageiro) c++;
    if (companhia) c++;
    if (rota) c++;
    if (dataIda) c++;
    return c;
  }, [pnr, numeroBilhete, passageiro, companhia, rota, dataIda]);

  function extrairNumeroLimpo(bilheteStr?: string): number | null {
    if (!bilheteStr) return null;
    const digitos = bilheteStr.replace(/\D/g, "");
    if (!digitos) return null;
    const n = Number(digitos);
    return !isNaN(n) && n > 0 ? n : null;
  }

  async function obterOuCriarClienteId(
    nomePax: string,
    cacheLocal: any[],
    isSingleSubmit: boolean = false
  ): Promise<string | null> {
    if (isSingleSubmit && clienteAssociado?.id) return clienteAssociado.id;

    const payloadAtualizado: Record<string, any> = {
      "Tipo de Cliente": tipoCliente === "Empresa" ? "Corporativo" : "Particular",
    };
    if (tipoCliente === "Empresa" && empresaNome.trim()) {
      payloadAtualizado["Empresa"] = empresaNome.trim();
    }
    if (telefoneGrupo.trim()) payloadAtualizado["Telefone"] = telefoneGrupo.trim();
    if (emailGrupo.trim()) payloadAtualizado["Email"] = emailGrupo.trim();

    let match = cacheLocal.find(
      (c: any) => pontuarSimilaridade(nomePax, c["Nome do Cliente"] || c.nome || "") >= 0.85
    );

    if (!match?.id && nomePax.trim().length >= 3) {
      try {
        const termos = normalizarTokens(nomePax);
        const qTermo = encodeURIComponent(termos[termos.length - 1] || termos[0] || nomePax.trim());
        const rBusca = await fetch(`/api/clientes?q=${qTermo}&limit=20`, { cache: "no-store" });
        if (rBusca.ok) {
          const dBusca = await rBusca.json();
          const remotos: any[] = dBusca?.items || (Array.isArray(dBusca) ? dBusca : []);
          match = remotos.find(
            (c: any) => pontuarSimilaridade(nomePax, c["Nome do Cliente"] || c.nome || "") >= 0.85
          );
          if (match?.id) cacheLocal.push(match);
        }
      } catch {}
    }

    if (match?.id) {
      const patchCampos: Record<string, any> = {};
      if (tipoCliente === "Empresa" && empresaNome.trim() && !(match["Empresa"] || match.empresa)) {
        patchCampos["Tipo de Cliente"] = "Corporativo";
        patchCampos["Empresa"] = empresaNome.trim();
      }
      if (telefoneGrupo.trim() && !(match["Telefone"] || match.telefone)) {
        patchCampos["Telefone"] = telefoneGrupo.trim();
      }
      if (emailGrupo.trim() && !(match["Email"] || match.email)) {
        patchCampos["Email"] = emailGrupo.trim();
      }
      if (Object.keys(patchCampos).length > 0) {
        try {
          await fetch(`/api/clientes/${match.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(patchCampos),
          });
        } catch {}
      }
      return match.id;
    }

    if (!criarClienteAuto || !nomePax.trim()) return null;

    try {
      const payloadNovoCliente: Record<string, any> = {
        "Nome do Cliente": nomePax.trim(),
        ...payloadAtualizado,
      };

      const res = await fetch("/api/clientes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadNovoCliente),
      });

      const d = await res.json();
      if (res.ok && d?.id) {
        cacheLocal.push({
          id: d.id,
          "Nome do Cliente": nomePax.trim(),
          nome: nomePax.trim(),
          ...payloadNovoCliente,
        });
        return d.id;
      }
    } catch {}

    return null;
  }

  async function anexarPdfAoPedido(idPedido: string, pdfFile: File) {
    try {
      const formData = new FormData();
      formData.append("file", pdfFile);
      formData.append("ficheiro", pdfFile);
      formData.append("prop", "Bilhetes");
      formData.append("recurso", "pedidos");

      const res = await fetch(`/api/pedidos/${idPedido}/ficheiros?prop=Bilhetes`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        await fetch(`/api/ficheiros?recurso=pedidos&id=${idPedido}&prop=Bilhetes`, {
          method: "POST",
          body: formData,
        });
      }
    } catch (e) {
      console.error("[Erro Upload Bilhete PDF]:", e);
    }
  }

  function aplicarPropriedadesSchemaPedido(payload: Record<string, any>) {
    if (!schemaPedidos || schemaPedidos.length === 0) return;
    const nomesValidos = new Set(schemaPedidos.map((c: any) => c.nome));

    if (nomesValidos.has("Tipo de Cliente")) {
      payload["Tipo de Cliente"] = tipoCliente === "Empresa" ? "Corporativo" : "Particular";
    }
    if (tipoCliente === "Empresa" && empresaNome.trim() && nomesValidos.has("Empresa")) {
      payload["Empresa"] = empresaNome.trim();
    }
  }

  async function submeterReservaIndividual() {
    if (!passageiro.trim()) {
      setErro("O nome do passageiro é obrigatório.");
      return;
    }
    if (!pnr.trim()) {
      setErro("O PNR / Localizador é obrigatório.");
      return;
    }

    setASubmeter(true);
    setErro("");

    try {
      const clienteId = await obterOuCriarClienteId(passageiro, pedidosExistentesCRM, true);

      const payload: Record<string, any> = {
        "Titulo do Pedido": `${passageiro.trim()} (${pnr.trim()})`,
        Requerente: passageiro.trim(),
        "PNR/Ref": pnr.trim().toUpperCase(),
        Serviço: [servico],
        "Companhia Aérea": companhia.trim() || "TAAG",
        Rota: rota.trim().toUpperCase() || "NBJ/LIS",
        "Status do Pedido": "Confirmado",
        "Status de Pagamento": preco ? "Pago" : "Não Pago",
        "Próximo Passo": "Enviar documento",
      };

      if (clienteId) payload["Cliente"] = [clienteId];
      aplicarPropriedadesSchemaPedido(payload);

      const numTkt = extrairNumeroLimpo(numeroBilhete);
      if (numTkt) payload["Número do Bilhete"] = numTkt;

      if (dataIda) {
        payload["Data de Ida"] = dataIda;
        payload["Data de Emissão"] = new Date().toISOString().substring(0, 10);
        if (!duplicadoNoCRM) {
          payload["Data de Solicitação"] = new Date().toISOString().substring(0, 10);
        }
      }
      if (dataVolta) payload["Data de Regresso"] = dataVolta;
      if (vooIda.trim()) payload["Voo Ida"] = vooIda.trim().toUpperCase();
      if (horaIda.trim()) payload["Hora Ida"] = horaIda.trim();
      if (vooVolta.trim()) payload["Voo Regresso"] = vooVolta.trim().toUpperCase();
      if (horaVolta.trim()) payload["Hora Regresso"] = horaVolta.trim();
      if (bagagem.trim()) payload["Bagagem"] = bagagem.trim();
      if (preco && !isNaN(Number(preco))) {
        payload["Preço de Venda (AOA)"] = Number(preco);
        payload["Valor Pago (AOA)"] = Number(preco);
      }

      let pedidoAlvo = duplicadoNoCRM;
      if (!pedidoAlvo && (pnr.trim() || numeroBilhete.trim())) {
        try {
          const termoBusca = encodeURIComponent((numeroBilhete.trim() || pnr.trim()).slice(0, 20));
          const rBusca = await fetch(`/api/pedidos?q=${termoBusca}&limit=20`, { cache: "no-store" });
          if (rBusca.ok) {
            const dBusca = await rBusca.json();
            const candidatos: any[] = dBusca?.items || (Array.isArray(dBusca) ? dBusca : []);
            const bLimpo = numeroBilhete.replace(/\D/g, "");
            const pnrLimpo = pnr.toUpperCase().replace(/[^A-Z0-9]/g, "").trim();
            pedidoAlvo = candidatos.find((item) => {
              const bItem = String(item["Número do Bilhete"] || item.bilhete || "").replace(/\D/g, "");
              if (bLimpo.length >= 10 && bItem.length >= 10 && (bLimpo === bItem || bItem.endsWith(bLimpo) || bLimpo.endsWith(bItem))) return true;
              const pnrItem = String(item["PNR/Ref"] || item.PNR || item.Referência || item.ref || "").toUpperCase().replace(/[^A-Z0-9]/g, "").trim();
              return pnrLimpo.length >= 5 && pnrItem === pnrLimpo;
            }) || null;
          }
        } catch {}
      }

      const isSubstituicao = !!pedidoAlvo;
      const url = isSubstituicao ? `/api/pedidos/${pedidoAlvo.id}` : "/api/pedidos";
      const method = isSubstituicao ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const d = await res.json();
      if (!res.ok || !d?.id) throw new Error([d?.erro, d?.detalhe].filter(Boolean).join(" — ") || "Falha ao gravar bilhete.");

      const idFinal = isSubstituicao ? pedidoAlvo.id : d.id;

      if (ficheiroPdf && idFinal) {
        mostrarToast("A anexar o PDF do bilhete à reserva...", "info");
        await anexarPdfAoPedido(idFinal, ficheiroPdf);
      }

      mostrarToast(
        isSubstituicao
          ? `Reserva existente (${pedidoAlvo.Referência || pnr}) atualizada!`
          : `Pedido de ${passageiro} (${pnr}) criado com sucesso!`,
        "sucesso"
      );

      onPedidoCriado(d);
      limparTudo();
      onFechar();
    } catch (err: any) {
      setErro(err.message || "Erro de ligação ao servidor.");
    } finally {
      setASubmeter(false);
    }
  }

  async function submeterTodasReservasIndividuais() {
    if (passageirosDetetados.length === 0 || !pnr.trim()) return;

    setASubmeter(true);
    setErro("");
    setProgressoLote({ atual: 0, total: passageirosDetetados.length });

    const hoje = new Date().toISOString().substring(0, 10);
    let sucessos = 0;
    let falhas = 0;
    let ultimoErro = "";
    let primeiroPedidoCriado: any = null;

    const resCli = await fetch("/api/clientes?limit=300", { cache: "no-store" }).catch(() => null);
    const dadosCli = resCli ? await resCli.json().catch(() => ({})) : {};
    const cacheClientes: any[] = dadosCli.items || (Array.isArray(dadosCli) ? dadosCli : []);

    for (let i = 0; i < passageirosDetetados.length; i++) {
      const paxItem = passageirosDetetados[i];
      setProgressoLote({ atual: i + 1, total: passageirosDetetados.length });

      try {
        const cId = await obterOuCriarClienteId(paxItem.nome, cacheClientes, false);

        const payloadPax: Record<string, any> = {
          "Titulo do Pedido": `${paxItem.nome} (${pnr.trim().toUpperCase()})`,
          Requerente: paxItem.nome,
          "PNR/Ref": pnr.trim().toUpperCase(),
          Serviço: [paxItem.ticket ? "Emissão" : "Reserva"],
          "Companhia Aérea": companhia.trim() || "TAAG",
          Rota: rota.trim().toUpperCase() || "NBJ/JNB",
          "Status do Pedido": "Confirmado",
          "Status de Pagamento": (paxItem.preco != null || preco) ? "Pago" : "Não Pago",
          "Próximo Passo": "Enviar documento",
        };

        if (cId) payloadPax["Cliente"] = [cId];
        aplicarPropriedadesSchemaPedido(payloadPax);

        const numTkt = extrairNumeroLimpo(paxItem.ticket);
        if (numTkt) payloadPax["Número do Bilhete"] = numTkt;

        if (dataIda) {
          payloadPax["Data de Ida"] = dataIda;
          payloadPax["Data de Emissão"] = hoje;
          payloadPax["Data de Solicitação"] = hoje;
        }
        if (dataVolta) payloadPax["Data de Regresso"] = dataVolta;
        if (vooIda.trim()) payloadPax["Voo Ida"] = vooIda.trim().toUpperCase();
        if (horaIda.trim()) payloadPax["Hora Ida"] = horaIda.trim();
        if (vooVolta.trim()) payloadPax["Voo Regresso"] = vooVolta.trim().toUpperCase();
        if (horaVolta.trim()) payloadPax["Hora Regresso"] = horaVolta.trim();
        if (bagagem.trim()) payloadPax["Bagagem"] = bagagem.trim();

        const precoItem = paxItem.preco != null ? paxItem.preco : (preco && !isNaN(Number(preco)) ? Number(preco) : null);
        if (precoItem != null && precoItem > 0) {
          payloadPax["Preço de Venda (AOA)"] = precoItem;
          payloadPax["Valor Pago (AOA)"] = precoItem;
        }

        const res = await fetch("/api/pedidos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payloadPax),
        });

        const dCriado = await res.json();

        if (!res.ok || !dCriado?.id) {
          falhas++;
          ultimoErro = dCriado?.erro || `Erro HTTP ${res.status}`;
        } else {
          sucessos++;
          if (!primeiroPedidoCriado) primeiroPedidoCriado = dCriado;

          if (ficheiroPdf && dCriado?.id) {
            anexarPdfAoPedido(dCriado.id, ficheiroPdf).catch(() => {});
          }
        }
      } catch (err: any) {
        falhas++;
        ultimoErro = err.message;
      }

      if (i < passageirosDetetados.length - 1) {
        await new Promise((r) => setTimeout(r, 350));
      }
    }

    setASubmeter(false);

    if (sucessos > 0) {
      mostrarToast(`${sucessos} de ${passageirosDetetados.length} pedidos criados com sucesso!`, "sucesso");
      if (primeiroPedidoCriado) onPedidoCriado(primeiroPedidoCriado);
      limparTudo();
      onFechar();
    } else {
      const msg = `Falha ao importar pedidos (${falhas} erros): ${ultimoErro || "Erro na validação do Notion"}`;
      setErro(msg);
      mostrarToast(msg, "erro");
    }
  }

  if (!aberto) return null;

  return (
    <div className="modal-overlay" onClick={onFechar} style={{ zIndex: 12000 }}>
      <div
        className="modal-content modal-gds-drawer"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: "1000px",
          width: "96%",
          maxHeight: "94vh",
          display: "flex",
          flexDirection: "column",
          padding: 0,
          overflow: "hidden",
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          style={{ display: "none" }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) processarFicheiroPDF(f);
          }}
        />

        {/* Topo */}
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid var(--bd)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "var(--card)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ color: "var(--primary)", display: "flex", padding: "6px", background: "var(--pri-light)", borderRadius: "8px" }}>
              <Icons.Terminal />
            </span>
            <div>
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "var(--txt-heading)" }}>
                  <span className="gds-btn-desktop">Leitor Inteligente GDS & Bilhete Eletrónico</span>
                  <span className="gds-btn-mobile">Leitor de Bilhete PDF</span>
                </h3>
                <p style={{ margin: "2px 0 0", fontSize: "11px", color: "var(--mut)" }}>
                  <span className="gds-btn-desktop">Arraste o PDF do bilhete ou cole o texto do Sabre / Galileo / Travelport.</span>
                  <span className="gds-btn-mobile">Carregue o bilhete em PDF para criar a reserva automaticamente.</span>
                </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              limparTudo();
              onFechar();
            }}
            className="sec"
            style={{ width: "28px", height: "28px", padding: 0 }}
          >
            <Icons.Close />
          </button>
        </div>

        {/* Corpo com Grid */}
        <div
            className="modal-gds-body-grid"
            style={{
            flex: 1,
            overflowY: "auto",
            display: "grid",
            gridTemplateColumns: "1fr 1.05fr",
            gap: "16px",
            padding: "18px 20px",
          }}
        >
          {/* Coluna Esquerda */}
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setArrastando(true);
              }}
              onDragLeave={() => setArrastando(false)}
              onDrop={(e) => {
                e.preventDefault();
                setArrastando(false);
                const file = e.dataTransfer.files?.[0];
                if (file) processarFicheiroPDF(file);
              }}
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: `2px dashed ${arrastando ? "var(--pri)" : "var(--bd)"}`,
                borderRadius: "10px",
                padding: "14px",
                background: arrastando ? "var(--pri-light)" : "var(--input-bg)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "10px",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
              title="Clique para escolher um ficheiro PDF ou arraste-o para aqui"
            >
              <span style={{ color: "var(--primary)", display: "flex" }}>
                {aProcessarPdf ? <Icons.Loader /> : <Icons.UploadCloud />}
              </span>
              <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.25 }}>
                <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--txt-heading)" }}>
                  {aProcessarPdf
                    ? "A extrair dados do bilhete PDF..."
                    : ficheiroPdf
                    ? ficheiroPdf.name
                    : "Carregar ou Arrastar Bilhete em PDF"}
                </span>
                <span style={{ fontSize: "10px", color: "var(--mut)" }}>
                  {ficheiroPdf
                    ? "Ficheiro pronto • Será anexado à propriedade 'Bilhetes'"
                    : "Lê TAAG, Lufthansa, Air France, Emirates, Ethiopian, etc."}
                </span>
              </div>
            </div>

            <div className="gds-mobile-toggle-row">
                <button
                  type="button"
                  onClick={() => setMostrarTerminalMobile((v) => !v)}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--primary)",
                    fontSize: "12px",
                    fontWeight: 700,
                    padding: "2px 0",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Icons.Terminal />
                  <span>{mostrarTerminalMobile ? "Ocultar texto GDS" : "Colar texto GDS manualmente (Sabre / Galileo)"}</span>
                </button>
              </div>

              <div
                className={`gds-textarea-section ${mostrarTerminalMobile ? "is-open" : ""}`}
                style={{ display: "flex", flexDirection: "column", gap: "8px", flex: 1 }}
              >
                <div className="crm-between">
              <label style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--mut)" }}>
                Ou Cole o Texto do GDS
              </label>
              {textoGds && (
                <button
                  type="button"
                  onClick={limparTudo}
                  style={{ background: "none", border: "none", color: "var(--status-pendente-txt)", fontSize: "11px", fontWeight: 700, cursor: "pointer" }}
                >
                  Limpar
                </button>
              )}
            </div>

            <textarea
              value={textoGds}
              onChange={(e) => analisarTextosCompletos(e.target.value)}
              placeholder="Cole aqui a tela do Sabre, Galileo ou Travelport..."
              style={{
                flex: 1,
                minHeight: "260px",
                background: "var(--input-bg)",
                border: "1px solid var(--bd)",
                borderRadius: "10px",
                padding: "12px",
                fontFamily: "monospace",
                fontSize: "11px",
                color: "var(--txt-heading)",
                lineHeight: 1.5,
                outline: "none",
                resize: "none",
              }}
            />
              </div>
          </div>

          {/* Coluna Direita */}
          <div
            style={{
              background: "var(--card)",
              border: `1.5px solid ${duplicadoNoCRM ? "#f43f5e" : "var(--bd-focus)"}`,
              borderRadius: "12px",
              padding: "13px 15px", display: "flex", flexDirection: "column", gap: "9px",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div className="crm-between">
              <div className="crm-row">
                <span style={{ fontSize: "12px", fontWeight: 800, color: "var(--txt-heading)" }}>
                  Dados do Pedido
                </span>
                {estadoIa === "a_analisar" && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "10px", fontWeight: 700, padding: "2px 7px", borderRadius: "999px", background: "var(--pri-light)", color: "var(--primary)" }}>
                    <Icons.Loader /> IA a validar...
                  </span>
                )}
                {estadoIa === "concluido" && (
                  <span className="badge-ia-pop" style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "10px", fontWeight: 700, padding: "2px 7px", borderRadius: "999px", background: "var(--status-pago-bg)", color: "var(--status-pago-txt)" }}>
                    <Icons.Check /> Validado por IA
                  </span>
                )}
                {estadoIa === "indisponivel" && motivoIa && (
                  <span title={motivoIa} style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "10px", fontWeight: 700, padding: "2px 7px", borderRadius: "999px", background: "rgba(245, 158, 11, 0.14)", color: "#d97706" }}>
                    Leitura local inteligente
                  </span>
                )}
              </div>
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: 800,
                  padding: "2px 7px",
                  borderRadius: "999px",
                  background: contagemCampos >= 3 ? "var(--status-pago-bg)" : "var(--input-bg)",
                  color: contagemCampos >= 3 ? "var(--status-pago-txt)" : "var(--mut)",
                }}
              >
                {contagemCampos} campos preenchidos
              </span>
            </div>

            {erro && <div className="alert-banner" style={{ margin: 0, padding: "8px 10px", fontSize: "11px" }}>{erro}</div>}

            {duplicadoNoCRM && (
              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: "8px",
                  background: "rgba(244, 63, 94, 0.12)",
                  border: "1.5px solid #f43f5e",
                  display: "flex",
                  flexDirection: "column",
                  gap: "4px",
                  color: "#f43f5e",
                  fontSize: "11px",
                  fontWeight: 700,
                }}
              >
                <div className="crm-row-sm">
                  <Icons.AlertTriangle />
                  <span>BILHETE OU PNR JÁ EXISTENTE NO CRM!</span>
                </div>
                <div style={{ fontSize: "11px", color: "var(--txt)", fontWeight: 500 }}>
                  Já registado para: <strong>{duplicadoNoCRM.Requerente || duplicadoNoCRM["Titulo do Pedido"]}</strong> ({duplicadoNoCRM.Referência || duplicadoNoCRM.id})
                </div>
              </div>
            )}

            {/* PAINEL DE CONTACTOS CORPORATIVOS E VÍNCULO */}
            <div
              style={{
                background: "var(--input-bg)",
                border: "1px solid var(--bd)",
                borderRadius: "10px",
                padding: "12px",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              <div className="crm-between">
                <span style={{ fontSize: "11px", fontWeight: 800, color: "var(--txt-heading)", textTransform: "uppercase", display: "flex", alignItems: "center", gap: "5px" }}>
                  <Icons.Building /> Vínculo de Cliente & Contactos
                </span>

                <div style={{ display: "flex", gap: "6px" }}>
                  <button
                    type="button"
                    onClick={() => setTipoCliente("Particular")}
                    style={{
                      border: "none",
                      background: tipoCliente === "Particular" ? "var(--pri)" : "transparent",
                      color: tipoCliente === "Particular" ? "#ffffff" : "var(--mut)",
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "4px",
                      cursor: "pointer",
                    }}
                  >
                    Particular
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipoCliente("Empresa")}
                    style={{
                      border: "none",
                      background: tipoCliente === "Empresa" ? "var(--pri)" : "transparent",
                      color: tipoCliente === "Empresa" ? "#ffffff" : "var(--mut)",
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "4px",
                      cursor: "pointer",
                    }}
                  >
                    Empresa
                  </button>
                </div>
              </div>

              {tipoCliente === "Empresa" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                  <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                    Nome da Empresa / Cliente Corporativo *
                  </label>
                  <SelectCustom
                    searchable
                    allowCustom
                    value={empresaNome}
                    onChange={(v) => {
                      setEmpresaNome(v);
                      const match = empresasExistentes.find(
                        (emp) => emp.nome.toLowerCase() === v.toLowerCase()
                      );
                      const grupoB2B = resolverGrupoCorporativo(v);
                      if (grupoB2B && (!telefoneGrupo || telefoneGrupo.endsWith("@g.us"))) {
                        setTelefoneGrupo(grupoB2B.jid);
                      } else if (match?.telefone && !telefoneGrupo) {
                        setTelefoneGrupo(match.telefone);
                      }
                      if (match?.email && !emailGrupo) setEmailGrupo(match.email);
                    }}
                    placeholder="Selecione ou digite a Empresa (ex: Empresa Alpha)..."
                    options={empresasExistentes.map((emp) => emp.nome)}
                    style={{ height: "30px", fontSize: "11px", fontWeight: 700 }}
                  />
                </div>
              )}

              <div className="modal-gds-fields-grid" style={{ display: "grid", alignItems: "end", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                  <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                    Telefone / WhatsApp (Grupo / Empresa) *
                  </label>
                  <input list="grupos-whatsapp-b2b"
                    className="text-input"
                    value={telefoneGrupo}
                    onChange={(e) => setTelefoneGrupo(e.target.value)}
                    placeholder="+244 9..."
                    style={{ height: "30px", fontSize: "11px" }}
                  />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                  <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                    E-mail do Grupo / Empresa
                  </label>
                  <input
                    type="email"
                    className="text-input"
                    value={emailGrupo}
                    onChange={(e) => setEmailGrupo(e.target.value)}
                    placeholder="demo@exemplo.ao"
                    style={{ height: "30px", fontSize: "11px" }}
                  />
                </div>
              </div>
            </div>

            {/* Pílulas de Seleção de Passageiros */}
            {passageirosDetetados.length > 1 && (
              <div style={{ background: "var(--input-bg)", padding: "10px", borderRadius: "8px", border: "1px solid var(--bd)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "6px" }}>
                  <Icons.Users />
                  <span style={{ fontSize: "11px", fontWeight: 800, color: "var(--primary)" }}>
                    Passageiros no PNR ({passageirosDetetados.length}):
                  </span>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", maxHeight: "110px", overflowY: "auto" }}>
                  {passageirosDetetados.map((p, idx) => {
                    const ativo = idx === passageiroSelecionadoIdx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => selecionarPassageiro(idx)}
                        style={{
                          fontSize: "11px",
                          fontWeight: ativo ? 700 : 500,
                          padding: "4px 8px",
                          borderRadius: "6px",
                          cursor: "pointer",
                          border: `1px solid ${ativo ? "var(--pri)" : "var(--bd)"}`,
                          background: ativo ? "var(--pri)" : "var(--card)",
                          color: ativo ? "#ffffff" : "var(--txt)",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          transition: "all 0.1s ease",
                        }}
                      >
                        <span>{p.nome}</span>
                        {p.ticket && (
                          <span
                            style={{
                              fontFamily: "monospace",
                              fontSize: "10px",
                              opacity: ativo ? 0.95 : 0.7,
                              background: ativo ? "rgba(0,0,0,0.2)" : "var(--input-bg)",
                              padding: "1px 4px",
                              borderRadius: "4px",
                            }}
                          >
                            {p.ticket}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Formulário de Campos */}
            <div className="modal-gds-fields-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <div style={{ gridColumn: "span 2", display: "flex", flexDirection: "column", gap: "3px" }}>
                <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>Passageiro *</label>
                <input
                  className="text-input"
                  value={passageiro}
                  onChange={(e) => {
                    setPassageiro(e.target.value);
                    verificarClienteNoCrm(e.target.value);
                  }}
                  placeholder="Nome do Passageiro..."
                  style={{ height: "32px", fontSize: "12px", fontWeight: 700 }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                  Tipo de Cliente
                </label>
                <SelectCustom
                  value={tipoCliente}
                  onChange={(val) => setTipoCliente(val as any)}
                  options={[{"value":"Particular","label":"Particular"},{"value":"Empresa","label":"Empresa"}]}
                  style={{ height: "36px", padding: "0 10px", fontSize: "12px", fontWeight: 700, background: "var(--card)" }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                  Serviço (Automático)
                </label>
                <SelectCustom
                  value={servico}
                  onChange={(val) => setServico(val as any)}
                  options={[{"value":"Emissão","label":"Emissão (Bilhete emitido)"},{"value":"Reserva","label":"Reserva (Sem bilhete)"}]}
                  style={{ height: "36px", padding: "0 10px", fontSize: "12px", fontWeight: 700, background: "var(--card)" }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>PNR / Localizador *</label>
                <input
                  className="text-input"
                  value={pnr}
                  onChange={(e) => setPnr(e.target.value.toUpperCase())}
                  placeholder="Ex: 763FU5"
                  style={{ height: "32px", fontSize: "12px", fontFamily: "monospace", fontWeight: 800, color: "var(--primary)" }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>Nº do Bilhete (e-Ticket)</label>
                <input
                  className="text-input"
                  value={numeroBilhete}
                  onChange={(e) => {
                    setNumeroBilhete(e.target.value);
                    setServico(e.target.value.trim() ? "Emissão" : "Reserva");
                  }}
                  placeholder="Ex: 118-0000000000"
                  style={{ height: "32px", fontSize: "12px", fontFamily: "monospace" }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>Companhia Aérea</label>
                <input
                  className="text-input"
                  value={companhia}
                  onChange={(e) => setCompanhia(e.target.value)}
                  placeholder="Ex: TAAG"
                  style={{ height: "32px", fontSize: "12px" }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>Rota IATA (Só Ida)</label>
                <input
                  className="text-input"
                  value={rota}
                  onChange={(e) => setRota(e.target.value.toUpperCase())}
                  placeholder="Ex: NBJ/JNB"
                  style={{ height: "32px", fontSize: "12px", fontFamily: "monospace", fontWeight: 700 }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>Data de Ida</label>
                <DatePickerCustom
                  value={dataIda}
                  onChange={setDataIda}
                  style={{ height: "32px", fontSize: "11px" }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>Data de Regresso</label>
                <DatePickerCustom
                  value={dataVolta}
                  onChange={setDataVolta}
                  style={{ height: "32px", fontSize: "11px" }}
                />
              </div>

              
              <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>Voo Ida & Hora Partida</label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
                  <input
                    className="text-input"
                    value={vooIda}
                    onChange={(e) => setVooIda(e.target.value.toUpperCase())}
                    placeholder="Ex: LH 561"
                    style={{ height: "32px", fontSize: "11px", fontFamily: "monospace", fontWeight: 700 }}
                  />
                  <input
                    type="time"
                    className="text-input"
                    value={horaIda}
                    onChange={(e) => setHoraIda(e.target.value)}
                    style={{ height: "32px", fontSize: "11px" }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>Voo Regresso & Hora</label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
                  <input
                    className="text-input"
                    value={vooVolta}
                    onChange={(e) => setVooVolta(e.target.value.toUpperCase())}
                    placeholder="Ex: LH 441"
                    style={{ height: "32px", fontSize: "11px", fontFamily: "monospace", fontWeight: 700 }}
                  />
                  <input
                    type="time"
                    className="text-input"
                    value={horaVolta}
                    onChange={(e) => setHoraVolta(e.target.value)}
                    style={{ height: "32px", fontSize: "11px" }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                  Bagagem (Extraída do Bilhete)
                </label>
                <input
                  className="text-input"
                  value={bagagem}
                  onChange={(e) => setBagagem(e.target.value)}
                  placeholder="Ex: 2 Volumes (23 kg cada) ou 0 PC"
                  style={{ height: "32px", fontSize: "11px" }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                  Tarifa / Preço (AOA)
                </label>
                <input
                  type="number"
                  className="text-input"
                  value={preco}
                  onChange={(e) => setPreco(e.target.value)}
                  placeholder="Ex: 1534869"
                  style={{ height: "32px", fontSize: "13px", fontWeight: 800, color: "var(--status-pago-txt)" }}
                />
              </div>
            </div>
          </div>
        </div>

        <style>{`@keyframes gdsSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } @keyframes gdsPulseBar { 0% { opacity: 0.65; } 50% { opacity: 1; } 100% { opacity: 0.65; } }`}</style>

        {/* Barra de progresso visual durante a gravação */}
        {aSubmeter && (
          <div style={{ width: "100%", height: "3px", background: "rgba(37, 99, 235, 0.15)", overflow: "hidden" }}>
            <div
              style={{
                width:
                  progressoLote.total > 0
                    ? `${Math.max(15, Math.round((progressoLote.atual / progressoLote.total) * 100))}%`
                    : "65%",
                height: "100%",
                background: "var(--pri, #2563EB)",
                transition: "width 0.3s ease",
                animation: "gdsPulseBar 1.1s ease-in-out infinite",
              }}
            />
          </div>
        )}

        {/* Rodapé */}
        <div
            className="modal-gds-footer"
            style={{
            padding: "14px 20px",
            borderTop: "1px solid var(--bd)",
            background: "var(--bg-subtle)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <button
            type="button"
            className="sec"
            onClick={() => {
              limparTudo();
              onFechar();
            }}
            disabled={aSubmeter}
          >
            Cancelar
          </button>

          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            {passageirosDetetados.length > 1 ? (
              <>
                <button
                  type="button"
                  className="sec"
                  onClick={submeterReservaIndividual}
                  disabled={aSubmeter || !passageiro || !pnr}
                  style={{ height: "32px", padding: "0 12px", fontSize: "12px", fontWeight: 600 }}
                  title="Grava apenas o pedido do passageiro selecionado acima"
                >
                  <span>Criar Apenas ({passageiro.split(" ")[0]})</span>
                </button>

                <button
                  type="button"
                  className={`pri${aSubmeter ? " is-loading" : ""}`}
                  onClick={submeterTodasReservasIndividuais}
                  disabled={aSubmeter || !pnr}
                  style={{ minWidth: "210px", gap: "6px" }}
                  title="Cria pedidos separados para cada passageiro com o respetivo bilhete e contactos corporativos"
                >
                  {aSubmeter ? <Icons.Loader /> : <Icons.LayerGroup />}
                  <span>
                    {aSubmeter
                      ? `A gravar ${progressoLote.atual}/${progressoLote.total}...${ficheiroPdf ? " (com PDF)" : ""}`
                      : `Criar ${passageirosDetetados.length} Pedidos com Bilhetes`}
                  </span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className={`pri${aSubmeter ? " is-loading" : ""}`}
                onClick={submeterReservaIndividual}
                disabled={aSubmeter || !passageiro || !pnr}
                style={{
                  minWidth: "215px", padding: "0 16px", whiteSpace: "nowrap",
                  gap: "6px",
                  background: duplicadoNoCRM ? "#f43f5e" : undefined,
                  borderColor: duplicadoNoCRM ? "#f43f5e" : undefined,
                }}
              >
                {aSubmeter ? (
                  <>
                    <Icons.Loader />
                    <span>{ficheiroPdf ? "A gravar e anexar..." : "A gravar reserva..."}</span>
                  </>
                ) : duplicadoNoCRM ? (
                  <>
                    <Icons.AlertTriangle />
                    <span>Substituir Pedido ({duplicadoNoCRM.Referência || pnr})</span>
                  </>
                ) : (
                  <>
                    <Icons.Check />
                    <span>Criar Reserva Instantânea</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
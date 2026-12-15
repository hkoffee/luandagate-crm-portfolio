/* eslint-disable @typescript-eslint/no-explicit-any */
import { obterRegraCompanhia } from "./companhias";

function sanitizarBaseUrl(raw?: string): string {
  const m = String(raw || "").match(/https?:\/\/[^\s\]\)]+/i);
  return (m ? m[0] : "http://127.0.0.1:8080").replace(/\/$/, "");
}

export type TipoEventoWhatsApp =
  | "EMISSAO_BILHETE"
  | "CHECKIN_PROATIVO"
  | "POS_VENDA"
  | "MENSAGEM_PERSONALIZADA";

export interface DadosPedidoWhatsApp {
  id: string;
  ref: string;
  pax: string;
  telefone: string;
  email?: string;
  rota: string;
  companhia: string;
  bilhete?: string;
  franquia?: string;
  dataIda?: string;
  dataVolta?: string;
  pdfUrl?: string | null;
  nomeFicheiro?: string;
  mensagemPersonalizada?: string;
  mensagem?: string;
}

// 1. Dicionário IATA de Cidades (Doméstico Angola + Principais Internacionais)
const AEROPORTOS_NOMES: Record<string, string> = {
  // Angola Doméstico
  LAD: "Luanda",
  NBJ: "Luanda",
  NOV: "Huambo",
  VHC: "Saurimo",
  CAB: "Cabinda",
  SDD: "Lubango",
  CBT: "Catumbela",
  BUG: "Benguela",
  LUO: "Luena",
  MSZ: "Namibe",
  SZA: "Soyo",
  SPP: "Menongue",
  DUE: "Dundo",
  VPE: "Ondjiva",
  UGO: "Uíge",
  MEG: "Malanje",
  SVP: "Kuito",
  PBN: "Porto Amboim",
  DRC: "Dirico",

  // Portugal & Europa
  LIS: "Lisboa",
  OPO: "Porto",
  MAD: "Madrid",
  CDG: "Paris",
  LHR: "Londres",
  FRA: "Frankfurt",
  IST: "Istambul",
  BRU: "Bruxelas",

  // África Regional
  JNB: "Joanesburgo",
  CPT: "Cidade do Cabo",
  WND: "Windhoek",
  FIH: "Kinshasa",
  BZV: "Brazzaville",
  LOS: "Lagos",
  ABV: "Abuja",
  TMS: "São Tomé",
  MPM: "Maputo",
  ADD: "Adis Abeba",
  NBO: "Nairobi",
  RAI: "Praia",
  SID: "Sal",

  // Américas & Médio Oriente
  DXB: "Dubai",
  DOH: "Doha",
  GRU: "São Paulo",
  GIG: "Rio de Janeiro",
  HAV: "Havana",
  MIA: "Miami",
  JFK: "Nova Iorque",
  CAN: "Guangzhou",
};

// Converte códigos IATA (ex: NBJ/VHC ou LAD-LIS) para nomes de cidades
export function formatarRotaAmigavel(rotaRaw?: string): string {
  if (!rotaRaw || !rotaRaw.trim()) return "A confirmar";

  const codigos = rotaRaw.toUpperCase().match(/[A-Z]{3}/g);
  if (!codigos || codigos.length === 0) {
    return rotaRaw;
  }

  const cidades = codigos.map((c) => AEROPORTOS_NOMES[c] || c);
  return cidades.join(" ➔ ");
}

// Extrai especificamente a cidade de destino
export function extrairDestinoFinal(rotaRaw?: string): string {
  if (!rotaRaw) return "o seu destino";
  const codigos = rotaRaw.toUpperCase().match(/[A-Z]{3}/g);
  if (codigos && codigos.length > 1) {
    const destinoCod = codigos[1];
    return AEROPORTOS_NOMES[destinoCod] || destinoCod;
  }
  return "o seu destino";
}

// 2. Higienização e validação de telemóveis
export function normalizarTelefone(rawTel?: string): string | null {
  if (!rawTel) return null;
  const trimmed = String(rawTel).trim();
  if (trimmed.endsWith("@g.us") || trimmed.endsWith("@s.whatsapp.net")) {
    return trimmed;
  }
  let limpo = trimmed.replace(/[^\d]/g, "").replace(/^00/, "");

  if (limpo.length === 9 && limpo.startsWith("9")) {
    limpo = `244${limpo}`;
  }

  if (limpo.length < 11 || limpo.length > 15) {
    return null;
  }

  return limpo;
}

function formatarDataSimples(d?: string): string {
  if (!d) return "A confirmar";
  const str = String(d).substring(0, 10);
  return str.split("-").reverse().join("/");
}

export function normalizarNomePassageiroWhatsApp(raw?: string): string {
  const bruto = String(raw || "").replace(/\s*\([^)]*\)/g, "").trim().replace(/\s+/g, " ");
  if (!bruto) return "Estimado(a) Passageiro(a)";
  const honorificos = new Set(["MR", "MRS", "MS", "MISS", "MSTR", "DR", "DRA", "PROF", "ENG"]);
  const toTitle = (s: string) =>
    s
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w && !honorificos.has(w.toUpperCase().replace(/\./g, "")))
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

  if (bruto.includes("/")) {
    const [apelidoRaw, nomesRaw] = bruto.split("/");
    const apelido = toTitle(apelidoRaw || "");
    const nomes = toTitle(nomesRaw || "");
    const primeiro = nomes.split(" ")[0] || "";
    const ultimo = apelido.split(" ").pop() || "";
    const combinado = [primeiro, ultimo].filter(Boolean).join(" ");
    return combinado || toTitle(bruto.replace(/\//g, " "));
  }

  const limpo = toTitle(bruto);
  const partes = limpo.split(" ").filter(Boolean);
  if (partes.length >= 2) {
    return `${partes[0]} ${partes[partes.length - 1]}`;
  }
  return limpo || "Estimado(a) Passageiro(a)";
}

// 3. Construtor da mensagem institucional da Luandagate
export function gerarMensagemWhatsApp(tipo: TipoEventoWhatsApp, dados: DadosPedidoWhatsApp): string {
  const regraCia = obterRegraCompanhia(dados.companhia);
  const nomePaxLimpo = normalizarNomePassageiroWhatsApp(dados.pax);
  const primeiroNome = nomePaxLimpo.split(" ")[0] || "Estimado(a) Cliente";
  const rotaFormatada = formatarRotaAmigavel(dados.rota);
  const cidadeDestino = extrairDestinoFinal(dados.rota);

  if (tipo === "EMISSAO_BILHETE" || tipo === "MENSAGEM_PERSONALIZADA") {
    return (
      `*LUANDAGATE — CONFIRMAÇÃO DE EMISSÃO*\n\n` +
      `Estimado(a) *${nomePaxLimpo}*,\n` +
      `A sua viagem através da Luandagate está confirmada e emitida com sucesso!\n\n` +
      `*DADOS DA SUA RESERVA*\n` +
      `• Localizador (PNR): *${dados.ref}*\n` +
      `• Bilhete Eletrónico: *${dados.bilhete || "Emitido"}*\n` +
      `• Itinerário: *${rotaFormatada}*\n` +
      `• Companhia Aérea: *${regraCia.nome}*\n` +
      `• Partida (Ida): *${formatarDataSimples(dados.dataIda)}*\n` +
      (dados.dataVolta ? `• Regresso: *${formatarDataSimples(dados.dataVolta)}*\n` : "") +
      (dados.franquia ? `• Bagagem Autorizada: *${dados.franquia}*\n` : "") + `\n` +
      `O seu bilhete e-Ticket oficial segue em anexo em formato PDF.\n` +
      `Entraremos em contacto na véspera para apoiar na abertura do seu check-in online.\n\n` +
      `_Luandagate Agência de Viagens e Turismo_\n` +
      `_Contacto: +244 900 000 000_`
    );
  }

  if (tipo === "CHECKIN_PROATIVO") {
    return (
      `*LUANDAGATE CONCIERGE — CHECK-IN ONLINE*\n\n` +
      `Olá, *${primeiroNome}*! Tudo a postos para o seu voo até *${cidadeDestino}*?\n\n` +
      `Informamos que o check-in online da *${regraCia.nome}* abre dentro de instantes (Localizador: *${dados.ref}*).\n\n` +
      `Deseja que a nossa equipa trate da emissão dos seus cartões de embarque e selecione os melhores lugares disponíveis?\n\n` +
      `*Responda "SIM"* a esta mensagem com a sua preferência (Janela ou Corredor).\n\n` +
      (regraCia.urlCheckin ? `Link da companhia: ${regraCia.urlCheckin}\n\n` : "") +
      `_Luandagate - A sua viagem em mãos seguras._`
    );
  }

  return (
    `*LUANDAGATE — BEM-VINDO(A) DE REGRESSO*\n\n` +
    `Estimado(a) *${primeiroNome}*, esperamos que tenha tido uma excelente viagem de regresso a Luanda.\n\n` +
    `Como avalia a sua experiência connosco?\n\n` +
    `1. Excelente\n` +
    `2. Bom\n` +
    `3. Regular / A Melhorar\n\n` +
    `Basta responder com o número correspondente. Muito obrigado por voar connosco!`
  );
}

// 4. Despacho para o servidor Baileys (Local ou Render)
export async function despacharParaWebhookWhatsApp(tipo: TipoEventoWhatsApp, dados: DadosPedidoWhatsApp) {
  const baseUrl = sanitizarBaseUrl(process.env.WHATSAPP_API_URL);
  const instance = process.env.WHATSAPP_INSTANCE_NAME || "luandagate-oficial";
  const apiKey = process.env.APP_API_KEY || "";

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
  };

  const telefoneNormalizado = normalizarTelefone(dados.telefone);
  if (!telefoneNormalizado) {
    throw new Error(`Número de telemóvel inválido (${dados.telefone}).`);
  }

  const mensagemTexto =
    dados.mensagemPersonalizada?.trim() ||
    dados.mensagem?.trim() ||
    gerarMensagemWhatsApp(tipo, dados);

  // Envio de texto formatado
  const res = await fetch(`${baseUrl}/message/sendText/${instance}`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      number: telefoneNormalizado,
      text: mensagemTexto,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.erro || `Falha no microserviço Baileys (Status ${res.status}).`);
  }

  // Envio de PDF em anexo apenas quando pdfUrl estiver presente
  if (dados.pdfUrl) {
    const nomeSanitizado =
      dados.nomeFicheiro && !/^\d{10,}-/.test(dados.nomeFicheiro)
        ? dados.nomeFicheiro
        : `Bilhete_${String(dados.ref || "Luandagate").replace(/[^a-zA-Z0-9_-]/g, "")}.pdf`;
    const lowerNome = nomeSanitizado.toLowerCase();
    const lowerUrl = String(dados.pdfUrl || "").toLowerCase();
    const isPng = lowerNome.endsWith(".png") || lowerUrl.includes(".png");
    const isJpg =
      lowerNome.endsWith(".jpg") ||
      lowerNome.endsWith(".jpeg") ||
      lowerUrl.includes(".jpg") ||
      lowerUrl.includes(".jpeg");
    const mimetype = isPng
      ? "image/png"
      : isJpg
      ? "image/jpeg"
      : "application/pdf";
    const mediatype = isPng || isJpg ? "image" : "document";

    const resMedia = await fetch(`${baseUrl}/message/sendMedia/${instance}`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        number: telefoneNormalizado,
        mediatype,
        mimetype,
        fileName: nomeSanitizado,
        media: dados.pdfUrl,
      }),
    });

    if (!resMedia.ok) {
      const errMedia = await resMedia.json().catch(() => ({}));
      throw new Error(errMedia.erro || `Texto enviado, mas falhou o anexo PDF (Status ${resMedia.status}).`);
    }
  }

  return { sucesso: true, telefone: telefoneNormalizado };
}
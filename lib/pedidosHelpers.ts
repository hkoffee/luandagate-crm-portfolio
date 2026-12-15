/* eslint-disable @typescript-eslint/no-explicit-any */

export const COLUNAS = [
  "Novo",
  "Em Análise",
  "Cotação",
  "Aguardando Cliente",
  "Confirmado",
  "Em Processamento",
  "Concluído",
];

export const EDITAVEIS = [
  "Titulo do Pedido",
  "Cliente",
  "Rota",
  "Companhia Aérea",
  "Serviço",
  "Requerente",
  "Data de Solicitação",
  "Data de Ida",
  "Data de Regresso",
  "Voo Ida",
  "Hora Ida",
  "Voo Regresso",
  "Hora Regresso",
  "Data de Emissão",
  "Preço de Venda (AOA)",
  "Valor Pago (AOA)",
  "Status de Pagamento",
  "Próximo Passo",
  "Data do Próximo Passo",
  "PNR/Ref",
  "Número do Bilhete",
  "Enviar Bilhete",
  "Check-in Feito ?",
  "Custo do Fornecedor",
  "Canal de Emissão",
  "Cartão Utilizado",
];

export const OPCOES_BAGAGEM = [
  "2 Volumes (23 kg) · Internacional",
  "1 Volume (23 kg) · Económica / Regional",
  "2 Volumes (32 kg) · Classe Executiva",
  "Apenas Bagagem de Mão (8 kg)",
  "Sem Bagagem Despachada",
];

export const TABELA_SEGUROS = [
  { dias: 7, restoMundo: 10000, africaEuropa: 7000 },
  { dias: 10, restoMundo: 12000, africaEuropa: 8000 },
  { dias: 15, restoMundo: 15000, africaEuropa: 10000 },
  { dias: 21, restoMundo: 18000, africaEuropa: 13000 },
  { dias: 30, restoMundo: 20000, africaEuropa: 15000 },
  { dias: 45, restoMundo: 23000, africaEuropa: 23000 },
  { dias: 60, restoMundo: 25000, africaEuropa: 25000 },
  { dias: 91, restoMundo: 30000, africaEuropa: 30000 },
  { dias: 180, restoMundo: 40000, africaEuropa: 40000 },
  { dias: 365, restoMundo: 60000, africaEuropa: 60000 },
];

export const AEROPORTOS_ANGOLA = new Set([
  "NBJ", "LAD", "CAB", "SDD", "LUO", "VPE", "DUE", "SZA", "SPP", "SOY",
  "SVP", "CBT", "BUG", "NOV", "MSZ", "VHC", "PBN", "MEG", "DRC", "UGO",
]);

export const dia = (d?: string) => (d ? d.split("-").reverse().join("/") : "—");
export const statusDe = (p: any) => p["Status do Pedido"] ?? "Novo";

export function extrairPax(p: any): string {
  const limparPnr = (s: string) => s.replace(/\s*\([A-Z0-9]{4,8}\)\s*$/i, "").trim();

  const ndp = p["Nome do Passageiro"];
  if (typeof ndp === "string" && ndp.trim()) return limparPnr(ndp);
  if (Array.isArray(ndp) && ndp.length > 0) {
    const s = ndp.map((x: any) => (typeof x === "object" ? x.nome || x.name || "" : String(x))).filter(Boolean).join(", ");
    if (s.trim()) return limparPnr(s);
  }

  const req = p["Requerente"];
  if (typeof req === "string" && req.trim()) return limparPnr(req);
  if (Array.isArray(req) && req.length > 0) {
    const s = req.map((x: any) => (typeof x === "object" ? x.nome || x.name || "" : String(x))).filter(Boolean).join(", ");
    if (s.trim()) return limparPnr(s);
  }

  const tit = p["Titulo do Pedido"] || p["Título do Pedido"] || p.title || p["Titulo"];
  if (typeof tit === "string" && tit.trim() && tit !== "Novo Pedido" && tit !== "Teste") {
    return limparPnr(tit);
  }
  if (Array.isArray(tit) && tit.length > 0) {
    const s = tit.map((x: any) => (typeof x === "object" ? x.nome || x.name || x.text || "" : String(x))).filter(Boolean).join(" ");
    if (s.trim() && s !== "Novo Pedido" && s !== "Teste") return limparPnr(s);
  }

  if (Array.isArray(p["Cliente"]) && p["Cliente"].length > 0) {
    const s = p["Cliente"].map((c: any) => c.nome || c.name || "").filter(Boolean).join(", ");
    if (s.trim()) return limparPnr(s);
  }

  return "Passageiro sem nome";
}

export function extrairEmpresa(p: any): string {
  const ignoradas = new Set(["geral", "particular", "particulares", "individual", "sem empresa", "n/a", "none", "-"]);
  const validar = (v?: any) => (typeof v === "string" && v.trim() && !ignoradas.has(v.trim().toLowerCase()) ? v.trim() : "");

  const empDireta = validar(p["Empresa"]);
  if (empDireta) return empDireta;

  if (Array.isArray(p["Cliente"]) && p["Cliente"].length > 0) {
    const cli = p["Cliente"][0];
    if (cli && typeof cli === "object") {
      return validar(cli.Empresa || cli.empresa);
    }
  }
  return "";
}

export const refDe = (p: any) =>
  p["PNR/Ref"] ||
  p["Referência"] ||
  p["PNR"] ||
  p["Ref"] ||
  p.Ref ||
  "S/Ref";

export function converterMoeda(valor: any): number {
  if (valor == null) return 0;
  if (typeof valor === "number") return isNaN(valor) ? 0 : valor;
  const str = String(valor).replace(/[^\d.,]/g, "").trim();
  if (!str) return 0;
  if (str.includes(",") && str.includes(".")) {
    const limpo = str.replace(/\./g, "").replace(",", ".");
    return Number(limpo) || 0;
  }
  if (str.includes(",")) {
    return Number(str.replace(",", ".")) || 0;
  }
  if (/^\d{1,3}(\.\d{3})+$/.test(str)) {
    return Number(str.replace(/\./g, "")) || 0;
  }
  return Number(str) || 0;
}

export function obterPreco(p: any): number {
  const chavesPreco = [
    "Preço de Venda (AOA)", "Preço de Venda", "Preco de Venda",
    "Valor Pago (AOA)", "Total de Receita", "Valor Total", "Valor", "Preço"
  ];
  for (const k of chavesPreco) {
    if (p[k] !== undefined && p[k] !== null && p[k] !== "") {
      const v = converterMoeda(p[k]);
      if (v > 0) return v;
    }
  }
  return 0;
}

export function statusPgto(p: any): string {
  const v =
    p["Status de Pagamento"] ||
    p["Status Pagamento"] ||
    p["Pagamento"] ||
    p["Estado Pagamento"] ||
    "";
  if (!v) return "Não Pago";
  const s = String(v).toLowerCase();
  if (s.includes("pago") && !s.includes("não") && !s.includes("nao")) return "Pago";
  return "Não Pago";
}

export function obterDatasViagem(p: any) {
  const ida = p["Data de Ida"]?.inicio || p["Data de Ida"] || p["Data de Viagem (Ida)"]?.inicio || p["Data de Viagem (Ida)"];
  const volta = p["Data de Regresso"]?.inicio || p["Data de Regresso"] || p["Data de Viagem (Volta)"]?.inicio || p["Data de Viagem (Volta)"];
  const dataIda = typeof ida === "string" ? ida.substring(0, 10) : "";
  const dataVolta = typeof volta === "string" ? volta.substring(0, 10) : "";
  const dataTermino = dataVolta || dataIda;
  return { dataIda, dataVolta, dataTermino };
}

export function extrairTelefone(pedido: any): string {
  const fontes = [
    pedido["Telefone"],
    pedido["Contacto"],
    pedido["WhatsApp"],
    pedido?.Cliente?.[0]?.Telefone,
    pedido?.Cliente?.[0]?.telefone,
  ];
  for (const f of fontes) {
    if (typeof f === "string" && f.trim()) {
      const limpo = f.replace(/[^\d+]/g, "").replace(/^00/, "+");
      if (limpo.length >= 7) return limpo.startsWith("+") ? limpo.substring(1) : limpo;
    }
  }
  return "";
}

export function calcularDias(idaStr?: string, voltaStr?: string): number {
  if (!idaStr) return 0;
  const ida = new Date(idaStr.substring(0, 10));
  if (isNaN(ida.getTime())) return 0;
  if (!voltaStr) return 1;
  const volta = new Date(voltaStr.substring(0, 10));
  if (isNaN(volta.getTime())) return 1;
  const diffMs = volta.getTime() - ida.getTime();
  if (diffMs < 0) return 1;
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24)) + 1;
}

export function formatarDataPT(dataStr?: string): string {
  if (!dataStr) return "A definir";
  const s = String(dataStr).substring(0, 10);
  if (!s.includes("-")) return s;
  return s.split("-").reverse().join("/");
}

export function formatarDataHoraPT(isoStr?: string): string {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return "";
  const diaStr = String(d.getDate()).padStart(2, "0");
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const hora = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${diaStr}/${mes} às ${hora}:${min}`;
}

export type ZonaSeguro = "africaEuropa" | "restoMundo";

export function detectarZonaSeguro(rotaRaw?: string): ZonaSeguro {
  const rotaStr = String(rotaRaw || "").toUpperCase();
  const restoMundoKeywords = [
    "HAV", "HAVANA", "CUBA", "DXB", "DUBAI", "EAU", "UAE",
    "DOH", "DOHA", "QATAR", "GRU", "GIG", "BRASIL", "BRAZIL",
    "SAO PAULO", "RIO", "MIA", "MIAMI", "JFK", "NEW YORK", "EUA",
    "USA", "CAN", "PEK", "PVG", "CHINA", "GUANGZHOU", "BKK", "BANGKOK", "AYT",
  ];
  return restoMundoKeywords.some((k) => rotaStr.includes(k)) ? "restoMundo" : "africaEuropa";
}

export function calcularSeguroViagem(diasViagem: number, zonaSeguro: ZonaSeguro) {
  if (diasViagem <= 0) return null;
  const escalao =
    TABELA_SEGUROS.find((t) => diasViagem <= t.dias) ||
    TABELA_SEGUROS[TABELA_SEGUROS.length - 1];
  const preco = zonaSeguro === "africaEuropa" ? escalao.africaEuropa : escalao.restoMundo;
  return {
    diasEscalao: escalao.dias,
    preco,
    precoFormatado: `${preco.toLocaleString("pt-PT")} AOA`,
  };
}

export function isRotaDomesticaAngola(rotaRaw?: string): boolean {
  const rotaAtual = String(rotaRaw || "").toUpperCase();
  const codigos = rotaAtual.match(/[A-Z]{3}/g) || [];
  if (codigos.length === 0) return false;
  return codigos.every((c) => AEROPORTOS_ANGOLA.has(c));
}

export function gerarResumoItinerarioPedido(params: {
  pax: string;
  rota: string;
  ciaNome: string;
  pnrVoo: string;
  bilhete: string;
  dataIdaFormatada: string;
  dataVoltaFormatada: string;
  diasViagem: number;
  franquiaBagagem?: string;
  incluirSeguroWhatsApp: boolean;
  zonaSeguro: ZonaSeguro;
  dadosSeguro: { diasEscalao: number; precoFormatado: string } | null;
  horasCheckin: number;
  nomeCompanhiaRegra: string;
  urlCheckin?: string;
  avisoPassaporte?: string | null;
}): string {
  const blocoSeguro =
    params.incluirSeguroWhatsApp && params.dadosSeguro
      ? `\n*SEGURO DE VIAGEM RECOMENDADO*\n• Cobertura: ${params.dadosSeguro.diasEscalao} dias (${params.zonaSeguro === "africaEuropa" ? "África & Europa" : "Resto do Mundo"})\n• Valor da Apólice: ${params.dadosSeguro.precoFormatado}\n• Cobertura consular obrigatória e assistência médica internacional\n`
      : "";

  const avisoConsularPassaporte = params.avisoPassaporte
    ? `\n⚠️ *ALERTA DE PASSAPORTE*: ${params.avisoPassaporte}\n`
    : "";

  return (
    `*LUANDAGATE - RESUMO DE ITINERÁRIO*\n\n` +
    `Estimado(a) passageiro(a) ${params.pax},\n` +
    `Seguem os dados da sua viagem reservada através da Luandagate:\n\n` +
    `*DADOS DA RESERVA*\n` +
    `• Rota: ${params.rota}\n` +
    `• Companhia Aérea: ${params.ciaNome || "A confirmar"}\n` +
    `• Localizador (PNR): ${params.pnrVoo}\n` +
    `• Bilhete Eletrónico: ${params.bilhete}\n\n` +
    `*DATAS DA VIAGEM*\n` +
    `• Partida (Ida): ${params.dataIdaFormatada}\n` +
    `• Regresso: ${params.dataVoltaFormatada}\n` +
    (params.diasViagem > 0 ? `• Duração Prevista: ${params.diasViagem} dias\n` : "") +
    (params.franquiaBagagem ? `\n*BAGAGEM AUTORIZADA*\n• Franquia: ${params.franquiaBagagem}\n` : "") +
    blocoSeguro +
    `\n*INFORMAÇÕES DE CHECK-IN & OPERAÇÃO*\n` +
    `• Check-in Online: Abre ${params.horasCheckin}h antes da partida (${params.nomeCompanhiaRegra}).\n` +
    (params.urlCheckin ? `• Portal de Check-in: ${params.urlCheckin}\n` : "") +
    `• Apresentação no aeroporto com 3h a 4h de antecedência para voos internacionais.\n` +
    avisoConsularPassaporte +
    `\nLuandagate Agência de Viagens e Turismo\n` +
    `Av. Comandante Gika, Edifício Solar de Alvalade, Loja 16, Luanda\n` +
    `Contacto: +244 900 000 000`
  );
}

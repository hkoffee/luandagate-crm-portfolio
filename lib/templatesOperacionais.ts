export type ContaBancariaOficial = {
  banco: string;
  titular: string;
  moeda: string;
  conta: string;
  iban: string;
};

export type TextoPadraoWiki = {
  id: string;
  titulo: string;
  descricao: string;
  conteudo: string;
};

export const DADOS_EMPRESA = {
  razaoSocial: "Agência de Viagens Demo Lda",
  nif: "5000000000",
  iata: "00000000",
  endereco: "Av. Exemplo n.º 100, Luanda, Angola",
};

export const CONTAS_BANCARIAS_REAIS: ContaBancariaOficial[] = [
  { banco: "BAI", titular: "Agência de Viagens Demo Lda", moeda: "AOA", conta: "000 000 000 000 01", iban: "AO06 0000 0000 0000 0000 0000 0" },
  { banco: "BFA", titular: "Agência de Viagens Demo Lda", moeda: "AOA", conta: "000 000 000 000 01", iban: "AO06 0000 0000 0000 0000 0000 0" },
  { banco: "Standard Bank", titular: "Agência de Viagens Demo Lda", moeda: "AOA", conta: "000 000 000 000 01", iban: "AO06 0000 0000 0000 0000 0000 0" },
  { banco: "Banco Atlântico", titular: "Agência de Viagens Demo Lda", moeda: "AOA", conta: "000 000 000 000 01", iban: "AO06 0000 0000 0000 0000 0000 0" },
  { banco: "BIC", titular: "Agência de Viagens Demo Lda", moeda: "AOA", conta: "000 000 000 000 01", iban: "AO06 0000 0000 0000 0000 0000 0" },
  { banco: "Caixa Angola", titular: "Agência de Viagens Demo Lda", moeda: "AOA", conta: "000 000 000 000 01", iban: "AO06 0000 0000 0000 0000 0000 0" },
  { banco: "Banco Keve", titular: "Agência de Viagens Demo Lda", moeda: "AOA", conta: "000 000 000 000 01", iban: "AO06 0000 0000 0000 0000 0000 0" },
  { banco: "Banco Sol", titular: "Agência de Viagens Demo Lda", moeda: "AOA", conta: "000 000 000 000 01", iban: "AO06 0000 0000 0000 0000 0000 0" },
  { banco: "BCS", titular: "Agência de Viagens Demo Lda", moeda: "AOA", conta: "000 000 000 000 01", iban: "AO06 0000 0000 0000 0000 0000 0" },
  { banco: "BCI", titular: "Agência de Viagens Demo Lda", moeda: "AOA", conta: "000 000 000 000 01", iban: "AO06 0000 0000 0000 0000 0000 0" },
];

export const TEXTOS_PADRAO_WIKI: TextoPadraoWiki[] = [
  {
    id: "cotacao",
    titulo: "Envio de Cotação de Voo",
    descricao: "Apresentação formal de itinerário e preços com prazos de garantia de tarifa.",
    conteudo: `Olá! Segue a cotação de voo solicitada através da Luandagate:\n\nPassageiro(a): [NOME_PASSAGEIRO]\nRota: [ROTA] (Ida: [DATA_IDA] · Regresso: [DATA_REGRESSO])\nCompanhia Aérea: [COMPANHIA]\nValor Total: [VALOR] AOA (Taxas incluídas)\n\n*Atenção:* As tarifas e lugares só ficam garantidos após emissão e pagamento. A cotação é válida até às [HORA_LIMITE] do dia de hoje.\n\nFicamos a aguardar a sua confirmação para emissão do bilhete!`,
  },
  {
    id: "bilhete",
    titulo: "Envio de Bilhete & Itinerário Confirmado",
    descricao: "Disparo do PNR e bilhete eletrónico após confirmação do pagamento.",
    conteudo: `Olá [NOME_PASSAGEIRO]! O seu bilhete foi emitido com sucesso pela Luandagate.\n\n*Dados da Reserva:*\nPNR / Localizador: [PNR]\nNº do Bilhete: [NUMERO_BILHETE]\nRota: [ROTA]\nData de Partida: [DATA_IDA]\nFranquia de Bagagem: 2 volumes de 23kg por passageiro\n\nRecomendamos a chegada ao aeroporto com 3 a 4 horas de antecedência para voos internacionais. O check-in abre 48h antes da partida e a nossa equipa tratará da marcação dos seus assentos.\n\nBoa viagem e obrigado pela preferência!`,
  },
  {
    id: "checkin",
    titulo: "Lembrete de Check-in Online (48h)",
    descricao: "Aviso proativo de abertura do check-in e marcação de assentos.",
    conteudo: `*LUANDAGATE CONCIERGE — CHECK-IN ONLINE*\n\nOlá [NOME_PASSAGEIRO], o check-in online para o seu voo já está disponível.\n\n• *Reserva (PNR):* [PNR]\n• *Companhia:* [COMPANHIA]\n• *Trajeto:* [ROTA]\n• *Partida:* [DATA_IDA]\n\nCaso deseje que a nossa equipa emita os seus cartões de embarque, responda a esta mensagem com a sua preferência de lugar (Janela ou Corredor).`,
  },
  {
    id: "pagamento",
    titulo: "Lembrete de Pagamento Pendente",
    descricao: "Cobrança cordial com envio imediato dos dados bancários oficiais da agência.",
    conteudo: `Olá [NOME_CLIENTE]! Lembramos que o pedido referente ao bilhete [PNR] ([ROTA]) encontra-se pendente de liquidação no valor de [VALOR] AOA.\n\nPara mantermos a reserva confirmada e procedermos com a emissão definitiva, solicitamos o envio do comprovativo bancário.\n\n*Coordenadas Oficiais Luandagate:*\nBanco: BAI\nIBAN: AO06 0000 0000 0000 0000 0000 0\nTitular: Agência de Viagens Demo Lda\n\nCaso já tenha efetuado o pagamento, por favor ignore esta mensagem.`,
  },
];

export function formatarBlocoBancarioWhatsApp(bancoNome: string): string {
  const conta =
    CONTAS_BANCARIAS_REAIS.find((c) => c.banco === bancoNome) || CONTAS_BANCARIAS_REAIS[0];
  return (
    `*Coordenadas Bancárias Luandagate (${conta.banco}):*\n` +
    `• *Titular:* ${conta.titular}\n` +
    `• *Conta:* ${conta.conta}\n` +
    `• *IBAN:* ${conta.iban}`
  );
}

export function normalizarTelefoneWhatsApp(tel: string): string {
  const digitos = String(tel || "").replace(/\D/g, "");
  if (!digitos) return "";
  if (digitos.length === 9 && digitos.startsWith("9")) return `244${digitos}`;
  return digitos;
}

export function extrairApelidoCheckin(nomeBruto: string): string {
  const semPnr = String(nomeBruto || "")
    .replace(/\s*\([A-Z0-9]{4,8}\)\s*/gi, " ")
    .replace(/\s+-\s+[A-Z0-9]{5,7}$/i, "")
    .trim();
  if (!semPnr) return "";

  const semAcentos = semPnr.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const honorificos = new Set(["MR", "MRS", "MS", "MISS", "MSTR", "DR", "DRA", "PROF", "ENG"]);

  // Formato GDS sem espaços à volta da barra (ex: BENJAMIM/BARTOLOMEU MR)
  if (/[^\s]\/[^\s]/.test(semAcentos)) {
    const esquerda = semAcentos.split("/")[0].trim().toUpperCase();
    const limpo = esquerda.replace(/[^A-Z\s-]/g, "").trim();
    if (limpo) return limpo;
  }

  // Formato "Nome Apelido / Requerente" — usa apenas a primeira parte
  const trechoPrincipal = semAcentos.includes("/") ? semAcentos.split("/")[0].trim() : semAcentos;
  const partes = trechoPrincipal
    .toUpperCase()
    .split(/\s+/)
    .map((w) => w.replace(/[^A-Z-]/g, ""))
    .filter((w) => w && !honorificos.has(w));

  return partes.length > 0 ? partes[partes.length - 1] : "";
}

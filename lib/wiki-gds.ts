/* eslint-disable @typescript-eslint/no-explicit-any */

export type CategoriaModuloGds =
  | "disponibilidade"
  | "nomes"
  | "apis"
  | "ssrs"
  | "fecho"
  | "tarifas_gestao";

export interface EntradaComandoGds {
  id: string;
  rotulo: string;
  galileo: string;
  sabre?: string;
  regraCurta: string;
  destaque?: "critico" | "domestico" | "dica";
  tags: string[];
}

export interface ModuloWikiGds {
  id: CategoriaModuloGds;
  ordem: string;
  titulo: string;
  resumo: string;
  abertoPorPadrao?: boolean;
  comandos: EntradaComandoGds[];
}

export const ANATOMIA_APIS_GALILEO = {
  internacional: {
    titulo: "APIS Internacional (Com Passaporte)",
    exemplo: "SI.P1/SSRDOCSTPHK1/P/PT/P0000000/PT/31DEC67/M/31DEC24/SILVA/JOAO/PAULO",
    campos: [
      { pos: "1", token: "SI.P1/", desc: "Passageiro alvo (P1, P2...)" },
      { pos: "2", token: "SSRDOCSTPHK1", desc: "Cia aérea (usar YY se multi-cia)" },
      { pos: "3", token: "P", desc: "Tipo doc (P = Passaporte)" },
      { pos: "4", token: "PT", desc: "País emissor" },
      { pos: "5", token: "P0000000", desc: "Nº do documento" },
      { pos: "6", token: "PT", desc: "Nacionalidade" },
      { pos: "7", token: "31DEC67", desc: "Data nascimento" },
      { pos: "8", token: "M", desc: "Género (M/F/MI/FI)" },
      { pos: "9", token: "31DEC24", desc: "Validade doc" },
      { pos: "10", token: "SILVA/JOAO/PAULO", desc: "Apelidos c/ espaço · Nomes c/ barra" },
    ],
  },
  sfpdDomestico: {
    titulo: "TSA / SFPD (Sem Passaporte · Voos Domésticos / BI)",
    exemplo: "SI.P1/SSRDOCSTPHK1/////31DEC67/M//SILVA/JOAO/PAULO",
    campos: [
      { pos: "1", token: "SI.P1/", desc: "Passageiro alvo (P1, P2...)" },
      { pos: "2", token: "SSRDOCSTPHK1", desc: "Cia (ex: DT ou YY se multi-cia)" },
      { pos: "3", token: "/////", desc: "5 barras (omite tipo, país e nº passaporte)" },
      { pos: "4", token: "31DEC67", desc: "Data nascimento obrigatória" },
      { pos: "5", token: "M", desc: "Género (M ou F)" },
      { pos: "6", token: "//SILVA/JOAO/PAULO", desc: "2 barras (omite validade) + Apelido/Nomes" },
    ],
  },
};

export const MODULOS_WIKI_GDS: ModuloWikiGds[] = [
  {
    id: "disponibilidade",
    ordem: "01",
    titulo: "Disponibilidade & Bloqueio de Lugares",
    resumo: "Pesquisa encadeada de ida/volta, filtro de companhia e bloqueio de classe.",
    abertoPorPadrao: true,
    comandos: [
      {
        id: "disp-ida-volta",
        rotulo: "Disponibilidade Ida + Regresso (Direto na Cia)",
        galileo: "A01JANNBJNOV*DT+11JAN*DT",
        sabre: "101JANNBJNOV¥DT",
        regraCurta: "Encadeia o regresso com + e filtra a companhia (*DT). Definir nº de assentos antes de clicar na classe para bloquear lugares.",
        destaque: "dica",
        tags: ["disponibilidade", "voos", "nbj", "taag", "ida e volta", "assentos"],
      },
      {
        id: "disp-simples",
        rotulo: "Disponibilidade Só Ida (Internacional)",
        galileo: "A15MARNBJLIS*TP",
        sabre: "115MARNBJLIS¥TP",
        regraCurta: "Pesquisa por data + par de cidades (NBJ = Novo Aeroporto Luanda) + transportadora.",
        tags: ["disponibilidade", "lisboa", "tap", "internacional"],
      },
      {
        id: "ver-itinerario",
        rotulo: "Rever Reserva Completa ou Apenas Itinerário",
        galileo: "*R",
        sabre: "*A",
        regraCurta: "No Galileo, usar *R para ver todo o PNR ou *I para listar apenas os segmentos de voo.",
        tags: ["rever", "itinerario", "pnr", "consulta"],
      },
    ],
  },
  {
    id: "nomes",
    ordem: "02",
    titulo: "Nomes dos Passageiros (ADT · CHD · INF)",
    resumo: "Regras estritas de títulos, crianças com idade/DOB e bebés de colo.",
    abertoPorPadrao: true,
    comandos: [
      {
        id: "nome-adt",
        rotulo: "Adulto (ADT — MR / MRS)",
        galileo: "N.SOBRENOME/NOME MRS",
        sabre: "-SOBRENOME/NOME MRS",
        regraCurta: "Em apelidos compostos, manter espaço entre os apelidos (ex: N.COSTA DA SILVA/JOAO MR).",
        tags: ["adulto", "adt", "nome", "mr", "mrs", "apelido"],
      },
      {
        id: "nome-inf",
        rotulo: "Bebé de Colo (INF — < 2 anos, sem assento)",
        galileo: "N.I/SOBRENOME/NOME MISS*02JAN25",
        sabre: "-I/SOBRENOME/NOME MISS*I06",
        regraCurta: "Prefixo obrigatório N.I/, título MSTR/MISS e data de nascimento colada com asterisco (*DDMMMYY).",
        destaque: "critico",
        tags: ["bebe", "infant", "inf", "colo", "nascimento", "miss", "mstr"],
      },
      {
        id: "nome-chd",
        rotulo: "Criança (CHD — 2 a 11 anos)",
        galileo: "N.SOBRENOME/NOME MSTR*P-C08 DOB16MAR17",
        sabre: "-SOBRENOME/NOME MSTR*C08",
        regraCurta: "Exige *P-C + idade em 2 dígitos (ex: 08) + espaço + DOB + data de nascimento (DDMMMYY).",
        destaque: "critico",
        tags: ["crianca", "chd", "child", "idade", "dob", "p-c"],
      },
    ],
  },
  {
    id: "apis",
    ordem: "03",
    titulo: "APIS (SSRDOCS), SFPD Doméstico & Multi-Companhia",
    resumo: "Entrada manual de passaporte, formato de 5 barras sem passaporte (TSA) e código YY.",
    abertoPorPadrao: true,
    comandos: [
      {
        id: "apis-passaporte",
        rotulo: "APIS Completo com Passaporte (1 SSR por passageiro)",
        galileo: "SI.P1/SSRDOCSTPHK1/P/PT/P0000000/PT/31DEC67/M/31DEC24/SILVA/JOAO/PAULO",
        sabre: "3DOCS/P/PRT/P0000000/PRT/31DEC67/M/31DEC24/SILVA/JOAO PAULO-1.1",
        regraCurta: "Vários apelidos levam ESPAÇO entre si e nomes próprios levam BARRA (ex: COSTA DA SILVA/JOAO/PAULO).",
        destaque: "critico",
        tags: ["apis", "docs", "ssrdocs", "passaporte", "internacional"],
      },
      {
        id: "apis-sfpd-bi",
        rotulo: "TSA / SFPD Sem Passaporte (Doméstico / BI)",
        galileo: "SI.P1/SSRDOCSDTHK1/////31DEC67/M//SILVA/JOAO/PAULO",
        sabre: "3DOCS/I/AGO/0054875LS58444/AGO/31DEC67/M/31DEC30/SILVA/JOAO-1.1",
        regraCurta: "5 barras (/////) antes da data de nascimento + 2 barras (//) no lugar da validade. Ideal para rotas domésticas com BI.",
        destaque: "domestico",
        tags: ["sfpd", "tsa", "cinco barras", "bi", "domestico", "sem passaporte"],
      },
      {
        id: "apis-multi-cia",
        rotulo: "APIS Multi-Companhia (Código Genérico YY)",
        galileo: "SI.P1/SSRDOCSYYHK1/P/PT/P0000000/PT/31DEC67/M/31DEC24/COSTA DA SILVA/JOAO/PAULO",
        sabre: "3DOCS/P/PRT/P0000000/PRT/31DEC67/M/31DEC24/COSTA DA SILVA/JOAO PAULO-1.1",
        regraCurta: "Quando o PNR envolve mais do que uma companhia aérea, usar YY no lugar da sigla da transportadora.",
        destaque: "dica",
        tags: ["yy", "multi-companhia", "interline", "apis"],
      },
      {
        id: "apis-verificar",
        rotulo: "Auditar SSRs Inseridos & Ajuda Oficial APIS",
        galileo: "*SI",
        sabre: "*P3D",
        regraCurta: "*SI lista todos os SSRs manuais gravados no Galileo. Para consultar a ajuda no terminal: H/APIS.",
        tags: ["*si", "h/apis", "auditar", "verificar", "ssr"],
      },
    ],
  },
  {
    id: "ssrs",
    ordem: "04",
    titulo: "SSRs por Passageiro (FOID · CTCM · CTCE)",
    resumo: "Identificação fiscal/documento (TAAG) e contactos operacionais IATA ajustados para P1, P2...",
    abertoPorPadrao: true,
    comandos: [
      {
        id: "ssr-foid-bi",
        rotulo: "Documento FOID por Passageiro (NI = BI · PP = Passaporte)",
        galileo: "SI.P1/SSRFOIDDTHK1/NI0054875LS58444",
        sabre: "3FOID/NI0054875LS58444-1.1",
        regraCurta: "Obrigatório na TAAG. Ajustar P1, P2... para cada passageiro com assento; usar PP + nº quando for passaporte.",
        destaque: "domestico",
        tags: ["foid", "bi", "ni", "pp", "taag", "documento"],
      },
      {
        id: "ssr-ctcm",
        rotulo: "Contacto Telefónico SSR (CTCM)",
        galileo: "SI.P1/SSRCTCMDTHK1/+244 900 000 000",
        sabre: "3CTCM/244+244 900 000 000-1.1",
        regraCurta: "Apenas algarismos (sem espaços nem sinais). Ajustar P1, P2... quando cada passageiro tiver telemóvel próprio.",
        tags: ["ctcm", "telefone", "telemovel", "ssr", "contacto"],
      },
      {
        id: "ssr-ctce",
        rotulo: "Contacto E-mail SSR (CTCE — @ vira //)",
        galileo: "SI.P1/SSRCTCEDTHK1/maria.santos//email.com",
        sabre: "3CTCE/MARIA.SANTOS//EMAIL.COM-1.1",
        regraCurta: "Substituir @ por // (duas barras), underscore (_) por .. e hífen (-) por ./.",
        destaque: "critico",
        tags: ["ctce", "ctced", "email", "duas barras", "ssr"],
      },
    ],
  },
  {
    id: "fecho",
    ordem: "05",
    titulo: "Telefone/E-mail do PNR, Assinatura & Gravação",
    resumo: "Campos nativos P. e MT. em Angola e sequência completa para fechar a reserva.",
    abertoPorPadrao: true,
    comandos: [
      {
        id: "pnr-telefone",
        rotulo: "Telefone Nativo no PNR (Luanda / Angola)",
        galileo: "P. LADM*+244 900 000 000-AO",
        sabre: "+244 900 000 0002020-M",
        regraCurta: "Regista o contacto telefónico no campo P. do PNR com cidade LADM e sufixo -AO.",
        tags: ["telefone", "ladm", "pnr", "p."],
      },
      {
        id: "pnr-email",
        rotulo: "E-mail Nativo no PNR (Usa @ normal)",
        galileo: "demo@exemplo.ao",
        sabre: "PE¥demo@exemplo.ao¥",
        regraCurta: "Atenção: no comando MT. usa-se @ normal (apenas no SSRCTCE se converte @ para //).",
        destaque: "dica",
        tags: ["mt.", "email", "pnr"],
      },
      {
        id: "pnr-fecho-completo",
        rotulo: "Sequência de Agente, Assinatura, Gravar e Atualizar",
        galileo: "CM/+*AGENT+R.XX+ER",
        sabre: "6AGENTE§ER",
        regraCurta: "CM/+*AGENT identifica o agente → R.XX assina a reserva → ER grava → IR atualiza/recarrega o PNR.",
        tags: ["assinar", "gravar", "er", "ir", "cm", "r.xx", "fecho"],
      },
    ],
  },
  {
    id: "tarifas_gestao",
    ordem: "06",
    titulo: "Tarifação, Assentos & Gestão Rápida (Módulo Expansível)",
    resumo: "Cotação de tarifas, mapas de lugares e cancelamento seguro de segmentos.",
    abertoPorPadrao: false,
    comandos: [
      {
        id: "tarifa-cotar",
        rotulo: "Cotar Classe Reservada vs. Melhor Tarifa Disponível",
        galileo: "FQBB",
        sabre: "WPNCB",
        regraCurta: "FQ cota a classe atual; FQBB procura a tarifa mais baixa disponível (FQBBK regrava na nova classe). *FF consulta a tarifa gravada.",
        tags: ["tarifa", "fq", "fqbb", "cotacao", "preco", "*ff"],
      },
      {
        id: "assentos-marcar",
        rotulo: "Mapa de Assentos e Marcação por Passageiro",
        galileo: "S.P1S1/14A",
        sabre: "4G1/14A-1.1",
        regraCurta: "Consultar mapa do segmento 1 com SA*S1 antes de atribuir o lugar (P1 = passageiro 1, S1 = segmento 1).",
        tags: ["assento", "lugar", "seat", "sa*s1", "s.p1"],
      },
      {
        id: "cancelar-segmentos",
        rotulo: "Cancelar Segmento Específico ou Itinerário Completo",
        galileo: "XI",
        sabre: "XI",
        regraCurta: "Usar X2 para cancelar apenas o segmento 2 ou XI para cancelar todo o itinerário (seguido de R.XX + ER).",
        tags: ["cancelar", "xi", "x2", "no-show", "segmento"],
      },
    ],
  },
];
/* eslint-disable @typescript-eslint/no-explicit-any */

export type DominioPlaybook =
  | "emissao"
  | "pos_venda_pnr"
  | "reemissao"
  | "reembolso"
  | "politica_balcao";

export interface PassoPlaybook {
  titulo: string;
  instrucao: string;
  galileo?: string;
  sabre?: string;
}

export interface PlaybookOperacional {
  id: string;
  dominio: DominioPlaybook;
  titulo: string;
  perguntaGatilho?: string;
  resumo: string;
  alertaCritico?: string;
  passos: PassoPlaybook[];
  verificacaoFinal?: string;
  tags: string[];
  oficial?: boolean;
  editadoSupervisor?: boolean;
  atualizadoEm?: string;
  atualizadoPor?: string;
}

export const DOMINIOS_PLAYBOOK_META: { id: DominioPlaybook; label: string; cor: string }[] = [
  { id: "emissao", label: "Emissão (Ticketing)", cor: "#3b82f6" },
  { id: "pos_venda_pnr", label: "Bebés (INF) & Gestão PNR", cor: "#8b5cf6" },
  { id: "reemissao", label: "Alterações, Reemissão & No-Show", cor: "#f59e0b" },
  { id: "reembolso", label: "Void & Reembolsos", cor: "#10b981" },
  { id: "politica_balcao", label: "Políticas & Regras Luandagate", cor: "#ec4899" },
];

export const PLAYBOOKS_OFICIAIS: PlaybookOperacional[] = [
  {
    id: "pb-emissao-bsp",
    dominio: "emissao",
    titulo: "Emissão Padrão de Bilhete (Cotação → FOP → TKP)",
    perguntaGatilho: "Como cotar, gravar tarifa e emitir um bilhete do zero?",
    resumo: "Sequência segura para gravar a tarifa (Filed Fare), validar forma de pagamento/comissão e emitir o e-ticket.",
    alertaCritico: "Conferir sempre se todos os passageiros têm APIS (SSRDOCS), FOID (na TAAG) e contactos CTCM/CTCE antes de emitir, e se o pagamento está 100% liquidado (ou autorizado em conta corrente).",
    passos: [
      {
        titulo: "Cotar e gravar a melhor tarifa disponível na classe",
        instrucao: "Usa FQ para cotar a classe atual reservada ou FQBB para procurar a mais barata disponível (FQBBK regrava na classe inferior).",
        galileo: "FQ",
        sabre: "WP¥PQ",
      },
      {
        titulo: "Auditar tarifa gravada e franquia de bagagem",
        instrucao: "Confirma base tarifária, taxas, validade e Time-Limit na Filed Fare número 1.",
        galileo: "*FF1",
        sabre: "*PQ",
      },
      {
        titulo: "Inserir modificadores de emissão (Comissão + Forma de Pagamento Cash/BSP)",
        instrucao: "Define comissão aplicável da transportadora (ex: Z0 ou Z5) e forma de pagamento Cash (FS) na tarifa 1.",
        galileo: "TMU1Z0/FS",
        sabre: "W¥KP0¥FCASH",
      },
      {
        titulo: "Assinar e disparar a emissão do bilhete eletrónico",
        instrucao: "Emite todos os passageiros da Filed Fare e gera o número de bilhete eletrónico.",
        galileo: "R.AGENTE+TKP",
        sabre: "6AGENTE§W¥PQ1",
      },
    ],
    verificacaoFinal: "Executar *HTE (Galileo) ou *T (Sabre) e confirmar que todos os passageiros têm número de e-ticket de 13 dígitos com status OPEN.",
    tags: ["emitir", "emissao", "tkp", "tmu", "fq", "fqbb", "*hte", "bilhete", "bsp"],
    oficial: true,
  },
  {
    id: "pb-add-inf-existente",
    dominio: "pos_venda_pnr",
    titulo: "Adicionar Bebé de Colo (INF) numa Reserva Já Criada / Emitida",
    perguntaGatilho: "O adulto já tem reserva (ou bilhete emitido) e agora quer incluir um bebé (< 2 anos). Como fazer?",
    resumo: "Associação correta do INF ao adulto responsável no PNR existente, envio do SSR INFT à companhia e emissão separada do bilhete do bebé.",
    alertaCritico: "O bebé não pode completar 2 anos antes do voo de regresso (caso contrário precisa de assento próprio CHD). Cada adulto só pode levar 1 INF de colo.",
    passos: [
      {
        titulo: "Abrir o PNR existente do adulto e adicionar o nome do bebé",
        instrucao: "Insere o campo de nome de bebé com prefixo N.I/ e data de nascimento (*DDMMMYY).",
        galileo: "N.I/SOBRENOME/NOME MISS*02JAN25",
        sabre: "-I/SOBRENOME/NOME MISS*I06",
      },
      {
        titulo: "Enviar o SSR INFT associado ao passageiro adulto (P1)",
        instrucao: "Notifica a companhia aérea (ex: DT ou TP) associando o bebé ao adulto P1 com nome e data de nascimento.",
        galileo: "SI.P1/SSRINFTDTHK1/SOBRENOME/NOME 02JAN25",
        sabre: "3INFT/SOBRENOME/NOME/02JAN25-1.1",
      },
      {
        titulo: "Inserir o APIS do bebé associado ao mesmo adulto (género MI ou FI)",
        instrucao: "Regista o passaporte do bebé usando MI (masculino infant) ou FI (feminino infant) no género.",
        galileo: "SI.P1/SSRDOCSDTHK1/P/AO/N1234567/AO/02JAN25/FI/02JAN30/SOBRENOME/NOME",
        sabre: "3DOCS/P/AGO/N1234567/AGO/02JAN25/FI/02JAN30/SOBRENOME/NOME-1.1",
      },
      {
        titulo: "Gravar o PNR e cotar apenas o passageiro Infant",
        instrucao: "Se o adulto já estiver emitido, cota exclusivamente o bebé para gerar uma Filed Fare dedicada ao INF.",
        galileo: "R.AGENTE+ER+FQP*INF",
        sabre: "6AGENTE§ER§WPPINF¥PQ",
      },
    ],
    verificacaoFinal: "Confirmar em *SI que o SSR INFT mudou para HK (Confirmado) antes de emitir o bilhete do bebé (TKP).",
    tags: ["bebe", "infant", "inf", "adicionar bebe", "reserva existente", "inft", "mi", "fi"],
    oficial: true,
  },
  {
    id: "pb-associar-pnrs-tcp",
    dominio: "pos_venda_pnr",
    titulo: "Associar Duas Reservas Separadas (TCP — To Complete Party)",
    perguntaGatilho: "Como vincular uma reserva nova a outro PNR já existente para viajarem juntos?",
    resumo: "Cross-reference oficial IATA via OSI TCP para que a companhia aérea reconheça passageiros em PNRs distintos como um único grupo familiar/corporativo (assentos juntos e proteção em irregularidades).",
    alertaCritico: "O GDS nunca funde dois PNRs diferentes num só localizador. A vinculação faz-se obrigatoriamente nos DOIS sentidos (no PNR A apontando para o PNR B, e no PNR B apontando para o PNR A).",
    passos: [
      {
        titulo: "Abrir o PNR Novo e inserir OSI TCP referenciando o PNR Existente",
        instrucao: "Indica o total de passageiros do grupo (ex: TCP2 = grupo total de 2 pessoas), o PNR da companhia/GDS do colega e o nome.",
        galileo: "SI.DT*TCP2 C/PNR ABC123 SILVA/JOAO MR",
        sabre: "3OSI DT TCP2 W/PNR ABC123 SILVA/JOAO MR",
      },
      {
        titulo: "Assinar e gravar no primeiro PNR",
        instrucao: "Grava a informação OSI enviada à companhia aérea.",
        galileo: "R.AGENTE+ER",
        sabre: "6AGENTE§ER",
      },
      {
        titulo: "Abrir o PNR Antigo e inserir o OSI TCP espelhado",
        instrucao: "Repete a referência apontando agora para o localizador do PNR Novo.",
        galileo: "SI.DT*TCP2 C/PNR XYZ789 COSTA/MARIA MRS+R.AGENTE+ER",
        sabre: "3OSI DT TCP2 W/PNR XYZ789 COSTA/MARIA MRS§6AGENTE§ER",
      },
    ],
    verificacaoFinal: "Consultar *SO (Galileo) ou *P3O (Sabre) em ambos os PNRs para garantir que a mensagem OSI TCP ficou registada.",
    tags: ["associar", "vincular", "juntar reservas", "tcp", "osi", "familia", "outro pnr"],
    oficial: true,
  },
  {
    id: "pb-dividir-pnr-dp",
    dominio: "pos_venda_pnr",
    titulo: "Separar / Dividir Passageiro de um PNR (Divide Party — DP)",
    perguntaGatilho: "Tenho 3 passageiros no mesmo PNR e apenas 1 precisa alterar data ou cancelar. Como separar?",
    resumo: "Procedimento irreversível de Split/Divide para isolar um passageiro num novo PNR sem afetar os restantes.",
    alertaCritico: "A divisão de PNR é IRREVERSÍVEL. Executar apenas com certeza de qual número de passageiro vai sair (ex: P2).",
    passos: [
      {
        titulo: "Dividir o passageiro pretendido (ex: Passageiro 2)",
        instrucao: "O sistema abre de imediato o PNR filho com o passageiro destacado.",
        galileo: "DP2",
        sabre: "D2",
      },
      {
        titulo: "Assinar e arquivar (File) o PNR filho destacado",
        instrucao: "Usa o comando F (File) em vez de ER nesta etapa intermédia.",
        galileo: "R.AGENTE+F",
        sabre: "6AGENTE§F",
      },
      {
        titulo: "Assinar e fechar definitivamente o PNR original",
        instrucao: "O sistema regressa automaticamente ao PNR mãe; assinar e gravar com ER para concluir a geração dos dois localizadores.",
        galileo: "R.AGENTE+ER",
        sabre: "6AGENTE§E",
      },
    ],
    verificacaoFinal: "Verificar o bloco Divided Bookings no PNR e abrir o novo localizador antes de alterar os voos do passageiro separado.",
    tags: ["dividir", "separar", "split", "dp", "divide", "passageiro"],
    oficial: true,
  },
  {
    id: "pb-reemissao-adc",
    dominio: "reemissao",
    titulo: "Alteração de Data & Reemissão Voluntária (Com/Sem ADC)",
    perguntaGatilho: "Como proceder com alteração de data requerida pelo cliente?",
    resumo: "Fluxo comercial + GDS para verificar penalidade (Cat. 16), calcular diferença tarifária (ADC) e reemitir após pagamento.",
    alertaCritico: "Nunca cancelar os segmentos originais antes de confirmar disponibilidade na nova data e validar na regra tarifária se o bilhete permite alterações.",
    passos: [
      {
        titulo: "Consultar regras de penalidade (Category 16 — Penalties) da tarifa original",
        instrucao: "Verifica taxa de alteração (Change Fee), regras de No-Show e se a penalidade entra no bilhete (taxa CP/DU) ou via EMD.",
        galileo: "FN*1/16",
        sabre: "RD1*16",
      },
      {
        titulo: "Reservar novo segmento e cotar reemissão automática ( Rapid Reprice )",
        instrucao: "Após vender a nova data e remover a antiga, usa cotação automática de troca (se suportada pela cia) para apurar ADC + penalidade.",
        galileo: "FQCE",
        sabre: "WFRF",
      },
      {
        titulo: "Enviar cotação da alteração ao cliente e aguardar comprovativo",
        instrucao: "Somar Diferença Tarifária (ADC) + Penalidade da Companhia + Taxa Administrativa Luandagate. Só avançar após pagamento confirmado.",
      },
      {
        titulo: "Gravar e emitir o bilhete de troca (Exchange)",
        instrucao: "Concluir a reemissão e remover qualquer segmento HX/UN remanescente.",
        galileo: "R.AGENTE+ER+TKP",
        sabre: "6AGENTE§ER",
      },
    ],
    verificacaoFinal: "Confirmar em *HTE que o bilhete antigo mudou o cupão para EXCH (Exchanged) e que o novo e-ticket está OPEN.",
    tags: ["reemissao", "alteracao", "troca", "data", "adc", "penalidade", "fn*", "fqce", "exchange"],
    oficial: true,
  },
  {
    id: "pb-void-vs-reembolso",
    dominio: "reembolso",
    titulo: "Void no Próprio Dia vs. Reembolso (Total ou Parcial)",
    perguntaGatilho: "Emiti com erro ou o cliente desistiu: quando fazer Void e quando fazer Reembolso?",
    resumo: "Anulação sem custo até às 23h59 do dia da emissão (Void) ou processamento de reembolso BSP (Refund) com retenção de penalidade.",
    alertaCritico: "Após fazer VOID do bilhete (TRV), os lugares continuam ocupados no PNR! Se o passageiro não vai viajar, cancelar imediatamente o itinerário (XI) para evitar ADM de No-Show.",
    passos: [
      {
        titulo: "Opção A — VOID (Mesmo dia da emissão BSP, até às 23:59)",
        instrucao: "Anula o bilhete de 13 dígitos sem penalidade (substituir 0471234567890 pelo nº completo do bilhete sem espaços/hífens).",
        galileo: "TRV/0471234567890",
        sabre: "WV2",
      },
      {
        titulo: "Opção B — Reembolso Total/Parcial após o dia da emissão (Auto-Refund)",
        instrucao: "Inicia máscara eletrónica de reembolso (substituir pelo nº de 13 dígitos e data de emissão original DDMMMYY).",
        galileo: "TRNE0471234567890/15MAR26",
        sabre: "WFR0471234567890",
      },
      {
        titulo: "Libertar lugares no PNR imediatamente após Void ou Reembolso",
        instrucao: "Cancela os segmentos ativos para não bloquear inventário da companhia aérea.",
        galileo: "XI+R.AGENTE+ER",
        sabre: "XI§6AGENTE§ER",
      },
    ],
    verificacaoFinal: "Abrir *HTE e validar que o status do cupão passou para VOID ou RFND, e atualizar o Pedido no CRM.",
    tags: ["void", "anular", "reembolso", "refund", "trv", "trne", "cancelamento"],
    oficial: true,
  },
  {
    id: "pb-no-show",
    dominio: "reemissao",
    titulo: "Passageiro Perdeu o Voo (No-Show) — Procedimento de Contenção",
    perguntaGatilho: "Edmilson, o passageiro perdeu o voo (No-Show). O que fazer?",
    resumo: "Protocolo obrigatório quando o cliente falha o embarque, protegendo os trechos seguintes e evitando perda total do crédito.",
    alertaCritico: "Se o bilhete for de ida e volta e o passageiro der No-Show na ida, o sistema da companhia cancela automaticamente o regresso! Contactar logo a companhia se o cliente ainda quiser usar a volta.",
    passos: [
      {
        titulo: "Não reemitir às cegas — auditar histórico e status do cupão",
        instrucao: "Verifica se o cupão está OPEN, NOSHOW ou SUSPENDED e lê o histórico de mensagens da companhia.",
        galileo: "*HTE",
        sabre: "*T",
      },
      {
        titulo: "Consultar taxa de No-Show na regra da tarifa (Cat. 16)",
        instrucao: "Confirma se a tarifa permite reemissão pós-No-Show ou se exige reembolso apenas de taxas aeroportuárias.",
        galileo: "FN*1/16",
        sabre: "RD1*16",
      },
      {
        titulo: "Registar ocorrência no CRM e validar com a Supervisão",
        instrucao: "Abrir o Pedido no CRM, anotar o No-Show nas notas e envolver a supervisão caso a penalidade + ADC exceda o valor comercial do bilhete.",
      },
    ],
    verificacaoFinal: "Enviar orçamento formal por escrito ao cliente detalhando Taxa de No-Show + Reemissão + Diferença Tarifária antes de tocar no bilhete.",
    tags: ["no-show", "noshow", "perdeu o voo", "atraso", "penalizacao"],
    oficial: true,
  },
  {
    id: "pb-politica-parcelado",
    dominio: "politica_balcao",
    titulo: "Política de Emissão: Pagamento 100% vs. Conta Corrente Corporativa",
    perguntaGatilho: "Qual o procedimento para emissão de bilhetes com pagamento parcelado ou a crédito?",
    resumo: "Regra financeira da Luandagate para controlo de risco em emissões BSP e prazos de Time-Limit.",
    alertaCritico: "É estritamente proibida a emissão de bilhetes para clientes particulares sem comprovativo validado de 100% do valor.",
    passos: [
      {
        titulo: "Clientes Particulares (B2C)",
        instrucao: "A emissão só ocorre após liquidação de 100% do montante total antes do término do Time-Limit do PNR. Reservas não pagas até 2h antes do Time-Limit devem ser canceladas (XI) para evitar ADMs.",
      },
      {
        titulo: "Clientes Corporativos (B2B em Conta Corrente)",
        instrucao: "Emissões a crédito ou pagamento faseado exigem conta corporativa ativa e autorização expressa da Supervisão / Direção registada no pedido.",
      },
    ],
    verificacaoFinal: "Anexar sempre o comprovativo bancário (ou requisição corporativa assinada) ao Pedido no CRM no momento da emissão.",
    tags: ["parcelado", "credito", "pagamento", "time-limit", "corporativo", "regra", "financeiro"],
    oficial: true,
  },
];

export function combinarPlaybooksHibridos(
  oficiais: PlaybookOperacional[],
  customizadosDb: PlaybookOperacional[]
): PlaybookOperacional[] {
  const mapaCustom = new Map<string, PlaybookOperacional>();
  for (const item of customizadosDb || []) {
    if (item?.id) mapaCustom.set(item.id, item);
  }

  const resultado: PlaybookOperacional[] = [];
  const idsOficiais = new Set<string>();

  for (const ofi of oficiais) {
    idsOficiais.add(ofi.id);
    const sobrescrito = mapaCustom.get(ofi.id);
    if (sobrescrito) {
      resultado.push({
        ...sobrescrito,
        oficial: true,
        editadoSupervisor: true,
      });
    } else {
      resultado.push({ ...ofi, oficial: true, editadoSupervisor: false });
    }
  }

  // Adicionar playbooks 100% novos criados pelo Supervisor no topo
  const novos = (customizadosDb || [])
    .filter((c) => c?.id && !idsOficiais.has(c.id))
    .map((c) => ({ ...c, oficial: false, editadoSupervisor: true }));

  return [...novos, ...resultado];
}

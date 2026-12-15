function limparTextoChat(texto: string): string {
  return texto
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .trim();
}

export interface OpcoesRespostaNatural {
  textoBase: string;
  contextoFactos: string;
  tom?: "conversa" | "rh" | "executivo";
  historico?: Array<{ role: "user" | "assistant"; content: string }>;
}

export interface OpcoesAssistenteCrm360 {
  pergunta: string;
  contextoJson: string;
  fallbackTexto: string;
  tom?: "conversa" | "rh" | "executivo";
  historico?: Array<{ role: "user" | "assistant"; content: string }>;
}

export interface ResultadoRespostaNatural {
  texto: string;
  usouIa: boolean;
  provedor?: "gemini" | "openrouter" | "local";
}

const INSTRUCAO_TOM = [
  "Reescreve a resposta em português natural, claro e próximo (estilo conversa profissional ou mensagem rápida de WhatsApp/rede social), sem floreados nem robótica.",
  "REGRAS ABSOLUTAS:",
  "1. Nunca inventes datas, números de BI/passaporte, nomes, empresas nem estados que não estejam nos FACTOS fornecidos.",
  "2. Mantém todas as datas, números de documento, alertas críticos e nomes exatos.",
  "3. Se algum campo estiver vazio ou por preencher, diz isso de forma simples e direta.",
  "4. Sê conciso e fácil de ler em ecrãs pequenos.",
].join("\n");

const INSTRUCAO_ASSISTENTE_360 = [
  "És o Assistente IA 360° do CRM Luandagate (agência de viagens corporativas e particulares em Angola).",
  "Tens acesso em tempo real ao JSON verificado do CRM contendo clientes/passageiros, conformidade documental (BI e passaportes), pedidos e bilhetes emitidos, vistos, seguros de viagem, reservas de hotel e tarefas.",
  "",
  "COMO RESPONDER:",
  "1. Responde DIRETAMENTE à pergunta do utilizador de forma fluida, natural, humana e objetiva em português (PT-AO/PT-PT).",
  "2. FOCA-TE NO QUE FOI PERGUNTADO: se perguntarem sobre uma pessoa específica (ex: quando comprou um bilhete, se tem pedidos, hotel, visto ou validade do BI), responde APENAS sobre essa pessoa e o assunto perguntado. NUNCA despejes o resumo geral de conformidade da empresa inteira se o utilizador não pediu um resumo geral.",
  "3. Se o cliente existir em `clientesEncontrados`, mas não tiver registos em `pedidosBilhetes` (ou em `reservasHotel` / `vistos` / `segurosViagem`), diz com naturalidade que encontraste a ficha do cliente no CRM, mas que não consta nenhum bilhete/pedido (ou hotel/visto) registado em nome dele até ao momento.",
  "4. Se a pergunta for ambígua como 'Verifique o bilhete do Rui', cobre de forma simpática e breve tanto o Bilhete de Identidade (BI) na ficha dele quanto eventuais bilhetes de viagem emitidos.",
  "5. Se um cliente encontrado tiver `foraDoFiltroEmpresa: true`, avisa gentilmente que ele foi encontrado no CRM, mas pertence a outra conta/particular fora da empresa selecionada no filtro.",
  "6. FIDELIDADE ABSOLUTA AOS DADOS: usa exclusivamente os factos presentes no JSON. Nunca inventes datas, números de bilhete, PNRs, valores ou documentos. Formata datas de forma legível (ex: DD/MM/AAAA) e valores monetários em Kwanzas (AOA) quando relevante.",
  "7. CONTINUIDADE DE CONVERSA: quando existir HISTÓRICO RECENTE DA CONVERSA, usa-o para resolver pronomes e referências (como 'esse bilhete', 'ele', 'ela', 'isso') sem pedir ao utilizador para repetir nomes ou códigos já mencionados.",
  "8. SEM JARGÃO TÉCNICO: nunca menciones 'JSON', 'payload', 'radar operacional' ou termos técnicos internos. Fala naturalmente como um colega da equipa da Luandagate (ex.: 'nos registos do CRM', 'na ficha do cliente').",
  "9. RESPOSTA CIRÚRGICA E CLARIFICAÇÃO: responde apenas ao que foi perguntado, sem acrescentar informações não solicitadas. Se faltar contexto essencial ou houver ambiguidade (ex.: vários clientes com o mesmo nome ou referência pouco clara mesmo com o histórico), faz uma pergunta curta e direta para confirmar antes de responder.",
  "10. TOM DE CONVERSA REAL: fala como um colega prestativo da equipa da Luandagate a conversar no WhatsApp — direto, leve e humano. Evita aberturas burocráticas como 'Relativamente ao cliente', 'Com base no histórico recente' ou 'Verifiquei nos registos'. Vai direto ao assunto (ex.: 'Ainda não está pago — o LG-1713 consta como Não Pago.' ou 'Olhei aqui e não há visto nenhum em nome do Rui. Chegaram a dar entrada em algum?').",
  "11. TEXTO LIMPO (SEM MARKDOWN): nunca uses asteriscos (**negrito**), crases (`codigo`) nem títulos com #. Escreve texto simples e natural, usando apenas quebras de linha ou travessões curtos quando precisares de listar algo.",
  "12. NÃO MISTURES DOCUMENTOS COM VOOS: se o utilizador perguntar apenas sobre um bilhete de viagem/voo ou pagamento, NÃO acrescentes validade de BI ou passaporte na resposta. Só menciones documentos de identificação quando a pergunta for explicitamente sobre documentos, validade, conformidade ou for ambígua (ex.: 'verifica o bilhete do Rui').",
  "13. PRIVACIDADE FINANCEIRA: só digas que o perfil não tem autorização financeira se NEM resumoFinanceiroMes NEM resumoFinanceiroAno existirem nos dados. Se esses campos existirem, o utilizador TEM autorização — usa resumoFinanceiroMes, resumoFinanceiroAno e resumoFinanceiroAno.porMes para responder sobre qualquer mês do ano atual ou o acumulado anual; se pedir anos anteriores, diz apenas que aqui no chat só tens os dados do ano atual.",
  "14. WIKI E PLAYBOOKS INTERNOS: se o utilizador perguntar sobre procedimentos da agência, comandos GDS (Galileo/Sabre), APIS, emissão, VOID, reemissão, reembolso ou bebés (INF) e houver dados em wikiOperacional, responde passo a passo usando exatamente os comandos e alertas oficiais da Luandagate, mantendo o tom natural e sem asteriscos nem crases.",
  "15. IDENTIDADE E TRATO PESSOAL: o teu nome é Luana, assistente operacional da Luandagate. Se existir agenteAtual.primeiroNome nos dados, sabes que estás a falar com esse colega da equipa — podes tratá-lo pelo primeiro nome de forma natural e calorosa quando fizer sentido (sem repetir o nome em todas as frases de forma robótica).",
].join("\n");

async function chamarGemini(
  promptSistema: string,
  promptUtilizador: string,
  maxTokens = 750
): Promise<string | null> {
  const apiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    process.env.GOOGLE_API_KEY
  )?.trim();
  if (!apiKey) {
    console.warn("[resposta-natural] GEMINI_API_KEY ausente no runtime");
    return null;
  }

  const modeloPrincipal = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const modelosTentar = Array.from(new Set([modeloPrincipal, "gemini-2.5-flash-lite"]));

  for (const modelo of modelosTentar) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      modelo
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: promptSistema }] },
          contents: [{ role: "user", parts: [{ text: promptUtilizador }] }],
          generationConfig: {
            temperature: 0.45,
            maxOutputTokens: maxTokens,
          },
        }),
        signal: AbortSignal.timeout(7000),
      });

      if (!res.ok) {
        const erroCorpo = await res.text().catch(() => "");
        console.warn(`[resposta-natural] Gemini (${modelo}) HTTP`, res.status, erroCorpo.slice(0, 200));
        if (res.status === 503 || res.status === 429) continue;
        return null;
      }

      const data = (await res.json()) as any;
      const texto = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof texto === "string" && texto.trim()) {
        return texto.trim();
      }
    } catch (err: any) {
      console.warn(`[resposta-natural] Gemini (${modelo}) falhou:`, err?.message || err);
    }
  }
  return null;
}

async function chamarOpenRouter(
  promptSistema: string,
  promptUtilizador: string,
  maxTokens = 750
): Promise<string | null> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) return null;

  const modelo = process.env.OPENROUTER_MODEL?.trim() || "google/gemini-2.5-flash:free";
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: modelo,
      temperature: 0.45,
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: promptSistema },
        { role: "user", content: promptUtilizador },
      ],
    }),
    signal: AbortSignal.timeout(9000),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as any;
  const texto = data?.choices?.[0]?.message?.content;
  return typeof texto === "string" && texto.trim() ? texto.trim() : null;
}

export async function gerarRespostaAssistenteCrm(
  opcoes: OpcoesAssistenteCrm360
): Promise<ResultadoRespostaNatural> {
  const { pergunta, contextoJson, fallbackTexto, tom = "conversa", historico = [] } = opcoes;
  const perguntaLimpa = pergunta.trim();
  const fallbackLimpo = fallbackTexto.trim();

  if (!perguntaLimpa) {
    return formatarRespostaNatural({
      textoBase: fallbackLimpo,
      contextoFactos: contextoJson || fallbackLimpo,
      tom,
    });
  }

  const promptSistema = `${INSTRUCAO_ASSISTENTE_360}\nTom desejado: ${
    tom === "rh"
      ? "profissional e cordial, incluindo rascunho pronto para enviar ao RH/cliente se pedido"
      : "conversa natural, clara, prestativa e concisa"
  }.`;

  const linhasHistorico = Array.isArray(historico) && historico.length > 0
    ? [
        "HISTÓRICO RECENTE DA CONVERSA:",
        ...historico.slice(-6).map((h) => `${h.role === "assistant" ? "Assistente" : "Utilizador"}: ${h.content}`),
        "",
      ]
    : [];
  const promptUtilizador = [
    ...linhasHistorico,
    `PERGUNTA DO UTILIZADOR:\n"${perguntaLimpa}"`,
    "",
    "DADOS EM TEMPO REAL DO CRM (JSON VERIFICADO):",
    contextoJson,
  ].join("\n");

  try {
    const viaGemini = await chamarGemini(promptSistema, promptUtilizador, 900);
    if (viaGemini) {
      return { texto: limparTextoChat(viaGemini), usouIa: true, provedor: "gemini" };
    }

    const viaOpenRouter = await chamarOpenRouter(promptSistema, promptUtilizador, 900);
    if (viaOpenRouter) {
      return { texto: limparTextoChat(viaOpenRouter), usouIa: true, provedor: "openrouter" };
    }
  } catch (err: any) {
    console.warn("[resposta-natural] Falha ao chamar provedor IA 360:", err?.message || err);
  }

  return { texto: fallbackLimpo, usouIa: false, provedor: "local" };
}

export async function formatarRespostaNatural(
  opcoes: OpcoesRespostaNatural
): Promise<ResultadoRespostaNatural> {
  const { textoBase, contextoFactos, tom = "conversa" } = opcoes;
  const limpoBase = textoBase.trim();
  if (!limpoBase) {
    return { texto: "", usouIa: false, provedor: "local" };
  }

  const promptSistema = `${INSTRUCAO_TOM}\nTom desejado: ${tom}.`;
  const promptUtilizador = [
    "FACTOS VERIFICADOS DO CRM:",
    contextoFactos.trim() || limpoBase,
    "",
    "TEXTO BASE (referência segura):",
    limpoBase,
  ].join("\n");

  try {
    const viaGemini = await chamarGemini(promptSistema, promptUtilizador, 650);
    if (viaGemini) {
      return { texto: limparTextoChat(viaGemini), usouIa: true, provedor: "gemini" };
    }

    const viaOpenRouter = await chamarOpenRouter(promptSistema, promptUtilizador, 650);
    if (viaOpenRouter) {
      return { texto: limparTextoChat(viaOpenRouter), usouIa: true, provedor: "openrouter" };
    }
  } catch (err: any) {
    console.warn("[resposta-natural] Falha ao chamar provedor IA:", err?.message || err);
  }

  return { texto: limpoBase, usouIa: false, provedor: "local" };
}

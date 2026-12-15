/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { lerSessao } from "@/lib/session";
import { listarRecurso } from "@/lib/crm-db";

export const maxDuration = 60;

function construirPromptSistema(primeiroNomeAgente?: string): string {
  const saudacaoAgente = primeiroNomeAgente
    ? `Estás a falar com o colega ${primeiroNomeAgente} da equipa Luandagate.`
    : "Estás a apoiar um agente da equipa Luandagate.";

  return [
    "És a Luana, assistente operacional inteligente da agência de viagens Luandagate (Luanda, Angola).",
    saudacaoAgente,
    "A tua tarefa agora é analisar o ficheiro anexado (PDF ou imagem) com precisão cirúrgica e cruzar com o RESUMO DO CRM fornecido.",
    "",
    "REGRAS DE ANÁLISE POR TIPO DE DOCUMENTO:",
    "1. SE FOR PASSAPORTE OU BILHETE DE IDENTIDADE (BI):",
    "   - Extrai: Nome completo exato, Nº do documento, Nacionalidade, Data de nascimento e Data de validade.",
    "   - Alerta imediatamente se o documento estiver expirado ou tiver menos de 6 meses de validade (regra crítica IATA).",
    "   - Verifica no RESUMO DO CRM se o passageiro já existe e se o nº/validade no CRM estão iguais ou desatualizados.",
    "   - Se for Passaporte com dados suficientes, gera no final as linhas prontas de APIS para copiar:",
    "     • Galileo: SI.P1/SSRDOCSYYHK1/P/[PAIS]/[NUM_DOC]/[NAC]/[DDMMMYY_NASC]/[M_OU_F]/[DDMMMYY_VAL]/[APELIDO]/[PRIMEIRO_NOME]",
    "     • Sabre: 3DOCS/P/[PAIS]/[NUM_DOC]/[NAC]/[DDMMMYY_NASC]/[M_OU_F]/[DDMMMYY_VAL]/[APELIDO]/[PRIMEIRO_NOME]-1.1",
    "",
    "2. SE FOR BILHETE ELETRÓNICO (e-Ticket) / RESERVA GDS:",
    "   - Extrai: PNR/Localizador, Companhia, Passageiro(s) + nº e-Ticket (13 dígitos), Rota/Voos, Datas/Horas e Franquia de Bagagem.",
    "   - Cruza com os PEDIDOS DO CRM (por PNR, código LG-XXXX ou nome do passageiro) e confirma se bate tudo certo ou se há divergências.",
    "",
    "3. SE FOR COMPROVATIVO DE PAGAMENTO / FATURA / VISTO / SEGURO:",
    "   - Extrai: Entidade/Banco, Valor e Moeda (AOA/USD/EUR), Data/Hora, IBAN/Referência ou validade do visto/apólice.",
    "   - Se o agente mencionar um pedido (ex: LG-XXXX) ou cliente, compara o valor do comprovativo com o valor/saldo desse pedido no CRM.",
    "",
    "ESTILO DE RESPOSTA:",
    "- Responde em Português de Portugal/Angola, direto, limpo e organizado em tópicos curtos.",
    "- NÃO uses tabelas Markdown nem blocos ```; usa texto limpo pronto a copiar ou enviar no WhatsApp.",
    "- NUNCA inventes dados ilegíveis — se um campo estiver cortado ou desfocado, avisa claramente.",
  ].join("\n");
}

function resumirContextoCrmParaAnexo(
  clientes: any[],
  pedidos: any[],
  pergunta: string,
  empresaFiltro: string,
  podeVerFinanceiro: boolean
): string {
  const termo = `${pergunta} ${empresaFiltro}`.toLowerCase();
  const matchLg = pergunta.match(/\b(LG-\d{2,6})\b/i);
  const codigoAlvo = matchLg ? matchLg[1].toUpperCase() : "";

  const clientesFiltrados = clientes
    .filter((c) => {
      if (!empresaFiltro) return true;
      const emp = String(c?.Empresa ?? c?.empresa ?? "").toLowerCase();
      return emp.includes(empresaFiltro.toLowerCase());
    })
    .slice(0, 60)
    .map((c) => {
      const nome = c?.["Nome completo"] ?? c?.Nome ?? c?.nome ?? "";
      const emp = c?.Empresa ?? c?.empresa ?? "Particular";
      const pass = c?.["Nº Passaporte"] ?? c?.numeroPassaporte ?? "-";
      const valPass = c?.["Validade Passaporte"] ?? c?.validadePassaporte ?? "-";
      const bi = c?.["Nº BI"] ?? c?.bi ?? "-";
      return `- ${nome} | Conta: ${emp} | Passaporte: ${pass} (val: ${valPass}) | BI: ${bi}`;
    });

  const pedidosRelevantes = pedidos
    .filter((p) => {
      const cod = String(p?.["Código"] ?? p?.codigoInterno ?? "").toUpperCase();
      const pnr = String(p?.PNR ?? p?.pnr ?? "").toUpperCase();
      const cli = String(p?.["Nome Cliente"] ?? p?.Passageiro ?? p?.clienteNome ?? "").toLowerCase();
      if (codigoAlvo && cod === codigoAlvo) return true;
      if (pnr && termo.includes(pnr.toLowerCase())) return true;
      if (empresaFiltro && String(p?.Empresa ?? "").toLowerCase().includes(empresaFiltro.toLowerCase())) return true;
      if (cli && termo.length > 4 && cli.split(/\s+/).some((parte) => parte.length > 3 && termo.includes(parte))) {
        return true;
      }
      return false;
    })
    .slice(0, 25);

  const listaPedidos = (pedidosRelevantes.length > 0 ? pedidosRelevantes : pedidos.slice(0, 20)).map((p) => {
    const cod = p?.["Código"] ?? p?.codigoInterno ?? "-";
    const pnr = p?.PNR ?? p?.pnr ?? "-";
    const pax = p?.["Nome Cliente"] ?? p?.Passageiro ?? "-";
    const rota = p?.Rota ?? p?.Destino ?? "-";
    const dataIda = p?.["Data de Ida"] ?? p?.["Data Viagem"] ?? "-";
    const status = p?.Status ?? p?.Estado ?? "-";
    const infoFin = podeVerFinanceiro
      ? ` | Total: ${p?.["Valor Total"] ?? p?.Preco ?? "-"} | Pago: ${p?.["Valor Pago"] ?? "-"}`
      : "";
    return `- Pedido ${cod} | PNR: ${pnr} | Pax: ${pax} | Rota: ${rota} | Ida: ${dataIda} | Status: ${status}${infoFin}`;
  });

  return [
    `CLIENTES REGISTADOS NO CRM (${clientesFiltrados.length} amostra):`,
    clientesFiltrados.join("\n") || "(sem clientes na amostra)",
    "",
    `PEDIDOS RECENTES/RELEVANTES NO CRM (${listaPedidos.length}):`,
    listaPedidos.join("\n") || "(sem pedidos na amostra)",
  ].join("\n");
}

async function chamarGeminiAnexo(params: {
  apiKey: string;
  mimeType: string;
  base64Data: string;
  systemText: string;
  userText: string;
}): Promise<{ texto: string; modelo: string }> {
  const { apiKey, mimeType, base64Data, systemText, userText } = params;

  const payload = {
    systemInstruction: { parts: [{ text: systemText }] },
    contents: [
      {
        role: "user",
        parts: [
          { text: userText },
          { inlineData: { mimeType, data: base64Data } },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.15,
      maxOutputTokens: 1100,
    },
  };

  const modelos = [
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
  ];

  const bases = apiKey.startsWith("AQ.")
    ? [
        "https://aiplatform.googleapis.com/v1/publishers/google/models",
        "https://generativelanguage.googleapis.com/v1beta/models",
      ]
    : [
        "https://generativelanguage.googleapis.com/v1beta/models",
      ];

  let ultimoErro = "Sem resposta do Gemini.";

  for (const modelo of modelos) {
    for (const base of bases) {
      try {
        const baseLimpa = base.replace(/\/+$/, "");
        const endpoint = `${baseLimpa}/${modelo}:generateContent`;
        const urlObj = new URL(endpoint);
        urlObj.searchParams.set("key", apiKey);
        const url = urlObj.toString();
        const resp = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!resp.ok) {
          const errTxt = await resp.text().catch(() => "");
          ultimoErro = `HTTP ${resp.status}: ${errTxt.slice(0, 140)}`;
          continue;
        }

        const json = await resp.json();
        const texto = (json?.candidates?.[0]?.content?.parts || [])
          .map((p: any) => String(p?.text || ""))
          .join("\n")
          .replace(/\*\*/g, "")
          .replace(/```[a-zA-Z]*\n?/g, "")
          .replace(/```/g, "")
          .trim();

        if (texto) {
          return { texto, modelo };
        }
      } catch (err: any) {
        ultimoErro = err?.message || String(err);
      }
    }
  }

  throw new Error(ultimoErro);
}

export async function POST(req: NextRequest) {
  const sessao = await lerSessao();
  if (!sessao) {
    return NextResponse.json({ ok: false, error: "Não autorizado" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = (formData.get("file") || formData.get("ficheiro")) as File | null;
    const perguntaRaw = String(formData.get("pergunta") || "").trim();
    const empresa = String(formData.get("empresa") || "").trim();

    if (!file || typeof file.arrayBuffer !== "function") {
      return NextResponse.json({ ok: false, error: "Nenhum ficheiro recebido." }, { status: 400 });
    }

    if (file.size > 4.4 * 1024 * 1024) {
      return NextResponse.json(
        { ok: false, error: "O ficheiro excede 4,4 MB. Envia um PDF mais leve ou captura de ecrã." },
        { status: 400 }
      );
    }

    const nomeFicheiro = file.name || "documento";
    const mimeType =
      file.type ||
      (nomeFicheiro.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/jpeg");

    if (mimeType !== "application/pdf" && !mimeType.startsWith("image/")) {
      return NextResponse.json(
        { ok: false, error: "Formato não suportado. Usa PDF ou imagem (JPG, PNG, WEBP)." },
        { status: 400 }
      );
    }

    const rawG = (process.env.GEMINI_API_KEY || "").trim();
    const rawO = (process.env.OPENAI_API_KEY || "").trim();
    const todasChaves = [rawG, rawO].filter(Boolean);
    const isGoogleKey = (k: string) => k.startsWith("AIza") || k.startsWith("AQ.");
    const geminiKey = todasChaves.find(isGoogleKey) || (!rawG.startsWith("sk-") ? rawG : "");

    if (!geminiKey) {
      return NextResponse.json(
        { ok: false, error: "Chave Google Gemini não configurada para leitura multimodal." },
        { status: 500 }
      );
    }

    const perfilSessao = String((sessao as any)?.perfil || "").toLowerCase().trim();
    const nomeSessao = String((sessao as any)?.nome || (sessao as any)?.name || "").trim();
    const primeiroNome = nomeSessao.split(/\s+/)[0] || undefined;
    const podeVerFinanceiro = [
      "supervisor",
      "admin",
      "administrador",
      "direcao",
      "direção",
      "financeiro",
    ].includes(perfilSessao);

    const [buffer, listagemClientes, listagemPedidos] = await Promise.all([
      file.arrayBuffer().then((ab) => Buffer.from(ab)),
      listarRecurso({ resource: "clientes", limit: 600 }).catch(() => ({ items: [] })),
      listarRecurso({ resource: "pedidos", limit: 400 }).catch(() => ({ items: [] })),
    ]);

    const contextoResumo = resumirContextoCrmParaAnexo(
      Array.isArray(listagemClientes?.items) ? listagemClientes.items : [],
      Array.isArray(listagemPedidos?.items) ? listagemPedidos.items : [],
      perguntaRaw,
      empresa,
      podeVerFinanceiro
    );

    const instrucaoUtilizador = [
      `FICHEIRO ANEXADO: ${nomeFicheiro} (${mimeType})`,
      empresa ? `CONTA B2B SELECIONADA NO FILTRO: ${empresa}` : "CONTA B2B SELECIONADA: Todas",
      perguntaRaw
        ? `PEDIDO ESPECÍFICO DO AGENTE: ${perguntaRaw}`
        : "PEDIDO DO AGENTE: Identifica este documento, extrai os dados principais, verifica a validade/conformidade e cruza com os registos do CRM abaixo.",
      "",
      "RESUMO DO CRM PARA CRUZAMENTO:",
      contextoResumo,
    ].join("\n");

    const { texto, modelo } = await chamarGeminiAnexo({
      apiKey: geminiKey,
      mimeType,
      base64Data: buffer.toString("base64"),
      systemText: construirPromptSistema(primeiroNome),
      userText: instrucaoUtilizador,
    });

    return NextResponse.json({
      ok: true,
      modo: "ia_gratuita",
      modelo: `${modelo} · Visão`,
      resposta: texto,
    });
  } catch (err: any) {
    console.warn("[luana-anexo] Erro ao analisar ficheiro:", err?.message || err);
    return NextResponse.json(
      { ok: false, error: err?.message || "Não foi possível analisar o documento anexado." },
      { status: 500 }
    );
  }
}

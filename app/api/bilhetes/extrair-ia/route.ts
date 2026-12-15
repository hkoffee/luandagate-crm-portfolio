/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { authenticate } from "@/lib/auth";

const PALAVRAS_IGNORADAS_PNR = new Set([
  "LUANDA", "ELECTR", "TICKET", "BILHET", "FLIGHT", "NUMBER", "STATUS",
  "DEPART", "ARRIVE", "RETURN", "SYSTEM", "PERSON", "CLIENT", "AGENCY",
  "TRAVEL", "RECEIP", "RECORD", "NOTICE", "ANGOLA", "EMIRAT", "AIRLIN",
  "AIRFRA", "ERENCE", "ISSUED", "PSEUDO", "CARRIE", "BRDOFF", "TOTAL",
  "PHONES", "EMAIL", "REMARK", "ORDERS", "EXISTS", "SABRE", "GALILE"
]);

const PROMPT_SISTEMA = `És um especialista em emissão de bilhetes aéreos (GDS Sabre, Galileo, Amadeus e e-Tickets PDF) da agência Luandagate (Luanda, Angola).
Extrai os dados exatos do texto do bilhete fornecido e responde APENAS com um objeto JSON válido com a seguinte estrutura:
{
  "pnr": "string (código de reserva/localizador da companhia aérea com 5 a 8 caracteres alfanuméricos em maiúsculas, ex: KMCPCQ; vazio se não existir)",
  "companhia": "string (nome comercial da companhia aérea emissora, ex: TAAG, Air France, TAP Air Portugal, Emirates, Lufthansa, Ethiopian Airlines, Turkish Airlines, Qatar Airways, Airlink)",
  "rota": "string (código IATA da viagem: converte LAD ou NOJ para NBJ; ignora escalas/conexões técnicas como CDG, ADD, DXB, FRA, IST, BRU, AMS, CMN, DOH, LHR, PTY para mostrar apenas origem/destino ou origem/destino/origem, ex: NBJ/LIS ou NBJ/HAV/NBJ)",
  "dataIda": "string (data de partida do primeiro voo de ida no formato YYYY-MM-DD, ou vazio)",
  "dataVolta": "string (data de partida do voo de regresso a partir do destino principal no formato YYYY-MM-DD, ou vazio se for só ida)",
  "vooIda": "string (código e número do primeiro voo de ida ex: DT 650, AF 929, LH 561, ou vazio)",
  "horaIda": "string (hora de partida do primeiro voo de ida no formato 24h HH:MM ex: 22:55, ou vazio)",
  "vooVolta": "string (código e número do voo de regresso a partir do destino principal ex: DT 651, ou vazio)",
  "horaVolta": "string (hora de partida do voo de regresso no formato 24h HH:MM, ou vazio)",
  "bagagem": "string (franquia de bagagem despachada EXATA indicada no bilhete: 'Sem bagagem despachada (0 PC)' se for 0PC/NIL; '1 Volume (23 kg)' se for 1PC; '2 Volumes (23 kg cada)' se for 2PC; '2 Volumes (32 kg cada)' se for 2PC 32kg; '23 kg' ou '30 kg' se for por peso. Se o bilhete NÃO mencionar bagagem, devolve string vazia '' — NUNCA inventes bagagem)",
  "preco": "number ou null (valor total da tarifa em AOA/Kwanzas se constar no texto, caso contrário null)",
  "telefone": "string (telefone PESSOAL do passageiro se constar — NUNCA incluir o Call Center da agência +244 900 000 000, +244 900 000 000 ou +244 900 000 000)",
  "email": "string (e-mail PESSOAL do passageiro se constar — NUNCA incluir demo@exemplo.ao ou qualquer @luandagate.com)",
  "passageiros": [
    {
      "nome": "string (nome completo limpo em Title Case 'Primeiro Apelido', convertendo 'APELIDO/NOME MR' para 'Nome Apelido', removendo títulos MR, MRS, MS, MSTR, MISS, CHD, INF, DR, ADT e qualquer código PNR misturado)",
      "ticket": "string (número do bilhete eletrónico de 13 dígitos formatado como XXX-XXXXXXXXXX ex: 057-2310255518, ou vazio se for reserva sem bilhete)",
      "preco": "number ou null (tarifa individual deste passageiro em AOA se disponível, senão null)"
    }
  ]
}`;

function limparNomePax(raw: string): string {
  let s = String(raw || "")
    .replace(/\b(MR|MRS|MS|MSTR|MISS|CHD|INF|DR|DRA|PROF|ENG|ADT|ADULT|ADULTO|ADULTE)\b/gi, "")
    .replace(/[\(\)\*\:]/g, "")
    .trim();

  if (s.includes("/")) {
    const [apelido, nomes] = s.split("/").map((x) => x.trim());
    s = `${nomes || ""} ${apelido || ""}`.trim();
  } else if (s.includes(",")) {
    const [apelido, nomes] = s.split(",").map((x) => x.trim());
    s = `${nomes || ""} ${apelido || ""}`.trim();
  }

  const preposicoes = new Set(["de", "da", "do", "dos", "das", "e"]);
  return s
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w, i) => (i > 0 && preposicoes.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

function sanitizarRespostaIA(raw: any) {
  const pnrCand = String(raw?.pnr || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const pnr =
    pnrCand.length >= 5 && pnrCand.length <= 8 && !PALAVRAS_IGNORADAS_PNR.has(pnrCand)
      ? pnrCand
      : "";

  const rotaRaw = String(raw?.rota || "")
    .toUpperCase()
    .replace(/\bLAD\b/g, "NBJ")
    .replace(/\bNOJ\b/g, "NBJ")
    .replace(/[^A-Z\/]/g, "");
  const rota = /^[A-Z]{3}(?:\/[A-Z]{3}){1,2}$/.test(rotaRaw) ? rotaRaw : "";

  const dataIdaRaw = String(raw?.dataIda || "").trim();
  const dataIda = /^\d{4}-\d{2}-\d{2}$/.test(dataIdaRaw) ? dataIdaRaw : "";

  const dataVoltaRaw = String(raw?.dataVolta || "").trim();
  const dataVolta = /^\d{4}-\d{2}-\d{2}$/.test(dataVoltaRaw) ? dataVoltaRaw : "";

  const horaIdaRaw = String(raw?.horaIda || "").trim();
  const horaIda = /^([01]\d|2[0-3]):[0-5]\d$/.test(horaIdaRaw) ? horaIdaRaw : "";

  const horaVoltaRaw = String(raw?.horaVolta || "").trim();
  const horaVolta = /^([01]\d|2[0-3]):[0-5]\d$/.test(horaVoltaRaw) ? horaVoltaRaw : "";

  const normVoo = (v: any) => {
    const m = String(v || "").toUpperCase().trim().match(/^([A-Z0-9]{2})\s*0?(\d{1,4})$/);
    return m ? `${m[1]} ${m[2]}` : "";
  };

  const normTicket = (t: any) => {
    const dig = String(t || "").replace(/\D/g, "");
    return dig.length >= 13 ? `${dig.substring(0, 3)}-${dig.substring(3, 13)}` : "";
  };

  const passageiros = Array.isArray(raw?.passageiros)
    ? raw.passageiros
        .map((p: any) => {
          const nome = limparNomePax(p?.nome || "");
          if (!nome || nome.split(/\s+/).length < 2) return null;
          const ticket = normTicket(p?.ticket);
          const precoNum = p?.preco != null && !isNaN(Number(p.preco)) && Number(p.preco) > 0 ? Number(p.preco) : undefined;
          return { nome, ticket: ticket || undefined, preco: precoNum };
        })
        .filter(Boolean)
    : [];

  const precoGeral =
    raw?.preco != null && !isNaN(Number(raw.preco)) && Number(raw.preco) > 0
      ? Number(raw.preco)
      : null;

  return {
    pnr,
    companhia: String(raw?.companhia || "").trim(),
    rota,
    dataIda,
    dataVolta,
    vooIda: normVoo(raw?.vooIda),
    horaIda,
    vooVolta: normVoo(raw?.vooVolta),
    horaVolta,
    bagagem: String(raw?.bagagem || "").trim(),
    preco: precoGeral,
    telefone: /(924777171|946909181|939276496)/.test(String(raw?.telefone || "").replace(/\D/g, "")) ? "" : String(raw?.telefone || "").trim(),
    email: String(raw?.email || "").trim().toLowerCase().endsWith("@luandagate.com") ? "" : String(raw?.email || "").trim().toLowerCase(),
    passageiros,
  };
}

async function chamarGoogleIA(apiKey: string, textoLimitado: string) {
  const payload = {
    systemInstruction: { parts: [{ text: PROMPT_SISTEMA }] },
    contents: [{ role: "user", parts: [{ text: `TEXTO DO BILHETE / GDS:\n\n${textoLimitado}` }] }],
    generationConfig: {
      temperature: 0.1,
      responseMimeType: "application/json",
    },
  };

  const modelos = [
    "gemini-3.1-flash-lite-preview",
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
  ];
  const bases = apiKey.startsWith("AQ.")
    ? [
        "https://generativelanguage.googleapis.com/v1beta/models",
        "https://aiplatform.googleapis.com/v1/publishers/google/models",
      ]
    : [
        "https://generativelanguage.googleapis.com/v1beta/models",
        "https://aiplatform.googleapis.com/v1/publishers/google/models",
      ];
  const endpoints = bases.flatMap((base) =>
    modelos.map((m) => `${base}/${m}:generateContent?key=${encodeURIComponent(apiKey)}`)
  );

  let ultimoErro = "Erro ao contactar Google IA";
  for (const url of endpoints) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(4500),
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      const txtResposta = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
      const txtLimpo = txtResposta.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
      return JSON.parse(txtLimpo);
    }
    ultimoErro = data?.error?.message || `Erro Google IA (${res.status})`;
  }
  throw new Error(ultimoErro);
}

export async function POST(req: NextRequest) {
  if (!(await authenticate(req))) {
    return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const texto = String(body?.texto || "").trim();

    if (texto.length < 20) {
      return NextResponse.json({ ok: false, motivo: "Texto insuficiente" }, { status: 400 });
    }

    const textoLimitado = texto.slice(0, 14000);
    const rawG = (process.env.GEMINI_API_KEY || "").trim();
    const rawO = (process.env.OPENAI_API_KEY || "").trim();
    const todasChaves = [rawG, rawO].filter(Boolean);
    const isGoogleKey = (k: string) => k.startsWith("AIza") || k.startsWith("AQ.");
    const geminiKey = todasChaves.find(isGoogleKey) || (!rawG.startsWith("sk-") ? rawG : "");
    const openaiKey = todasChaves.find((k) => k.startsWith("sk-")) || (rawO && !isGoogleKey(rawO) ? rawO : "");

    if (!geminiKey && !openaiKey) {
      return NextResponse.json({ ok: false, motivo: "Chave de IA não configurada" }, { status: 200 });
    }

    let jsonBruto: any = null;

    if (geminiKey) {
      jsonBruto = await chamarGoogleIA(geminiKey, textoLimitado);
    } else if (openaiKey) {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.1,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: PROMPT_SISTEMA },
            { role: "user", content: `TEXTO DO BILHETE / GDS:\n\n${textoLimitado}` },
          ],
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error?.message || `Erro OpenAI (${res.status})`);
      }
      const txtResposta = data?.choices?.[0]?.message?.content || "{}";
      jsonBruto = JSON.parse(txtResposta);
    }

    const dadosValidados = sanitizarRespostaIA(jsonBruto);
    return NextResponse.json({ ok: true, dados: dadosValidados });
  } catch (err: any) {
    console.warn("[Extrair Bilhete IA]:", err?.message || err);
    return NextResponse.json({ ok: false, motivo: err?.message || "Falha na leitura IA" }, { status: 200 });
  }
}

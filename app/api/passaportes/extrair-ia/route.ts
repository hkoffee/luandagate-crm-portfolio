/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { authenticate } from "@/lib/auth";

export const maxDuration = 60;

const PROMPT_DOCUMENTO = `És um especialista em leitura de documentos de identificação e viagem (Passaportes ICAO 9303 / zona MRZ e Bilhetes de Identidade nacionais, especialmente de Angola e CPLP) da agência Luandagate.
Analisa TODAS as páginas da imagem ou PDF fornecido. O ficheiro pode conter 1 único documento OU vários documentos de pessoas diferentes (por exemplo, um PDF com 3 ou 4 Bilhetes de Identidade, um por página).

Devolve APENAS um objeto JSON válido com esta estrutura exata:
{
  "documentos": [
    {
      "tipoDocumento": "string ('Passaporte' se for passaporte; 'BI' se for Bilhete de Identidade / Cartão de Cidadão / Cartão de Residente)",
      "nome": "string (nome completo APENAS do titular em Title Case 'Nomes Próprios Apelidos', ex: 'Anacleto Joao da Silva'. Em Passaportes, cruza a zona MRZ com a página biográfica removendo '<'. Em Bilhetes de Identidade angolanos, junta Nome + Apelidos do titular e NUNCA incluas os nomes dos pais em 'Filiação')",
      "apelido": "string (APENAS o(s) apelido(s) / surname do titular em Title Case, ex: 'Goncalves' ou 'Exemplo Silva'. Em Passaportes MRZ, é EXATAMENTE o segmento antes do separador duplo '<<' na linha de nome, substituindo '<' por espaço)",
      "nomesProprios": "string (APENAS os nomes próprios / given names do titular em Title Case, ex: 'Filomena Maria' ou 'Cristina'. Em Passaportes MRZ, é EXATAMENTE o segmento após '<<' na linha de nome, substituindo '<' por espaço)",
      "genero": "string ('M' ou 'F' conforme o campo Sexo / MRZ; vazio se não visível)",
      "paisEmissor": "string (código país emissor ISO 3 letras, ex: 'AGO', 'PRT', 'CUB', 'ZAF', ou vazio)",
      "numeroDocumento": "string (número do Passaporte ou número do Bilhete de Identidade em maiúsculas sem espaços nem '<', ex: 'N2458910' ou '004567891LA042')",
      "validadeDocumento": "string (data de validade / expiry date / 'Válido até' no formato YYYY-MM-DD, ex: '2031-08-15'; NUNCA uses a data de emissão nem de nascimento; vazio se ilegível ou vitalício)",
      "dataNascimento": "string (data de nascimento no formato YYYY-MM-DD se visível, senão vazio)",
      "nacionalidade": "string (código país ISO 3 letras, ex: 'AGO', 'PRT', 'BRA', 'CUB', ou vazio)",
      "paginas": [1]
    }
  ]
}

Regras obrigatórias:
1. Se o PDF tiver várias pessoas diferentes (ex: página 1 com BI de A, página 2 com BI de B, página 3 com BI de C), cria um item separado dentro de "documentos" para CADA titular, indicando o número da respetiva página (1-indexed) em "paginas".
2. Se duas páginas pertencerem à MESMA pessoa (ex: frente e verso do mesmo BI ou passaporte), junta-as num ÚNICO item com "paginas": [1, 2].
3. Não omitas nenhuma página legível do PDF.`;

function limparNomeDocumento(raw: string): string {
  const s = String(raw || "")
    .replace(/<+/g, " ")
    .replace(/[^A-Za-zÀ-ÿ\s'-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const preposicoes = new Set(["de", "da", "do", "dos", "das", "e"]);
  return s
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w, i) => (i > 0 && preposicoes.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

function avaliarValidade(isoDate: string): {
  statusValidade: "expirado" | "risco" | "valido" | "desconhecido";
  diasRestantes: number | null;
} {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return { statusValidade: "desconhecido", diasRestantes: null };
  }
  const dt = new Date(`${isoDate}T00:00:00Z`);
  if (isNaN(dt.getTime())) {
    return { statusValidade: "desconhecido", diasRestantes: null };
  }
  const hoje = new Date();
  const diffDias = Math.ceil((dt.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDias < 0) return { statusValidade: "expirado", diasRestantes: diffDias };
  if (diffDias < 180) return { statusValidade: "risco", diasRestantes: diffDias };
  return { statusValidade: "valido", diasRestantes: diffDias };
}

function sanitizarDocumentoIA(raw: any) {
  const tipoRaw = String(raw?.tipoDocumento || "").trim().toLowerCase();
  const tipoDocumento: "Passaporte" | "BI" =
    tipoRaw.includes("bi") || tipoRaw.includes("identidade") || tipoRaw.includes("cidad") || tipoRaw.includes("residente")
      ? "BI"
      : "Passaporte";

  const nome = limparNomeDocumento(raw?.nome || "");
  const numeroDocumento = String(raw?.numeroDocumento || raw?.numeroPassaporte || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .trim();

  const valRaw = String(raw?.validadeDocumento || raw?.validadePassaporte || "").trim();
  const validadeDocumento = /^\d{4}-\d{2}-\d{2}$/.test(valRaw) ? valRaw : "";

  const nascRaw = String(raw?.dataNascimento || "").trim();
  const dataNascimento = /^\d{4}-\d{2}-\d{2}$/.test(nascRaw) ? nascRaw : "";

  const apelido = limparNomeDocumento(raw?.apelido || "");
  const nomesProprios = limparNomeDocumento(raw?.nomesProprios || "");
  const generoRaw = String(raw?.genero || "").trim().toUpperCase();
  const genero = generoRaw === "F" || generoRaw === "FEMALE" ? "F" : generoRaw === "M" || generoRaw === "MALE" ? "M" : "";
  const nacionalidade = String(raw?.nacionalidade || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3).trim();
  const paisEmissor = String(raw?.paisEmissor || nacionalidade || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3).trim();
  const paginas = Array.isArray(raw?.paginas)
    ? raw.paginas.map((n: any) => Number(n)).filter((n: number) => Number.isInteger(n) && n >= 1)
    : [];

  const { statusValidade, diasRestantes } = avaliarValidade(validadeDocumento);

  const nomeFinal = nome || [nomesProprios, apelido].filter(Boolean).join(" ").trim();
  return {
    tipoDocumento,
    nome: nomeFinal,
    apelido,
    nomesProprios,
    genero,
    paisEmissor,
    numeroDocumento,
    validadeDocumento,
    numeroPassaporte: numeroDocumento,
    validadePassaporte: validadeDocumento,
    dataNascimento,
    nacionalidade,
    paginas,
    statusValidade,
    diasRestantes,
  };
}

function extrairListaDocumentosBrutos(jsonBruto: any): any[] {
  if (Array.isArray(jsonBruto)) return jsonBruto;
  if (Array.isArray(jsonBruto?.documentos)) return jsonBruto.documentos;
  if (Array.isArray(jsonBruto?.items)) return jsonBruto.items;
  if (jsonBruto && typeof jsonBruto === "object") return [jsonBruto];
  return [];
}

async function fetchComTimeout(url: string, init: RequestInit, timeoutMs = 45000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function chamarGoogleMultimodal(apiKey: string, mimeType: string, base64Data: string) {
  const payload = {
    systemInstruction: { parts: [{ text: PROMPT_DOCUMENTO }] },
    contents: [
      {
        role: "user",
        parts: [
          { text: "Analisa todas as páginas e extrai todos os Passaportes ou Bilhetes de Identidade em JSON." },
          { inlineData: { mimeType, data: base64Data } },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.1,
      responseMimeType: "application/json",
    },
  };

  const modelos = [
    "gemini-2.5-flash-lite",
    "gemini-2.5-flash",
    "gemini-3.1-flash-lite-preview",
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
        "https://aiplatform.googleapis.com/v1/publishers/google/models",
      ];

  let ultimoErro = "Erro ao contactar Google IA";
  let houveQuota = false;

  for (const base of bases) {
    let baseInvalida = false;
    for (const modelo of modelos) {
      const url = `${base}/${modelo}:generateContent?key=${encodeURIComponent(apiKey)}`;
      try {
        const res = await fetchComTimeout(
          url,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          },
          45000
        );
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          const txtResposta = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
          const txtLimpo = txtResposta.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
          return JSON.parse(txtLimpo);
        }

        const msg = String(data?.error?.message || `Erro Google IA (${res.status})`);
        ultimoErro = msg;

        if (res.status === 429 || msg.toLowerCase().includes("quota")) {
          if (msg.toLowerCase().includes("minute") || msg.toLowerCase().includes("rate")) {
            await new Promise((r) => setTimeout(r, 3000));
          }
          houveQuota = true;
          continue;
        }
        if (res.status === 404) {
          continue;
        }
        if (res.status === 401 || msg.toLowerCase().includes("api key not valid")) {
          baseInvalida = true;
          break;
        }
        if (res.status === 400 || res.status === 403) {
          continue;
        }
      } catch (e: any) {
        ultimoErro = e?.name === "AbortError" ? "Tempo esgotado na IA" : e?.message || "Falha de ligação IA";
      }
    }
    if (!baseInvalida && houveQuota) break;
  }

  if (houveQuota) {
    throw new Error("QUOTA_EXCEEDED: " + ultimoErro);
  }
  throw new Error(ultimoErro);
}

async function chamarOpenAIMultimodal(apiKey: string, mimeType: string, base64Data: string) {
  const res = await fetchComTimeout(
    "https://api.openai.com/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.1,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: PROMPT_DOCUMENTO },
          {
            role: "user",
            content: [
              { type: "text", text: "Extrai todos os Passaportes ou Bilhetes de Identidade em JSON." },
              { type: "image_url", image_url: { url: `data:${mimeType};base64,${base64Data}` } },
            ],
          },
        ],
      }),
    },
    40000
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || `Erro OpenAI (${res.status})`);
  const txtResposta = data?.choices?.[0]?.message?.content || "{}";
  return JSON.parse(txtResposta);
}

export async function POST(req: NextRequest) {
  if (!(await authenticate(req))) {
    return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = (formData.get("file") || formData.get("ficheiro")) as File | null;

    if (!file || typeof file.arrayBuffer !== "function") {
      return NextResponse.json({ ok: false, motivo: "Ficheiro não enviado" }, { status: 400 });
    }

    if (file.size > 4.4 * 1024 * 1024) {
      return NextResponse.json(
        { ok: false, motivo: "Ficheiro acima de 4,4 MB (reduza ou envie foto)" },
        { status: 400 }
      );
    }

    const mimeType =
      file.type || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/jpeg");
    const suportado = mimeType === "application/pdf" || mimeType.startsWith("image/");

    if (!suportado) {
      return NextResponse.json({ ok: false, motivo: "Use imagem (JPG, PNG, WEBP) ou PDF" }, { status: 400 });
    }

    const rawG = (process.env.GEMINI_API_KEY || "").trim();
    const rawO = (process.env.OPENAI_API_KEY || "").trim();
    const todasChaves = [rawG, rawO].filter(Boolean);
    const isGoogleKey = (k: string) => k.startsWith("AIza") || k.startsWith("AQ.");
    const geminiKey = todasChaves.find(isGoogleKey) || (!rawG.startsWith("sk-") ? rawG : "");
    const openaiKey = todasChaves.find((k) => k.startsWith("sk-")) || (rawO && !isGoogleKey(rawO) ? rawO : "");

    if (!geminiKey && !openaiKey) {
      return NextResponse.json({ ok: false, motivo: "Chave de IA não configurada" }, { status: 200 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const base64Data = buffer.toString("base64");

    let jsonBruto: any = null;

    if (geminiKey) {
      try {
        jsonBruto = await chamarGoogleMultimodal(geminiKey, mimeType, base64Data);
      } catch (errGoogle: any) {
        if (openaiKey && mimeType.startsWith("image/")) {
          jsonBruto = await chamarOpenAIMultimodal(openaiKey, mimeType, base64Data);
        } else {
          throw errGoogle;
        }
      }
    } else if (openaiKey && mimeType.startsWith("image/")) {
      jsonBruto = await chamarOpenAIMultimodal(openaiKey, mimeType, base64Data);
    } else {
      return NextResponse.json({ ok: false, motivo: "Para PDF use chave Google Gemini" }, { status: 200 });
    }

    const listaBruta = extrairListaDocumentosBrutos(jsonBruto);
    const documentos = listaBruta
      .map(sanitizarDocumentoIA)
      .filter((d) => d.nome.length >= 2 || d.numeroDocumento.length >= 4);

    if (!documentos.length) {
      return NextResponse.json(
        { ok: false, motivo: "Não foi possível identificar titulares legíveis neste ficheiro" },
        { status: 200 }
      );
    }

    return NextResponse.json({ ok: true, dados: documentos[0], documentos });
  } catch (err: any) {
    const rawMsg = String(err?.message || "Falha ao ler documento");
    console.warn("[Extrair Documento IA]:", rawMsg);
    const isQuota = rawMsg.includes("QUOTA_EXCEEDED") || rawMsg.toLowerCase().includes("quota") || rawMsg.includes("429");
    return NextResponse.json(
      {
        ok: false,
        quotaExcedida: isQuota,
        motivo: isQuota
          ? "Limite temporário de pedidos da IA atingido — aguarde alguns segundos e clique em Reprocessar"
          : rawMsg.slice(0, 140),
      },
      { status: 200 }
    );
  }
}

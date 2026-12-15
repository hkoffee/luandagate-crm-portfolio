/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { autorizar } from "@/lib/auth";

export interface SeguroExtraidoItem {
  seguradora: string;
  numeroApolice: string;
  nomeCliente: string;
  passaporte: string;
  contacto: string;
  destino: string;
  plano: string;
  dataInicio: string;
  dataFim: string;
  diasCobertura: number;
  custoFornecedor: number;
  precoVendaSugerido?: number;
}

const TABELA_SANLAM = [
  { maxDias: 7, aeCusto: 3250, aeVenda: 7000, rmCusto: 4225, rmVenda: 10000 },
  { maxDias: 10, aeCusto: 4810, aeVenda: 8000, rmCusto: 6253, rmVenda: 12000 },
  { maxDias: 15, aeCusto: 6500, aeVenda: 10000, rmCusto: 8450, rmVenda: 15000 },
  { maxDias: 21, aeCusto: 8580, aeVenda: 13000, rmCusto: 11154, rmVenda: 18000 },
  { maxDias: 30, aeCusto: 11050, aeVenda: 15000, rmCusto: 14365, rmVenda: 20000 },
  { maxDias: 45, aeCusto: 13000, aeVenda: 23000, rmCusto: 16900, rmVenda: 23000 },
  { maxDias: 60, aeCusto: 15600, aeVenda: 25000, rmCusto: 20280, rmVenda: 25000 },
  { maxDias: 91, aeCusto: 19500, aeVenda: 30000, rmCusto: 25350, rmVenda: 30000 },
  { maxDias: 180, aeCusto: 26000, aeVenda: 40000, rmCusto: 33800, rmVenda: 40000 },
  { maxDias: 365, aeCusto: 39000, aeVenda: 60000, rmCusto: 50700, rmVenda: 60000 },
];

function sugerirPrecoSanlam(dias: number, destino: string): { custo: number; venda: number } {
  const escalao = TABELA_SANLAM.find((e) => dias <= e.maxDias) || TABELA_SANLAM[TABELA_SANLAM.length - 1];
  const d = String(destino || "").toLowerCase();
  const isRestoMundo = /resto|world|eua|usa|estados unidos|brasil|dubai|emirados|asia|canada|australia|china|india/.test(d);
  return isRestoMundo
    ? { custo: escalao.rmCusto, venda: escalao.rmVenda }
    : { custo: escalao.aeCusto, venda: escalao.aeVenda };
}

function toTitleCase(str: string): string {
  const prep = new Set(["de", "da", "do", "dos", "das", "e"]);
  return String(str || "")
    .replace(/\b(SR\.?|SRA\.?|MR\.?|MRS\.?|MS\.?)\b/gi, "")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w, i) => (i > 0 && prep.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

function parseDataPt(raw: string): string {
  const m = String(raw || "").trim().match(/^(\d{2})[\/-](\d{2})[\/-](\d{4})$/);
  if (!m) return "";
  return `${m[3]}-${m[2]}-${m[1]}`;
}

function calcularDias(inicio: string, fim: string): number {
  if (!inicio || !fim) return 15;
  const d1 = new Date(inicio + "T00:00:00");
  const d2 = new Date(fim + "T00:00:00");
  if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return 15;
  return Math.max(1, Math.round((d2.getTime() - d1.getTime()) / 86400000) + 1);
}

function parseValorKz(raw: string): number {
  const limpo = String(raw || "")
    .replace(/[^0-9.,]/g, "")
    .replace(/\.(?=\d{3}(?:\D|$))/g, "")
    .replace(",", ".");
  const n = Number(limpo);
  return isNaN(n) ? 0 : Math.round(n * 100) / 100;
}

function extrairDeterministico(texto: string): SeguroExtraidoItem[] {
  const normalizado = texto.replace(/\s+/g, " ").trim();
  const resultados: SeguroExtraidoItem[] = [];

  // =========================================================================
  // CASO A: NOSSA SEGUROS (Condições Particulares - Viagem e Assistência)
  // =========================================================================
  if (/NOSSA\s+SEGUROS/i.test(normalizado) || /AP[ÓO]LICE\s*\/\s*POLICY\s*N/i.test(normalizado)) {
    const mApolice = normalizado.match(/AP[ÓO]LICE\s*\/\s*POLICY\s*N[°º]?\s*:?\s*([0-9\/\-]+)/i);
    const numeroApolice = mApolice ? mApolice[1].trim() : "";

    const blocoPag1 = normalizado.slice(0, 2600);
    const datasEncontradas = Array.from(blocoPag1.matchAll(/\b(\d{2}\/\d{2}\/\d{4})\b/g))
      .map((m) => parseDataPt(m[1]))
      .filter(Boolean);
    const dataInicio = datasEncontradas[0] || "";
    const dataFim = datasEncontradas[1] || "";

    const mPremio = blocoPag1.match(/\bKZ\s*([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})/i);
    const custoFornecedor = mPremio ? parseValorKz(mPremio[1]) : 0;

    let destino = "Espaço Schengen";
    const paisesConhecidos = ["Portugal", "Espanha", "França", "Alemanha", "Itália", "Bélgica", "Holanda", "Suíça", "Reino Unido", "Brasil", "Estados Unidos", "África do Sul", "Emirados Árabes"];
    for (const pais of paisesConhecidos) {
      if (new RegExp(`\\b${pais}\\b`, "i").test(blocoPag1)) {
        destino = pais;
        break;
      }
    }

    // 1. Tenta capturar pares (Data Nascimento YYYY/MM/DD + Passaporte + M/F) e o nome associado
    const regexPassaporteNossa = /\b(\d{4}\/\d{2}\/\d{2})\s+([A-Z0-9]{6,12})\s+[MF]\b/g;
    let mPass;
    const passaportes: string[] = [];
    while ((mPass = regexPassaporteNossa.exec(blocoPag1)) !== null) {
      passaportes.push(mPass[2].trim().toUpperCase());
    }

    // Nome após "EXMO (S) SENHOR(ES) / DEAR MR, MRS"
    let nomePrincipal = "";
    const mExmo = blocoPag1.match(/DEAR\s+MR,?\s*MRS\s+([A-ZÀ-Ý\s]{4,60}?)\s+(?:S\/M|LUANDA|In[íi]cio)/i);
    if (mExmo) {
      nomePrincipal = toTitleCase(mExmo[1]);
    }

    // Também procura nomes em maiúsculas antes de YYYY/MM/DD
    const nomesEncontrados: string[] = [];
    const regexNomeAntesData = /\b([A-ZÀ-Ý]{2,}(?:\s+[A-ZÀ-Ý]{2,}){1,5})\s+\d{4}\/\d{2}\/\d{2}/g;
    let mNome;
    while ((mNome = regexNomeAntesData.exec(blocoPag1)) !== null) {
      const cand = toTitleCase(mNome[1]);
      if (cand && !/angola|luanda|herdeiros|gender|name|nome/i.test(cand)) {
        nomesEncontrados.push(cand);
      }
    }

    const listaNomes = nomesEncontrados.length > 0 ? nomesEncontrados : nomePrincipal ? [nomePrincipal] : [];
    listaNomes.forEach((nome, idx) => {
      resultados.push({
        seguradora: "NOSSA Seguros",
        numeroApolice,
        nomeCliente: nome,
        passaporte: passaportes[idx] || passaportes[0] || "",
        contacto: "",
        destino,
        plano: "Viagem e Assistência (30.000 EUR)",
        dataInicio,
        dataFim,
        diasCobertura: calcularDias(dataInicio, dataFim),
        custoFornecedor,
      });
    });

    if (resultados.length > 0) return resultados;
  }

  // =========================================================================
  // CASO B: SANLAM ALLIANZ ANGOLA SEGUROS (Individual e Multi-Segurado)
  // =========================================================================
  if (/Sanlam\s*\|?\s*Allianz/i.test(normalizado) || /TVLSAOA/i.test(normalizado)) {
    const mApolice =
      normalizado.match(/\b(TVLSAOA\d+)\b/i) ||
      normalizado.match(/N[úu]mero da ap[óo]lice\s*:?\s*([A-Z0-9]+)/i);
    const rawAp = mApolice ? mApolice[1].trim().toUpperCase() : "";
    const numeroApolice = rawAp ? (rawAp.startsWith("TVL") ? rawAp : `TVLSAOA${rawAp}`) : "";

    let dataInicio = "";
    let dataFim = "";
    const mPeriodo = normalizado.match(/(\d{2}\/\d{2}\/\d{4})\s*[-–aàté]+\s*(\d{2}\/\d{2}\/\d{4})/i);
    if (mPeriodo) {
      dataInicio = parseDataPt(mPeriodo[1]);
      dataFim = parseDataPt(mPeriodo[2]);
    }

    let destino = "África / Europa";
    const mCob = normalizado.match(/(África\s*\/\s*Europa|Europa|Schengen|Resto do Mundo|Mundial)/i);
    if (mCob) destino = mCob[1].trim();

    // B.1: Apólice Completa Multi-Segurado (divide por cada "Secção de Seguro De Viagem")
    if (normalizado.includes("Secção de Seguro De Viagem")) {
      const blocos = normalizado.split(/Sec[çc][ãa]o de Seguro De Viagem/i).slice(1);
      const vistos = new Set<string>();

      for (const bloco of blocos) {
        const trecho = bloco.slice(0, 1400);
        // Nome completo após Sr./Sra. até a data de nascimento DD/MM/YYYY
        const mPax = trecho.match(/\b(?:Sr\.|Sra\.|Mr\.|Mrs\.)\s+([A-ZÀ-Ý\s]{4,65}?)\s+(\d{2}\/\d{2}\/\d{4})/);
        if (!mPax) continue;

        const nome = toTitleCase(mPax[1]);
        // Passaporte aparece após "15 dias África / Europa 15 005004757"
        const mPass = trecho.match(/(\d+)\s+dias\s+([A-Za-zÀ-ÿ\s\/]+?)\s+\d+\s+([A-Z0-9]{6,12})\b/);
        const dias = mPass ? Number(mPass[1]) : calcularDias(dataInicio, dataFim);
        const destSec = mPass ? mPass[2].trim() : destino;
        const passaporte = mPass ? mPass[3].trim().toUpperCase() : "";

        const chave = `${nome}|${passaporte}`;
        if (vistos.has(chave)) continue;
        vistos.add(chave);

        const sug = sugerirPrecoSanlam(dias, destSec);
        resultados.push({
          seguradora: "SanlamAllianz Angola",
          numeroApolice,
          nomeCliente: nome,
          passaporte,
          contacto: "",
          destino: destSec,
          plano: "Seguro Médico de Viagem (30.000 EUR)",
          dataInicio,
          dataFim,
          diasCobertura: dias,
          custoFornecedor: sug.custo,
          precoVendaSugerido: sug.venda,
        });
      }

      if (resultados.length > 0) return resultados;
    }

    // B.2: Certificado / Capa Individual (Sr./Sra. NOME COMPLETO ... +244 900 000 000/demo@exemplo.ao PASSAPORTE)
    const mNomeCert = normalizado.match(/\b(?:Sr\.|Sra\.|Mr\.|Mrs\.)\s+([A-ZÀ-Ý]+(?:\s+[A-ZÀ-Ý]+){1,5})/);
    if (mNomeCert) {
      const nome = toTitleCase(mNomeCert[1]);
      // Procura passaporte (6 a 12 chars) ignorando o telefone da agência +244 900 000 000 e o nº da apólice
      const candidatosPass = Array.from(normalizado.slice(0, 900).matchAll(/\b([A-Z0-9]{7,11})\b/g))
        .map((m) => m[1])
        .filter(
          (tok) =>
            tok !== "+244 900 000 000" &&
            tok !== "226434544" &&
            !tok.startsWith("TVL") &&
            !/^(CERTIFICADO|INSURANCE|TRAVEL|ANGOLA|SEGUROS|DEFINIDA|VALIDADE|EXTENSOES|FRANQUIA|APLICAVEL)$/i.test(tok) &&
            /\d/.test(tok)
        );

      const passaporte = candidatosPass[0] || "";
      const dias = calcularDias(dataInicio, dataFim);
      const sug = sugerirPrecoSanlam(dias, destino);

      resultados.push({
        seguradora: "SanlamAllianz Angola",
        numeroApolice,
        nomeCliente: nome,
        passaporte,
        contacto: "",
        destino,
        plano: "Seguro Médico de Viagem (30.000 EUR)",
        dataInicio,
        dataFim,
        diasCobertura: dias,
        custoFornecedor: sug.custo,
        precoVendaSugerido: sug.venda,
      });
      return resultados;
    }
  }

  return [];
}

const PROMPT_SEGUROS = `És um especialista em seguros de viagem da agência Luandagate (Luanda, Angola).
Analisa o texto extraído da apólice/certificado de seguro PDF e extrai TODOS os segurados presentes no documento.
Responde APENAS com um objeto JSON válido no formato:
{
  "segurados": [
    {
      "seguradora": "string (ex: NOSSA Seguros, SanlamAllianz Angola, Fidelidade Angola, ENSA, Assist Card)",
      "numeroApolice": "string (número da apólice em maiúsculas)",
      "nomeCliente": "string (nome completo limpo em Title Case sem Sr./Sra./Mr./Mrs.)",
      "passaporte": "string (número de passaporte ou BI em maiúsculas)",
      "contacto": "string (contacto pessoal do segurado; NUNCA incluir +244 900 000 000, +244 900 000 000 ou demo@exemplo.ao)",
      "destino": "string (país ou região de cobertura, ex: Portugal, África / Europa, Espaço Schengen)",
      "plano": "string (ex: Viagem e Assistência 30.000 EUR)",
      "dataInicio": "string (YYYY-MM-DD)",
      "dataFim": "string (YYYY-MM-DD)",
      "diasCobertura": "number",
      "custoFornecedor": "number (valor do prémio total em AOA/KZ se constar, senão 0)"
    }
  ]
}`;

export async function POST(req: NextRequest) {
  const check = await autorizar(req, { modulo: "seguros" });
  if (!check.ok) return check.resposta;

  try {
    const body = await req.json();
    const texto = String(body?.texto || "").trim();
    if (texto.length < 20) {
      return NextResponse.json({ ok: false, motivo: "PDF sem texto legível" }, { status: 400 });
    }

    const det = extrairDeterministico(texto);
    if (det.length > 0) {
      return NextResponse.json({ ok: true, origem: "parser_nativo", segurados: det });
    }

    const rawG = (process.env.GEMINI_API_KEY || "").trim();
    const rawO = (process.env.OPENAI_API_KEY || "").trim();
    const todas = [rawG, rawO].filter(Boolean);
    const geminiKey = todas.find((k) => k.startsWith("AIza") || k.startsWith("AQ.")) || "";
    const openaiKey = todas.find((k) => k.startsWith("sk-")) || "";

    if (!geminiKey && !openaiKey) {
      return NextResponse.json({ ok: false, motivo: "Formato de seguradora não reconhecido automaticamente." });
    }

    const textoLimitado = texto.slice(0, 16000);
    let parsed: any = null;

    if (geminiKey) {
      const base = geminiKey.startsWith("AQ.")
        ? "https://aiplatform.googleapis.com/v1/publishers/google/models"
        : "https://generativelanguage.googleapis.com/v1beta/models";
      const res = await fetch(`${base}/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: PROMPT_SEGUROS }] },
          contents: [{ role: "user", parts: [{ text: textoLimitado }] }],
          generationConfig: { temperature: 0.1, responseMimeType: "application/json" },
        }),
      });
      const d = await res.json();
      if (res.ok) {
        const txt = d?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
        parsed = JSON.parse(txt.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim());
      }
    } else if (openaiKey) {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${openaiKey}` },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.1,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: PROMPT_SEGUROS },
            { role: "user", content: textoLimitado },
          ],
        }),
      });
      const d = await res.json();
      if (res.ok) parsed = JSON.parse(d?.choices?.[0]?.message?.content || "{}");
    }

    const segurados = Array.isArray(parsed?.segurados)
      ? parsed.segurados
          .map((s: any) => ({
            seguradora: String(s.seguradora || "Seguradora").trim(),
            numeroApolice: String(s.numeroApolice || "").trim().toUpperCase(),
            nomeCliente: toTitleCase(s.nomeCliente || ""),
            passaporte: String(s.passaporte || "").trim().toUpperCase(),
            contacto: String(s.contacto || "").trim(),
            destino: String(s.destino || "").trim(),
            plano: String(s.plano || "Schengen / Internacional").trim(),
            dataInicio: String(s.dataInicio || "").trim(),
            dataFim: String(s.dataFim || "").trim(),
            diasCobertura: Math.max(1, Number(s.diasCobertura || 15)),
            custoFornecedor: Number(s.custoFornecedor || 0),
          }))
          .filter((s: any) => s.nomeCliente)
      : [];

    if (segurados.length === 0) {
      return NextResponse.json({ ok: false, motivo: "Não foi possível extrair segurados deste PDF." });
    }

    return NextResponse.json({ ok: true, origem: "ia", segurados });
  } catch (err: any) {
    return NextResponse.json({ ok: false, motivo: err?.message || "Erro ao ler PDF de seguro" });
  }
}

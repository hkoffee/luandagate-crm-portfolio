import type { ClienteCRM } from "@/lib/clientes-helpers";
import { formatarRespostaNatural, gerarRespostaAssistenteCrm } from "./resposta-natural";
import { extrairTermosEntidade360, type Contexto360Crm } from "./crm-contexto-360";
import {
  ferramentaResumoConformidadeB2B,
  ferramentaListarDocumentosEmRisco,
  type ParametrosListarDocumentosEmRisco,
} from "@/lib/mcp-conformidade";

export interface PedidoAssistenteConformidade {
  pergunta?: string;
  empresa?: string;
  estado?: ParametrosListarDocumentosEmRisco["estado"];
  tipoDoc?: ParametrosListarDocumentosEmRisco["tipoDoc"];
  diasLimite?: number;
  limiteItens?: number;
  agora?: Date;
  pedidos?: Record<string, unknown>[];
  contexto360?: Contexto360Crm;
  historico?: Array<{ role: "user" | "assistant"; content: string }>;
}

export interface RespostaAssistenteConformidade {
  resposta: string;
  modo: "ia_gratuita" | "local_sem_tokens";
  modelo?: string;
  resumo: ReturnType<typeof ferramentaResumoConformidadeB2B>;
  documentosEmRisco: ReturnType<typeof ferramentaListarDocumentosEmRisco>["documentos"];
}

export function gerarRespostaDeterministicaConformidade(
  resumo: ReturnType<typeof ferramentaResumoConformidadeB2B>,
  documentos: ReturnType<typeof ferramentaListarDocumentosEmRisco>["documentos"],
  pergunta?: string
): string {
  const escopo = resumo.escopoEmpresa === "todas" ? "todas as contas" : resumo.escopoEmpresa;
  const cabecalho = [
    `Resumo — ${escopo} (janela de ${resumo.janelaDias} dias)`,
    `• Passageiros analisados: ${resumo.totalPassageirosNoEscopo}`,
    `• Total em risco: ${resumo.totalEmRisco} (${resumo.expirados} expirados · ${resumo.criticos30d} críticos até 30d · ${resumo.aExpirarNaJanela} a expirar na janela)`,
    `• Tipos em risco: ${resumo.passaportesEmRisco} passaporte(s) e ${resumo.biEmRisco} BI`,
  ];

  if (documentos.length === 0) {
    cabecalho.push("• Nenhum documento em risco com os filtros atuais.");
    return cabecalho.join("\n");
  }

  const perguntaLimpa = (pergunta || "").trim();
  const pLower = perguntaLimpa.toLowerCase();

  const filtraPassaporte = pLower.includes("passaporte");
  const filtraBi = /\bbi\b/.test(pLower) || pLower.includes("identidade");

  const stopWords = new Set([
    "como", "qual", "quais", "quem", "sao", "são", "os", "as", "o", "a", "um", "uma",
    "dos", "das", "de", "da", "do", "em", "na", "no", "para", "por", "com",
    "que", "esta", "está", "tem", "algum", "alguma", "ver", "veja", "dia", "dias",
    "lista", "listar", "documentos", "documento", "criticos", "críticos", "expirados",
    "passaporte", "bi", "identidade", "aviso", "curto", "rh", "pedir",
    "renovacao", "renovação", "escreve", "escreva", "resumo", "estado",
    "validade", "vencido", "vencidos", "alerta", "mensagem", "whatsapp",
    "conta", "empresa", "situacao", "situação"
  ]);

  const termosNome = pLower
    .replace(/[^a-zà-ú0-9\s-]/gi, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !stopWords.has(t));

  let candidatos = documentos;
  if (filtraPassaporte) {
    candidatos = candidatos.filter((d) => d.tipoDoc.toLowerCase().includes("passaporte"));
  } else if (filtraBi) {
    candidatos = candidatos.filter((d) => d.tipoDoc.toLowerCase().includes("bi"));
  }

  const correspondenciasNome =
    termosNome.length > 0
      ? candidatos.filter((d) => {
          const nomeLower = d.nome.toLowerCase();
          return termosNome.some((termo) => nomeLower.includes(termo));
        })
      : [];

  const linhas = [...cabecalho];

  if (correspondenciasNome.length > 0) {
    linhas.push("", "Correspondências encontradas:");
    for (const d of correspondenciasNome.slice(0, 6)) {
      linhas.push(`• ${d.nome} — ${d.tipoDoc} (${d.rotulo}, val. ${d.validade})`);
    }
  } else if (filtraPassaporte || filtraBi) {
    const rotuloTipo = filtraPassaporte ? "Passaportes em risco" : "BIs em risco";
    linhas.push("", `${rotuloTipo}:`);
    if (candidatos.length === 0) {
      linhas.push("• Nenhum registo deste tipo na lista atual de risco.");
    } else {
      for (const d of candidatos.slice(0, 6)) {
        linhas.push(`• ${d.nome} — ${d.tipoDoc} (${d.rotulo}, val. ${d.validade})`);
      }
    }
  } else {
    linhas.push("", "Prioridade imediata:");
    for (const d of documentos.slice(0, 6)) {
      linhas.push(`• ${d.nome} — ${d.tipoDoc} (${d.rotulo}, val. ${d.validade})`);
    }
  }

  if (
    pLower.includes("rh") ||
    pLower.includes("aviso") ||
    pLower.includes("cobran") ||
    pLower.includes("mensagem") ||
    pLower.includes("whatsapp")
  ) {
    const baseLista = correspondenciasNome.length > 0 ? correspondenciasNome : documentos;
    const nomesTop = baseLista
      .slice(0, 4)
      .map((d) => `${d.nome} (${d.tipoDoc})`)
      .join(", ");
    linhas.push(
      "",
      "Rascunho para RH:",
      `Olá equipa de RH da ${escopo}, identificámos ${resumo.totalEmRisco} documento(s) em risco (${resumo.expirados} expirados e ${resumo.aExpirarNaJanela} a expirar em ${resumo.janelaDias} dias), incluindo ${nomesTop}. Pedimos apoio na atualização dos documentos para evitar bloqueios em viagem.`
    );
  }

  return linhas.join("\n");
}

async function tentarRespostaIaGratuita(
  promptSistema: string,
  promptUsuario: string
): Promise<{ texto: string; modelo: string } | null> {
  const openRouterKey = (process.env.OPENROUTER_API_KEY || "").trim();
  const openRouterModel = (process.env.OPENROUTER_FREE_MODEL || "openrouter/free").trim();

  if (openRouterKey) {
    try {
      const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openRouterKey}`,
          "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://luandagate.vercel.app",
          "X-Title": "LuandaGate CRM Conformidade",
        },
        body: JSON.stringify({
          model: openRouterModel,
          temperature: 0.2,
          max_tokens: 450,
          messages: [
            { role: "system", content: promptSistema },
            { role: "user", content: promptUsuario },
          ],
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        const texto = String(data?.choices?.[0]?.message?.content || "").trim();
        if (texto) {
          return { texto, modelo: String(data?.model || openRouterModel) };
        }
      }
    } catch {
      // Cai para fallback local sem quebrar o fluxo
    }
  }

  const geminiKey = (process.env.GEMINI_API_KEY || "").trim();
  const geminiModel = (process.env.GEMINI_FREE_MODEL || "gemini-2.5-flash-lite").trim();

  if (geminiKey) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: `${promptSistema}\n\n${promptUsuario}` }],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 450,
          },
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        const parts = data?.candidates?.[0]?.content?.parts;
        const texto = Array.isArray(parts)
          ? parts.map((p: any) => String(p?.text || "")).join("").trim()
          : "";
        if (texto) {
          return { texto, modelo: geminiModel };
        }
      }
    } catch {
      // Cai para fallback local sem quebrar o fluxo
    }
  }

  return null;
}

function extrairValorBruto(valor: unknown): string {
  if (valor === null || valor === undefined) return "";
  if (typeof valor === "string" || typeof valor === "number" || typeof valor === "boolean") {
    return String(valor).trim();
  }
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
    return valor.toISOString().slice(0, 10);
  }
  if (typeof valor === "object") {
    const obj = valor as Record<string, unknown>;
    for (const chave of ["validade", "data", "dataValidade", "iso", "valor", "numero", "value", "label", "nome"]) {
      if (obj[chave] !== undefined && obj[chave] !== null && typeof obj[chave] !== "object") {
        const s = String(obj[chave]).trim();
        if (s) return s;
      }
    }
    return "";
  }
  return "";
}

function normalizarTextoBusca(valor: unknown): string {
  return extrairValorBruto(valor)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function parseDataIsoUtc(rawVal: string): { iso: string; dataUtc: Date } | null {
  const s = rawVal.trim();
  const baseIso = s.match(/^(\d{4}-\d{2}-\d{2})(?:[T\s].*)?$/)?.[1] || s;
  let m = baseIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const ano = Number(m[1]);
    const mes = Number(m[2]);
    const dia = Number(m[3]);
    const dt = new Date(Date.UTC(ano, mes - 1, dia));
    if (dt.getUTCFullYear() === ano && dt.getUTCMonth() === mes - 1 && dt.getUTCDate() === dia) {
      return { iso: `${m[1]}-${m[2]}-${m[3]}`, dataUtc: dt };
    }
    return null;
  }

  m = s.match(/^(\d{2})[/-](\d{2})[/-](\d{4})(?:[\sT].*)?$/);
  if (m) {
    const dia = Number(m[1]);
    const mes = Number(m[2]);
    const ano = Number(m[3]);
    const dt = new Date(Date.UTC(ano, mes - 1, dia));
    if (dt.getUTCFullYear() === ano && dt.getUTCMonth() === mes - 1 && dt.getUTCDate() === dia) {
      const mesStr = String(mes).padStart(2, "0");
      const diaStr = String(dia).padStart(2, "0");
      return { iso: `${ano}-${mesStr}-${diaStr}`, dataUtc: dt };
    }
    return null;
  }

  return null;
}

function extrairTermosNomePergunta(pergunta?: string): string[] {
  const stopWords = new Set([
    "como", "qual", "quais", "quem", "sao", "são", "os", "as", "o", "a", "um", "uma",
    "dos", "das", "de", "da", "do", "em", "na", "no", "para", "por", "com",
    "que", "esta", "está", "tem", "algum", "alguma", "ver", "veja", "dia", "dias",
    "lista", "listar", "documentos", "documento", "criticos", "críticos", "expirados",
    "passaporte", "bi", "identidade", "aviso", "curto", "rh", "pedir",
    "renovacao", "renovação", "escreve", "escreva", "resumo", "estado",
    "validade", "vencido", "vencidos", "alerta", "mensagem", "whatsapp",
    "conta", "empresa", "situacao", "situação"
  ]);

  const _termosLimpos = (normalizarTextoBusca(pergunta)
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !stopWords.has(t))).filter((t: string) => !["registado", "registrado", "ele", "ela", "eles", "elas", "alerta", "alertas", "validade"].includes(String(t).toLowerCase()));
  const _baseTermos = (_termosLimpos.length > 0 ? _termosLimpos : (normalizarTextoBusca(pergunta)
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !stopWords.has(t)))).map((t: string) => String(t).trim()).filter(Boolean);
  const _filtrados = _baseTermos.filter((t: string) => ![
          "verifique","verificar","veja","ver","consulta","consultar","mostra","mostrar",
          "bilhete","passaporte","bi","documento","documentos","ficha","dados","situacao","situação",
          "validade","alerta","alertas","registado","registrado","tem","algum","alguma","ai","aí",
          "ele","ela","eles","elas","para","por","com","sem","status","estado","do","da","de","dos","das","o","a","os","as"
        ].includes(t.toLowerCase()));
  if (_filtrados.length > 0) return _filtrados;
  const _fallbackTokens = String(pergunta || "")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2 && ![
          "verifique","verificar","veja","ver","consulta","consultar","mostra","mostrar",
          "bilhete","passaporte","bi","documento","documentos","ficha","dados","situacao","situação",
          "validade","alerta","alertas","registado","registrado","tem","algum","alguma","ai","aí",
          "ele","ela","eles","elas","para","por","com","sem","status","estado","do","da","de","dos","das","o","a","os","as"
        ].includes(t));
  return _fallbackTokens.length > 0 ? _fallbackTokens : _baseTermos;
}

function buscarPassageiroPorNome(
  clientes: ClienteCRM[],
  empresaFiltro: string | undefined,
  pergunta: string | undefined,
  agora: Date
): string[] {
  const termos = extrairTermosNomePergunta(pergunta);
  if (termos.length === 0) return [];

  const filtroEmp = normalizarTextoBusca(empresaFiltro);
  const escopoClientes = filtroEmp
    ? clientes.filter((c) => {
        const emp = normalizarTextoBusca(
          (c as any)["Empresa"] ?? (c as any)["empresa"] ?? (c as any)["Conta"] ?? ""
        );
        return emp.includes(filtroEmp);
      })
    : clientes;

  const obterNomeCompletoCliente = (c: ClienteCRM): string => {
    const direto = extrairValorBruto(
      (c as any)["Nome do Cliente"] ??
        (c as any)["nomeCompleto"] ??
        (c as any)["nome_completo"] ??
        (c as any)["nome"] ??
        (c as any)["passageiro"]
    );
    if (direto) return direto;

    const nomes = extrairValorBruto(
      (c as any)["nomesProprios"] ?? (c as any)["nomes_proprios"] ?? (c as any)["Nomes Próprios"]
    );
    const apelidos = extrairValorBruto(
      (c as any)["apelidos"] ?? (c as any)["apelido"] ?? (c as any)["Apelido(s)"]
    );
    return [nomes, apelidos].filter(Boolean).join(" ").trim();
  };

  const encontrados = escopoClientes.filter((c) => {
    const nome = normalizarTextoBusca(obterNomeCompletoCliente(c));
    return nome && termos.every((termo) => nome.includes(termo));
  });

  if (encontrados.length === 0) return [];
  const buscarCampoFlexivel = (obj: unknown, chavesAlvo: string[], prof = 0): string => {
    if (!obj || typeof obj !== "object" || prof > 3) return "";
    const reg = obj as Record<string, unknown>;
    const chavesNorm = chavesAlvo.map((k) => normalizarTextoBusca(k).replace(/[^a-z0-9]/g, ""));

    for (const [k, v] of Object.entries(reg)) {
      const kNorm = normalizarTextoBusca(k).replace(/[^a-z0-9]/g, "");
      if (chavesNorm.includes(kNorm)) {
        const val = extrairValorBruto(v);
        if (val) return val;
      }
    }

    for (const v of Object.values(reg)) {
      if (v && typeof v === "object") {
        const sub = buscarCampoFlexivel(v, chavesAlvo, prof + 1);
        if (sub) return sub;
      }
    }
    return "";
  };


  const pontuar = (c: ClienteCRM) => {
    const pNum = buscarCampoFlexivel(c, ["Nº do Passaporte", "numeroPassaporte", "passaporte"]);
    const pVal = buscarCampoFlexivel(c, ["Validade do Passaporte", "validadePassaporte", "validadeDoc"]);
    const bNum = buscarCampoFlexivel(c, ["Nº do BI", "numeroBI", "bi"]);
    const bVal = buscarCampoFlexivel(c, ["Validade do BI", "validadeBI"]);
    return (pVal ? 4 : 0) + (pNum ? 2 : 0) + (bVal ? 2 : 0) + (bNum ? 1 : 0);
  };

  const ordenados = [...encontrados].sort((a, b) => pontuar(b) - pontuar(a));
  const limiteExibicao = 3;

  const linhasFormatadas = ordenados.slice(0, limiteExibicao).map((c) => {
    const nome = obterNomeCompletoCliente(c) || "Passageiro";
    const passaporteNum =
      buscarCampoFlexivel(c, [
        "Nº do Passaporte",
        "No do Passaporte",
        "numeroPassaporte",
        "numero_passaporte",
        "passaporteNumero",
        "passaporte",
        "passportNumber",
      ]) || "—";

    const passaporteVal = buscarCampoFlexivel(c, [
      "Validade do Passaporte",
      "validadePassaporte",
      "validade_passaporte",
      "passaporteValidade",
      "dataValidadePassaporte",
      "data_validade_passaporte",
      "validadeDoc",
      "validade_doc",
      "validadeDocumento",
      "validade_documento",
      "validade",
      "passportExpiry",
    ]);

    const biNum =
      buscarCampoFlexivel(c, [
        "Nº do BI",
        "No do BI",
        "numeroBI",
        "numero_bi",
        "biNumero",
        "bi",
        "bilheteIdentidade",
        "bilhete_identidade",
      ]) || "—";

    const biVal = buscarCampoFlexivel(c, [
      "Validade do BI",
      "validadeBI",
      "validade_bi",
      "biValidade",
      "dataValidadeBI",
      "data_validade_bi",
      "validadeIdentidade",
      "validade_identidade",
    ]);

    const formatarEstado = (valStr: string) => {
      if (!valStr) return "validade por preencher";
      const parsed = parseDataIsoUtc(valStr);
      if (!parsed) return `${valStr} (formato não reconhecido)`;
      const hojeUtc = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), agora.getUTCDate()));
      const diffDias = Math.round((parsed.dataUtc.getTime() - hojeUtc.getTime()) / 86400000);
      if (diffDias < 0) return `val. ${parsed.iso} · Expirado há ${Math.abs(diffDias)}d`;
      if (diffDias <= 30) return `val. ${parsed.iso} · Crítico (${diffDias}d)`;
      if (diffDias <= 60) return `val. ${parsed.iso} · A expirar (${diffDias}d)`;
      return `val. ${parsed.iso} · Em dia (${diffDias}d)`;
    };

    const blocoPassaporte =
      passaporteNum !== "—" || passaporteVal
        ? `Passaporte ${passaporteNum} (${formatarEstado(passaporteVal)})`
        : "Sem passaporte registado";

    const blocoBi =
      biNum !== "—" || biVal
        ? `BI ${biNum} (${formatarEstado(biVal)})`
        : "Sem BI registado";

    return `• ${nome} — ${blocoPassaporte} · ${blocoBi}`;
  });

  if (ordenados.length > limiteExibicao) {
    linhasFormatadas.push(
      `• +${ordenados.length - limiteExibicao} ocorrência(s) adicional(is) para "${termos.join(" ")}" — indica o apelido para afinar.`
    );
  }

  return linhasFormatadas;
}



function extrairDataOrdenacaoPedido(p: Record<string, unknown>): number {
  const candidatos = [
    p["Data de Ida"],
    p.dataIda,
    p.criadoEm,
    p.createdAt,
    p["Data de Regresso"],
    p.dataRegresso,
  ];
  for (const c of candidatos) {
    if (!c) continue;
    const t = Date.parse(String(c));
    if (!Number.isNaN(t)) return t;
  }
  return 0;
}

function montarContextoJsonAssistente(params: {
  pergunta: string;
  empresa?: string;
  clientes: ClienteCRM[];
  pedidos: Record<string, unknown>[];
  resumo: unknown;
  documentosEmRisco: unknown;
}) {
  const { pergunta, empresa, clientes, pedidos, resumo, documentosEmRisco } = params;
  const pNorm = normalizarTextoBusca(pergunta);
  const empNorm = normalizarTextoBusca(empresa);
  const termos = extrairTermosNomePergunta(pergunta)
    .map((t) => normalizarTextoBusca(t))
    .filter((t) => t.length >= 2);

  const clientesEscopo = empNorm
    ? clientes.filter((c: any) => {
        const camposEmp = [
          c?.empresa,
          c?.empresaNome,
          c?.["Empresa"],
          c?.conta,
          c?.contaB2B,
        ]
          .map(normalizarTextoBusca)
          .join(" ");
        return camposEmp.includes(empNorm);
      })
    : clientes;

  const clientesCorrespondentes = (termos.length > 0 ? clientesEscopo : clientesEscopo.slice(0, 10))
    .filter((c: any) => {
      if (termos.length === 0) return true;
      const alvo = normalizarTextoBusca(
        [
          c?.nome,
          c?.nomeCompleto,
          c?.["Nome"],
          c?.email,
          c?.telefone,
          c?.passaporte,
          c?.numeroPassaporte,
          c?.bi,
          c?.numeroBi,
        ].join(" ")
      );
      return termos.every((t) => alvo.includes(t)) || termos.some((t) => t.length >= 3 && alvo.includes(t));
    })
    .slice(0, 8)
    .map((c: any) => ({
      id: c?.id ?? null,
      nome: c?.nome ?? c?.nomeCompleto ?? c?.["Nome"] ?? null,
      empresa: c?.empresa ?? c?.empresaNome ?? c?.["Empresa"] ?? null,
      email: c?.email ?? null,
      telefone: c?.telefone ?? null,
      passaporte: c?.passaporte ?? c?.numeroPassaporte ?? c?.["Passaporte"] ?? null,
      validadePassaporte: c?.validadePassaporte ?? c?.["Validade Passaporte"] ?? null,
      bi: c?.bi ?? c?.numeroBi ?? c?.["BI"] ?? null,
      validadeBi: c?.validadeBi ?? c?.["Validade BI"] ?? null,
    }));

  const idsClientesAlvo = new Set(
    clientesCorrespondentes.map((c) => String(c.id ?? "").trim()).filter(Boolean)
  );
  const nomesClientesAlvo = clientesCorrespondentes
    .map((c) => normalizarTextoBusca(c.nome))
    .filter(Boolean);

  const pedidosRelevantes = [...(Array.isArray(pedidos) ? pedidos : [])]
    .filter((p) => {
      const cliIds = Array.isArray(p.Cliente)
        ? (p.Cliente as unknown[]).map((id) => String(id ?? "").trim())
        : p.clienteId
        ? [String(p.clienteId).trim()]
        : [];
      const bateId = cliIds.some((id) => id && idsClientesAlvo.has(id));
      const textoPedido = normalizarTextoBusca(
        [
          p.ClienteNome,
          p.clienteNome,
          p.passageiro,
          p.nomePassageiro,
          p.pnr,
          p.codigoInterno,
          p.numeroBilhete,
          p["Número do Bilhete"],
          p.origem,
          p.destino,
          p.Notas,
        ].join(" ")
      );
      const bateNomeCliente = nomesClientesAlvo.some((n) => n && textoPedido.includes(n));
      const bateTermo = termos.length > 0 && termos.some((t) => t.length >= 2 && textoPedido.includes(t));
      const bateEmpresa = empNorm ? textoPedido.includes(empNorm) : false;

      if (termos.length > 0) {
        return bateId || bateNomeCliente || bateTermo;
      }
      if (empNorm) {
        return bateEmpresa;
      }
      return true;
    })
    .sort((a, b) => extrairDataOrdenacaoPedido(b) - extrairDataOrdenacaoPedido(a))
    .slice(0, 12)
    .map((p) => {
      const bilhetesArr = Array.isArray(p.Bilhetes)
        ? p.Bilhetes
        : Array.isArray(p.Bilhete)
        ? p.Bilhete
        : [];
      return {
        id: p.id ?? null,
        criadoEm: p.criadoEm ?? null,
        dataIda: p["Data de Ida"] ?? p.dataIda ?? null,
        dataRegresso: p["Data de Regresso"] ?? p.dataRegresso ?? null,
        vooIda: p["Voo Ida"] ?? p.vooIda ?? null,
        vooRegresso: p["Voo Regresso"] ?? p.vooRegresso ?? null,
        clienteNome: p.ClienteNome ?? p.clienteNome ?? null,
        statusPedido: p["Status do Pedido"] ?? p.statusPedido ?? null,
        estadoOperacional: p["Estado Operacional"] ?? p.estadoOperacional ?? null,
        statusPagamento: p["Status de Pagamento"] ?? p.statusPagamento ?? null,
        precoVendaAoa: p["Preço de Venda (AOA)"] ?? p.precoVenda ?? null,
        valorPagoAoa: p["Valor Pago (AOA)"] ?? p.valorPago ?? null,
        saldoDevedor: p["Saldo Devedor"] ?? null,
        numeroBilhete: p.numeroBilhete ?? p["Número do Bilhete"] ?? null,
        bilhetesAnexosCount: bilhetesArr.length,
        notas: p.Notas ?? p.notas ?? null,
      };
    });

  const pedeComprasOuHistorico =
    /\b(comprou|compra|compras|bilhete|bilhetes|passagem|passagens|voo|voos|pedido|pedidos|historico|histórico|ultima|última|quando|pagou|pagamento|fatura|faturas)\b/i.test(
      pNorm
    );

  return {
    pedeComprasOuHistorico,
    json: JSON.stringify({
      pergunta,
      empresaEscopo: empresa ?? null,
      clientesEncontrados: clientesCorrespondentes,
      pedidosEncontrados: pedidosRelevantes,
      totalPedidosEncontrados: pedidosRelevantes.length,
      ...(pedeComprasOuHistorico ? {} : { resumoConformidade: resumo, documentosEmRisco }),
    }),
  };
}

export async function responderPerguntaConformidade(
  clientes: ClienteCRM[],
  pedido: PedidoAssistenteConformidade = {}
): Promise<RespostaAssistenteConformidade> {
  const agora = pedido.agora ?? new Date();
  const resumo = ferramentaResumoConformidadeB2B(clientes, {
    empresa: pedido.empresa,
    diasLimite: pedido.diasLimite,
    agora,
  });

  const limiteItens =
    typeof pedido.limiteItens === "number" && pedido.limiteItens > 0
      ? Math.min(pedido.limiteItens, 25)
      : 15;

  const lista = ferramentaListarDocumentosEmRisco(clientes, {
    empresa: pedido.empresa,
    estado: pedido.estado ?? "todos",
    tipoDoc: pedido.tipoDoc ?? "todos",
    limite: limiteItens,
    agora,
  });

  const perguntaLimpa = (pedido.pergunta || "").trim();
  const tomDesejado: "rh" | "conversa" = /\b(rh|aviso|rascunho)\b/i.test(perguntaLimpa)
    ? "rh"
    : "conversa";

  const baseRespostaLocal = gerarRespostaDeterministicaConformidade(
    resumo,
    lista.documentos,
    perguntaLimpa
  );

  // Caso 1: Abertura sem pergunta -> resumo rápido da conta/geral
  if (!perguntaLimpa) {
    const formatada = await formatarRespostaNatural({
      textoBase: baseRespostaLocal,
      contextoFactos: baseRespostaLocal,
      tom: tomDesejado,
    historico: pedido.historico,
    });
    return {
      resposta: formatada.texto || baseRespostaLocal,
      modo: formatada.usouIa ? "ia_gratuita" : "local_sem_tokens",
      ...(formatada.usouIa ? { modelo: formatada.provedor || "gemini" } : {}),
      resumo,
      documentosEmRisco: lista.documentos,
    };
  }

  // Monta fallback local determinístico (usado nos testes sem chave de API ou se a rede falhar)
  const fichasPassageiro = buscarPassageiroPorNome(
    clientes,
    pedido.empresa,
    perguntaLimpa,
    agora
  );
  const pLowerFoco = perguntaLimpa.toLowerCase();
  const termosBuscaPessoa = extrairTermosNomePergunta(perguntaLimpa);
  const pareceConsultaPessoaEspecifica =
    (/\b(do|da|de|dos|das|cliente|passageiro)\s+[a-záàâãéêíóôõúç]{2,}/i.test(perguntaLimpa) ||
      /\b(verifique|verificar|veja|ver|consultar|consulta)\b/i.test(perguntaLimpa) ||
      termosBuscaPessoa.length > 0) &&
    termosBuscaPessoa.length > 0 &&
    !/^\s*quem\b/i.test(perguntaLimpa);

  const pedeResumoGeralExplicitamente =
    pLowerFoco.includes("resumo") ||
    pLowerFoco.includes("panorama") ||
    pLowerFoco.includes("lista") ||
    pLowerFoco.includes("listar");
  const pedeRascunhoOuAviso =
    pLowerFoco.includes("rh") ||
    pLowerFoco.includes("aviso") ||
    pLowerFoco.includes("rascunho") ||
    pLowerFoco.includes("mensagem") ||
    pLowerFoco.includes("whatsapp");
  const contextoAmploEfetivo =
    pedeRascunhoOuAviso || (pedeResumoGeralExplicitamente && !pareceConsultaPessoaEspecifica);

  const ctxMemoria = montarContextoJsonAssistente({
    pergunta: perguntaLimpa,
    empresa: pedido.empresa,
    clientes,
    pedidos: Array.isArray(pedido.pedidos) ? pedido.pedidos : [],
    resumo,
    documentosEmRisco: lista.documentos,
  });

  const pedeRadarViagens = /\b(viaja|viajam|pr[oó]ximos?\s+\d*\s*dias?|check-?in)\b/i.test(pLowerFoco);
  const pedeRadarSaldos = /\b(saldo|devedor|em\s+aberto|pendentes?\s+de\s+pagamento)\b/i.test(pLowerFoco);
  const pedeOperacionalEspecifico = pedeRadarViagens || pedeRadarSaldos ||
    /\b(comprou|compra|compras|passagem|passagens|voo|voos|pedido|pedidos|historico|histórico|ultima\s+vez|última\s+vez|hotel|hoteis|hotéis|visto|vistos|seguro|seguros|pagou|pagamento|fatura|faturas)\b/i.test(
      pLowerFoco
    ) ||
    (/\bbilhete(s)?\b/i.test(pLowerFoco) &&
      /\b(comprou|compra|emitido|emissao|emissão|pedido|registado|voo|viagem|ultima|última|quando)\b/i.test(
        pLowerFoco
      ));

  let fallbackLocal: string;
  if (pedeOperacionalEspecifico) {
    const peds360 = pedido.contexto360?.pedidosBilhetes;
    let parsedMem: any = null;
    try {
      parsedMem = JSON.parse(ctxMemoria.json);
    } catch {}
    const pedsLista =
      Array.isArray(peds360) && peds360.length > 0
        ? peds360
        : Array.isArray(parsedMem?.pedidosEncontrados)
        ? parsedMem.pedidosEncontrados
        : [];
    const clisLista =
      Array.isArray(pedido.contexto360?.clientesEncontrados) &&
      pedido.contexto360!.clientesEncontrados.length > 0
        ? pedido.contexto360!.clientesEncontrados
        : Array.isArray(parsedMem?.clientesEncontrados)
        ? parsedMem.clientesEncontrados
        : [];
    const alvoNome =
      clisLista.map((c: any) => c.nome).filter(Boolean).join(", ") ||
      termosBuscaPessoa.join(" ") ||
      pedido.empresa ||
      "escopo atual";

    if (/\b(hotel|hoteis|hotéis)\b/i.test(pLowerFoco)) {
      const hoteis = pedido.contexto360?.reservasHotel ?? [];
      fallbackLocal =
        hoteis.length > 0
          ? [
              `Reservas de hotel encontradas (${alvoNome}):`,
              ...hoteis.map(
                (h) =>
                  `• ${h.nomeHospede} — ${h.hotelNome} (${h.cidadePais}) | Check-in: ${h.checkIn || "—"} | Estado: ${h.status} (${h.pagamentoStatus})`
              ),
            ].join("\n")
          : `Não consta nenhuma reserva de hotel registada para ${alvoNome} no CRM.`;
    } else if (/\b(visto|vistos)\b/i.test(pLowerFoco)) {
      const vistos = pedido.contexto360?.vistos ?? [];
      fallbackLocal =
        vistos.length > 0
          ? [
              `Processos de visto encontrados (${alvoNome}):`,
              ...vistos.map(
                (v) =>
                  `• ${v.nomeCliente} — Destino: ${v.paisDestino} (${v.tipoVisto}) | Estado: ${v.status} | Viagem: ${v.dataViagem || "—"}`
              ),
            ].join("\n")
          : `Não consta nenhum processo de visto registado para ${alvoNome} no CRM.`;
    } else if (pedsLista.length > 0) {
      const linhas = pedsLista.slice(0, 8).map((p: any, idx: number) => {
        const dt = p.dataEmissao || p.dataIda || p.criadoEm || "sem data";
        const bil = p.numeroBilhete || p.pnr || p.codigoInterno || "sem nº bilhete";
        const rotaVoo = [p.rota, p.vooIda].filter(Boolean).join(" · ") || "sem rota/voo";
        const st = [p.statusPedido, p.statusPagamento].filter(Boolean).join(" / ");
        return `${idx + 1}. ${p.clienteNome || alvoNome} — Data: ${dt} | Ref/Bilhete: ${bil} | Rota/Voo: ${rotaVoo} | Estado: ${st}`;
      });
      fallbackLocal = [`Histórico de pedidos e bilhetes (${alvoNome}):`, ...linhas].join("\n");
    } else {
      fallbackLocal =
        clisLista.length > 0
          ? `Encontrámos a ficha de ${alvoNome} no CRM, mas não consta nenhum pedido ou bilhete emitido em nome deste cliente até ao momento.`
          : `Não foi encontrado nenhum pedido ou bilhete registado para "${alvoNome}" no escopo selecionado.`;
    }
  } else if (fichasPassageiro.length > 0) {
    fallbackLocal = contextoAmploEfetivo
      ? ["Ficha documental do passageiro:", ...fichasPassageiro, "", baseRespostaLocal].join("\n")
      : ["Ficha documental do passageiro:", ...fichasPassageiro].join("\n");
  } else if (pareceConsultaPessoaEspecifica && !pedeResumoGeralExplicitamente && !pedeRascunhoOuAviso) {
    fallbackLocal = [
      "Ficha documental do passageiro:",
      `• Nenhum passageiro encontrado para "${termosBuscaPessoa.join(" ")}" no escopo selecionado.`,
    ].join("\n");
  } else {
    fallbackLocal = baseRespostaLocal;
  }

  // Monta payload JSON 360 unificado para o LLM raciocinar com precisão total
  let parsedMemoria: any = {};
  try {
    parsedMemoria = JSON.parse(ctxMemoria.json);
  } catch {}

  const payloadUnificadoJson = JSON.stringify({
    escopoSelecionadoNaTela: pedido.empresa ?? "Todas as contas / Geral",
    ...(pedido.contexto360
      ? { dadosCrm360: pedido.contexto360 }
      : {
          clientesEncontrados: parsedMemoria.clientesEncontrados ?? [],
          pedidosBilhetes: parsedMemoria.pedidosEncontrados ?? [],
        }),
    fichasDocumentaisCalculadas: fichasPassageiro,
    resumoConformidadeEscopo: resumo,
    amostraDocumentosEmRiscoEscopo: lista.documentos.slice(0, 12),
  });

  const respostaIa = await gerarRespostaAssistenteCrm({
    pergunta: perguntaLimpa,
    contextoJson: payloadUnificadoJson,
    fallbackTexto: fallbackLocal,
    tom: tomDesejado,
    historico: pedido.historico,
  });

  return {
    resposta: respostaIa.texto || fallbackLocal,
    modo: respostaIa.usouIa ? "ia_gratuita" : "local_sem_tokens",
    ...(respostaIa.usouIa ? { modelo: respostaIa.provedor || "gemini" } : {}),
    resumo,
    documentosEmRisco: lista.documentos,
  };
}

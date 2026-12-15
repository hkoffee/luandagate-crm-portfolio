/* eslint-disable @typescript-eslint/no-explicit-any */

export type FiltrosExportacaoContabilidade = {
  empresaFiltro: string;
  pagamentoFiltro: string;
  mesFiltro: string;
  busca?: string;
};

function extrairIsoData(val: any): string {
  if (!val) return "";
  if (typeof val === "object" && val.inicio) return String(val.inicio).slice(0, 10);
  return String(val).slice(0, 10);
}

function formatarDiaCsv(val: any): string {
  const iso = extrairIsoData(val);
  return iso && iso.length >= 10 ? iso.split("-").reverse().join("/") : "";
}

function limparNomePaxCsv(p: any): string {
  const raw =
    p.ClienteNome ||
    p.Requerente ||
    p["Titulo do Pedido"] ||
    p["Referência"] ||
    "Passageiro";
  return String(raw).replace(/\s*\([A-Z0-9]{4,8}\)\s*$/i, "").trim();
}

function formatarNumeroExcelPt(valor: number): string {
  const n = Number(valor) || 0;
  return n.toFixed(2).replace(".", ",");
}

function escaparCelulaCsv(valor: unknown): string {
  const str = valor == null ? "" : String(valor);
  if (/[;"\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function slugificarSegmento(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 36);
}

export function gerarNomeFicheiroContabilidade(
  filtros: FiltrosExportacaoContabilidade,
  dataRefIso: string = new Date().toISOString().slice(0, 10)
): string {
  const partes = ["Contabilidade_LuandaGate"];

  if (filtros.empresaFiltro && filtros.empresaFiltro !== "todas") {
    partes.push(
      filtros.empresaFiltro === "__particular__"
        ? "Particulares"
        : slugificarSegmento(filtros.empresaFiltro)
    );
  }

  if (filtros.mesFiltro && filtros.mesFiltro !== "todos") {
    partes.push(filtros.mesFiltro);
  }

  if (filtros.pagamentoFiltro && filtros.pagamentoFiltro !== "todos") {
    const mapaStatus: Record<string, string> = {
      pago: "Pagos",
      parcial: "Parciais",
      nao_pago: "Nao_Pagos",
    };
    partes.push(mapaStatus[filtros.pagamentoFiltro] || slugificarSegmento(filtros.pagamentoFiltro));
  }

  partes.push(dataRefIso);
  return `${partes.join("_")}.csv`;
}

export function gerarCsvContabilidade(pedidos: any[]): string {
  const cabecalho = [
    "Data de Emissão",
    "Ref. Interna",
    "Passageiro",
    "Empresa",
    "PNR",
    "Nº do Bilhete",
    "Preço de Venda (AOA)",
    "Custo Fornecedor (AOA)",
    "Margem Bruta (AOA)",
    "Valor Pago (AOA)",
    "Saldo Pendente (AOA)",
    "Estado de Pagamento",
    "Comprovativos",
  ];

  let totalVenda = 0;
  let totalCusto = 0;
  let totalLucro = 0;
  let totalPago = 0;
  let totalPendente = 0;

  const linhas = pedidos.map((p) => {
    const dataEmissao = formatarDiaCsv(
      p["Data de Emissão"] || p["Data de Solicitação"] || p.criadoEm
    );
    const refInterna = String(p["Referência"] || "");
    const passageiro = limparNomePaxCsv(p);
    const empRaw = String(p.Empresa || "").trim();
    const empresa =
      empRaw && !["geral", "particular", "n/a", "-"].includes(empRaw.toLowerCase())
        ? empRaw
        : "Particular";
    const pnr = String(p["PNR/Ref"] || "");
    const numBilhete = String(p["Número do Bilhete"] || "");

    const venda = Number(p["Preço de Venda (AOA)"]) || 0;
    const custo = Number(p["Custo Fornecedor (AOA)"]) || 0;
    const lucro = venda - custo;

    const stRaw = String(p["Status de Pagamento"] || "Não Pago");
    const stLower = stRaw.toLowerCase();
    const isPago = stLower.includes("pago") && !stLower.includes("não");
    const pago = isPago
      ? Math.max(Number(p["Valor Pago (AOA)"]) || 0, venda)
      : Number(p["Valor Pago (AOA)"]) || 0;
    const pendente = Math.max(0, venda - pago);

    const comprovativos = p.Comprovativo || p.Faturas || [];
    const qtdComp = Array.isArray(comprovativos) ? comprovativos.length : 0;

    totalVenda += venda;
    totalCusto += custo;
    totalLucro += lucro;
    totalPago += pago;
    totalPendente += pendente;

    return [
      dataEmissao,
      refInterna,
      passageiro,
      empresa,
      pnr,
      numBilhete,
      formatarNumeroExcelPt(venda),
      formatarNumeroExcelPt(custo),
      formatarNumeroExcelPt(lucro),
      formatarNumeroExcelPt(pago),
      formatarNumeroExcelPt(pendente),
      isPago ? "Pago" : stRaw,
      qtdComp > 0 ? `Sim (${qtdComp})` : "Não",
    ]
      .map(escaparCelulaCsv)
      .join(";");
  });

  const linhaTotais = [
    "TOTAIS",
    `${pedidos.length} registo(s)`,
    "",
    "",
    "",
    "",
    formatarNumeroExcelPt(totalVenda),
    formatarNumeroExcelPt(totalCusto),
    formatarNumeroExcelPt(totalLucro),
    formatarNumeroExcelPt(totalPago),
    formatarNumeroExcelPt(totalPendente),
    "",
    "",
  ]
    .map(escaparCelulaCsv)
    .join(";");

  // BOM UTF-8 (\uFEFF) garante acentuação correta ao abrir diretamente no Microsoft Excel
  return `\uFEFF${[cabecalho.map(escaparCelulaCsv).join(";"), ...linhas, linhaTotais].join("\r\n")}`;
}

export function descarregarCsvContabilidade(
  pedidos: any[],
  filtros: FiltrosExportacaoContabilidade
): string {
  const conteudo = gerarCsvContabilidade(pedidos);
  const nomeFicheiro = gerarNomeFicheiroContabilidade(filtros);
  const blob = new Blob([conteudo], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", nomeFicheiro);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return nomeFicheiro;
}

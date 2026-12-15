/* eslint-disable @typescript-eslint/no-explicit-any */

export type StatusPagamentoNormalizado = "Pago" | "Parcial" | "Não Pago";

export function normalizarValorMonetario(raw: unknown): number {
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? Math.max(0, Number(raw.toFixed(2))) : 0;
  }
  const limpo = String(raw ?? "")
    .replace(/\s+/g, "")
    .replace(/\./g, "")
    .replace(",", ".")
    .replace(/[^0-9.-]/g, "");
  const n = Number(limpo);
  return Number.isFinite(n) ? Math.max(0, Number(n.toFixed(2))) : 0;
}

export function calcularEstadoPagamento(
  precoVenda: number,
  valorPago: number
): {
  statusPagamento: StatusPagamentoNormalizado;
  valorPago: number;
  saldoPendente: number;
} {
  const venda = normalizarValorMonetario(precoVenda);
  const pagoBruto = normalizarValorMonetario(valorPago);

  if (pagoBruto <= 0) {
    return {
      statusPagamento: "Não Pago",
      valorPago: 0,
      saldoPendente: venda,
    };
  }

  if (venda > 0 && pagoBruto >= venda) {
    return {
      statusPagamento: "Pago",
      valorPago: venda,
      saldoPendente: 0,
    };
  }

  if (venda === 0 && pagoBruto > 0) {
    return {
      statusPagamento: "Pago",
      valorPago: pagoBruto,
      saldoPendente: 0,
    };
  }

  return {
    statusPagamento: "Parcial",
    valorPago: pagoBruto,
    saldoPendente: Number(Math.max(0, venda - pagoBruto).toFixed(2)),
  };
}

export function obterResumoLinhaFinanceira(p: any): {
  venda: number;
  custo: number;
  lucro: number;
  pago: number;
  pendente: number;
  statusNormalizado: StatusPagamentoNormalizado;
} {
  const venda = normalizarValorMonetario(p?.["Preço de Venda (AOA)"]);
  const custo = normalizarValorMonetario(p?.["Custo Fornecedor (AOA)"]);
  const lucro = Number((venda - custo).toFixed(2));

  const stRaw = String(p?.["Status de Pagamento"] || "Não Pago").toLowerCase();
  const marcadoPago = stRaw.includes("pago") && !stRaw.includes("não");
  const valorPagoRegistrado = normalizarValorMonetario(p?.["Valor Pago (AOA)"]);

  const pago = marcadoPago
    ? Math.max(valorPagoRegistrado, venda)
    : valorPagoRegistrado;

  const pendente = Number(Math.max(0, venda - pago).toFixed(2));

  let statusNormalizado: StatusPagamentoNormalizado = "Não Pago";
  if (marcadoPago || (venda > 0 && pago >= venda)) {
    statusNormalizado = "Pago";
  } else if (pago > 0 || stRaw.includes("parcial")) {
    statusNormalizado = "Parcial";
  }

  return {
    venda,
    custo,
    lucro,
    pago,
    pendente,
    statusNormalizado,
  };
}

export type ExtratoEmpresaItem = {
  empresa: string;
  isParticular: boolean;
  totalBilhetes: number;
  bilhetesPagos: number;
  bilhetesPendentesCount: number;
  totalEmitido: number;
  totalPago: number;
  saldoAberto: number;
  totalCusto: number;
  totalLucro: number;
  pedidosPendentes: any[];
  todosPedidos: any[];
};

const EMPRESAS_IGNORADAS = new Set([
  "",
  "geral",
  "particular",
  "particulares",
  "individual",
  "sem empresa",
  "n/a",
  "none",
  "-",
]);

export function agruparExtratoPorEmpresa(
  pedidos: any[],
  opcoes: { incluirParticulares?: boolean } = {}
): ExtratoEmpresaItem[] {
  const mapa = new Map<string, ExtratoEmpresaItem>();

  for (const p of pedidos) {
    const empRaw = String(p?.Empresa || "").trim();
    const isParticular = !empRaw || EMPRESAS_IGNORADAS.has(empRaw.toLowerCase());
    if (isParticular && !opcoes.incluirParticulares) {
      continue;
    }

    const nomeChave = isParticular ? "Particulares (Sem Empresa)" : empRaw;
    const chaveNorm = nomeChave.toLowerCase();
    const resumo = obterResumoLinhaFinanceira(p);

    let grupo = mapa.get(chaveNorm);
    if (!grupo) {
      grupo = {
        empresa: nomeChave,
        isParticular,
        totalBilhetes: 0,
        bilhetesPagos: 0,
        bilhetesPendentesCount: 0,
        totalEmitido: 0,
        totalPago: 0,
        saldoAberto: 0,
        totalCusto: 0,
        totalLucro: 0,
        pedidosPendentes: [],
        todosPedidos: [],
      };
      mapa.set(chaveNorm, grupo);
    }

    grupo.totalBilhetes += 1;
    grupo.totalEmitido = Number((grupo.totalEmitido + resumo.venda).toFixed(2));
    grupo.totalPago = Number((grupo.totalPago + resumo.pago).toFixed(2));
    grupo.saldoAberto = Number((grupo.saldoAberto + resumo.pendente).toFixed(2));
    grupo.totalCusto = Number((grupo.totalCusto + resumo.custo).toFixed(2));
    grupo.totalLucro = Number((grupo.totalLucro + resumo.lucro).toFixed(2));
    grupo.todosPedidos.push(p);

    if (resumo.statusNormalizado === "Pago") {
      grupo.bilhetesPagos += 1;
    } else {
      grupo.bilhetesPendentesCount += 1;
      grupo.pedidosPendentes.push(p);
    }
  }

  return Array.from(mapa.values()).sort((a, b) => {
    if (b.saldoAberto !== a.saldoAberto) return b.saldoAberto - a.saldoAberto;
    if (b.totalEmitido !== a.totalEmitido) return b.totalEmitido - a.totalEmitido;
    return a.empresa.localeCompare(b.empresa);
  });
}

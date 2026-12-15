import { describe, it, expect } from "vitest";
import {
  calcularEstadoPagamento,
  normalizarValorMonetario,
  obterResumoLinhaFinanceira,
} from "@/lib/contabilidade-helpers";

describe("Helpers Financeiros de Contabilidade (Parcial & Edição)", () => {
  it("normaliza valores monetários formatados ou numéricos sem NaN", () => {
    expect(normalizarValorMonetario("450.000,50")).toBe(450000.5);
    expect(normalizarValorMonetario(125000)).toBe(125000);
    expect(normalizarValorMonetario(-500)).toBe(0);
    expect(normalizarValorMonetario("")).toBe(0);
  });

  it("calcula corretamente Não Pago, Parcial e Pago conforme o valor recebido", () => {
    expect(calcularEstadoPagamento(500000, 0)).toEqual({
      statusPagamento: "Não Pago",
      valorPago: 0,
      saldoPendente: 500000,
    });

    expect(calcularEstadoPagamento(500000, 200000)).toEqual({
      statusPagamento: "Parcial",
      valorPago: 200000,
      saldoPendente: 300000,
    });

    expect(calcularEstadoPagamento(500000, 500000)).toEqual({
      statusPagamento: "Pago",
      valorPago: 500000,
      saldoPendente: 0,
    });

    expect(calcularEstadoPagamento(500000, 600000)).toEqual({
      statusPagamento: "Pago",
      valorPago: 500000,
      saldoPendente: 0,
    });
  });

  it("resume corretamente linha financeira com pagamento parcial e margem", () => {
    const resumo = obterResumoLinhaFinanceira({
      "Preço de Venda (AOA)": 480000,
      "Custo Fornecedor (AOA)": 410000,
      "Valor Pago (AOA)": 180000,
      "Status de Pagamento": "Parcial",
    });

    expect(resumo).toEqual({
      venda: 480000,
      custo: 410000,
      lucro: 70000,
      pago: 180000,
      pendente: 300000,
      statusNormalizado: "Parcial",
    });
  });
});

import { agruparExtratoPorEmpresa } from "@/lib/contabilidade-helpers";

describe("Extrato Financeiro Consolidado por Empresa", () => {
  const pedidosAmostra = [
    {
      id: "1",
      Empresa: "Empresa Alpha",
      "Preço de Venda (AOA)": 500000,
      "Custo Fornecedor (AOA)": 420000,
      "Valor Pago (AOA)": 200000,
      "Status de Pagamento": "Parcial",
    },
    {
      id: "2",
      Empresa: "Empresa Alpha",
      "Preço de Venda (AOA)": 300000,
      "Custo Fornecedor (AOA)": 260000,
      "Valor Pago (AOA)": 300000,
      "Status de Pagamento": "Pago",
    },
    {
      id: "3",
      Empresa: "Sonangol EP",
      "Preço de Venda (AOA)": 900000,
      "Custo Fornecedor (AOA)": 780000,
      "Valor Pago (AOA)": 0,
      "Status de Pagamento": "Não Pago",
    },
    {
      id: "4",
      Empresa: null,
      "Preço de Venda (AOA)": 250000,
      "Custo Fornecedor (AOA)": 200000,
      "Valor Pago (AOA)": 0,
      "Status de Pagamento": "Não Pago",
    },
  ];

  it("agrupa totais por empresa, ordena por maior saldo em aberto e separa bilhetes pendentes", () => {
    const extratos = agruparExtratoPorEmpresa(pedidosAmostra);
    expect(extratos).toHaveLength(2);

    // Sonangol EP tem 900.000 em aberto -> surge primeiro
    expect(extratos[0].empresa).toBe("Sonangol EP");
    expect(extratos[0].totalEmitido).toBe(900000);
    expect(extratos[0].totalPago).toBe(0);
    expect(extratos[0].saldoAberto).toBe(900000);
    expect(extratos[0].pedidosPendentes).toHaveLength(1);

    // Empresa Alpha tem 800.000 emitido, 500.000 pago, 300.000 em aberto (1 pago + 1 parcial pendente)
    expect(extratos[1].empresa).toBe("Empresa Alpha");
    expect(extratos[1].totalBilhetes).toBe(2);
    expect(extratos[1].bilhetesPagos).toBe(1);
    expect(extratos[1].bilhetesPendentesCount).toBe(1);
    expect(extratos[1].totalEmitido).toBe(800000);
    expect(extratos[1].totalPago).toBe(500000);
    expect(extratos[1].saldoAberto).toBe(300000);
    expect(extratos[1].pedidosPendentes).toHaveLength(1);
    expect(extratos[1].pedidosPendentes[0].id).toBe("1");
  });

  it("permite incluir clientes particulares quando solicitado", () => {
    const comParticulares = agruparExtratoPorEmpresa(pedidosAmostra, { incluirParticulares: true });
    expect(comParticulares).toHaveLength(3);
    expect(comParticulares.some((e) => e.isParticular && e.saldoAberto === 250000)).toBe(true);
  });
});

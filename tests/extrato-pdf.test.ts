import { describe, it, expect } from "vitest";
import { agruparExtratoPorEmpresa } from "@/lib/contabilidade-helpers";
import { gerarHtmlExtratoEmpresa } from "@/lib/extrato-pdf";

describe("Geração de Extrato em PDF / Impressão por Empresa", () => {
  it("gera documento HTML limpo com cabeçalho LuandaGate, resumo e bilhetes pendentes sem expor custos internos", () => {
    const extratos = agruparExtratoPorEmpresa([
      {
        id: "p-1",
        Empresa: "Empresa Alpha",
        "Data de Emissão": { inicio: "2026-11-10" },
        ClienteNome: "Amiel Nierva Bautista (LZ2GCB)",
        "PNR/Ref": "LZ2GCB",
        "Número do Bilhete": "118-2401928374",
        Rota: "LAD - LIS",
        "Preço de Venda (AOA)": 500000,
        "Custo Fornecedor (AOA)": 415000,
        "Valor Pago (AOA)": 200000,
        "Status de Pagamento": "Parcial",
      },
      {
        id: "p-2",
        Empresa: "Empresa Alpha",
        "Data de Emissão": { inicio: "2026-11-12" },
        ClienteNome: "Carlos Mendes",
        "PNR/Ref": "88KLPQ",
        "Número do Bilhete": "071-1122334455",
        "Preço de Venda (AOA)": 300000,
        "Custo Fornecedor (AOA)": 240000,
        "Valor Pago (AOA)": 300000,
        "Status de Pagamento": "Pago",
      },
    ]);

    expect(extratos).toHaveLength(1);
    const html = gerarHtmlExtratoEmpresa(extratos[0], {
      mesFiltro: "2026-11",
      emitidoPor: "Maria Contabilista",
      dataEmissaoIso: "2026-11-21",
    });

    expect(html).toContain("LuandaGate");
    expect(html).toContain("Extrato de Conta Corrente");
    expect(html).toContain("Empresa Alpha");
    expect(html).toContain("Mês de Referência: 11/2026");
    expect(html).toContain("21/11/2026");

    // Resumo da conta corrente
    expect(html).toContain("800.000,00 AOA");
    expect(html).toContain("500.000,00 AOA");
    expect(html).toContain("300.000,00 AOA");

    // Apenas o bilhete pendente aparece na tabela de pendências
    expect(html).toContain("Amiel Nierva Bautista");
    expect(html).toContain("LZ2GCB");
    expect(html).toContain("118-2401928374");
    expect(html).not.toContain("Carlos Mendes");

    // Segurança externa: nunca vaza custo de fornecedor ou margem interna
    expect(html).not.toContain("415.000");
    expect(html).not.toContain("Custo Fornecedor");
  });

  it("apresenta mensagem de conta regularizada quando não existem bilhetes pendentes", () => {
    const extratos = agruparExtratoPorEmpresa([
      {
        id: "p-3",
        Empresa: "Sonangol EP",
        "Preço de Venda (AOA)": 900000,
        "Valor Pago (AOA)": 900000,
        "Status de Pagamento": "Pago",
      },
    ]);

    const html = gerarHtmlExtratoEmpresa(extratos[0]);
    expect(html).toContain("Conta Corrente Regularizada");
    expect(html).toContain("Sonangol EP");
  });
});

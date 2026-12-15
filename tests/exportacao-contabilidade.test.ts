import { describe, it, expect } from "vitest";
import {
  gerarCsvContabilidade,
  gerarNomeFicheiroContabilidade,
} from "@/lib/exportacao-contabilidade";

describe("Exportação Excel/CSV de Contabilidade", () => {
  it("gera nome de ficheiro dinâmico consoante os filtros ativos", () => {
    expect(
      gerarNomeFicheiroContabilidade(
        { empresaFiltro: "todas", pagamentoFiltro: "todos", mesFiltro: "todos" },
        "2026-11-21"
      )
    ).toBe("Contabilidade_LuandaGate_2026-11-21.csv");

    expect(
      gerarNomeFicheiroContabilidade(
        {
          empresaFiltro: "Empresa Alpha",
          pagamentoFiltro: "nao_pago",
          mesFiltro: "2026-11",
        },
        "2026-11-21"
      )
    ).toBe("Contabilidade_LuandaGate_Empresa_Alpha_2026-11_Nao_Pagos_2026-11-21.csv");
  });

  it("gera CSV com BOM UTF-8, colunas financeiras e linha de totais correta", () => {
    const amostra = [
      {
        "Referência": "LG-0501",
        "Data de Emissão": { inicio: "2026-11-10" },
        ClienteNome: "Amiel Nierva Bautista (LZ2GCB)",
        Empresa: "Empresa Alpha",
        "PNR/Ref": "LZ2GCB",
        "Número do Bilhete": "118-2401928374",
        "Preço de Venda (AOA)": 450000,
        "Custo Fornecedor (AOA)": 390000,
        "Valor Pago (AOA)": 0,
        "Status de Pagamento": "Não Pago",
        Comprovativo: [],
      },
      {
        "Referência": "LG-0502",
        "Data de Emissão": { inicio: "2026-11-12" },
        ClienteNome: "Maria Silva",
        Empresa: null,
        "PNR/Ref": "9KLP2M",
        "Número do Bilhete": "071-2400000005",
        "Preço de Venda (AOA)": 300000,
        "Custo Fornecedor (AOA)": 250000,
        "Valor Pago (AOA)": 300000,
        "Status de Pagamento": "Pago",
        Comprovativo: [{ nome: "recibo.pdf", url: "https://exemplo.com/r.pdf", tipo: "Comprovativo" }],
      },
    ];

    const csv = gerarCsvContabilidade(amostra);
    expect(csv.startsWith("\uFEFF")).toBe(true);

    const linhas = csv.replace(/^\uFEFF/, "").split("\r\n");
    expect(linhas).toHaveLength(4);

    expect(linhas[1]).toContain("10/11/2026;LG-0501;Amiel Nierva Bautista;Empresa Alpha;LZ2GCB;118-2401928374;450000,00;390000,00;60000,00;0,00;450000,00;Não Pago;Não");
    expect(linhas[2]).toContain("12/11/2026;LG-0502;Maria Silva;Particular;9KLP2M;071-2400000005;300000,00;250000,00;50000,00;300000,00;0,00;Pago;Sim (1)");
    expect(linhas[3]).toContain("TOTAIS;2 registo(s);;;;;750000,00;640000,00;110000,00;300000,00;450000,00;;");
  });
});

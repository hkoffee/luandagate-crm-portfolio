import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/pedidosHelpers", () => ({
  extrairPax: (p: any) => p._pax ?? "Sem nome",
  extrairEmpresa: (p: any) => p._empresa ?? "",
  refDe: (p: any) => p._pnr ?? "—",
  obterPreco: (p: any) => p._valor ?? 0,
  statusPgto: (p: any) => (p._pago ? "Pago" : "Não Pago"),
  obterDatasViagem: (p: any) => ({
    dataIda: p._dataIda ?? "",
    dataVolta: p._dataVolta ?? "",
  }),
}));

import {
  formatarISO,
  extrairCodigosIATA,
  gerarEventosCalendario,
  construirGrelhaMensal,
  construirGrelhaSemanal,
  resumirTrechoPilula,
} from "@/lib/calendarioHelpers";

describe("calendarioHelpers", () => {
  it("formatarISO formata data com zero à esquerda em mês e dia", () => {
    expect(formatarISO(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(formatarISO(new Date(2026, 10, 27))).toBe("2026-11-27");
  });

  it("extrairCodigosIATA extrai códigos de 3 letras e ignora NBJ e LAD", () => {
    expect(extrairCodigosIATA("NBJ/LIS/NBJ")).toEqual(["LIS"]);
    expect(extrairCodigosIATA("lad - opo / mad")).toEqual(["OPO", "MAD"]);
    expect(extrairCodigosIATA("")).toEqual([]);
  });

  it("construirGrelhaMensal devolve múltiplos de 7 começando na segunda-feira", () => {
    // Novembro de 2026 começa num Domingo (dia 1) -> 6 dias de Outubro antes
    const celulas = construirGrelhaMensal(2026, 10);
    expect(celulas.length % 7).toBe(0);
    expect(celulas.length).toBe(42);
    expect(celulas[0]).toEqual({ dataISO: "2026-10-26", diaNumero: 26, mesAtual: false });
    expect(celulas[6]).toEqual({ dataISO: "2026-11-01", diaNumero: 1, mesAtual: true });
    expect(celulas.filter((c) => c.mesAtual)).toHaveLength(30);
  });

  it("gerarEventosCalendario cria ida e volta, remove sufixo (PNR) e evita volta duplicada no mesmo dia", () => {
    const eventos = gerarEventosCalendario([
      {
        id: 10,
        _pnr: "ABC123",
        _pax: "Maria Silva (ABC123)",
        _empresa: "ACME LDA",
        "Rota": "NBJ/LIS/NBJ",
        "Companhia Aérea": "TAAG",
        _pago: true,
        _valor: 450000,
        _dataIda: "2026-11-28",
        _dataVolta: "2026-12-05",
      },
      {
        id: 11,
        _pnr: "XYZ999",
        _pax: "João Costa",
        "Rota": "NBJ/DXB",
        "Companhia Aérea": "Emirates",
        _pago: false,
        _valor: 0,
        _dataIda: "2026-11-29",
        _dataVolta: "2026-11-29",
      },
      {
        id: 12,
        _pnr: "INV000",
        _pax: "Sem Data",
        _dataIda: "28/11/2026",
        _dataVolta: "",
      },
    ]);

    expect(eventos).toHaveLength(3);
    expect(eventos[0]).toMatchObject({
      chave: "10-ida-2026-11-28",
      sentido: "ida",
      passageiro: "Maria Silva",
      empresa: "ACME LDA",
      isPago: true,
      valor: 450000,
    });
    expect(eventos[1]).toMatchObject({
      chave: "10-volta-2026-12-05",
      sentido: "volta",
      passageiro: "Maria Silva",
    });
    expect(eventos[2]).toMatchObject({
      chave: "11-ida-2026-11-29",
      sentido: "ida",
      isPago: false,
    });
  });

  it("construirGrelhaSemanal devolve os 7 dias da semana de segunda a domingo", () => {
    // 2026-11-27 é Sexta-feira -> semana de 23/11 (Seg) a 29/11 (Dom)
    const semana = construirGrelhaSemanal("2026-11-27");
    expect(semana).toHaveLength(7);
    expect(semana[0]).toEqual({ dataISO: "2026-11-23", diaNumero: 23, mesAtual: true });
    expect(semana[6]).toEqual({ dataISO: "2026-11-29", diaNumero: 29, mesAtual: true });
  });

  it("resumirTrechoPilula indica direcao em relacao a Luanda (→Destino / Origem→)", () => {
    expect(resumirTrechoPilula("NBJ/BEY/NBJ", "ida")).toBe("→BEY");
    expect(resumirTrechoPilula("NBJ/BEY/NBJ", "volta")).toBe("BEY→");
    expect(resumirTrechoPilula("CAI/NBJ/CAI", "ida")).toBe("CAI→");
    expect(resumirTrechoPilula("CAI/NBJ/CAI", "volta")).toBe("→CAI");
    expect(resumirTrechoPilula("LIS/MAD", "ida")).toBe("LIS→MAD");
    expect(resumirTrechoPilula("", "ida")).toBe("Voo");
  });
});

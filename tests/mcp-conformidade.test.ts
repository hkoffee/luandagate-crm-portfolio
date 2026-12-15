import { describe, expect, it } from "vitest";
import {
  ferramentaResumoConformidadeB2B,
  ferramentaListarDocumentosEmRisco,
  ferramentaResumoContaB2B,
} from "@/lib/mcp-conformidade";
import type { ClienteCRM } from "@/lib/clientes-helpers";

const baseClientes: ClienteCRM[] = [
  {
    id: "1",
    "Nome do Cliente": "Ana Pascoal",
    Empresa: "Sociedade Mineira do Lulo",
    "Nº do Passaporte": "N001122",
    "Validade do Passaporte": "2026-06-01",
  },
  {
    id: "2",
    "Nome do Cliente": "Carlos Neto",
    Empresa: "Sociedade Mineira do Lulo",
    "Nº do BI": "004567891LA042",
    "Validade do BI": "2027-01-02",
  },
  {
    id: "3",
    "Nome do Cliente": "Marta Silva",
    Empresa: "Outra Empresa SA",
    "Nº do Passaporte": "N998877",
    "Validade do Passaporte": "2028-10-10",
  },
];

describe("Ferramentas MCP de Conformidade Documental & B2B", () => {
  const hoje = new Date("2026-12-11T12:00:00Z");

  it("calcula resumo de conformidade filtrado pela empresa", () => {
    const resumo = ferramentaResumoConformidadeB2B(baseClientes, {
      empresa: "Sociedade Mineira do Lulo",
      agora: hoje,
    });

    expect(resumo.totalPassageirosNoEscopo).toBe(2);
    expect(resumo.expirados).toBe(1);
    expect(resumo.criticos30d).toBe(1);
    expect(resumo.totalEmRisco).toBe(2);
  });

  it("filtra documentos em risco por estado e tipoDoc", () => {
    const lista = ferramentaListarDocumentosEmRisco(baseClientes, {
      empresa: "Sociedade Mineira do Lulo",
      estado: "critico",
      tipoDoc: "bi",
      agora: hoje,
    });

    expect(lista.totalResultados).toBe(1);
    expect(lista.documentos[0].nome).toBe("Carlos Neto");
    expect(lista.documentos[0].tipoDoc).toBe("BI");
  });

  it("retorna panorama completo de uma conta B2B", () => {
    const conta = ferramentaResumoContaB2B(baseClientes, {
      empresa: "Sociedade Mineira do Lulo",
      agora: hoje,
    });

    expect(conta.totalPassageiros).toBe(2);
    expect(conta.conformidade.totalEmRisco).toBe(2);
  });
});

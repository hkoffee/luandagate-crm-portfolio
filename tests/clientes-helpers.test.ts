import { describe, it, expect } from "vitest";
import {
  isEmpresaValida,
  obterEmpresaCliente,
  verificarPassaporte,
  diaFormatado,
} from "@/lib/clientes-helpers";

describe("Helpers de Clientes & Contas Corporativas", () => {
  it("filtra rótulos genéricos e valida apenas empresas reais", () => {
    expect(isEmpresaValida("Sociedade Mineira do Lulo")).toBe(true);
    expect(isEmpresaValida("Geral")).toBe(false);
    expect(isEmpresaValida("Particular")).toBe(false);
    expect(isEmpresaValida("N/A")).toBe(false);
    expect(isEmpresaValida("")).toBe(false);
  });

  it("identifica a empresa de passageiros corporativos e contas empresariais", () => {
    expect(
      obterEmpresaCliente({
        id: "1",
        "Nome do Cliente": "Amiel Nierva Bautista",
        Empresa: "Sociedade Mineira do Lulo",
      })
    ).toBe("Sociedade Mineira do Lulo");

    expect(
      obterEmpresaCliente({
        id: "2",
        "Nome do Cliente": "João Particular",
        Empresa: "Geral",
      })
    ).toBe("");
  });

  it("classifica corretamente validade de passaporte (expirado, a expirar <= 180d e válido)", () => {
    const ref = new Date("2026-11-21T00:00:00Z");

    const exp = verificarPassaporte({ id: "1", "Validade do Passaporte": "2026-10-01" }, ref);
    expect(exp?.status).toBe("expirado");

    const risco = verificarPassaporte({ id: "2", "Validade do Passaporte": "2027-03-01" }, ref);
    expect(risco?.status).toBe("a_expirar");

    const ok = verificarPassaporte({ id: "3", "Validade do Passaporte": "2028-06-12" }, ref);
    expect(ok?.status).toBe("valido");
  });

  it("formata datas ISO para DD/MM/AAAA", () => {
    expect(diaFormatado("2028-06-12T00:00:00.000Z")).toBe("12/06/2028");
    expect(diaFormatado(undefined)).toBe("—");
  });
});

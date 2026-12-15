import { describe, it, expect } from "vitest";
import { PDFDocument } from "pdf-lib";
import {
  normalizarTokens,
  similaridadeNome,
  estadoValidadeDocumento,
  extrairPaginasPdf,
} from "@/lib/pdf-documentos";

describe("Helpers de PDF & Similaridade de Documentos", () => {
  it("normaliza tokens ignorando sufixo PNR entre parênteses e partículas", () => {
    expect(normalizarTokens("Amiel Bautista (LZ2GCB)")).toEqual(["amiel", "bautista"]);
    expect(normalizarTokens("Maria dos Santos de Carvalho")).toEqual(["maria", "santos", "carvalho"]);
  });

  it("calcula similaridade alta entre nome de bilhete e nome completo de passaporte", () => {
    expect(similaridadeNome("Amiel Bautista (826C2J)", "Amiel Nierva Bautista")).toBeGreaterThanOrEqual(0.95);
    expect(similaridadeNome("João Pedro Silva", "Carlos Alberto Mendes")).toBe(0);
  });

  it("classifica validade de documento (< 0 expirado, < 180d risco, >= 180d válido)", () => {
    const ref = Date.parse("2026-11-21T00:00:00Z");
    expect(estadoValidadeDocumento("2026-10-15", ref)).toBe("expirado");
    expect(estadoValidadeDocumento("2027-02-15", ref)).toBe("risco");
    expect(estadoValidadeDocumento("2028-11-21", ref)).toBe("valido");
    expect(estadoValidadeDocumento("", ref)).toBe("sem");
  });

  it("separa páginas específicas de um PDF multipágina usando pdf-lib", async () => {
    const doc = await PDFDocument.create();
    doc.addPage([400, 600]);
    doc.addPage([400, 600]);
    doc.addPage([400, 600]);
    const bytes = await doc.save();

    const pdfOriginal = new File([new Uint8Array(bytes)], "Lote_Passaportes.pdf", {
      type: "application/pdf",
    });

    const pdfExtraido = await extrairPaginasPdf(pdfOriginal, [2], "Amiel Nierva Bautista");
    expect(pdfExtraido.name).toBe("Amiel_Nierva_Bautista_pag2.pdf");

    const docResultado = await PDFDocument.load(await pdfExtraido.arrayBuffer());
    expect(docResultado.getPageCount()).toBe(1);
  });
});

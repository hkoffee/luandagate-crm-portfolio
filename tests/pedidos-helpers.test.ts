import { describe, it, expect } from "vitest";
import {
  extrairPax,
  extrairEmpresa,
  converterMoeda,
  obterPreco,
  statusPgto,
  calcularDias,
  formatarDataPT,
  detectarZonaSeguro,
  calcularSeguroViagem,
  isRotaDomesticaAngola,
  gerarResumoItinerarioPedido,
} from "@/lib/pedidosHelpers";

describe("Pedidos Helpers", () => {
  it("extrai nome do passageiro limpando PNR entre parenteses", () => {
    expect(extrairPax({ "Nome do Passageiro": "JOAO SILVA (ABC123)" })).toBe("JOAO SILVA");
    expect(extrairPax({ Cliente: [{ nome: "Maria Costa" }] })).toBe("Maria Costa");
  });

  it("ignora etiquetas genericas ao extrair empresa", () => {
    expect(extrairEmpresa({ Empresa: "Geral" })).toBe("");
    expect(extrairEmpresa({ Empresa: "Sonangol EP" })).toBe("Sonangol EP");
  });

  it("converte formatos monetarios angolanos e internacionais corretamente", () => {
    expect(converterMoeda("1.250.000,50 AOA")).toBe(1250000.5);
    expect(converterMoeda(85000)).toBe(85000);
    expect(obterPreco({ "Preço de Venda (AOA)": "450.000" })).toBe(450000);
  });

  it("identifica corretamente status de pagamento", () => {
    expect(statusPgto({ "Status de Pagamento": "Pago" })).toBe("Pago");
    expect(statusPgto({ "Status de Pagamento": "Não Pago" })).toBe("Não Pago");
    expect(statusPgto({})).toBe("Não Pago");
  });

  it("calcula duracao em dias e formata datas em PT", () => {
    expect(calcularDias("2026-11-20", "2026-11-25")).toBe(6);
    expect(formatarDataPT("2026-11-20")).toBe("20/11/2026");
  });

  it("deteta zona de seguro e calcula escalao correto", () => {
    expect(detectarZonaSeguro("NBJ-LIS")).toBe("africaEuropa");
    expect(detectarZonaSeguro("NBJ-DXB-HAV")).toBe("restoMundo");
    expect(calcularSeguroViagem(12, "africaEuropa")?.preco).toBe(10000);
    expect(calcularSeguroViagem(12, "restoMundo")?.preco).toBe(15000);
  });

  it("distingue voos domesticos de internacionais", () => {
    expect(isRotaDomesticaAngola("NBJ/CAB/NBJ")).toBe(true);
    expect(isRotaDomesticaAngola("NBJ/LIS")).toBe(false);
  });

  it("gera resumo de itinerario incluindo seguro e alerta de passaporte quando aplicavel", () => {
    const msg = gerarResumoItinerarioPedido({
      pax: "Carlos Mendes",
      rota: "NBJ-LIS",
      ciaNome: "TAP Air Portugal",
      pnrVoo: "XYZ999",
      bilhete: "047-1234567890",
      dataIdaFormatada: "20/11/2026",
      dataVoltaFormatada: "30/11/2026",
      diasViagem: 11,
      incluirSeguroWhatsApp: true,
      zonaSeguro: "africaEuropa",
      dadosSeguro: { diasEscalao: 15, precoFormatado: "10 000 AOA" },
      horasCheckin: 36,
      nomeCompanhiaRegra: "TAP Air Portugal",
      avisoPassaporte: "Passaporte expira em 4 meses.",
    });
    expect(msg).toContain("SEGURO DE VIAGEM RECOMENDADO");
    expect(msg).toContain("ALERTA DE PASSAPORTE");
    expect(msg).toContain("XYZ999");
  });
});

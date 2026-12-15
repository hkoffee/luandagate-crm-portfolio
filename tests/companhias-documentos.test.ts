import { describe, it, expect, vi, afterEach } from "vitest";
import {
  obterRegraCompanhia,
  verificarJanelaCheckin,
} from "@/lib/companhias";
import {
  construirEtiquetaDocumento,
  nomeFicheiroComEtiqueta,
  mesclarNumerosDocumentos,
  escolherMelhorValidade,
} from "@/lib/documentosCliente";

describe("Regras de Companhias Aéreas & Janelas de Check-in", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("identifica companhias por nome ou código IATA e aplica a janela correta", () => {
    expect(obterRegraCompanhia("TAAG").horasCheckin).toBe(48);
    expect(obterRegraCompanhia("DT").codigo).toBe("DT");
    expect(obterRegraCompanhia("TAP Air Portugal").horasCheckin).toBe(36);
    expect(obterRegraCompanhia("Lufthansa").horasCheckin).toBe(30);
    expect(obterRegraCompanhia("Turkish Airlines").horasCheckin).toBe(24);
    expect(obterRegraCompanhia("Companhia Desconhecida").horasCheckin).toBe(24);
  });

  it("retorna imediatamente 'Feito' quando o check-in já está concluído", () => {
    const res = verificarJanelaCheckin("2026-11-22T10:00:00Z", undefined, "TAAG", true);
    expect(res.feito).toBe(true);
    expect(res.aberto).toBe(false);
    expect(res.rotulo).toBe("Feito");
  });

  it("distingue abertura de 48h (TAAG/Emirates) vs 24h (Turkish) para um voo a 40h", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-20T18:00:00Z"));
    const vooIso = "2026-11-22T10:00:00Z"; // 40 horas no futuro

    const statusTaag = verificarJanelaCheckin(vooIso, undefined, "TAAG", false);
    expect(statusTaag.aberto).toBe(true);
    expect(statusTaag.urgente).toBe(false);
    expect(statusTaag.segmento).toBe("ida");
    expect(statusTaag.rotulo).toBe("Aberto (48h)");

    const statusTurkish = verificarJanelaCheckin(vooIso, undefined, "Turkish Airlines", false);
    expect(statusTurkish.aberto).toBe(false);
    expect(statusTurkish.rotulo).toBe("Abre 24h antes");
  });

  it("marca check-in como 'Urgente' quando faltam 12h ou menos para a partida", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-22T02:00:00Z"));
    const vooIso = "2026-11-22T10:00:00Z"; // 8 horas no futuro

    const status = verificarJanelaCheckin(vooIso, undefined, "Emirates", false);
    expect(status.aberto).toBe(true);
    expect(status.urgente).toBe(true);
    expect(status.rotulo).toBe("Urgente (8h)");
  });

  it("muda automaticamente para a janela de 'Volta' após a data de ida ter passado", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-25T14:00:00Z"));

    const status = verificarJanelaCheckin(
      "2026-11-20T10:00:00Z", // Ida já realizada
      "2026-11-26T10:00:00Z", // Volta em 20 horas
      "Emirates",
      false
    );

    expect(status.aberto).toBe(true);
    expect(status.segmento).toBe("volta");
    expect(status.rotulo).toBe("Aberto (48h) • Volta");
  });
});

describe("Gestão de Documentos de Identificação (Passaportes & BIs)", () => {
  it("constrói etiquetas de ficheiro sem duplicar prefixos existentes", () => {
    expect(construirEtiquetaDocumento("Passaporte", "ago")).toBe("Passaporte AGO");
    expect(construirEtiquetaDocumento("BI", "Angola")).toBe("BI ANG");
    expect(nomeFicheiroComEtiqueta("[Passaporte] Amiel.pdf", "Passaporte", "PHL")).toBe(
      "[Passaporte PHL] Amiel.pdf"
    );
  });

  it("combina Passaporte e BI do mesmo cliente sem perder nenhum número", () => {
    const combinado = mesclarNumerosDocumentos("P7531701A", {
      tipoDocumento: "BI",
      numeroDocumento: "005412398LA042",
      nacionalidade: "AGO",
    });
    expect(combinado).toBe("P7531701A · BI: 005412398LA042");
  });

  it("suporta dupla nacionalidade e substitui passaporte renovado da mesma nacionalidade", () => {
    // Adiciona segundo passaporte (Portugal) a um cliente que já tem passaporte angolano
    const duplaNac = mesclarNumerosDocumentos("N1234567 (AGO)", {
      tipoDocumento: "Passaporte",
      numeroDocumento: "CB987654",
      nacionalidade: "PRT",
    });
    expect(duplaNac).toBe("N1234567 (AGO) / CB987654 (PRT)");

    // Renova o passaporte angolano mantendo o português intacto
    const renovadoAgo = mesclarNumerosDocumentos(duplaNac, {
      tipoDocumento: "Passaporte",
      numeroDocumento: "N9999999",
      nacionalidade: "AGO",
    });
    expect(renovadoAgo).toBe("N9999999 (AGO) / CB987654 (PRT)");
  });

  it("prioriza a validade do Passaporte sobre a do BI e substitui passaportes expirados", () => {
    // Cliente já tem Passaporte válido até 2029; juntar BI válido até 2027 não sobrescreve
    expect(
      escolherMelhorValidade("2029-08-15", "P7531701A", {
        tipoDocumento: "BI",
        numeroDocumento: "005412398LA042",
        validadeDocumento: "2027-03-10",
      })
    ).toBe("2029-08-15");

    // Cliente só tinha BI; ao adicionar Passaporte, passa a monitorizar a validade do Passaporte
    expect(
      escolherMelhorValidade("2027-03-10", "BI: 005412398LA042", {
        tipoDocumento: "Passaporte",
        numeroDocumento: "P7531701A",
        validadeDocumento: "2030-01-20",
      })
    ).toBe("2030-01-20");

    // Passaporte antigo expirado é substituído pelo novo válido
    expect(
      escolherMelhorValidade("2023-05-01", "P1111111", {
        tipoDocumento: "Passaporte",
        numeroDocumento: "P2222222",
        validadeDocumento: "2031-06-12",
      })
    ).toBe("2031-06-12");
  });
});

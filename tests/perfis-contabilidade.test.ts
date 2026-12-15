import { describe, it, expect } from "vitest";
import {
  normalizarPerfil,
  isPerfilContabilidade,
  rotuloPerfil,
  permissoesPadraoPorPerfil,
} from "@/lib/users";

describe("Perfis & Permissões de Contabilidade", () => {
  it("normaliza corretamente os 4 perfis do sistema", () => {
    expect(normalizarPerfil("supervisor")).toBe("supervisor");
    expect(normalizarPerfil("contabilista")).toBe("contabilista");
    expect(normalizarPerfil("assistente_contabilidade")).toBe("assistente_contabilidade");
    expect(normalizarPerfil("desconhecido")).toBe("agente");
  });

  it("identifica perfis da área de Contabilidade para roteamento isolado", () => {
    expect(isPerfilContabilidade("contabilista")).toBe(true);
    expect(isPerfilContabilidade("assistente_contabilidade")).toBe(true);
    expect(isPerfilContabilidade("agente")).toBe(false);
    expect(isPerfilContabilidade("supervisor")).toBe(false);
  });

  it("atribui rótulos legíveis e permissões distintas entre Contabilista e Assistente", () => {
    expect(rotuloPerfil("contabilista")).toBe("Contabilista");
    expect(rotuloPerfil("assistente_contabilidade")).toBe("Assistente de Contabilidade");

    const permContab = permissoesPadraoPorPerfil("contabilista");
    const permAssist = permissoesPadraoPorPerfil("assistente_contabilidade");

    expect(permContab.verValoresFinanceiros).toBe(true);
    expect(permContab.exportarDados).toBe(true);
    expect(permAssist.verValoresFinanceiros).toBe(false);
    expect(permAssist.exportarDados).toBe(false);
  });
});

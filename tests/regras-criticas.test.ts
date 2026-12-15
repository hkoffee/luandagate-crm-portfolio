import { describe, it, expect, vi, beforeEach } from "vitest";

const prismaMock = vi.hoisted(() => ({
  cliente: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
  },
  pedido: {
    findMany: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    count: vi.fn(),
  },
  empresa: {
    findFirst: vi.fn(),
    create: vi.fn(),
  },
  utilizador: {
    findFirst: vi.fn(),
  },
  tarefa: {
    findMany: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: prismaMock,
}));

vi.mock("@/lib/storage", () => ({
  removerFicheiroStorage: vi.fn(),
}));

import {
  formatarNomeProprio,
  tokensNomePessoa,
  assinaturaNomePessoa,
  nomesMesmaPessoa,
  isFaseRegressoCheckin,
  atualizarRegisto,
} from "@/lib/crm-db";

describe("Regras Críticas — Cruzamento e Normalização de Nomes", () => {
  it("associa nome curto de bilhete GDS ao nome completo do passaporte", () => {
    expect(nomesMesmaPessoa("Amiel Bautista", "Amiel Nierva Bautista")).toBe(true);
    expect(nomesMesmaPessoa("Rui Pereira", "Rui Rodrigues Ernesto Pereira")).toBe(true);
  });

  it("ignora sufixo PNR entre parênteses e honoríficos", () => {
    expect(nomesMesmaPessoa("Amiel Bautista (LZ2GCB)", "Amiel Nierva Bautista")).toBe(true);
    expect(nomesMesmaPessoa("MR JOHANNES KOTZE", "Johannes Cornelis Kotze")).toBe(true);
    expect(nomesMesmaPessoa("Dra. Filomena Coelho (8J696J)", "Filomena Maria Gonçalves Coelho")).toBe(true);
  });

  it("bloqueia falsos positivos entre homónimos ou nomes incompletos", () => {
    expect(nomesMesmaPessoa("João Pedro Silva", "João Carlos Silva")).toBe(false);
    expect(nomesMesmaPessoa("Amiel", "Amiel Nierva Bautista")).toBe(false);
    expect(nomesMesmaPessoa("", "Amiel Nierva Bautista")).toBe(false);
  });

  it("gera assinatura normalizada independente da ordem dos apelidos", () => {
    expect(assinaturaNomePessoa("Bautista Amiel")).toBe(assinaturaNomePessoa("Amiel Bautista"));
    expect(tokensNomePessoa("Maria dos Santos e Silva")).toEqual(["maria", "santos", "silva"]);
  });

  it("formata nomes próprios preservando partículas portuguesas em minúsculas", () => {
    expect(formatarNomeProprio("MARIA DOS SANTOS DE CARVALHO")).toBe("Maria dos Santos de Carvalho");
    expect(formatarNomeProprio("amiel bautista (lz2gcb)")).toBe("Amiel Bautista (LZ2GCB)");
  });
});

describe("Regras Críticas — Janelas e Fases de Check-in", () => {
  it("mantém fase 'Ida' quando o voo de ida ainda está no futuro", () => {
    const amanha = new Date(Date.now() + 24 * 3600 * 1000);
    const daquiUmaSemana = new Date(Date.now() + 7 * 24 * 3600 * 1000);
    expect(isFaseRegressoCheckin(amanha, daquiUmaSemana)).toBe(false);
  });

  it("muda para fase 'Regresso' quando a ida já passou e o regresso é posterior", () => {
    const ontem = new Date(Date.now() - 48 * 3600 * 1000);
    const amanha = new Date(Date.now() + 24 * 3600 * 1000);
    expect(isFaseRegressoCheckin(ontem, amanha)).toBe(true);
  });

  it("mantém fase 'Ida' para viagens só de ida ou ida/volta no mesmo dia", () => {
    const ontem = new Date(Date.now() - 48 * 3600 * 1000);
    expect(isFaseRegressoCheckin(ontem, null)).toBe(false);
    expect(isFaseRegressoCheckin(ontem, ontem)).toBe(false);
  });
});

describe("Regras Críticas — Reconciliação Automática Cliente ↔ Pedidos", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("associa pedidos órfãos e atualiza o nome do passageiro ao editar o cliente", async () => {
    const agora = new Date("2026-11-21T12:00:00Z");

    prismaMock.cliente.findUnique.mockResolvedValue({ nome: "Amiel Bautista" });
    prismaMock.cliente.update.mockResolvedValue({
      id: "cli-amiel",
      nome: "Amiel Nierva Bautista",
      telefone: "+244 900 000 000",
      email: "demo@exemplo.ao",
      tipo: "Corporativo",
      numeroPassaporte: "P7531701A",
      validadePassaporte: null,
      favorito: false,
      criadoEm: agora,
      atualizadoEm: agora,
      empresa: { nome: "Sociedade Mineira do Lulo" },
      anexos: [],
    });

    prismaMock.cliente.findMany.mockResolvedValue([
      { id: "cli-amiel", nome: "Amiel Nierva Bautista" },
    ]);

    prismaMock.pedido.findMany.mockResolvedValue([
      { id: "ped-1", clienteId: null, titulo: "Amiel Bautista (LZ2GCB)" },
      { id: "ped-2", clienteId: null, titulo: "Outro Passageiro (999AAA)" },
    ]);

    await atualizarRegisto("clientes", "cli-amiel", {
      "Nome do Cliente": "Amiel Nierva Bautista",
    });

    expect(prismaMock.pedido.update).toHaveBeenCalledTimes(1);
    expect(prismaMock.pedido.update).toHaveBeenCalledWith({
      where: { id: "ped-1" },
      data: {
        clienteId: "cli-amiel",
        titulo: "Amiel Nierva Bautista",
      },
    });
  });

  it("não associa automaticamente um pedido curto se existirem dois clientes homónimos", async () => {
    const agora = new Date("2026-11-21T12:00:00Z");

    prismaMock.cliente.findUnique.mockResolvedValue({ nome: "João Silva" });
    prismaMock.cliente.update.mockResolvedValue({
      id: "cli-joao-1",
      nome: "João Pedro Silva",
      telefone: null,
      email: null,
      tipo: "Particular",
      numeroPassaporte: null,
      validadePassaporte: null,
      favorito: false,
      criadoEm: agora,
      atualizadoEm: agora,
      empresa: null,
      anexos: [],
    });

    prismaMock.cliente.findMany.mockResolvedValue([
      { id: "cli-joao-1", nome: "João Pedro Silva" },
      { id: "cli-joao-2", nome: "João Carlos Silva" },
    ]);

    prismaMock.pedido.findMany.mockResolvedValue([
      { id: "ped-ambiguo", clienteId: null, titulo: "João Silva (ABC123)" },
    ]);

    await atualizarRegisto("clientes", "cli-joao-1", {
      "Nome do Cliente": "João Pedro Silva",
    });

    expect(prismaMock.pedido.update).not.toHaveBeenCalled();
  });
});

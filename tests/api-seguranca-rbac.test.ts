import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  authenticate: vi.fn(),
  obterRegisto: vi.fn(),
  atualizarRegisto: vi.fn(),
  arquivarOuEliminarRegisto: vi.fn(),
  invalidarRecurso: vi.fn(),
    temPermissao: vi.fn(),
}));

vi.mock("@/lib/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/auth")>();
  return {
    ...actual,
    authenticate: mocks.authenticate,
    temPermissao: (...args: Parameters<typeof actual.temPermissao>) =>
      mocks.temPermissao.getMockImplementation()
        ? mocks.temPermissao(...args)
        : actual.temPermissao(...args),
  };
});

vi.mock("@/lib/cache", () => ({
  serverCache: {
    get: vi.fn(() => null),
    set: vi.fn(),
    invalidarRecurso: mocks.invalidarRecurso,
  },
}));

vi.mock("@/lib/crm-db", () => ({
  isCrmResource: (r: string) => r === "clientes" || r === "pedidos" || r === "tarefas",
  obterRegisto: mocks.obterRegisto,
  atualizarRegisto: mocks.atualizarRegisto,
  arquivarOuEliminarRegisto: mocks.arquivarOuEliminarRegisto,
}));

import { PATCH, DELETE } from "@/app/api/[resource]/[id]/route";

function criarReq(method: string, body?: unknown) {
  return new Request("http://localhost/api/pedidos/ped-1", {
    method,
    headers: { "Content-Type": "application/json" },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe("Segurança de API & RBAC (/api/[resource]/[id])", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.obterRegisto.mockResolvedValue({ id: "ped-1", "Status do Pedido": "Confirmado" });
    mocks.atualizarRegisto.mockImplementation(async (_res, id, payload) => ({ id, ...payload }));
  });

  it("bloqueia pedidos sem sessão autenticada com HTTP 401", async () => {
    mocks.authenticate.mockResolvedValue(null);
    const res = await PATCH(criarReq("PATCH", { "Status de Pagamento": "Pago" }), {
      params: Promise.resolve({ resource: "pedidos", id: "ped-1" }),
    });
    expect(res.status).toBe(401);
  });

  it("impede um agente de arquivar pedidos ou atribuir tarefas a terceiros (HTTP 403)", async () => {
    mocks.authenticate.mockResolvedValue({ role: "agente" });

    const resArquivar = await PATCH(criarReq("PATCH", { "Status do Pedido": "Arquivado" }), {
      params: Promise.resolve({ resource: "pedidos", id: "ped-1" }),
    });
    expect(resArquivar.status).toBe(403);

    const resAtribuir = await PATCH(criarReq("PATCH", { Agente: ["user-2"] }), {
      params: Promise.resolve({ resource: "tarefas", id: "tar-1" }),
    });
    expect(resAtribuir.status).toBe(403);
  });

  it("filtra campos permitidos para assistente_contabilidade (não pode alterar custo/preço de venda)", async () => {
    mocks.authenticate.mockResolvedValue({ role: "assistente_contabilidade" });

    const res = await PATCH(
      criarReq("PATCH", {
        "Status de Pagamento": "Parcial",
        "Valor Pago (AOA)": 150000,
        "Custo Fornecedor (AOA)": 10000,
        "Preço de Venda (AOA)": 20000,
        Rota: "NBJ/LIS",
      }),
      { params: Promise.resolve({ resource: "pedidos", id: "ped-1" }) }
    );

    expect(res.status).toBe(200);
    expect(mocks.atualizarRegisto).toHaveBeenCalledWith("pedidos", "ped-1", {
      "Status de Pagamento": "Parcial",
      "Valor Pago (AOA)": 150000,
    });
  });

  it("permite ao contabilista atualizar custo/preço mas bloqueia edição de campos operacionais", async () => {
    mocks.authenticate.mockResolvedValue({ role: "contabilista" });

    const res = await PATCH(
      criarReq("PATCH", {
        "Status de Pagamento": "Pago",
        "Valor Pago (AOA)": 350000,
        "Custo Fornecedor (AOA)": 280000,
        "Preço de Venda (AOA)": 350000,
        "PNR/Ref": "HACK99",
      }),
      { params: Promise.resolve({ resource: "pedidos", id: "ped-1" }) }
    );

    expect(res.status).toBe(200);
    expect(mocks.atualizarRegisto).toHaveBeenCalledWith("pedidos", "ped-1", {
      "Status de Pagamento": "Pago",
      "Valor Pago (AOA)": 350000,
      "Preço de Venda (AOA)": 350000,
    });
  });

  it("bloqueia DELETE para qualquer perfil que não seja supervisor", async () => {
    for (const role of ["agente", "contabilista", "assistente_contabilidade"]) {
      mocks.authenticate.mockResolvedValue({ role });
      const res = await DELETE(criarReq("DELETE"), {
        params: Promise.resolve({ resource: "pedidos", id: "ped-1" }),
      });
      expect(res.status).toBe(403);
      expect(mocks.arquivarOuEliminarRegisto).not.toHaveBeenCalled();
    }
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";

const state = vi.hoisted(() => ({
  auth: {
    role: "supervisor" as "supervisor" | "agente" | "contabilista" | "assistente_contabilidade",
    permissoes: {
      gerirEmpresasB2B: true,
      eliminarRegistros: true,
      verValoresFinanceiros: true,
      modulosVisiveis: { clientes: true, tarefas: true, contabilidade: true },
    },
  } as any,
}));

const prismaMock = vi.hoisted(() => ({
  empresa: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  cliente: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
  pedido: {
    findMany: vi.fn(),
    update: vi.fn(),
  },
  $transaction: vi.fn(),
}));

const cacheMocks = vi.hoisted(() => ({
  get: vi.fn(() => null),
  set: vi.fn(),
  invalidarRecurso: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: prismaMock,
}));

vi.mock("@/lib/storage", () => ({
  removerFicheiroStorage: vi.fn(),
}));

vi.mock("@/lib/cache", () => ({
  serverCache: cacheMocks,
}));

vi.mock("@/lib/auth", async () => {
  const real = await vi.importActual<typeof import("@/lib/auth")>("@/lib/auth");
  return {
    ...real,
    authenticate: vi.fn(async () => state.auth),
    autorizar: vi.fn(async (_req: Request, opcoes?: any) => {
      if (!state.auth) {
        return {
          ok: false,
          resposta: new Response(JSON.stringify({ erro: "Não autorizado" }), { status: 401 }),
        };
      }
      if (opcoes?.modulo && !real.podeAcederModulo(state.auth, opcoes.modulo)) {
        return {
          ok: false,
          resposta: new Response(JSON.stringify({ erro: "Sem permissão de módulo" }), { status: 403 }),
        };
      }
      if (opcoes?.permissao && !real.temPermissao(state.auth, opcoes.permissao)) {
        return {
          ok: false,
          resposta: new Response(JSON.stringify({ erro: "Sem permissão" }), { status: 403 }),
        };
      }
      return { ok: true, auth: state.auth };
    }),
  };
});

import {
  EmpresaErro,
  limparNomeEmpresa,
  normalizarChaveEmpresa,
  normalizarNif,
  isEmpresaParticular,
  resolverEmpresaId,
  criarEmpresa,
  atualizarEmpresa,
  eliminarEmpresa,
  mesclarEmpresas,
} from "@/lib/empresas-db";
import {
  formatarCliente,
  criarClienteComMeta,
  atualizarRegisto,
} from "@/lib/crm-db";
import { GET as getEmpresas, POST as postEmpresa } from "@/app/api/empresas/route";
import { PATCH as patchEmpresa, DELETE as deleteEmpresa } from "@/app/api/empresas/[id]/route";
import { POST as postMesclarEmpresa } from "@/app/api/empresas/[id]/mesclar/route";
import { POST as postCliente } from "@/app/api/[resource]/route";

describe("Empresas B2B — Normalização e Prevenção de Duplicados", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.$transaction.mockImplementation(async (fn: any) => fn(prismaMock));
  });

  it("normaliza nomes, pontuação e NIFs corretamente", () => {
    expect(limparNomeEmpresa("  Technologic.ao   Lda  ")).toBe("Technologic.ao Lda");
    expect(normalizarChaveEmpresa("Technologic.ao")).toBe("technologic ao");
    expect(normalizarChaveEmpresa("  Technologic   ao ")).toBe("technologic ao");
    expect(normalizarNif(" 5417.000-123 ")).toBe("5417000123");
    expect(isEmpresaParticular("Geral")).toBe(true);
    expect(isEmpresaParticular("  Sem   Empresa ")).toBe(true);
    expect(isEmpresaParticular("Sonangol EP")).toBe(false);
  });

  it("reutiliza empresa existente por NIF ou chave normalizada antes de criar nova", async () => {
    prismaMock.empresa.findMany.mockResolvedValueOnce([
      { id: "emp-1", nome: "Technologic.ao", nif: "5417 000 123" },
    ]);

    const porNif = await resolverEmpresaId({
      nome: "Technologic Angola",
      nif: "5417000123",
    });
    expect(porNif).toEqual({ empresaId: "emp-1", tipo: "Corporativo" });
    expect(prismaMock.empresa.create).not.toHaveBeenCalled();

    prismaMock.empresa.findFirst.mockResolvedValueOnce(null);
    prismaMock.empresa.findMany.mockResolvedValueOnce([
      { id: "emp-1", nome: "Technologic.ao", nif: null },
    ]);

    const porChave = await resolverEmpresaId("  technologic   ao ");
    expect(porChave).toEqual({ empresaId: "emp-1", tipo: "Corporativo" });
    expect(prismaMock.empresa.create).not.toHaveBeenCalled();
  });

  it("bloqueia criação implícita de empresa quando permitirCriarEmpresa=false", async () => {
    prismaMock.empresa.findFirst.mockResolvedValue(null);
    prismaMock.empresa.findMany.mockResolvedValue([]);

    await expect(
      resolverEmpresaId("Nova Empresa XYZ", { permitirCriarEmpresa: false })
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(prismaMock.empresa.create).not.toHaveBeenCalled();
  });

  it("bloqueia criação de empresa duplicada por nome equivalente ou NIF (HTTP 409)", async () => {
    prismaMock.empresa.findMany.mockResolvedValue([
      { id: "emp-1", nome: "Sonangol EP", nif: "5000123456" },
    ]);

    await expect(
      criarEmpresa({ nome: "Sonangol EP Nova", nif: "5000-123-456" })
    ).rejects.toBeInstanceOf(EmpresaErro);
  });

  it("atualiza campos da empresa e bloqueia eliminação com clientes salvo modo=desvincular", async () => {
    prismaMock.empresa.findUnique.mockResolvedValueOnce({
      id: "emp-1",
      nome: "Grupo Beta",
      nif: null,
    });
    prismaMock.empresa.findFirst.mockResolvedValueOnce(null);
    prismaMock.empresa.findMany.mockResolvedValueOnce([]);
    prismaMock.empresa.update.mockResolvedValueOnce({
      id: "emp-1",
      nome: "Grupo Beta SA",
      nif: "5400112233",
      telefonePadrao: "+244 900 000 000",
      emailCorporativo: "demo@exemplo.ao",
      notas: "Conta VIP",
      criadoEm: new Date("2026-01-01T00:00:00Z"),
      _count: { clientes: 2 },
    });

    const atualizada = await atualizarEmpresa("emp-1", {
      nome: "  Grupo Beta   SA ",
      nif: "5400.112.233",
      telefonePadrao: "+244 900 000 000",
      emailCorporativo: "demo@exemplo.ao",
      notas: "Conta VIP",
    });
    expect(atualizada.nif).toBe("5400112233");
    expect(atualizada.totalClientes).toBe(2);

    prismaMock.empresa.findUnique.mockResolvedValueOnce({
      id: "emp-1",
      nome: "Grupo Beta SA",
      _count: { clientes: 2 },
    });
    await expect(eliminarEmpresa("emp-1")).rejects.toMatchObject({ statusCode: 409 });

    prismaMock.empresa.findUnique.mockResolvedValueOnce({
      id: "emp-1",
      nome: "Grupo Beta SA",
      _count: { clientes: 2 },
    });
    prismaMock.cliente.updateMany.mockResolvedValueOnce({ count: 2 });
    prismaMock.empresa.delete.mockResolvedValueOnce({ id: "emp-1" });

    const resDel = await eliminarEmpresa("emp-1", { modo: "desvincular" });
    expect(resDel.clientesDesvinculados).toBe(2);
    expect(prismaMock.cliente.updateMany).toHaveBeenCalledWith({
      where: { empresaId: "emp-1" },
      data: { empresaId: null, tipo: "Particular" },
    });
  });

  it("mescla empresas transferindo clientes e preservando dados em falta", async () => {
    prismaMock.empresa.findUnique
      .mockResolvedValueOnce({
        id: "emp-dup",
        nome: "Horizonte Industrial Lda",
        nif: "5411223344",
        telefonePadrao: "+244 900 000 000",
        emailCorporativo: null,
        notas: "Nota origem",
      })
      .mockResolvedValueOnce({
        id: "emp-main",
        nome: "Horizonte Industrial",
        nif: null,
        telefonePadrao: null,
        emailCorporativo: "demo@exemplo.ao",
        notas: null,
      })
      .mockResolvedValueOnce({
        id: "emp-main",
        nome: "Horizonte Industrial",
        nif: "5411223344",
        telefonePadrao: "+244 900 000 000",
        emailCorporativo: "demo@exemplo.ao",
        notas: "Nota origem",
        criadoEm: new Date("2026-01-01T00:00:00Z"),
        _count: { clientes: 3 },
      });
    prismaMock.cliente.updateMany.mockResolvedValueOnce({ count: 3 });

    const res = await mesclarEmpresas("emp-dup", "emp-main");
    expect(res.clientesTransferidos).toBe(3);
    expect(prismaMock.empresa.update).toHaveBeenCalledWith({
      where: { id: "emp-main" },
      data: {
        nif: "5411223344",
        telefonePadrao: "+244 900 000 000",
        notas: "Nota origem",
      },
    });
    expect(prismaMock.empresa.delete).toHaveBeenCalledWith({ where: { id: "emp-dup" } });
  });
});

describe("Clientes & Contratos — EmpresaDados, Tipo de Cliente e Deduplicação", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("formatarCliente expõe EmpresaDados e alinha Tipo e Tipo de Cliente", () => {
    const agora = new Date("2026-05-01T10:00:00Z");
    const out = formatarCliente({
      id: "cli-1",
      nome: "Maria Silva",
      tipo: "Corporativo",
      empresaId: "emp-1",
      empresa: {
        id: "emp-1",
        nome: "Caravela",
        nif: "5400001111",
        telefonePadrao: "+244 900 000 000",
        emailCorporativo: "demo@exemplo.ao",
        notas: "Fatura mensal",
      },
      anexos: [],
      criadoEm: agora,
      atualizadoEm: agora,
    });

    expect(out.Empresa).toBe("Caravela");
    expect(out.EmpresaId).toBe("emp-1");
    expect(out.Tipo).toBe("Corporativo");
    expect(out["Tipo de Cliente"]).toBe("Corporativo");
    expect(out.EmpresaDados).toEqual({
      id: "emp-1",
      nome: "Caravela",
      nif: "5400001111",
      telefonePadrao: "+244 900 000 000",
      emailCorporativo: "demo@exemplo.ao",
      notas: "Fatura mensal",
    });
  });

  it("POST /api/clientes em cliente existente sem empresa associa a nova Empresa em vez de ignorar", async () => {
    state.auth = {
      role: "agente",
      permissoes: {
        gerirEmpresasB2B: true,
        eliminarRegistros: false,
        verValoresFinanceiros: true,
        modulosVisiveis: { clientes: true },
      },
    };
    const agora = new Date("2026-05-01T10:00:00Z");

    prismaMock.empresa.findFirst.mockResolvedValueOnce({ id: "emp-1" });
    prismaMock.cliente.findMany.mockResolvedValueOnce([
      {
        id: "cli-existente",
        nome: "Carlos Mendes",
        telefone: null,
        email: null,
        tipo: "Particular",
        empresaId: null,
        empresa: null,
        numeroPassaporte: "N1234567",
        validadePassaporte: null,
        numeroBi: null,
        validadeBi: null,
        apelido: null,
        nomesProprios: null,
        nacionalidade: null,
        paisEmissor: null,
        dataNascimento: null,
        genero: null,
        favorito: false,
        anexos: [],
        criadoEm: agora,
        atualizadoEm: agora,
      },
    ]);
    prismaMock.cliente.update.mockResolvedValueOnce({
      id: "cli-existente",
      nome: "Carlos Mendes",
      telefone: null,
      email: null,
      tipo: "Corporativo",
      empresaId: "emp-1",
      empresa: { id: "emp-1", nome: "Logística Delta", nif: null, telefonePadrao: null, emailCorporativo: null, notas: null },
      numeroPassaporte: "N1234567",
      anexos: [],
      criadoEm: agora,
      atualizadoEm: agora,
    });
    prismaMock.pedido.findMany.mockResolvedValueOnce([]);

    const req = new Request("http://localhost/api/clientes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        "Nome do Cliente": "Carlos Mendes",
        "Nº do Passaporte": "N1234567",
        Empresa: "Logística Delta",
      }),
    });

    const res = await postCliente(req, { params: Promise.resolve({ resource: "clientes" }) });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.Empresa).toBe("Logística Delta");
    expect(body["Tipo de Cliente"]).toBe("Corporativo");
    expect(cacheMocks.invalidarRecurso).toHaveBeenCalledWith("empresas");
  });

  it("atualizarRegisto desconecta empresa quando Tipo de Cliente muda para Particular", async () => {
    const agora = new Date("2026-05-01T10:00:00Z");
    prismaMock.cliente.findUnique.mockResolvedValueOnce({ nome: "Ana Costa" });
    prismaMock.cliente.update.mockResolvedValueOnce({
      id: "cli-ana",
      nome: "Ana Costa",
      tipo: "Particular",
      empresaId: null,
      empresa: null,
      anexos: [],
      criadoEm: agora,
      atualizadoEm: agora,
    });
    prismaMock.cliente.findMany.mockResolvedValueOnce([]);
    prismaMock.pedido.findMany.mockResolvedValueOnce([]);

    const out = (await atualizarRegisto("clientes", "cli-ana", {
      "Tipo de Cliente": "Particular",
    })) as ReturnType<typeof formatarCliente>;

    expect(prismaMock.cliente.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "cli-ana" },
        data: expect.objectContaining({
          tipo: "Particular",
          empresa: { disconnect: true },
        }),
      })
    );
    expect(out.Tipo).toBe("Particular");
    expect(out.Empresa).toBeNull();
  });
});

describe("RBAC /api/empresas", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("permite leitura a contabilista mas bloqueia criação/edição sem gerirEmpresasB2B (HTTP 403)", async () => {
    state.auth = {
      role: "contabilista",
      permissoes: {
        gerirEmpresasB2B: false,
        eliminarRegistros: false,
        verValoresFinanceiros: true,
        modulosVisiveis: { clientes: true, contabilidade: true },
      },
    };
    prismaMock.empresa.findMany.mockResolvedValueOnce([]);

    const resGet = await getEmpresas(new Request("http://localhost/api/empresas"));
    expect(resGet.status).toBe(200);

    const resPost = await postEmpresa(
      new Request("http://localhost/api/empresas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: "Nova Corp" }),
      })
    );
    expect(resPost.status).toBe(403);

    const resPatch = await patchEmpresa(
      new Request("http://localhost/api/empresas/emp-1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nif: "12345" }),
      }),
      { params: Promise.resolve({ id: "emp-1" }) }
    );
    expect(resPatch.status).toBe(403);
  });

  it("bloqueia DELETE e mesclagem para agente sem eliminarRegistros (HTTP 403)", async () => {
    state.auth = {
      role: "agente",
      permissoes: {
        gerirEmpresasB2B: true,
        eliminarRegistros: false,
        verValoresFinanceiros: true,
        modulosVisiveis: { clientes: true },
      },
    };

    const resDel = await deleteEmpresa(
      new Request("http://localhost/api/empresas/emp-1", { method: "DELETE" }),
      { params: Promise.resolve({ id: "emp-1" }) }
    );
    expect(resDel.status).toBe(403);

    const resMesclar = await postMesclarEmpresa(
      new Request("http://localhost/api/empresas/emp-1/mesclar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ destinoId: "emp-2" }),
      }),
      { params: Promise.resolve({ id: "emp-1" }) }
    );
    expect(resMesclar.status).toBe(403);
  });
});

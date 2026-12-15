import { describe, expect, it } from "vitest";
import { responderPerguntaConformidade } from "@/lib/mcp-assistente-conformidade";
import type { ClienteCRM } from "@/lib/clientes-helpers";

const clientesTeste: ClienteCRM[] = [
  {
    id: "1",
    "Nome do Cliente": "Aurélio Freitas Joaquim",
    Empresa: "Sociedade Mineira do Lulo",
    "Nº do BI": "000000001LA001",
    "Validade do BI": "2022-02-18",
  },
  {
    id: "2",
    "Nome do Cliente": "Carla Mendes",
    Empresa: "Sociedade Mineira do Lulo",
    "Nº do Passaporte": "N551234",
    "Validade do Passaporte": "2027-01-05",
  },
];

describe("Assistente MCP de Conformidade Documental", () => {
  it("responde em modo local sem gastar tokens quando não há chave gratuita", async () => {
    const anteriorOr = process.env.OPENROUTER_API_KEY;
    const anteriorGem = process.env.GEMINI_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
      const res = await responderPerguntaConformidade(clientesTeste, {
        pergunta: "Quem está crítico na Sociedade Mineira do Lulo?",
        empresa: "Sociedade Mineira do Lulo",
        agora: new Date("2026-12-11T12:00:00Z"),
      });

      expect(res.modo).toBe("local_sem_tokens");
      expect(res.resumo.totalEmRisco).toBe(2);
      expect(res.resposta).toContain("Sociedade Mineira do Lulo");
    } finally {
      if (anteriorOr !== undefined) process.env.OPENROUTER_API_KEY = anteriorOr;
      if (anteriorGem !== undefined) process.env.GEMINI_API_KEY = anteriorGem;
    }
  });

  it("destaca passageiro por nome e anexa rascunho de RH quando pedido", async () => {
    const anteriorOr = process.env.OPENROUTER_API_KEY;
    const anteriorGem = process.env.GEMINI_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
      const listaComRui: ClienteCRM[] = [
        ...clientesTeste,
        {
          id: "3",
          "Nome do Cliente": "Rui Rodrigues Ernesto Pereira",
          Empresa: "Sociedade Mineira do Lulo",
          "Nº do Passaporte": "P998877",
          "Validade do Passaporte": "2026-12-29",
        },
      ];

      const res = await responderPerguntaConformidade(listaComRui, {
        pergunta: "Passaporte de Rui Pereira está em dia? Faz um aviso curto para o RH.",
        empresa: "Sociedade Mineira do Lulo",
        agora: new Date("2026-12-11T12:00:00Z"),
      });

      expect(res.resposta).toContain("Rui Rodrigues Ernesto Pereira");
      expect(res.resposta).toContain("Rascunho para RH:");
    } finally {
      if (anteriorOr !== undefined) process.env.OPENROUTER_API_KEY = anteriorOr;
      if (anteriorGem !== undefined) process.env.GEMINI_API_KEY = anteriorGem;
    }
  });

  it("devolve ficha documental direta de passageiro por nome mesmo fora do top urgente", async () => {
    const anteriorOr = process.env.OPENROUTER_API_KEY;
    const anteriorGem = process.env.GEMINI_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
      const listaComRui: ClienteCRM[] = [
        ...clientesTeste,
        {
          id: "3",
          "Nome do Cliente": "Rui Rodrigues Ernesto Pereira",
          Empresa: "Sociedade Mineira do Lulo",
          "Nº do Passaporte": "P998877",
          "Validade do Passaporte": "2028-06-15",
          "Nº do BI": "005566778LA041",
          "Validade do BI": "2026-12-29",
        },
      ];

      const res = await responderPerguntaConformidade(listaComRui, {
        pergunta: "Passaporte de Rui Pereira está em dia?",
        empresa: "Sociedade Mineira do Lulo",
        agora: new Date("2026-12-12T00:01:00Z"),
      });

      expect(res.resposta).toContain("Ficha documental do passageiro:");
      expect(res.resposta).toContain("Rui Rodrigues Ernesto Pereira");
      expect(res.resposta).toContain("val. 2028-06-15 · Em dia");
    } finally {
      if (anteriorOr !== undefined) process.env.OPENROUTER_API_KEY = anteriorOr;
      if (anteriorGem !== undefined) process.env.GEMINI_API_KEY = anteriorGem;
    }
  });

  it("formata datas DD/MM/AAAA e objetos sem gerar [object Object]", async () => {
    const anteriorOr = process.env.OPENROUTER_API_KEY;
    const anteriorGem = process.env.GEMINI_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
      const listaComRui: ClienteCRM[] = [
        ...clientesTeste,
        {
          id: "4",
          "Nome do Cliente": "Rui Rodrigues Ernesto Pereira",
          Empresa: "Sociedade Mineira do Lulo",
          "Nº do Passaporte": "P112233",
          "Validade do Passaporte": "15/06/2028" as any,
          "Nº do BI": "000000002LA002",
          "Validade do BI": { label: "Inválido" } as any,
        },
      ];

      const res = await responderPerguntaConformidade(listaComRui, {
        pergunta: "Passaporte de Rui Pereira está em dia?",
        empresa: "Sociedade Mineira do Lulo",
        agora: new Date("2026-12-12T00:01:00Z"),
      });

      expect(res.resposta).not.toContain("[object Object]");
      expect(res.resposta).toContain("val. 2028-06-15 · Em dia");
      expect(res.resposta).toContain("Inválido (formato não reconhecido)");
    } finally {
      if (anteriorOr !== undefined) process.env.OPENROUTER_API_KEY = anteriorOr;
      if (anteriorGem !== undefined) process.env.GEMINI_API_KEY = anteriorGem;
    }
  });

  it("responde apenas com a ficha quando a pergunta é específica de uma pessoa", async () => {
    const anteriorOr = process.env.OPENROUTER_API_KEY;
    const anteriorGem = process.env.GEMINI_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
      const listaComRui: ClienteCRM[] = [
        ...clientesTeste,
        {
          id: "5",
          "Nome do Cliente": "Rui Rodrigues Ernesto Pereira",
          Empresa: "Sociedade Mineira do Lulo",
          "Nº do Passaporte": "P998877",
          "Validade do Passaporte": "2028-06-15",
          "Nº do BI": "000000002LA002",
          "Validade do BI": "2026-12-29",
        },
      ];

      const res = await responderPerguntaConformidade(listaComRui, {
        pergunta: "Passaporte de Rui Pereira está em dia?",
        empresa: "Sociedade Mineira do Lulo",
        agora: new Date("2026-12-12T00:01:00Z"),
      });

      expect(res.resposta).toContain("Ficha documental do passageiro:");
      expect(res.resposta).toContain("Rui Rodrigues Ernesto Pereira");
      expect(res.resposta).not.toContain("Passageiros analisados:");
      expect(res.resposta).not.toContain("Prioridade imediata:");
    } finally {
      if (anteriorOr !== undefined) process.env.OPENROUTER_API_KEY = anteriorOr;
      if (anteriorGem !== undefined) process.env.GEMINI_API_KEY = anteriorGem;
    }
  });

  it("lê validade do passaporte em campos alternativos como validadePassaporte", async () => {
    const anteriorOr = process.env.OPENROUTER_API_KEY;
    const anteriorGem = process.env.GEMINI_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
      const listaComYarina: ClienteCRM[] = [
        ...clientesTeste,
        {
          id: "6",
          "Nome do Cliente": "Yarina Rivera Cabrera",
          Empresa: "Sociedade Mineira do Lulo",
          "Nº do Passaporte": "L177491",
          validadePassaporte: "13/05/2027",
        } as any,
      ];

      const res = await responderPerguntaConformidade(listaComYarina, {
        pergunta: "Passaporte de Yarina está em dia?",
        empresa: "Sociedade Mineira do Lulo",
        agora: new Date("2026-12-12T07:30:00Z"),
      });

      expect(res.resposta).toContain("Yarina Rivera Cabrera");
      expect(res.resposta).toContain("2027-05-13");
      expect(res.resposta).toContain("Passaporte L177491 (val. 2027-05-13 · Em dia (152d))");
    } finally {
      if (anteriorOr !== undefined) process.env.OPENROUTER_API_KEY = anteriorOr;
      if (anteriorGem !== undefined) process.env.GEMINI_API_KEY = anteriorGem;
    }
  });

  it("responde sobre última compra de bilhete em vez do resumo geral", async () => {
    const clientes: any[] = [
      {
        id: "cli-rui",
        nome: "Rui Rodrigues Ernesto Pereira",
        empresa: "Sociedade Mineira do Lulo",
        numeroBi: "001234567LA042",
        validadeBi: "2028-05-10",
      },
      {
        id: "cli-outro",
        nome: "Aurélio Freitas Joaquim",
        empresa: "Sociedade Mineira do Lulo",
        numeroBi: "009999999LA011",
        validadeBi: "2022-02-18",
      },
    ];
    const pedidos: any[] = [
      {
        id: "ped-1",
        Cliente: ["cli-rui"],
        ClienteNome: "Rui Rodrigues Ernesto Pereira",
        criadoEm: "2026-11-20T10:00:00.000Z",
        "Data de Ida": "2026-11-25",
        "Número do Bilhete": "047-2400000000",
        "Voo Ida": "DT 650",
        "Status do Pedido": "Confirmado",
        "Status de Pagamento": "Pago",
      },
    ];

    const resComBilhete = await responderPerguntaConformidade(clientes, {
      pergunta: "Quando foi a última vez que o cliente Rui comprou um bilhete?",
      empresa: "Sociedade Mineira do Lulo",
      pedidos,
    });
    expect(resComBilhete.resposta).toContain("Rui Rodrigues Ernesto Pereira");
    expect(resComBilhete.resposta).toContain("047-2400000000");
    expect(resComBilhete.resposta).not.toContain("Aurélio Freitas Joaquim");

    const resSemBilhete = await responderPerguntaConformidade(clientes, {
      pergunta: "O Rui Rodrigues Ernesto Pereira tem algum pedido ou bilhete registado?",
      empresa: "Sociedade Mineira do Lulo",
      pedidos: [],
    });
    expect(resSemBilhete.resposta).toContain("Rui Rodrigues Ernesto Pereira");
    expect(resSemBilhete.resposta.toLowerCase()).toContain("não consta");
    expect(resSemBilhete.resposta).not.toContain("Aurélio Freitas Joaquim");
  });
});

import { NextResponse } from "next/server";
import { authenticate } from "@/lib/auth";
import { isCrmResource } from "@/lib/crm-db";

type Ctx = { params: Promise<{ resource: string }> };

export async function GET(req: Request, { params }: Ctx) {
  if (!(await authenticate(req))) {
    return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });
  }

  const { resource } = await params;
  if (!isCrmResource(resource)) {
    return NextResponse.json({ erro: "Recurso inexistente" }, { status: 404 });
  }

  const campos: any[] = [];
  
  if (resource === "clientes") {
    campos.push(
      { nome: "Nome do Cliente", tipo: "title" },
      { nome: "Empresa", tipo: "relation" },
      { nome: "EmpresaId", tipo: "rich_text" },
      { nome: "Tipo", tipo: "select", opcoes: ["Particular", "Corporativo"] },
      { nome: "Tipo de Cliente", tipo: "select", opcoes: ["Particular", "Corporativo"] },
      { nome: "Telefone", tipo: "phone_number" },
      { nome: "Email", tipo: "email" },
      { nome: "Nº do Passaporte", tipo: "rich_text" },
      { nome: "Validade do Passaporte", tipo: "date" },
      { nome: "Favoritar", tipo: "checkbox" }
    );
  } else if (resource === "pedidos") {
    campos.push(
      { nome: "Referência", tipo: "rich_text" },
      { nome: "PNR/Ref", tipo: "rich_text" },
      { nome: "Número do Bilhete", tipo: "rich_text" },
      { nome: "Titulo do Pedido", tipo: "title" },
      { nome: "Serviço", tipo: "select", opcoes: ["Emissão", "Remarcação", "Reembolso", "Seguro de Viagem", "Visto", "Hotel", "Pacote Turístico", "Outro"] },
      { nome: "Companhia Aérea", tipo: "rich_text" },
      { nome: "Rota", tipo: "rich_text" },
      { nome: "Canal de Emissão", tipo: "select", opcoes: ["IATA / BSP Direto", "Consolidador", "Website Companhia", "Portal B2B"] },
      { nome: "Data de Solicitação", tipo: "date" },
      { nome: "Data de Emissão", tipo: "date" },
      { nome: "Data de Ida", tipo: "date" },
      { nome: "Data de Regresso", tipo: "date" },
      { nome: "Voo Ida", tipo: "rich_text" },
      { nome: "Hora Ida", tipo: "rich_text" },
      { nome: "Voo Regresso", tipo: "rich_text" },
      { nome: "Hora Regresso", tipo: "rich_text" },
      { nome: "Check-in", tipo: "checkbox" },
      { nome: "Status do Pedido", tipo: "status", opcoes: ["Confirmado", "Arquivado"] },
      { nome: "Status de Pagamento", tipo: "select", opcoes: ["Não Pago", "Pago", "Parcial"] },
      { nome: "Custo Fornecedor (AOA)", tipo: "number" },
      { nome: "Preço de Venda (AOA)", tipo: "number" },
      { nome: "Valor Pago (AOA)", tipo: "number" },
      { nome: "Cliente", tipo: "relation" },
      { nome: "Responsável", tipo: "people" }
    );
  } else if (resource === "tarefas") {
    campos.push(
      { nome: "Tarefa", tipo: "title" },
      { nome: "Descrição", tipo: "rich_text" },
      { nome: "Prazo", tipo: "date" },
      { nome: "Prioridade", tipo: "select", opcoes: ["Baixa", "Normal", "Alta"] },
      { nome: "Status", tipo: "status", opcoes: ["Pendente", "Em Andamento", "Concluída"] },
      { nome: "Pedido", tipo: "relation" },
      { nome: "Agente", tipo: "people" }
    );
  }

  return NextResponse.json({ escritaAtiva: true, campos });
}
/* eslint-disable @typescript-eslint/no-explicit-any */
import { PrismaClient } from "@prisma/client";

try {
  process.loadEnvFile?.();
} catch {}

const prisma = new PrismaClient();
const NOTION_TOKEN = process.env.NOTION_TOKEN || "";

const EMPRESAS_IGNORADAS = new Set([
  "geral",
  "particular",
  "particulares",
  "individual",
  "sem empresa",
  "n/a",
  "na",
  "none",
  "-",
]);

function isEmpresaValida(nome: unknown): nome is string {
  if (typeof nome !== "string") return false;
  const limpo = nome.trim().toLowerCase();
  return limpo.length > 0 && !EMPRESAS_IGNORADAS.has(limpo);
}

function lerProp(page: any, ...nomesCandidatos: string[]): any {
  const props = page?.properties || {};
  const chaves = Object.keys(props);

  for (const candidato of nomesCandidatos) {
    const chaveReal = chaves.find(
      (k) => k.trim().toLowerCase() === candidato.trim().toLowerCase()
    );
    if (!chaveReal) continue;

    const p = props[chaveReal];
    if (!p) continue;

    switch (p.type) {
      case "title":
        return p.title?.map((t: any) => t.plain_text).join("").trim() || "";
      case "rich_text":
        return p.rich_text?.map((t: any) => t.plain_text).join("").trim() || "";
      case "select":
        return p.select?.name?.trim() || "";
      case "status":
        return p.status?.name?.trim() || "";
      case "multi_select":
        return p.multi_select?.map((m: any) => m.name).join(", ").trim() || "";
      case "number":
        return typeof p.number === "number" ? p.number : null;
      case "checkbox":
        return Boolean(p.checkbox);
      case "email":
        return p.email?.trim() || "";
      case "phone_number":
        return p.phone_number?.trim() || "";
      case "date":
        return p.date?.start || null;
      case "relation":
        return p.relation?.map((r: any) => r.id) || [];
      case "formula":
        return p.formula?.string ?? p.formula?.number ?? null;
      case "unique_id":
        if (p.unique_id?.number != null) {
          const pref = p.unique_id.prefix ? `${p.unique_id.prefix}-` : "";
          return `${pref}${p.unique_id.number}`;
        }
        return "";
      default:
        return null;
    }
  }
  return null;
}

function parseData(val: any): Date | null {
  if (!val) return null;
  const d = new Date(String(val));
  return isNaN(d.getTime()) ? null : d;
}

async function descobrirBasesNotion() {
  const res = await fetch("https://api.notion.com/v1/search", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${NOTION_TOKEN}`,
      "Notion-Version": "2022-06-28",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      filter: { value: "database", property: "object" },
      page_size: 100,
    }),
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Falha ao pesquisar bases no Notion (${res.status}): ${txt}`);
  }

  const data: any = await res.json();
  const dbs: any[] = data.results || [];

  const encontradas = {
    utilizadores: "",
    clientes: "",
    pedidos: "",
    tarefas: "",
  };

  console.log(`🔍 Bases encontradas no Notion (${dbs.length}):`);

  for (const db of dbs) {
    const titulo = (db.title?.map((t: any) => t.plain_text).join("") || "Sem título").trim();
    const tituloLower = titulo.toLowerCase();
    const propsLower = Object.keys(db.properties || {}).map((k) => k.toLowerCase());

    console.log(`   • "${titulo}" (${db.id})`);

    if (
      !encontradas.utilizadores &&
      (tituloLower.includes("utilizador") ||
        tituloLower.includes("user") ||
        tituloLower.includes("equipa") ||
        tituloLower.includes("agente") ||
        propsLower.some((p) => p.includes("senhahash") || p.includes("trocarsenha") || p === "perfil"))
    ) {
      encontradas.utilizadores = db.id;
    } else if (
      !encontradas.pedidos &&
      (tituloLower.includes("pedido") ||
        tituloLower.includes("reserva") ||
        tituloLower.includes("bilhete") ||
        propsLower.some((p) => p.includes("pnr") || p.includes("número do bilhete")))
    ) {
      encontradas.pedidos = db.id;
    } else if (
      !encontradas.clientes &&
      (tituloLower.includes("cliente") ||
        tituloLower.includes("passageiro") ||
        propsLower.some((p) => p.includes("passaporte") || p.includes("nome do cliente")))
    ) {
      encontradas.clientes = db.id;
    } else if (
      !encontradas.tarefas &&
      (tituloLower.includes("tarefa") ||
        tituloLower.includes("task") ||
        propsLower.some((p) => p === "prioridade" || p === "prazo"))
    ) {
      encontradas.tarefas = db.id;
    }
  }

  console.log("");
  return encontradas;
}

async function consultarBaseNotion(databaseId: string, label: string): Promise<any[]> {
  if (!databaseId) {
    console.warn(`⚠️  Base "${label}" não encontrada no Notion — a ignorar.`);
    return [];
  }

  const resultados: any[] = [];
  let cursor: string | undefined = undefined;

  while (true) {
    const res = await fetch(`https://api.notion.com/v1/databases/${databaseId}/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${NOTION_TOKEN}`,
        "Notion-Version": "2022-06-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        page_size: 100,
        start_cursor: cursor,
      }),
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Erro ao ler ${label} (${res.status}): ${txt}`);
    }

    const data: any = await res.json();
    resultados.push(...(data.results || []));

    if (!data.has_more || !data.next_cursor) break;
    cursor = data.next_cursor;
  }

  console.log(`📥 ${label}: ${resultados.length} registo(s) lidos.`);
  return resultados;
}

async function main() {
  if (!NOTION_TOKEN) {
    throw new Error("NOTION_TOKEN não encontrado no ficheiro .env");
  }

  console.log("🚀 A iniciar migração Notion -> Supabase...\n");
  const dbs = await descobrirBasesNotion();

  // 1. UTILIZADORES
  const paginasUsers = await consultarBaseNotion(dbs.utilizadores, "Utilizadores");
  const idsUsersValidos = new Set<string>();

  for (const p of paginasUsers) {
    const nome = lerProp(p, "Nome", "Name", "Utilizador") || "Colaborador";
    const email = (lerProp(p, "Email", "E-mail") || "").toLowerCase();
    if (!email) continue;

    const senhaHash =
      lerProp(p, "SenhaHash", "Senha", "Password", "Hash") ||
      "$2b$10$defaulthashplaceholderparatrocar";
    const perfilRaw = (lerProp(p, "Perfil", "Role", "Cargo") || "").toLowerCase();
    const perfil = perfilRaw.includes("super") || perfilRaw.includes("admin") ? "supervisor" : "agente";
    const trocarSenha = Boolean(lerProp(p, "TrocarSenha", "Trocar Senha"));
    const ativoRaw = lerProp(p, "Ativo");
    const ativo = ativoRaw === null ? true : Boolean(ativoRaw);

    await prisma.utilizador.upsert({
      where: { email },
      update: { nome, perfil, trocarSenha, ativo },
      create: {
        id: p.id,
        nome,
        email,
        senhaHash,
        perfil,
        trocarSenha,
        ativo,
      },
    });
    idsUsersValidos.add(p.id);
  }
  console.log(`✅ Utilizadores sincronizados: ${idsUsersValidos.size}\n`);

  // 2. EMPRESAS & CLIENTES
  const paginasClientes = await consultarBaseNotion(dbs.clientes, "Clientes");
  const mapaEmpresas = new Map<string, string>();
  const mapaClientesPorNome = new Map<string, string>();
  const idsClientesValidos = new Set<string>();

  for (const p of paginasClientes) {
    const nome = lerProp(p, "Nome do Cliente", "Nome", "Name") || "Cliente sem nome";
    const empresaRaw = lerProp(p, "Empresa");
    const telefone = lerProp(p, "Telefone", "Contacto", "WhatsApp") || null;
    const email = lerProp(p, "Email", "E-mail") || null;
    const numeroPassaporte = lerProp(p, "Nº do Passaporte", "Passaporte", "Numero Passaporte") || null;
    const validadePassaporte = parseData(lerProp(p, "Validade do Passaporte", "Validade"));
    const favorito = Boolean(lerProp(p, "Favoritar", "Favorito"));

    let empresaId: string | null = null;
    if (isEmpresaValida(empresaRaw)) {
      const chave = empresaRaw.trim().toLowerCase();
      if (mapaEmpresas.has(chave)) {
        empresaId = mapaEmpresas.get(chave)!;
      } else {
        const emp = await prisma.empresa.upsert({
          where: { nome: empresaRaw.trim() },
          update: {},
          create: {
            nome: empresaRaw.trim(),
            telefonePadrao: telefone,
            emailCorporativo: email,
          },
        });
        empresaId = emp.id;
        mapaEmpresas.set(chave, emp.id);
      }
    }

    const tipo = empresaId ? "Corporativo" : "Particular";

    await prisma.cliente.upsert({
      where: { id: p.id },
      update: {
        nome,
        telefone,
        email,
        tipo,
        numeroPassaporte,
        validadePassaporte,
        favorito,
        empresaId,
      },
      create: {
        id: p.id,
        nome,
        telefone,
        email,
        tipo,
        numeroPassaporte,
        validadePassaporte,
        favorito,
        empresaId,
      },
    });

    idsClientesValidos.add(p.id);
    if (nome !== "Cliente sem nome") {
      mapaClientesPorNome.set(nome.trim().toLowerCase(), p.id);
    }
  }
  console.log(`✅ Empresas B2B criadas: ${mapaEmpresas.size}`);
  console.log(`✅ Clientes/Passageiros sincronizados: ${idsClientesValidos.size}\n`);

  // 3. PEDIDOS
  const paginasPedidos = await consultarBaseNotion(dbs.pedidos, "Pedidos");
  const codigosUsados = new Set<string>();
  const idsPedidosValidos = new Set<string>();
  let seqAuto = 1;

  for (const p of paginasPedidos) {
    let codigo = String(
      lerProp(p, "Referência", "Ref", "Código", "ID", "Codigo") || ""
    ).trim();

    if (!codigo || codigosUsados.has(codigo)) {
      while (codigosUsados.has(`LG-MIG-${String(seqAuto).padStart(4, "0")}`)) {
        seqAuto++;
      }
      codigo = `LG-MIG-${String(seqAuto).padStart(4, "0")}`;
      seqAuto++;
    }
    codigosUsados.add(codigo);

    const requerente = lerProp(p, "Requerente") || "";
    const tituloPedido = lerProp(p, "Titulo do Pedido", "Título") || requerente || null;

    const relCliente: string[] = Array.isArray(lerProp(p, "Cliente", "Passageiro"))
      ? lerProp(p, "Cliente", "Passageiro")
      : [];
    let clienteId = relCliente.find((id) => idsClientesValidos.has(id)) || null;

    if (!clienteId && requerente) {
      clienteId = mapaClientesPorNome.get(requerente.trim().toLowerCase()) || null;
    }

    const relAgente: string[] = Array.isArray(lerProp(p, "Agente", "Responsável", "Utilizador"))
      ? lerProp(p, "Agente", "Responsável", "Utilizador")
      : [];
    const agenteId = relAgente.find((id) => idsUsersValidos.has(id)) || null;

    const numBilheteRaw = lerProp(p, "Número do Bilhete", "Bilhete");
    const numeroBilhete = numBilheteRaw != null && numBilheteRaw !== "" ? String(numBilheteRaw) : null;

    const dadosPedido = {
      codigoInterno: codigo,
      pnr: lerProp(p, "PNR/Ref", "PNR") || null,
      numeroBilhete,
      titulo: tituloPedido,
      servico: lerProp(p, "Serviço", "Servico") || "Emissão",
      companhiaAerea: lerProp(p, "Companhia Aérea", "Companhia") || null,
      rota: lerProp(p, "Rota") || null,
      canalEmissao: lerProp(p, "Canal de Emissão", "Canal") || "IATA / BSP Direto",
      dataSolicitacao: parseData(lerProp(p, "Data de Solicitação", "Data Solicitação")),
      dataEmissao: parseData(lerProp(p, "Data de Emissão", "Data Emissão")),
      dataIda: parseData(lerProp(p, "Data de Ida", "Data de Viagem (Ida)")),
      dataRegresso: parseData(lerProp(p, "Data de Regresso", "Data de Viagem (Volta)")),
      checkinFeito: Boolean(lerProp(p, "Check-in", "Checkin")),
      statusPedido: lerProp(p, "Status do Pedido", "Status") || "Confirmado",
      statusPagamento: lerProp(p, "Status de Pagamento", "Status Pagamento") || "Não Pago",
      custoFornecedor: Number(lerProp(p, "Custo Fornecedor (AOA)", "Custo Fornecedor") || 0),
      precoVenda: Number(lerProp(p, "Preço de Venda (AOA)", "Preço de Venda", "Total de Receita") || 0),
      valorPago: Number(lerProp(p, "Valor Pago (AOA)", "Valor Pago") || 0),
      clienteId,
      agenteId,
    };

    await prisma.pedido.upsert({
      where: { id: p.id },
      update: dadosPedido,
      create: {
        id: p.id,
        ...dadosPedido,
      },
    });
    idsPedidosValidos.add(p.id);
  }
  console.log(`✅ Pedidos sincronizados: ${idsPedidosValidos.size}\n`);

  // 4. TAREFAS
  const paginasTarefas = await consultarBaseNotion(dbs.tarefas, "Tarefas");
  let tarefasCount = 0;

  for (const p of paginasTarefas) {
    const titulo = lerProp(p, "Tarefa", "Título", "Titulo", "Name") || "Tarefa";
    const relPedido: string[] = Array.isArray(lerProp(p, "Pedido", "Reserva"))
      ? lerProp(p, "Pedido", "Reserva")
      : [];
    const pedidoId = relPedido.find((id) => idsPedidosValidos.has(id)) || null;

    const relResp: string[] = Array.isArray(lerProp(p, "Responsável", "Agente"))
      ? lerProp(p, "Responsável", "Agente")
      : [];
    const responsavelId = relResp.find((id) => idsUsersValidos.has(id)) || null;

    const dadosTarefa = {
      titulo,
      descricao: lerProp(p, "Descrição", "Notas") || null,
      prazo: parseData(lerProp(p, "Prazo", "Data")),
      prioridade: lerProp(p, "Prioridade") || "Normal",
      status: lerProp(p, "Status", "Estado") || "Pendente",
      pedidoId,
      responsavelId,
    };

    await prisma.tarefa.upsert({
      where: { id: p.id },
      update: dadosTarefa,
      create: {
        id: p.id,
        ...dadosTarefa,
      },
    });
    tarefasCount++;
  }
  console.log(`✅ Tarefas sincronizadas: ${tarefasCount}\n`);
  console.log("🎉 Migração concluída com sucesso!");
}

main()
  .catch((e) => {
    console.error("❌ Erro na migração:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
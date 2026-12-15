/* eslint-disable @typescript-eslint/no-explicit-any */
import { notion, RESOURCES, type ResourceName } from "./notion";
import { listUsers, saveUsers } from "./users";

// Recursos com escrita ativa (vamos abrindo um a um)
export const WRITABLE: ResourceName[] = ["clientes", "pedidos", "tarefas"];

const SOMENTE_LEITURA = new Set([
  "formula", "rollup", "created_time", "created_by",
  "last_edited_time", "last_edited_by", "unique_id", "button", "verification",
]);

const cache = new Map<string, { at: number; props: Record<string, any> }>();

// Cache em memória dos utilizadores do espaço de trabalho do Notion
let notionUsersCache: { at: number; users: any[] } = { at: 0, users: [] };

export async function carregarNotionUsers(): Promise<any[]> {
  if (Date.now() - notionUsersCache.at < 10 * 60 * 1000 && notionUsersCache.users.length > 0) {
    return notionUsersCache.users;
  }
  try {
    const res: any = await notion.users.list({});
    const lista = (res.results ?? []).filter((u: any) => u.type === "person" || u.name);
    notionUsersCache = { at: Date.now(), users: lista };

    // Sincroniza automaticamente os IDs em data/users.json
    try {
      const usersApp = await listUsers();
      let alterado = false;
      for (const u of usersApp) {
        if (!u.notionUserId) {
          const match = lista.find(
            (nu: any) =>
              (nu.person?.email && nu.person.email.toLowerCase() === u.email.toLowerCase()) ||
              (nu.name && nu.name.toLowerCase() === u.nome.toLowerCase()) ||
              (nu.name && u.nome.toLowerCase().includes(nu.name.toLowerCase()))
          );
          if (match?.id) {
            u.notionUserId = match.id;
            alterado = true;
          }
        }
      }
      if (alterado) {
        await saveUsers(usersApp);
      }
    } catch {
      // Ignora erro silencioso de gravação de ficheiro
    }
  } catch (err) {
    console.error("Erro ao carregar utilizadores do Notion:", err);
  }
  return notionUsersCache.users;
}

export async function getSchema(resource: ResourceName): Promise<Record<string, any>> {
  // Mantém a lista de utilizadores do Notion sempre atualizada em cache
  if (notionUsersCache.users.length === 0 || Date.now() - notionUsersCache.at > 10 * 60 * 1000) {
    await carregarNotionUsers();
  }

  const hit = cache.get(resource);
  if (hit && Date.now() - hit.at < 5 * 60 * 1000) return hit.props;
  const ds: any = await notion.dataSources.retrieve({ data_source_id: RESOURCES[resource] });
  cache.set(resource, { at: Date.now(), props: ds.properties });
  return ds.properties;
}

export class ValidationError extends Error {
  constructor(public detalhes: string[]) {
    super("Dados inválidos");
  }
}

function opcoes(def: any): string[] {
  return (def[def.type].options ?? []).map((o: any) => o.name);
}

async function convert(nome: string, def: any, v: any, erros: string[]): Promise<any> {
  const bad = (msg: string) => {
    erros.push(`"${nome}": ${msg}`);
    return undefined;
  };

  switch (def.type) {
    case "title":
    case "rich_text": {
      if (v === null) return { [def.type]: [] };
      if (typeof v !== "string") return bad("deve ser texto");
      if (v.length > 2000) return bad("máximo de 2000 caracteres");
      return { [def.type]: v ? [{ text: { content: v } }] : [] };
    }
    case "number":
      if (v !== null && typeof v !== "number") return bad("deve ser número");
      return { number: v };
    case "checkbox":
      if (typeof v !== "boolean") return bad("deve ser verdadeiro ou falso");
      return { checkbox: v };
    case "email":
    case "phone_number":
    case "url":
      if (v !== null && typeof v !== "string") return bad("deve ser texto");
      return { [def.type]: v || null };
    case "select":
    case "status": {
      if (v === null) return def.type === "select" ? { select: null } : bad("não pode ficar vazio");
      const ok = opcoes(def);
      if (!ok.includes(v)) return bad(`valor inválido "${v}". Aceites: ${ok.join(", ")}`);
      return { [def.type]: { name: v } };
    }
    case "multi_select": {
      if (!Array.isArray(v)) return bad("deve ser uma lista");
      const ok = opcoes(def);
      const invalidos = v.filter((x) => !ok.includes(x));
      if (invalidos.length) return bad(`valores inválidos: ${invalidos.join(", ")}. Aceites: ${ok.join(", ")}`);
      return { multi_select: v.map((name: string) => ({ name })) };
    }
    case "date": {
      if (v === null) return { date: null };
      if (typeof v === "string") return { date: { start: v } };
      if (typeof v === "object" && typeof v.inicio === "string")
        return { date: { start: v.inicio, end: v.fim ?? null } };
      return bad('deve ser "AAAA-MM-DD" ou {"inicio":"...","fim":"..."}');
    }
    case "people": {
      if (v === null || v === undefined) return { people: [] };
      const lista = Array.isArray(v) ? v : [v];
      if (lista.length === 0) return { people: [] };

      const usersApp = await listUsers();
      const usersNotion = notionUsersCache.users;
      const ids: string[] = [];

      for (const item of lista) {
        if (!item) continue;
        const s = typeof item === "object" ? item.id || item.nome || item.name : String(item).trim();
        if (!s) continue;

        // 1. Se já for um UUID do Notion
        if (/^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i.test(s)) {
          ids.push(s);
          continue;
        }

        // 2. Procura em users.json por nome, email ou notionUserId
        const uApp = usersApp.find(
          (u) =>
            u.nome.toLowerCase() === s.toLowerCase() ||
            u.email.toLowerCase() === s.toLowerCase() ||
            u.notionUserId === s
        );
        if (uApp?.notionUserId && /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i.test(uApp.notionUserId)) {
          ids.push(uApp.notionUserId);
          continue;
        }

        // 3. Procura diretamente nos utilizadores do workspace do Notion por nome ou email
        const uNotion = usersNotion.find(
          (nu: any) =>
            (nu.name && nu.name.toLowerCase() === s.toLowerCase()) ||
            (nu.person?.email && nu.person.email.toLowerCase() === s.toLowerCase()) ||
            (nu.name && s.toLowerCase().includes(nu.name.toLowerCase()))
        );
        if (uNotion?.id) {
          ids.push(uNotion.id);
          continue;
        }

        return bad(`o agente "${s}" não foi encontrado no Notion. Certifique-se de que o utilizador existe no espaço de trabalho`);
      }

      return { people: ids.map((id) => ({ id })) };
    }
    case "relation": {
      if (v === null || v === undefined) return { relation: [] };
      const lista = Array.isArray(v) ? v : [v];
      const ids = lista.map((x) => (typeof x === "object" ? x.id : String(x))).filter(Boolean);
      return { relation: ids.map((id) => ({ id })) };
    }
    default:
      return bad(`tipo "${def.type}" ainda não suportado na escrita`);
  }
}

export async function buildProperties(schema: Record<string, any>, body: any, criar: boolean) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    throw new ValidationError(["O corpo do pedido deve ser um objeto JSON"]);

  const erros: string[] = [];
  const props: Record<string, any> = {};

  for (const [nome, v] of Object.entries(body)) {
    const def = schema[nome];
    if (!def) {
      // Em edições (PATCH), ignora campos extras em vez de bloquear
      if (!criar) continue;
      erros.push(`Campo desconhecido: "${nome}"`);
      continue;
    }
    if (SOMENTE_LEITURA.has(def.type)) {
      if (!criar) continue;
      erros.push(`Campo só de leitura: "${nome}"`);
      continue;
    }
    const out = await convert(nome, def, v, erros);
    if (out !== undefined) props[nome] = out;
  }

  const titulo = Object.keys(schema).find((k) => schema[k].type === "title")!;
  if (criar && !(typeof body[titulo] === "string" && body[titulo].trim()))
    erros.push(`"${titulo}" é obrigatório`);

  if (erros.length) throw new ValidationError(erros);
  return props;
}
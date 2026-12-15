import { Client } from "@notionhq/client";

export const notion = new Client({ auth: process.env.NOTION_TOKEN });

// IDs dos data sources do CRM Luandagate
export const RESOURCES = {
  clientes: process.env.NOTION_DB_CLIENTES || "00000000-0000-0000-0000-000000000001",
  pedidos: process.env.NOTION_DB_PEDIDOS || "00000000-0000-0000-0000-000000000002",
  comunicacoes: process.env.NOTION_DB_COMUNICACOES || "00000000-0000-0000-0000-000000000003",
  tarefas: process.env.NOTION_DB_TAREFAS || "00000000-0000-0000-0000-000000000004",
} as const;

export type ResourceName = keyof typeof RESOURCES;

export function isResource(name: string): name is ResourceName {
  return name in RESOURCES;
}

// Tolerância a falhas: reexecuta chamadas em caso de 429 ou oscilações de rede
export async function executarComRetry<T>(fn: () => Promise<T>, tentativas = 3, esperaMs = 350): Promise<T> {
  let erroUltimo: any;
  for (let i = 0; i < tentativas; i++) {
    try {
      return await fn();
    } catch (err: any) {
      erroUltimo = err;
      const status = err?.status || err?.code;
      // Se for rate limit (429) ou erro temporário de servidor (500/502/503/504)
      const transitório = status === 429 || status === 502 || status === 503 || status === 504 || err?.message?.includes("fetch");
      if (transitório && i < tentativas - 1) {
        await new Promise((res) => setTimeout(res, esperaMs * (i + 1)));
        continue;
      }
      throw err;
    }
  }
  throw erroUltimo;
}

// Cache da propriedade de título
const titleCache = new Map<string, string>();

export async function getTitleProp(resource: ResourceName): Promise<string> {
  const cached = titleCache.get(resource);
  if (cached) return cached;
  const ds: any = await executarComRetry(() =>
    notion.dataSources.retrieve({ data_source_id: RESOURCES[resource] })
  );
  const entry = Object.entries(ds.properties).find(([, p]: any) => p.type === "title");
  if (!entry) throw new Error("Base sem propriedade de título");
  titleCache.set(resource, entry[0]);
  return entry[0];
}
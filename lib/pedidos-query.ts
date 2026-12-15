/* eslint-disable @typescript-eslint/no-explicit-any */
import { getQueryClient } from "@/lib/query-client";
import { idbGravar, idbLer, idbRemover } from "@/lib/idb-cache";

export type EscopoPedidos = "ativos" | "historico" | "arquivados";
export type ContadoresEscopoServidor = { ativos: number; historico: number; arquivados: number };

const ESCOPO_FRESH_MS = 90_000;
const ESCOPO_MAX_IDB_MS = 12 * 60 * 60_000;
const CONTADORES_QUERY_KEY = ["pedidos", "contadores"] as const;
const CONTADORES_IDB_KEY = "pedidos:contadores:v1";

const timersPrefetchEscopo: Partial<Record<EscopoPedidos, ReturnType<typeof setTimeout>>> = {};

function queryKeyEscopo(escopo: EscopoPedidos) {
  return ["pedidos", "escopo", escopo] as const;
}

function idbKeyEscopo(escopo: EscopoPedidos) {
  return `pedidos:escopo:${escopo}:v1`;
}

export function mesclarPedidosPorId(atual: any[], novos: any[]): any[] {
  if (atual.length === 0) return novos;
  const mapa = new Map<string, any>();
  for (const item of atual) {
    if (item?.id) mapa.set(item.id, item);
  }
  for (const item of novos) {
    if (item?.id) mapa.set(item.id, item);
  }
  return Array.from(mapa.values());
}

export function lerPedidosEscopoMemoria(escopo: EscopoPedidos): any[] | null {
  if (typeof window === "undefined") return null;
  const dados = getQueryClient().getQueryData<any[]>(queryKeyEscopo(escopo));
  return Array.isArray(dados) && dados.length > 0 ? dados : null;
}

export function lerPedidosAtivosMemoria(): { items: any[]; contadores?: ContadoresEscopoServidor } | null {
  if (typeof window === "undefined") return null;
  const qc = getQueryClient();
  const items = qc.getQueryData<any[]>(queryKeyEscopo("ativos"));
  if (!Array.isArray(items) || items.length === 0) return null;
  const contadores = qc.getQueryData<ContadoresEscopoServidor>(CONTADORES_QUERY_KEY);
  return { items, contadores };
}

export async function hidratarPedidosDeIdb(): Promise<void> {
  if (typeof window === "undefined") return;
  const qc = getQueryClient();
  const [ativosIdb, contIdb] = await Promise.all([
    idbLer<any[]>(idbKeyEscopo("ativos")),
    idbLer<ContadoresEscopoServidor>(CONTADORES_IDB_KEY),
  ]);

  const agora = Date.now();
  if (contIdb?.value && agora - contIdb.updatedAt < ESCOPO_MAX_IDB_MS) {
    if (!qc.getQueryData(CONTADORES_QUERY_KEY)) {
      qc.setQueryData(CONTADORES_QUERY_KEY, contIdb.value, { updatedAt: contIdb.updatedAt });
    }
  }
  if (Array.isArray(ativosIdb?.value) && ativosIdb.value.length > 0 && agora - ativosIdb.updatedAt < ESCOPO_MAX_IDB_MS) {
    if (!qc.getQueryData(queryKeyEscopo("ativos"))) {
      qc.setQueryData(queryKeyEscopo("ativos"), ativosIdb.value, { updatedAt: ativosIdb.updatedAt });
    }
  }
}

async function buscarEscopoDaRede(
  escopo: EscopoPedidos,
  incluirContadores: boolean
): Promise<{ items: any[]; contadores?: ContadoresEscopoServidor }> {
  const todos: any[] = [];
  let cursor: string | null = null;
  let contadoresRecebidos: ContadoresEscopoServidor | undefined;

  for (let i = 0; i < 50; i++) {
    const qs = new URLSearchParams({
      limit: "200",
      escopo,
    });
    if (incluirContadores && i === 0) qs.set("incluirContadores", "1");
    if (cursor) qs.set("cursor", cursor);

    const r = await fetch(`/api/pedidos?${qs.toString()}`, { credentials: "same-origin" });
    if (r.status === 401) throw new Error("sessao");
    if (!r.ok) throw new Error("falha");
    const d = await r.json();
    todos.push(...(d.items || []));
    if (d.contadoresEscopo) {
      contadoresRecebidos = d.contadoresEscopo;
    }
    cursor = d.nextCursor;
    if (!cursor) break;
  }

  const qc = getQueryClient();
  qc.setQueryData(queryKeyEscopo(escopo), todos);
  void idbGravar(idbKeyEscopo(escopo), todos);

  if (contadoresRecebidos) {
    qc.setQueryData(CONTADORES_QUERY_KEY, contadoresRecebidos);
    void idbGravar(CONTADORES_IDB_KEY, contadoresRecebidos);
  }

  const contadoresFinais = contadoresRecebidos ?? qc.getQueryData<ContadoresEscopoServidor>(CONTADORES_QUERY_KEY);

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("lg:pedidos-atualizados", {
        detail: { escopo, items: todos, contadores: contadoresFinais },
      })
    );
  }

  return { items: todos, contadores: contadoresFinais };
}

export async function carregarEscopoPedidos(
  escopo: EscopoPedidos,
  opcoes?: { forcar?: boolean; incluirContadores?: boolean }
): Promise<{ items: any[]; contadores?: ContadoresEscopoServidor }> {
  const forcar = Boolean(opcoes?.forcar);
  const incluirContadores = Boolean(opcoes?.incluirContadores);
  const qc = getQueryClient();
  const qKey = queryKeyEscopo(escopo);

  if (!forcar) {
    const estado = qc.getQueryState(qKey);
    const emRam = qc.getQueryData<any[]>(qKey);
    const contRam = qc.getQueryData<ContadoresEscopoServidor>(CONTADORES_QUERY_KEY);

    if (Array.isArray(emRam) && emRam.length > 0) {
      const idade = estado?.dataUpdatedAt ? Date.now() - estado.dataUpdatedAt : Infinity;
      if (idade >= ESCOPO_FRESH_MS || (incluirContadores && !contRam)) {
        void qc
          .fetchQuery({
            queryKey: qKey,
            queryFn: () => buscarEscopoDaRede(escopo, incluirContadores || escopo === "ativos").then((r) => r.items),
            staleTime: 0,
          })
          .catch(() => {});
      }
      return { items: emRam, contadores: contRam };
    }

    const [idbEscopo, idbCont] = await Promise.all([
      idbLer<any[]>(idbKeyEscopo(escopo)),
      incluirContadores ? idbLer<ContadoresEscopoServidor>(CONTADORES_IDB_KEY) : Promise.resolve(null),
    ]);

    if (idbCont?.value && Date.now() - idbCont.updatedAt < ESCOPO_MAX_IDB_MS) {
      qc.setQueryData(CONTADORES_QUERY_KEY, idbCont.value, { updatedAt: idbCont.updatedAt });
    }

    if (Array.isArray(idbEscopo?.value) && idbEscopo.value.length > 0 && Date.now() - idbEscopo.updatedAt < ESCOPO_MAX_IDB_MS) {
      qc.setQueryData(qKey, idbEscopo.value, { updatedAt: idbEscopo.updatedAt });
      const idadeIdb = Date.now() - idbEscopo.updatedAt;
      const contAtual = qc.getQueryData<ContadoresEscopoServidor>(CONTADORES_QUERY_KEY);

      if (idadeIdb >= ESCOPO_FRESH_MS || (incluirContadores && !contAtual)) {
        void qc
          .fetchQuery({
            queryKey: qKey,
            queryFn: () => buscarEscopoDaRede(escopo, incluirContadores || escopo === "ativos").then((r) => r.items),
            staleTime: 0,
          })
          .catch(() => {});
      }
      return { items: idbEscopo.value, contadores: contAtual };
    }
  } else {
    await qc.invalidateQueries({ queryKey: qKey });
  }

  let contadoresCapturados: ContadoresEscopoServidor | undefined;
  const items = await qc.fetchQuery({
    queryKey: qKey,
    queryFn: async () => {
      const res = await buscarEscopoDaRede(escopo, incluirContadores);
      contadoresCapturados = res.contadores;
      return res.items;
    },
    staleTime: forcar ? 0 : ESCOPO_FRESH_MS,
  });

  return {
    items,
    contadores: contadoresCapturados ?? qc.getQueryData<ContadoresEscopoServidor>(CONTADORES_QUERY_KEY),
  };
}

export function prefetchEscopoPedidos(escopo: EscopoPedidos) {
  if (typeof window === "undefined") return;
  const qc = getQueryClient();
  const estado = qc.getQueryState(queryKeyEscopo(escopo));
  if (estado?.dataUpdatedAt && Date.now() - estado.dataUpdatedAt < ESCOPO_FRESH_MS) return;
  if (timersPrefetchEscopo[escopo]) return;

  timersPrefetchEscopo[escopo] = setTimeout(() => {
    delete timersPrefetchEscopo[escopo];
    void carregarEscopoPedidos(escopo, { incluirContadores: escopo === "ativos" }).catch(() => {});
  }, 90);
}

export function cancelarPrefetchEscopoPedidos(escopo: EscopoPedidos) {
  const t = timersPrefetchEscopo[escopo];
  if (t) {
    clearTimeout(t);
    delete timersPrefetchEscopo[escopo];
  }
}

export function prefetchPedidosAtivos() {
  prefetchEscopoPedidos("ativos");
}

export function cancelarPrefetchPedidosAtivos() {
  cancelarPrefetchEscopoPedidos("ativos");
}

export function invalidarCachePedidos() {
  const qc = getQueryClient();
  qc.removeQueries({ queryKey: ["pedidos"] });
  void idbRemover(idbKeyEscopo("ativos"));
  void idbRemover(idbKeyEscopo("historico"));
  void idbRemover(idbKeyEscopo("arquivados"));
  void idbRemover(CONTADORES_IDB_KEY);
}

import { QueryClient } from "@tanstack/react-query";
import { idbLimparTudo } from "@/lib/idb-cache";

function criarQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 90_000,
        gcTime: 30 * 60_000,
        refetchOnWindowFocus: false,
        retry: 1,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;
let hidratadoNoCliente = false;

export function getQueryClient(): QueryClient {
  if (typeof window === "undefined") {
    return criarQueryClient();
  }
  if (!browserQueryClient) {
    browserQueryClient = criarQueryClient();
  }
  return browserQueryClient;
}

export function foiHidratadoNoCliente(): boolean {
  return hidratadoNoCliente;
}

export function marcarHidratadoNoCliente(): void {
  hidratadoNoCliente = true;
}

export async function limparTodoCacheCrm(): Promise<void> {
  if (browserQueryClient) {
    browserQueryClient.clear();
  }
  await idbLimparTudo();
  if (typeof window !== "undefined") {
    try {
      sessionStorage.removeItem("lg_clientes_cache_v1");
    } catch {}
  }
}

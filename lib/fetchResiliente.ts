/* eslint-disable @typescript-eslint/no-explicit-any */
export async function fetchJsonResiliente<T = any>(
  url: string,
  cacheKey: string,
  tentativas = 3
): Promise<{ data: T; fromCache: boolean }> {
  let ultimoErro: any = null;

  for (let i = 0; i < tentativas; i++) {
    try {
      const res = await fetch(url, { credentials: "same-origin", cache: "no-store" });
      if (res.status === 401 && typeof window !== "undefined") {
        window.location.href = "/login";
        throw new Error("Sessão expirada");
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as T;
      try {
        localStorage.setItem(`lg_cache_${cacheKey}`, JSON.stringify({ ts: Date.now(), data }));
      } catch {}
      return { data, fromCache: false };
    } catch (err) {
      ultimoErro = err;
      if (i < tentativas - 1) {
        await new Promise((r) => setTimeout(r, 350 * (i + 1)));
      }
    }
  }

  try {
    const raw = localStorage.getItem(`lg_cache_${cacheKey}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.data) {
        return { data: parsed.data as T, fromCache: true };
      }
    }
  } catch {}

  throw ultimoErro || new Error("Falha de ligação ao servidor");
}


const _memCacheInstantaneo = new Map<string, any>();

export function lerCacheInstantaneo<T = any>(chave: string): T | null {
  if (_memCacheInstantaneo.has(chave)) {
    return _memCacheInstantaneo.get(chave) as T;
  }
  if (typeof window !== "undefined") {
    try {
      const raw = sessionStorage.getItem("lg_swr_" + chave);
      if (raw) {
        const parsed = JSON.parse(raw) as T;
        _memCacheInstantaneo.set(chave, parsed);
        return parsed;
      }
    } catch {}
  }
  return null;
}

export function guardarCacheInstantaneo<T = any>(chave: string, valor: T): void {
  _memCacheInstantaneo.set(chave, valor);
  if (typeof window !== "undefined") {
    try {
      sessionStorage.setItem("lg_swr_" + chave, JSON.stringify(valor));
    } catch {}
  }
}

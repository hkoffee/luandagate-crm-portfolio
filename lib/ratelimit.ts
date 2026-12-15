const falhas = new Map<string, { n: number; ate: number }>();
const JANELA_MS = 15 * 60 * 1000;
const JANELA_SEG = 15 * 60;

function upstashConfig(): { url: string; token: string } | null {
  const url = (process.env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, "");
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  return url && token ? { url, token } : null;
}

async function syncUpstash(chave: string, op: "incr" | "del") {
  const cfg = upstashConfig();
  if (!cfg) return;
  try {
    const safeKey = encodeURIComponent(`ratelimit:${chave}`);
    if (op === "del") {
      await fetch(`${cfg.url}/del/${safeKey}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${cfg.token}` },
      });
      return;
    }
    const res = await fetch(`${cfg.url}/incr/${safeKey}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.token}` },
    });
    if (res.ok) {
      const data = await res.json();
      if (Number(data?.result) === 1) {
        await fetch(`${cfg.url}/expire/${safeKey}/${JANELA_SEG}`, {
          method: "POST",
          headers: { Authorization: `Bearer ${cfg.token}` },
        });
      }
    }
  } catch (err) {
    console.error("[RateLimit Upstash]:", err instanceof Error ? err.message : "falha de rede");
  }
}

// Devolve os segundos que faltam para desbloquear (0 = livre)
export function bloqueado(chave: string, max: number): number {
  const f = falhas.get(chave);
  if (!f) return 0;
  if (Date.now() > f.ate) {
    falhas.delete(chave);
    return 0;
  }
  return f.n >= max ? Math.ceil((f.ate - Date.now()) / 1000) : 0;
}

export function registarFalha(chave: string) {
  const agora = Date.now();
  const f = falhas.get(chave);
  if (!f || agora > f.ate) falhas.set(chave, { n: 1, ate: agora + JANELA_MS });
  else f.n++;
  void syncUpstash(chave, "incr");
}

export function limpar(chave: string) {
  falhas.delete(chave);
  void syncUpstash(chave, "del");
}

/* eslint-disable @typescript-eslint/no-explicit-any */
import { PrismaClient } from "@prisma/client";

const ERROS_TRANSITORIOS_DB = [
  "P1001",
  "P1002",
  "P1008",
  "P1017",
  "P2024",
  "can't reach database",
  "connection terminated",
  "server has closed the connection",
  "maxclientsinsessionmode",
  "max client connections",
  "too many clients",
  "econnreset",
  "etimedout",
  "socket hang up",
  "fetch failed",
];

function isErroTransitorioDb(err: unknown): boolean {
  const msg = String((err as { message?: string; code?: string })?.message || err || "").toLowerCase();
  const code = String((err as { code?: string })?.code || "");
  return ERROS_TRANSITORIOS_DB.some(
    (padrao) => code === padrao || msg.includes(padrao.toLowerCase())
  );
}

function construirUrlPrismaOtimizada(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  try {
    const u = new URL(raw);
    const usaTransactionPooler =
      u.port === "6543" || u.searchParams.get("pgbouncer") === "true";

    if (usaTransactionPooler) {
      const limiteAtual = Number(u.searchParams.get("connection_limit") || "0");
      const limiteIdeal = process.env.VERCEL ? 6 : 10;
      if (!limiteAtual || limiteAtual < limiteIdeal) {
        u.searchParams.set("connection_limit", String(limiteIdeal));
      }
      if (!u.searchParams.get("pool_timeout")) {
        u.searchParams.set("pool_timeout", "20");
      }
      if (!u.searchParams.get("pgbouncer")) {
        u.searchParams.set("pgbouncer", "true");
      }
    }
    return u.toString();
  } catch {
    return raw;
  }
}

function criarPrismaResiliente(): PrismaClient {
  const urlOtimizada = construirUrlPrismaOtimizada();
  const base = new PrismaClient({
    ...(urlOtimizada ? { datasources: { db: { url: urlOtimizada } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

  return base.$extends({
    query: {
      $allModels: {
        async $allOperations({ args, query }) {
          let ultimoErro: unknown;
          for (let i = 0; i < 4; i++) {
            try {
              return await query(args);
            } catch (err) {
              ultimoErro = err;
              if (i === 3 || !isErroTransitorioDb(err)) {
                throw err;
              }
              await new Promise((r) => setTimeout(r, 250 * Math.pow(2, i)));
            }
          }
          throw ultimoErro;
        },
      },
    },
  }) as unknown as PrismaClient;
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? criarPrismaResiliente();

globalForPrisma.prisma = prisma;

export async function comRetryDb<T>(
  operacao: () => Promise<T>,
  tentativas = 4
): Promise<T> {
  let ultimoErro: unknown;
  for (let i = 0; i < tentativas; i++) {
    try {
      return await operacao();
    } catch (err) {
      ultimoErro = err;
      if (i === tentativas - 1 || !isErroTransitorioDb(err)) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 250 * Math.pow(2, i)));
    }
  }
  throw ultimoErro;
}

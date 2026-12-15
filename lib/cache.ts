/* eslint-disable @typescript-eslint/no-explicit-any */

type EntradaCache = {
  expiraEm: number;
  dados: any;
};

// Armazenamento em memória no processo Node.js do servidor
const store = new Map<string, EntradaCache>();

export const serverCache = {
  get(chave: string): any | null {
    const item = store.get(chave);
    if (!item) return null;
    if (Date.now() > item.expiraEm) {
      store.delete(chave);
      return null;
    }
    return item.dados;
  },

  set(chave: string, dados: any, ttlSegundos = 45): void {
    store.set(chave, {
      expiraEm: Date.now() + ttlSegundos * 1000,
      dados,
    });
  },

  // Invalida todas as consultas de um recurso (ex: após criar/editar pedido ou tarefa)
  invalidarRecurso(recurso: string): void {
    for (const key of store.keys()) {
      if (key.startsWith(`${recurso}:`)) {
        store.delete(key);
      }
    }
  },

  limparTudo(): void {
    store.clear();
  },
};
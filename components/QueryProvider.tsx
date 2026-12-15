"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { getQueryClient, marcarHidratadoNoCliente } from "@/lib/query-client";
import { hidratarClientesDeIdb } from "@/lib/clientes-helpers";
import { hidratarPedidosDeIdb } from "@/lib/pedidos-query";

export default function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => getQueryClient());

  useEffect(() => {
    marcarHidratadoNoCliente();
    void hidratarPedidosDeIdb();
    void hidratarClientesDeIdb();
  }, []);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

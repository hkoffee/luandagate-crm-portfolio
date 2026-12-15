"use client";
import GavetaPerfil360 from "@/components/GavetaPerfil360";
import { type ClienteCRM, extrairTexto } from "@/lib/clientes-helpers";

export default function GavetaBilhetesCliente({
  cliente,
  onFechar,
  onEditarCliente,
}: {
  cliente: ClienteCRM | null;
  onFechar: () => void;
  onEditarCliente?: (clienteId: string) => void;
}) {
  return (
    <GavetaPerfil360
      alvo={
        cliente
          ? {
              clienteId: cliente.id,
              nome: extrairTexto(cliente["Nome do Cliente"]),
              passaporte: extrairTexto(cliente["Nº do Passaporte"]) || extrairTexto(cliente["Nº do BI"]),
              contacto: extrairTexto(cliente.Telefone),
              email: extrairTexto(cliente.Email),
            }
          : null
      }
      onFechar={onFechar}
      onEditarClienteLocal={onEditarCliente}
    />
  );
}

import { redirect } from "next/navigation";
import { lerSessao } from "@/lib/session";
import Definicoes from "@/components/Definicoes";

export default async function PaginaDefinicoes() {
  const s = await lerSessao();
  if (!s) redirect("/login");
  if (s.trocarSenha) redirect("/trocar-senha");
  
  // Bloqueio de Segurança: Apenas o Supervisor acede a esta página
  if (s.perfil !== "supervisor") redirect("/pedidos");

  return <Definicoes nome={s.nome} perfil={s.perfil} />;
}
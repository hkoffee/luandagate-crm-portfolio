import { redirect } from "next/navigation";
import { lerSessao } from "@/lib/session";
import Dashboard from "@/components/Dashboard";

export default async function DashboardPage() {
  const s = await lerSessao();
  
  if (!s) redirect("/login");
  if (s.trocarSenha) redirect("/trocar-senha");
  if (s.perfil !== "supervisor") redirect("/");

  return <Dashboard nome={s.nome} perfil={s.perfil} />;
}
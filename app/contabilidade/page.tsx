import { redirect } from "next/navigation";
import { lerSessao } from "@/lib/session";
import { normalizarPerfil } from "@/lib/users";
import QuadroContabilidade from "@/components/QuadroContabilidade";

export default async function PaginaContabilidade() {
  const s = await lerSessao();
  if (!s) redirect("/login");
  if (s.trocarSenha) redirect("/trocar-senha");

  const perfil = normalizarPerfil(s.perfil);
  if (
    perfil !== "supervisor" &&
    perfil !== "contabilista" &&
    perfil !== "assistente_contabilidade"
  ) {
    redirect("/");
  }

  return <QuadroContabilidade nome={s.nome} perfil={perfil} />;
}

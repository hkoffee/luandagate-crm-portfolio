import { redirect } from "next/navigation";
import { lerSessao } from "@/lib/session";
import Quadro from "@/components/Quadro";
import QuadroContabilidade from "@/components/QuadroContabilidade";

export default async function PaginaPedidos() {
  const s = await lerSessao();
  if (!s) redirect("/login");
  if (s.trocarSenha) redirect("/trocar-senha");

  if (s.perfil === "contabilista" || s.perfil === "assistente_contabilidade") {
    return <QuadroContabilidade nome={s.nome} perfil={s.perfil} />;
  }

  return <Quadro nome={s.nome} perfil={s.perfil} />;
}

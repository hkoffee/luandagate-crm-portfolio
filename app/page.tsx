import { redirect } from "next/navigation";
import { lerSessao } from "@/lib/session";
import { isPerfilContabilidade } from "@/lib/users";
import HubCentral from "@/components/HubCentral";

export default async function Inicio() {
  const s = await lerSessao();

  if (!s) redirect("/login");
  if (s.trocarSenha) redirect("/trocar-senha");
  if (isPerfilContabilidade(s.perfil)) redirect("/pedidos");

  return <HubCentral nome={s.nome} perfil={s.perfil} />;
}

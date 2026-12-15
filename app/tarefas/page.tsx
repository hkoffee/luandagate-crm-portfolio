import { redirect } from "next/navigation";
import { lerSessao } from "@/lib/session";
import { listUsers } from "@/lib/users";
import Tarefas from "@/components/Tarefas";

export default async function PaginaTarefas() {
  const s = await lerSessao();
  if (!s) redirect("/login");
  if (s.trocarSenha) redirect("/trocar-senha");

  let meuNotionUserId = s.notionUserId || "";
  let agentes: Array<{ nome: string; notionUserId: string; perfil: string }> = [];

  try {
    const todosUsuarios = await listUsers();
    const meuUsuario = todosUsuarios.find(
      (u) => u.email.toLowerCase() === s.email.toLowerCase()
    );
    meuNotionUserId = s.notionUserId || meuUsuario?.notionUserId || "";

    agentes = todosUsuarios
      .filter((u) => u.nome)
      .map((u) => ({
        nome: u.nome,
        notionUserId: u.notionUserId || "",
        perfil: u.perfil,
      }));
  } catch {
    if (s.nome) {
      agentes = [
        {
          nome: s.nome,
          notionUserId: meuNotionUserId,
          perfil: s.perfil,
        },
      ];
    }
  }

  return (
    <Tarefas
      nome={s.nome}
      perfil={s.perfil}
      meuNotionUserId={meuNotionUserId}
      agentesDisponiveis={agentes}
    />
  );
}

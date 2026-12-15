/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { authenticate } from "@/lib/auth";
import { listUsers } from "@/lib/users";

export async function GET(req: Request) {
  const auth = await authenticate(req);
  if (!auth) return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });
  if (auth.role !== "supervisor") return NextResponse.json({ erro: "Sem permissão" }, { status: 403 });

  try {
    const utilizadoresDb = await listUsers();

    const pessoas = utilizadoresDb.map((u) => ({
      id: u.notionUserId || u.email,
      nome: u.nome,
      email: u.email,
      cargo: u.cargo,
      departamento: u.departamento,
      corAvatar: u.corAvatar,
      avatarUrl: u.avatarUrl,
      telefone: u.telefone,
    }));

    return NextResponse.json({ pessoas });
  } catch (e) {
    return NextResponse.json(
      { erro: "Falha ao ler utilizadores da base de dados"},
      { status: 500 }
    );
  }
}

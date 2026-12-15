import { NextRequest, NextResponse } from "next/server";
import { autorizar } from "@/lib/auth";
import { serverCache } from "@/lib/cache";
import { obterOperacoesEmpresa } from "@/lib/empresa-operacoes";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const check = await autorizar(req, { modulo: "clientes" });
  if (!check.ok) return check.resposta;

  const { id } = await context.params;
  const cleanId = id?.trim();
  if (!cleanId) {
    return NextResponse.json({ erro: "ID da empresa inválido." }, { status: 400 });
  }

  const force = req.nextUrl.searchParams.get("force") === "1";
  const cacheKey = `empresas:operacoes:${cleanId}`;
  if (!force) {
    const cached = serverCache.get(cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }
  }

  const dados = await obterOperacoesEmpresa(cleanId);
  if (!dados) {
    return NextResponse.json({ erro: "Empresa não encontrada." }, { status: 404 });
  }

  const payload = { ok: true, ...dados };
  serverCache.set(cacheKey, payload, 45);
  return NextResponse.json(payload);
}

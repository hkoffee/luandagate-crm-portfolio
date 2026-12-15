/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { authenticate } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serverCache } from "@/lib/cache";
import { type PlaybookOperacional, type DominioPlaybook } from "@/lib/wiki-playbooks";

const CHAVE_PLAYBOOKS_DB = "wiki_playbooks_v1";
const DOMINIOS_VALIDOS = new Set<DominioPlaybook>([
  "emissao",
  "pos_venda_pnr",
  "reemissao",
  "reembolso",
  "politica_balcao",
]);

function sanitizarListaPlaybooks(raw: unknown): PlaybookOperacional[] {
  if (!Array.isArray(raw)) return [];
  const limpos: PlaybookOperacional[] = [];

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, any>;
    const id = String(obj.id || "").trim().slice(0, 80);
    const titulo = String(obj.titulo || "").trim().slice(0, 180);
    if (!id || !titulo) continue;

    const dominioRaw = String(obj.dominio || "emissao") as DominioPlaybook;
    const dominio: DominioPlaybook = DOMINIOS_VALIDOS.has(dominioRaw) ? dominioRaw : "emissao";

    const passosRaw = Array.isArray(obj.passos) ? obj.passos : [];
    const passos = passosRaw
      .map((p: any) => ({
        titulo: String(p?.titulo || "").trim().slice(0, 180),
        instrucao: String(p?.instrucao || "").trim().slice(0, 800),
        galileo: p?.galileo ? String(p.galileo).trim().slice(0, 220) : undefined,
        sabre: p?.sabre ? String(p.sabre).trim().slice(0, 220) : undefined,
      }))
      .filter((p: any) => p.titulo || p.instrucao || p.galileo || p.sabre);

    const tags = Array.isArray(obj.tags)
      ? obj.tags.map((t: any) => String(t || "").trim().toLowerCase()).filter(Boolean).slice(0, 25)
      : [];

    limpos.push({
      id,
      dominio,
      titulo,
      perguntaGatilho: obj.perguntaGatilho ? String(obj.perguntaGatilho).trim().slice(0, 220) : undefined,
      resumo: String(obj.resumo || "").trim().slice(0, 400),
      alertaCritico: obj.alertaCritico ? String(obj.alertaCritico).trim().slice(0, 500) : undefined,
      passos,
      verificacaoFinal: obj.verificacaoFinal ? String(obj.verificacaoFinal).trim().slice(0, 350) : undefined,
      tags,
      atualizadoEm: obj.atualizadoEm ? String(obj.atualizadoEm) : undefined,
      atualizadoPor: obj.atualizadoPor ? String(obj.atualizadoPor) : undefined,
    });
  }

  return limpos;
}

export async function GET(req: Request) {
  const auth = await authenticate(req);
  if (!auth) return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });

  const hit = serverCache.get(CHAVE_PLAYBOOKS_DB);
  if (hit) return NextResponse.json({ items: hit });

  try {
    const reg = await prisma.configuracaoSistema.findUnique({
      where: { chave: CHAVE_PLAYBOOKS_DB },
    });
    const items = sanitizarListaPlaybooks(reg?.valor);
    serverCache.set(CHAVE_PLAYBOOKS_DB, items, 30);
    return NextResponse.json({ items });
  } catch {
    return NextResponse.json({ items: [] });
  }
}

export async function PUT(req: Request) {
  const auth = await authenticate(req);
  if (!auth) return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
  const perfil = String((auth as any)?.sessao?.perfil ?? (auth as any)?.perfil ?? "").toLowerCase();
  if (perfil !== "supervisor" && perfil !== "admin") {
    return NextResponse.json({ erro: "Apenas supervisores podem gerir Playbooks da Wiki." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const acao = String(body?.acao || "salvar");
    const regAtual = await prisma.configuracaoSistema.findUnique({
      where: { chave: CHAVE_PLAYBOOKS_DB },
    });
    let listaAtual = sanitizarListaPlaybooks(regAtual?.valor);
    const autor = auth.sessao?.nome || "Supervisor";

    if (acao === "remover") {
      const idAlvo = String(body?.id || "").trim();
      listaAtual = listaAtual.filter((item) => item.id !== idAlvo);
    } else {
      const validados = sanitizarListaPlaybooks([body?.playbook]);
      if (validados.length === 0) {
        return NextResponse.json({ erro: "Título e pelo menos um passo são obrigatórios." }, { status: 400 });
      }
      const novoItem: PlaybookOperacional = {
        ...validados[0],
        atualizadoEm: new Date().toISOString(),
        atualizadoPor: autor,
      };
      const idx = listaAtual.findIndex((x) => x.id === novoItem.id);
      if (idx >= 0) listaAtual[idx] = novoItem;
      else listaAtual.unshift(novoItem);
    }

    await prisma.configuracaoSistema.upsert({
      where: { chave: CHAVE_PLAYBOOKS_DB },
      update: {
        valor: listaAtual as any,
        atualizadoPor: autor,
      },
      create: {
        chave: CHAVE_PLAYBOOKS_DB,
        valor: listaAtual as any,
        atualizadoPor: autor,
      },
    });

    serverCache.set(CHAVE_PLAYBOOKS_DB, listaAtual, 0);
    return NextResponse.json({ ok: true, items: listaAtual });
  } catch {
    return NextResponse.json({ erro: "Falha ao gravar Playbook na base de dados." }, { status: 500 });
  }
}

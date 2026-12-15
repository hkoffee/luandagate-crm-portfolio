import { NextResponse } from "next/server";
import {authenticate, podeAcederModulo, temPermissao} from "@/lib/auth";
import { serverCache } from "@/lib/cache";
import { prisma } from "@/lib/prisma";
import { isCrmResource } from "@/lib/crm-db";
import { uploadFicheiroStorage, removerFicheiroStorage, gerarUrlAssinadaStorage } from "@/lib/storage";

type Ctx = { params: Promise<{ resource: string; id: string }> };

const MAX_SIZE = 20 * 1024 * 1024; // 20MB
const TIPOS_PERMITIDOS = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

async function validarAcesso(req: Request, params: Ctx["params"]) {
  const auth = await authenticate(req);
  if (!auth) return { erro: NextResponse.json({ erro: "Não autorizado" }, { status: 401 }) };
  const { resource, id } = await params;
  if (!isCrmResource(resource) || resource === "tarefas") {
    return { erro: NextResponse.json({ erro: "Recurso inválido para ficheiros" }, { status: 404 }) };
  }
  if (resource === "clientes" && !podeAcederModulo(auth, "clientes")) {
    return { erro: NextResponse.json({ erro: "Sem permissão de acesso aos ficheiros de clientes." }, { status: 403 }) };
  }
  return { auth, resource, id };
}

function parseFicheirosMapeados(anexos: any[], prop: string) {
  return anexos
    .filter((a) => a.tipo.toLowerCase() === prop.toLowerCase())
    .map((a) => ({ nome: a.nomeFicheiro, url: a.caminhoUrl, externo: true }));
}

export async function GET(req: Request, { params }: Ctx) {
  const p = await validarAcesso(req, params);
  if ("erro" in p) return p.erro;

  const url = new URL(req.url);
  const prop = url.searchParams.get("prop") ?? "Anexos";
  const i = Number(url.searchParams.get("i"));
  const modo = url.searchParams.get("modo");

  try {
    const anexos = await prisma.anexo.findMany({
      where: p.resource === "pedidos" ? { pedidoId: p.id } : { clienteId: p.id },
      orderBy: { criadoEm: "asc" },
    });

    const ficheirosNaProp = anexos.filter((a) => a.tipo.toLowerCase() === prop.toLowerCase());
    const anexo = ficheirosNaProp[i];

    if (!anexo) return NextResponse.json({ erro: "Ficheiro não encontrado" }, { status: 404 });

    const destino = await gerarUrlAssinadaStorage(anexo.caminhoUrl, 60);

    if (!modo) {
      const r = NextResponse.redirect(destino, 302);
      r.headers.set("Cache-Control", "no-store");
      return r;
    }

    const origem = await fetch(destino);
    if (!origem.ok || !origem.body) {
      return NextResponse.json({ erro: "Não foi possível obter o ficheiro" }, { status: 502 });
    }

    return new NextResponse(origem.body, {
      headers: {
        "Content-Type": origem.headers.get("content-type") ?? "application/octet-stream",
        "Content-Disposition": `${modo === "baixar" ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(anexo.nomeFicheiro)}`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    return NextResponse.json({ erro: "Falha ao abrir o ficheiro"}, { status: 500 });
  }
}

export async function POST(req: Request, { params }: Ctx) {
  const p = await validarAcesso(req, params);
  if ("erro" in p) return p.erro;

  try {
    const form = await req.formData();
    const prop = String(form.get("prop") ?? "Anexos");
    const substituir = String(form.get("substituir") ?? "") === "true";
    const docTag = String(form.get("docTag") ?? "").trim();
    const file = form.get("file");

    if (!(file instanceof File)) return NextResponse.json({ erro: "Nenhum ficheiro enviado" }, { status: 400 });
    if (file.size === 0) return NextResponse.json({ erro: "O ficheiro está vazio" }, { status: 400 });
    if (file.size > MAX_SIZE) return NextResponse.json({ erro: "O ficheiro tem mais de 20 MB" }, { status: 413 });
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const mimeInferido =
      file.type && file.type !== "application/octet-stream"
        ? file.type
        : ext === "pdf"
        ? "application/pdf"
        : ext === "png"
        ? "image/png"
        : ext === "webp"
        ? "image/webp"
        : ext === "jpg" || ext === "jpeg"
        ? "image/jpeg"
        : "";
    if (!TIPOS_PERMITIDOS.includes(mimeInferido)) {
      return NextResponse.json({ erro: "Tipo não permitido. Usa PDF, JPG, PNG ou WEBP." }, { status: 400 });
    }

    const { caminhoPrivado } = await uploadFicheiroStorage(file, file.name, p.resource === "pedidos" ? "bilhetes" : "passaportes", mimeInferido);

    const todosAnexosCliente =
      substituir && p.resource === "clientes"
        ? (
            await prisma.anexo.findMany({
              where: { clienteId: p.id },
            })
          ).filter((a) => a.tipo.toLowerCase() === prop.toLowerCase())
        : [];

    const anexosAntigos = todosAnexosCliente.filter((a) => {
      if (!docTag) return true;
      const nomeExistente = a.nomeFicheiro || "";
      const prefixo = `[${docTag}]`.toLowerCase();
      if (nomeExistente.toLowerCase().startsWith(prefixo)) return true;
      if (nomeExistente.toLowerCase() === file.name.toLowerCase()) return true;
      // Se for um ficheiro legado sem etiqueta [...], só substitui se for da mesma categoria (BI vs Passaporte)
      if (!nomeExistente.startsWith("[")) {
        const tagEhBi = docTag.toLowerCase().startsWith("bi");
        const nomeEhBi = /\bbi\b|bilhete/i.test(nomeExistente);
        return tagEhBi === nomeEhBi;
      }
      return false;
    });

    await prisma.anexo.create({
      data: {
        nomeFicheiro: file.name,
        caminhoUrl: caminhoPrivado,
        tipo: prop,
        pedidoId: p.resource === "pedidos" ? p.id : undefined,
        clienteId: p.resource === "clientes" ? p.id : undefined,
      },
    });

    if (anexosAntigos.length > 0) {
      await Promise.all(
        anexosAntigos.map((a) => removerFicheiroStorage(a.caminhoUrl).catch(() => {}))
      );
      await prisma.anexo.deleteMany({
        where: { id: { in: anexosAntigos.map((a) => a.id) } },
      });
    }

    const anexosFinais = await prisma.anexo.findMany({
      where: p.resource === "pedidos" ? { pedidoId: p.id } : { clienteId: p.id },
      orderBy: { criadoEm: "asc" },
    });

    serverCache.invalidarRecurso(p.resource);

    return NextResponse.json({ ficheiros: parseFicheirosMapeados(anexosFinais, prop) }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ erro: "Falha ao enviar o ficheiro"}, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: Ctx) {
  const p = await validarAcesso(req, params);
  if ("erro" in p) return p.erro;

  if (p.auth.role !== "supervisor" && !temPermissao(p.auth, "eliminarRegistros")) {
    return NextResponse.json({ erro: "Sem permissão para remover ficheiros" }, { status: 403 });
  }

  const url = new URL(req.url);
  const prop = url.searchParams.get("prop") ?? "Anexos";
  const i = Number(url.searchParams.get("i"));

  try {
    const anexos = await prisma.anexo.findMany({
      where: p.resource === "pedidos" ? { pedidoId: p.id } : { clienteId: p.id },
      orderBy: { criadoEm: "asc" },
    });

    const ficheirosNaProp = anexos.filter((a) => a.tipo.toLowerCase() === prop.toLowerCase());
    const anexoRemover = ficheirosNaProp[i];

    if (!anexoRemover) return NextResponse.json({ erro: "Ficheiro não encontrado" }, { status: 404 });

    await removerFicheiroStorage(anexoRemover.caminhoUrl);
    await prisma.anexo.delete({ where: { id: anexoRemover.id } });

    const anexosFinais = await prisma.anexo.findMany({
      where: p.resource === "pedidos" ? { pedidoId: p.id } : { clienteId: p.id },
      orderBy: { criadoEm: "asc" },
    });

    serverCache.invalidarRecurso(p.resource);

    return NextResponse.json({ ficheiros: parseFicheirosMapeados(anexosFinais, prop) });
  } catch (e) {
    return NextResponse.json({ erro: "Falha ao remover o ficheiro"}, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: Ctx) {
  const p = await validarAcesso(req, params);
  if ("erro" in p) return p.erro;

  try {
    const body = await req.json();
    const prop = String(body?.prop ?? "Anexos");
    const i = Number(body?.i);
    let nome = String(body?.nome ?? "").trim();

    if (!nome) return NextResponse.json({ erro: "O nome não pode ficar vazio" }, { status: 400 });

    const anexos = await prisma.anexo.findMany({
      where: p.resource === "pedidos" ? { pedidoId: p.id } : { clienteId: p.id },
      orderBy: { criadoEm: "asc" },
    });

    const ficheirosNaProp = anexos.filter((a) => a.tipo.toLowerCase() === prop.toLowerCase());
    const anexoAtualizar = ficheirosNaProp[i];

    if (!anexoAtualizar) return NextResponse.json({ erro: "Ficheiro não encontrado" }, { status: 404 });

    const extAntiga = anexoAtualizar.nomeFicheiro.includes(".") ? anexoAtualizar.nomeFicheiro.split(".").pop()! : "";
    nome = nome.replace(/[^\p{L}\p{N}.\-_ ()]/gu, "_").slice(-90);
    if (extAntiga && !nome.toLowerCase().endsWith("." + extAntiga.toLowerCase())) nome = nome + "." + extAntiga;

    await prisma.anexo.update({
      where: { id: anexoAtualizar.id },
      data: { nomeFicheiro: nome },
    });

    const anexosFinais = await prisma.anexo.findMany({
      where: p.resource === "pedidos" ? { pedidoId: p.id } : { clienteId: p.id },
      orderBy: { criadoEm: "asc" },
    });

    serverCache.invalidarRecurso(p.resource);

    return NextResponse.json({ ficheiros: parseFicheirosMapeados(anexosFinais, prop) });
  } catch (e) {
    return NextResponse.json({ erro: "Falha ao renomear o ficheiro"}, { status: 500 });
  }
}
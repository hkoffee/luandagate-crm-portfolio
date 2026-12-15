/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma";

function parseData(val: any): Date | null {
  if (!val) return null;
  const s = String(val).trim();
  if (!s || s === "NaT" || s === "null" || s === "undefined") return null;
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

export async function gerarProximoCodigo(prefixo: "VST" | "SEG" | "HTL"): Promise<string> {
  let count = 0;
  if (prefixo === "VST") count = await prisma.visto.count();
  else if (prefixo === "SEG") count = await prisma.seguroViagem.count();
  else count = await prisma.reservaHotel.count();

  let seq = count + 1;
  while (true) {
    const candidato = `${prefixo}-${String(seq).padStart(4, "0")}`;
    const existe =
      prefixo === "VST"
        ? await prisma.visto.findUnique({ where: { codigoInterno: candidato }, select: { id: true } })
        : prefixo === "SEG"
        ? await prisma.seguroViagem.findUnique({ where: { codigoInterno: candidato }, select: { id: true } })
        : await prisma.reservaHotel.findUnique({ where: { codigoInterno: candidato }, select: { id: true } });
    if (!existe) return candidato;
    seq++;
  }
}

export async function importarLoteVistos(registos: any[]) {
  const existentes = await prisma.visto.findMany({
    select: { paisDestino: true, nomeCliente: true, referencia: true, passaporte: true },
  });

  const assinaturas = new Set(
    existentes.map((e) =>
      [
        e.paisDestino.trim().toUpperCase(),
        e.nomeCliente.trim().toLowerCase(),
        (e.referencia || e.passaporte || "").trim().toLowerCase(),
      ].join("|")
    )
  );

  let countBase = await prisma.visto.count();
  const paraCriar: any[] = [];
  let duplicadosIgnorados = 0;

  for (const r of registos) {
    const nomeCliente = String(r.nomeCliente || "").trim();
    if (!nomeCliente || nomeCliente.toLowerCase() === "p") continue;

    const paisDestino = String(r.paisDestino || "AO").trim().toUpperCase();
    const referencia = r.referencia ? String(r.referencia).replace(/_x000D_/g, "").trim() : null;
    const passaporte = r.passaporte ? String(r.passaporte).replace(/\s+/g, "").trim() : null;

    const chave = [
      paisDestino,
      nomeCliente.toLowerCase(),
      (referencia || passaporte || "").toLowerCase(),
    ].join("|");

    if (assinaturas.has(chave)) {
      duplicadosIgnorados++;
      continue;
    }
    assinaturas.add(chave);

    countBase++;
    const codigoInterno = `VST-${String(countBase).padStart(4, "0")}`;

    paraCriar.push({
      codigoInterno,
      referencia,
      paisDestino,
      tipoVisto: String(r.tipoVisto || "Turístico").trim() || "Turístico",
      nomeCliente,
      passaporte,
      pessoaContacto: r.pessoaContacto ? String(r.pessoaContacto).trim() : null,
      contacto: r.contacto ? String(r.contacto).trim() : null,
      dataSolicitacao: parseData(r.dataSolicitacao),
      documentosRecebidos: Boolean(r.documentosRecebidos),
      dataEntrevista: parseData(r.dataEntrevista),
      dataViagem: parseData(r.dataViagem),
      senhaAcesso: r.senhaAcesso ? String(r.senhaAcesso).trim() : null,
      status: String(r.status || "Pendente").trim() || "Pendente",
      pagamentoStatus: String(r.pagamentoStatus || "Não Pago").trim() || "Não Pago",
      custoFornecedor: Number(r.custoFornecedor || 0),
      precoVenda: Number(r.precoVenda || 0),
      feitoPor: r.feitoPor ? String(r.feitoPor).trim() : null,
      notas: r.notas ? String(r.notas).trim() : null,
    });
  }

  let importados = 0;
  for (let i = 0; i < paraCriar.length; i += 200) {
    const lote = paraCriar.slice(i, i + 200);
    const res = await prisma.visto.createMany({
      data: lote,
      skipDuplicates: true,
    });
    importados += res.count;
  }

  return { importados, duplicadosIgnorados };
}

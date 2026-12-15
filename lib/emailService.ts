/* eslint-disable @typescript-eslint/no-explicit-any */

export interface DadosPedidoEmail {
  id: string;
  codigoInterno?: string;
  pnr: string;
  pax: string;
  email: string;
  telefone?: string;
  rota: string;
  companhia: string;
  bilhete?: string;
  franquia?: string;
  dataIda?: string;
  dataVolta?: string;
  pdfUrl?: string | null;
  nomeFicheiro?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validarEmail(rawEmail?: string): string | null {
  if (!rawEmail) return null;
  const limpo = rawEmail.trim().toLowerCase();
  return EMAIL_REGEX.test(limpo) ? limpo : null;
}

export async function despacharParaWebhookEmail(dados: DadosPedidoEmail) {
  const webhookUrl = (
    process.env.MAKE_EMAIL_WEBHOOK_URL ||
    "https://hook.eu1.make.com/cc5xx96u3q4i1d365sg2bawku2y9o4mb"
  ).trim();

  const emailDestino = validarEmail(dados.email);
  if (!emailDestino) {
    throw new Error(`Endereço de e-mail inválido ou em falta (${dados.email || "vazio"}).`);
  }

  if (!dados.pdfUrl || !dados.pdfUrl.trim()) {
    throw new Error(
      "Anexe primeiro o PDF do bilhete na ficha para o fluxo do Make ler o itinerário e enviar o e-mail."
    );
  }

  const payloadMake = {
    evento: "EMISSAO_BILHETE",
    origem: "luandagate-crm-supabase",
    pedido_id: dados.id,
    codigo_interno: dados.codigoInterno || "",
    pnr: dados.pnr || "S/Ref",
    numero_bilhete: dados.bilhete || "",
    passageiro: dados.pax || "Passageiro",
    email: emailDestino,
    telefone: dados.telefone || "",
    rota: dados.rota || "—",
    companhia: dados.companhia || "",
    data_ida: dados.dataIda || "",
    data_volta: dados.dataVolta || "",
    bagagem: dados.franquia || "Conforme bilhete anexo",
    pdf_url: dados.pdfUrl.trim(),
    nome_ficheiro: dados.nomeFicheiro || `Bilhete_${dados.pnr || "Luandagate"}.pdf`,
    enviado_em: new Date().toISOString(),
  };

  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payloadMake),
  });

  const respostaTexto = await res.text().catch(() => "");
  if (!res.ok) {
    throw new Error(`Falha ao acionar o cenário Make (Status ${res.status}): ${respostaTexto || "Erro desconhecido"}`);
  }

  return {
    sucesso: true,
    email: emailDestino,
    makeResponse: respostaTexto || "Accepted",
  };
}

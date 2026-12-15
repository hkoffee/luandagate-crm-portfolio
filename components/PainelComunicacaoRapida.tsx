"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useMemo } from "react";
import { useToast } from "@/components/ToastProvider";
import {
  CONTAS_BANCARIAS_REAIS,
  formatarBlocoBancarioWhatsApp,
  normalizarTelefoneWhatsApp,
} from "@/lib/templatesOperacionais";
import { obterRegraCompanhia, verificarJanelaCheckin } from "@/lib/companhias";

type TemplateTipo = "cotacao" | "bilhete" | "checkin" | "pagamento";

const SvgIcons = {
  Copy: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  ),
  Check: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Paperclip: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
    </svg>
  ),
  Mail: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  ),
  ExternalLink: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  ),
  WhatsApp: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.41a8.17 8.17 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24m4.52 11.66c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.13-1.06-.39-2.02-1.25-.75-.67-1.26-1.5-1.41-1.75-.15-.25-.02-.39.11-.51.11-.11.25-.29.37-.44.13-.14.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.56-1.34-.76-1.84-.2-.49-.4-.42-.56-.43h-.47c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1 0 1.24.9 2.44 1.03 2.61.13.17 1.78 2.71 4.3 3.8.6.26 1.07.41 1.44.53.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.11-.23-.17-.48-.3Z" />
    </svg>
  ),
};

function formatarDataPt(val?: any): string {
  if (!val) return "A confirmar";
  const raw = typeof val === "object" && val?.inicio ? String(val.inicio) : String(val);
  const limpa = raw.substring(0, 10);
  const partes = limpa.split("-");
  if (partes.length === 3) return `${partes[2]}/${partes[1]}/${partes[0]}`;
  return limpa;
}

function limparPNRDoTexto(txt: string): string {
  return txt
    .replace(/\s*\([A-Z0-9]{4,8}\)\s*/gi, " ")
    .replace(/\s+-\s+[A-Z0-9]{5,7}$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizarNomeCliente(raw: string): string {
  const bruto = limparPNRDoTexto(raw);
  if (!bruto) return "Passageiro";
  const honorificos = new Set(["MR", "MRS", "MS", "MISS", "MSTR", "DR", "DRA", "PROF", "ENG"]);
  const toTitle = (s: string) =>
    s
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w && !honorificos.has(w.toUpperCase().replace(/\./g, "")))
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  if (bruto.includes("/")) {
    const [apelidoRaw, nomesRaw] = bruto.split("/");
    const primeiro = toTitle(nomesRaw || "").split(" ")[0] || "";
    const ultimo = toTitle(apelidoRaw || "").split(" ").pop() || "";
    return [primeiro, ultimo].filter(Boolean).join(" ") || toTitle(bruto.replace(/\//g, " "));
  }
  const limpo = toTitle(bruto);
  const partes = limpo.split(" ").filter(Boolean);
  return partes.length >= 2 ? `${partes[0]} ${partes[partes.length - 1]}` : limpo;
}

function extrairNomePassageiro(pedido: any, cliente?: any): string {
  if (cliente?.nome || cliente?.["Nome do Cliente"]) {
    return normalizarNomeCliente(String(cliente.nome || cliente["Nome do Cliente"]));
  }
  if (pedido?.Requerente) return normalizarNomeCliente(String(pedido.Requerente));
  const titulo = String(pedido?.["Titulo do Pedido"] || "").trim();
  if (titulo && titulo !== "Novo Pedido") {
    return normalizarNomeCliente(titulo);
  }
  return "Passageiro";
}

function extrairTelefone(pedido: any, cliente?: any): string {
  const bruto = cliente?.telefone || cliente?.Telefone || pedido?.Telefone || pedido?.telefone || "";
  return String(bruto).replace(/[^\d+]/g, "").trim();
}

export default function PainelComunicacaoRapida({
  pedido,
  cliente,
  pdfUrl,
  nomeFicheiroPdf,
  emailDestino,
  aEnviarEmail,
  onEnviarEmail,
  onEnviado,
}: {
  pedido: any;
  cliente?: any;
  pdfUrl?: string | null;
  nomeFicheiroPdf?: string;
  emailDestino?: string;
  aEnviarEmail?: boolean;
  onEnviarEmail?: (emailAlternativo?: string) => void;
  onEnviado?: (telefoneEnviado: string) => void;
}) {
  const { mostrarToast } = useToast();

  const [templateAtivo, setTemplateAtivo] = useState<TemplateTipo>("bilhete");
  const [bancoSelecionado, setBancoSelecionado] = useState<string>(CONTAS_BANCARIAS_REAIS[0].banco);
  const [incluirIbanNaCotacao, setIncluirIbanNaCotacao] = useState(false);
  const [horaLimiteCotacao, setHoraLimiteCotacao] = useState("17:00");
  const [mensagemEditavel, setMensagemEditavel] = useState("");
  const [aEnviar, setAEnviar] = useState(false);
  const [alterarDestinoAberto, setAlterarDestinoAberto] = useState(false);
  const [telefoneAlternativo, setTelefoneAlternativo] = useState("");
  const [emailAlternativo, setEmailAlternativo] = useState("");
  const [copiado, setCopiado] = useState(false);

  const dados = useMemo(() => {
    const nomeCompleto = extrairNomePassageiro(pedido, cliente);
    const primeiroNome = nomeCompleto.split(" ")[0] || "Cliente";
    const pnr = String(pedido?.["PNR/Ref"] || pedido?.PNR || pedido?.Referência || "—").toUpperCase();
    const bilheteRaw = pedido?.["Número do Bilhete"] ? String(pedido["Número do Bilhete"]) : "";
    const bilheteNum = bilheteRaw && bilheteRaw !== "Pendente de emissão" ? bilheteRaw : "";
    const companhia = String(pedido?.["Companhia Aérea"] || "TAAG").trim();
    const rota = String(pedido?.Rota || "NBJ/LIS").toUpperCase();
    const dataIda = formatarDataPt(pedido?.["Data de Ida"]);
    const vooIda = pedido?.["Voo Ida"] ? String(pedido["Voo Ida"]).trim() : "";
    const horaIda = pedido?.["Hora Ida"] ? String(pedido["Hora Ida"]).trim() : "";
    const vooIdaInfo = [vooIda, horaIda ? `às ${horaIda}` : ""].filter(Boolean).join(" ");
    const dataVoltaRaw = pedido?.["Data de Regresso"];
    const dataVolta = dataVoltaRaw ? formatarDataPt(dataVoltaRaw) : "";
    const vooVolta = pedido?.["Voo Regresso"] ? String(pedido["Voo Regresso"]).trim() : "";
    const horaVolta = pedido?.["Hora Regresso"] ? String(pedido["Hora Regresso"]).trim() : "";
    const vooVoltaInfo = [vooVolta, horaVolta ? `às ${horaVolta}` : ""].filter(Boolean).join(" ");

    const valorNum = Number(pedido?.["Preço de Venda (AOA)"] || 0);
    const valorPagoNum = Number(pedido?.["Valor Pago (AOA)"] || 0);
    const saldoAbertoNum = valorNum > 0 ? Math.max(0, valorNum - valorPagoNum) : 0;
    const isParcial = valorPagoNum > 0 && saldoAbertoNum > 0;
    const valorFormatado = valorNum > 0 ? `${valorNum.toLocaleString("pt-PT")} AOA` : "A confirmar";
    const valorPagoFormatado = `${valorPagoNum.toLocaleString("pt-PT")} AOA`;
    const saldoAbertoFormatado =
      saldoAbertoNum > 0 ? `${saldoAbertoNum.toLocaleString("pt-PT")} AOA` : valorFormatado;

    const telefone = extrairTelefone(pedido, cliente);
    const email = emailDestino || cliente?.email || pedido?.Email || "";
    const extrairIso = (val?: any): string => {
      if (!val) return "";
      const raw = typeof val === "object" && val?.inicio ? String(val.inicio) : String(val);
      return raw.substring(0, 10);
    };
    const dataIdaIso = extrairIso(pedido?.["Data de Ida"]);
    const dataVoltaIso = extrairIso(pedido?.["Data de Regresso"]);
    const regraCia = obterRegraCompanhia(companhia);
    const janelaCheckin = verificarJanelaCheckin(dataIdaIso, dataVoltaIso, companhia, false);
    const hojeIso = new Date().toISOString().substring(0, 10);
    const isCheckinVolta =
      janelaCheckin.segmento === "volta" ||
      Boolean(dataVoltaIso && dataIdaIso && dataIdaIso < hojeIso && dataVoltaIso >= hojeIso);
    const horasCheckin = regraCia.horasCheckin || 48;
    const linkCheckin = regraCia.urlCheckin || "https://digital.flytaag.com/ssci/identification?lang=pt-PT";
    const bagagem = pedido?.Bagagem || "";

    const listaBilhetes = Array.isArray(pedido?.Bilhetes) ? pedido.Bilhetes : [];
    const urlAnexo =
      pdfUrl !== undefined
        ? pdfUrl
        : listaBilhetes[0]?.url || listaBilhetes[0]?.file?.url || listaBilhetes[0]?.external?.url || null;
    const nomeBrutoAnexo = nomeFicheiroPdf || listaBilhetes[0]?.name || "";
    const nomeAnexo = nomeBrutoAnexo && !/^\d{10,}-/.test(nomeBrutoAnexo) ? nomeBrutoAnexo : `Bilhete_${pnr}.pdf`;

    return {
      nomeCompleto,
      primeiroNome,
      pnr,
      bilheteNum,
      companhia,
      rota,
      dataIda,
      dataVolta,
      valorFormatado,
      valorPagoFormatado,
      saldoAbertoFormatado,
      isParcial,
      telefone,
      email,
      linkCheckin,
      horasCheckin,
      isCheckinVolta,
      bagagem,
      vooIdaInfo,
      vooVoltaInfo,
      urlAnexo,
      nomeAnexo,
    };
  }, [pedido, cliente, pdfUrl, nomeFicheiroPdf, emailDestino]);

  const gerarTextoTemplate = (tipo: TemplateTipo): string => {
    const linhaVolta =
      dados.dataVolta && dados.dataVolta !== "A confirmar"
        ? `\n• *Regresso:* ${dados.dataVolta}${dados.vooVoltaInfo ? ` (${dados.vooVoltaInfo})` : ""}`
        : "";
    const linhaTicket = dados.bilheteNum ? `\n• *E-Ticket:* ${dados.bilheteNum}` : "";
    const linhaBagagem = dados.bagagem ? `\n• *Bagagem:* ${dados.bagagem}` : "";
    const blocoBanco = formatarBlocoBancarioWhatsApp(bancoSelecionado);

    if (tipo === "cotacao") {
      const linhaPnr = dados.pnr && dados.pnr !== "—" ? `\n• *Reserva (PNR):* ${dados.pnr}` : "";
      const trechoBanco = incluirIbanNaCotacao ? `\n\n${blocoBanco}` : "";
      return (
        `*LUANDAGATE — COTAÇÃO DE VOO*\n\n` +
        `Olá *${dados.primeiroNome}*! Segue a cotação de voo solicitada através da *Luandagate*:\n\n` +
        `• *Passageiro(a):* ${dados.nomeCompleto}${linhaPnr}\n` +
        `• *Companhia:* ${dados.companhia}\n` +
        `• *Rota:* ${dados.rota}\n` +
        `• *Ida:* ${dados.dataIda}${dados.vooIdaInfo ? ` (${dados.vooIdaInfo})` : ""}${linhaVolta}${linhaBagagem}\n` +
        `• *Valor Total:* ${dados.valorFormatado} (Taxas incluídas)\n\n` +
        `*Atenção:* As tarifas e lugares só ficam garantidos após emissão e pagamento. Cotação válida até às *${horaLimiteCotacao}* de hoje.${trechoBanco}\n\n` +
        `Ficamos a aguardar a sua confirmação para emissão do bilhete.`
      );
    }

    if (tipo === "bilhete") {
      return (
        `*LUANDAGATE — CONFIRMAÇÃO DE EMISSÃO*\n\n` +
        `Estimado(a) *${dados.nomeCompleto}*, segue em anexo o seu Bilhete Eletrónico emitido pela *Luandagate*.\n\n` +
        `• *Localizador (PNR):* ${dados.pnr}${linhaTicket}\n` +
        `• *Companhia:* ${dados.companhia}\n` +
        `• *Rota:* ${dados.rota}\n` +
        `• *Data de Ida:* ${dados.dataIda}${dados.vooIdaInfo ? ` (${dados.vooIdaInfo})` : ""}${linhaVolta}${linhaBagagem}\n\n` +
        `*Nota:* Apresente-se no aeroporto com *3 horas de antecedência* e verifique a validade do passaporte (mínimo 6 meses) e certificado de febre amarela.\n\n` +
        `Desejamos-lhe uma excelente viagem.`
      );
    }

    if (tipo === "checkin") {
      const usarVolta = dados.isCheckinVolta && dados.dataVolta && dados.dataVolta !== "A confirmar";
      const labelSegmento = usarVolta ? "Regresso" : "Partida";
      const dataSegmento = usarVolta
        ? `${dados.dataVolta}${dados.vooVoltaInfo ? ` (${dados.vooVoltaInfo})` : ""}`
        : `${dados.dataIda}${dados.vooIdaInfo ? ` (${dados.vooIdaInfo})` : ""}`;
      return (
        `*LUANDAGATE CONCIERGE — CHECK-IN ONLINE*\n\n` +
        `Olá *${dados.primeiroNome}*, o check-in online para o seu voo${usarVolta ? " de regresso" : ""} já está disponível.\n\n` +
        `• *Reserva (PNR):* ${dados.pnr}\n` +
        `• *Companhia:* ${dados.companhia}\n` +
        `• *Trajeto:* ${dados.rota}\n` +
        `• *${labelSegmento}:* ${dataSegmento}\n\n` +
        `Balcão online: ${dados.linkCheckin}\n\n` +
        `Caso deseje que a nossa equipa emita os seus cartões de embarque, responda a esta mensagem com a sua preferência de lugar (Janela ou Corredor).`
      );
    }

    const linhasValor = dados.isParcial
      ? `• *Valor Total:* ${dados.valorFormatado}\n• *Valor Pago:* ${dados.valorPagoFormatado}\n• *Saldo em Aberto:* ${dados.saldoAbertoFormatado}`
      : `• *Valor a Liquidar:* ${dados.saldoAbertoFormatado}`;

    return (
      `*LUANDAGATE — LEMBRETE DE PAGAMENTO*\n\n` +
      `Olá *${dados.primeiroNome}*, lembramos que a reserva *${dados.pnr}* (${dados.rota}) com partida a *${dados.dataIda}${dados.vooIdaInfo ? ` (${dados.vooIdaInfo})` : ""}* encontra-se pendente de liquidação.\n\n` +
      `${linhasValor}\n\n` +
      `${blocoBanco}\n\n` +
      `Por favor envie o comprovativo por aqui assim que efetuar a transferência para garantirmos a reserva. Caso já tenha regularizado, por favor ignore esta mensagem.`
    );
  };

  useEffect(() => {
    setMensagemEditavel(gerarTextoTemplate(templateAtivo));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateAtivo, dados, bancoSelecionado, incluirIbanNaCotacao, horaLimiteCotacao]);

  async function copiarMensagemAtual() {
    try {
      await navigator.clipboard.writeText(mensagemEditavel);
      setCopiado(true);
      mostrarToast("Mensagem copiada para a área de transferência!", "sucesso");
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      mostrarToast("Não foi possível copiar para a área de transferência.", "erro");
    }
  }

  const telefoneLimpoAlt = telefoneAlternativo.replace(/[^\d+]/g, "").trim();
  const telefoneDestino = telefoneLimpoAlt || dados.telefone;
  const emailLimpoAlt = emailAlternativo.trim();
  const emailFinal = emailLimpoAlt || dados.email;

  function abrirWhatsAppWeb() {
    const telWa = normalizarTelefoneWhatsApp(telefoneDestino);
    const url = telWa
      ? `https://wa.me/${telWa}?text=${encodeURIComponent(mensagemEditavel)}`
      : `https://wa.me/?text=${encodeURIComponent(mensagemEditavel)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  async function dispararWhatsAppAutomatico() {
    if (templateAtivo === "bilhete" && !dados.urlAnexo) {
      mostrarToast("Anexe primeiro o Bilhete PDF antes de enviar ao passageiro.", "erro");
      return;
    }
    if (!telefoneDestino) {
      mostrarToast("Indique um número de WhatsApp para envio.", "erro");
      return;
    }

    setAEnviar(true);
    mostrarToast("A enviar mensagem via WhatsApp...", "info");

    try {
      const anexarPdf = templateAtivo === "bilhete" && !!dados.urlAnexo;

      const res = await fetch("/api/automacoes/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo: templateAtivo === "bilhete" ? "EMISSAO_BILHETE" : "MENSAGEM_PERSONALIZADA",
          mensagemPersonalizada: mensagemEditavel,
          mensagem: mensagemEditavel,
          telefone: telefoneDestino,
          pdfUrl: anexarPdf ? dados.urlAnexo : null,
          nomeFicheiro: anexarPdf ? dados.nomeAnexo : undefined,
          pedido: {
            ...pedido,
            Telefone: telefoneDestino,
            Email: emailFinal,
            pdfUrl: anexarPdf ? dados.urlAnexo : null,
            mensagemPersonalizada: mensagemEditavel,
          },
        }),
      });

      const d = await res.json();
      if (!res.ok || d.ok === false) {
        throw new Error(d.erro || "Falha no servidor WhatsApp.");
      }

      const telFinal = d.resultado?.telefone || telefoneDestino;
      mostrarToast(
        anexarPdf ? `Bilhete PDF enviado para ${telFinal}!` : `Mensagem enviada para ${telFinal}!`,
        "sucesso"
      );
      onEnviado?.(telFinal);
    } catch (err: any) {
      mostrarToast(`Erro ao enviar WhatsApp: ${err.message}`, "erro");
    } finally {
      setAEnviar(false);
    }
  }

  const temDestinoAlternativoAtivo = Boolean(telefoneLimpoAlt || emailLimpoAlt);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      {/* Cabeçalho */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
        <span style={{ fontSize: "10.5px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
          Comunicação &amp; Scripts Inteligentes
        </span>

        <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <button
            type="button"
            onClick={copiarMensagemAtual}
            className="sec"
            style={{
              height: "28px",
              padding: "0 10px",
              borderRadius: "8px",
              fontSize: "11.5px",
              fontWeight: 600,
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              color: copiado ? "var(--status-pago-txt)" : "var(--txt-heading)",
            }}
          >
            {copiado ? <SvgIcons.Check /> : <SvgIcons.Copy />}
            <span>{copiado ? "Copiada" : "Copiar"}</span>
          </button>

          <button
            type="button"
            onClick={abrirWhatsAppWeb}
            className="sec"
            title="Abrir esta mensagem diretamente no WhatsApp Web"
            style={{
              height: "28px",
              padding: "0 10px",
              borderRadius: "8px",
              fontSize: "11.5px",
              fontWeight: 600,
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
            }}
          >
            <SvgIcons.ExternalLink />
            <span>WA Web</span>
          </button>
        </div>
      </div>

      {/* 4 Templates Unificados (Soft Tinted) */}
      <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
        {[
          { id: "cotacao" as TemplateTipo, label: "Cotação" },
          { id: "bilhete" as TemplateTipo, label: "Bilhete + PDF" },
          { id: "checkin" as TemplateTipo, label: `Check-in (${dados.horasCheckin}h)` },
          { id: "pagamento" as TemplateTipo, label: "Cobrança + IBAN" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTemplateAtivo(t.id)}
            className={`filter-pill-btn${templateAtivo === t.id ? " active" : ""}`}
          >
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Controlos Contextuais: Hora Limite na Cotação / Seletor de Banco Oficial */}
      {(templateAtivo === "pagamento" || templateAtivo === "cotacao") && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "8px",
            padding: "8px 10px",
            borderRadius: "9px",
            background: "var(--bg)",
            border: "1px solid var(--bd)",
          }}
        >
          {templateAtivo === "cotacao" && (
            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)" }}>Validade:</span>
              {["16:00", "17:00", "18:00"].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHoraLimiteCotacao(h)}
                  style={{
                    height: "24px",
                    padding: "0 8px",
                    borderRadius: "6px",
                    fontSize: "11px",
                    fontWeight: 700,
                    fontFamily: '"Source Code Pro", monospace',
                    fontVariantNumeric: "tabular-nums",
                    cursor: "pointer",
                    border: horaLimiteCotacao === h ? "1px solid rgba(59, 130, 246, 0.5)" : "1px solid var(--bd)",
                    background: horaLimiteCotacao === h ? "rgba(59, 130, 246, 0.14)" : "var(--card)",
                    color: horaLimiteCotacao === h ? "var(--primary)" : "var(--mut)",
                  }}
                >
                  {h}
                </button>
              ))}

              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  fontSize: "11px",
                  fontWeight: 600,
                  color: "var(--txt)",
                  cursor: "pointer",
                  marginLeft: "4px",
                }}
              >
                <input
                  type="checkbox"
                  checked={incluirIbanNaCotacao}
                  onChange={(e) => setIncluirIbanNaCotacao(e.target.checked)}
                  style={{ accentColor: "var(--pri)", cursor: "pointer" }}
                />
                <span>Incluir IBAN</span>
              </label>
            </div>
          )}

          {(templateAtivo === "pagamento" || incluirIbanNaCotacao) && (
            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", marginLeft: "auto" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", whiteSpace: "nowrap" }}>
                Banco:
              </span>
              <select
                value={bancoSelecionado}
                onChange={(e) => setBancoSelecionado(e.target.value)}
                style={{
                  height: "28px",
                  borderRadius: "7px",
                  padding: "0 24px 0 8px",
                  fontSize: "11.5px",
                  fontWeight: 600,
                  background: "var(--card)",
                  border: "1px solid var(--bd)",
                  color: "var(--txt-heading)",
                }}
              >
                {CONTAS_BANCARIAS_REAIS.map((c) => (
                  <option key={c.banco} value={c.banco}>
                    {c.banco} ({c.moeda})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Pré-visualização Editável */}
      <textarea
        value={mensagemEditavel}
        onChange={(e) => setMensagemEditavel(e.target.value)}
        rows={6}
        style={{
          width: "100%",
          background: "var(--bg)",
          border: "1px solid var(--bd)",
          borderRadius: "9px",
          padding: "10px 12px",
          fontSize: "11.5px",
          lineHeight: 1.5,
          color: "var(--txt-heading)",
          outline: "none",
          resize: "vertical",
          fontFamily: '"Source Code Pro", monospace',
          fontVariantNumeric: "tabular-nums",
        }}
      />

      {/* Destino alternativo sob pedido do cliente */}
      {alterarDestinoAberto && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "8px",
            padding: "10px",
            borderRadius: "9px",
            background: "var(--bg)",
            border: "1px solid var(--bd)",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <label style={{ fontSize: "10px", fontWeight: 700, textTransform: "uppercase", color: "var(--mut)" }}>
              WhatsApp Alternativo
            </label>
            <input
              type="tel"
              value={telefoneAlternativo}
              onChange={(e) => setTelefoneAlternativo(e.target.value)}
              placeholder={dados.telefone || "+244 900 000 000"}
              style={{
                height: "32px",
                padding: "0 9px",
                borderRadius: "8px",
                border: "1px solid var(--bd)",
                background: "var(--card)",
                color: "var(--txt-heading)",
                fontSize: "11.5px",
                fontFamily: '"Source Code Pro", monospace',
                fontVariantNumeric: "tabular-nums",
              }}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <label style={{ fontSize: "10px", fontWeight: 700, textTransform: "uppercase", color: "var(--mut)" }}>
              E-mail Alternativo
            </label>
            <input
              type="email"
              value={emailAlternativo}
              onChange={(e) => setEmailAlternativo(e.target.value)}
              placeholder={dados.email || "demo@exemplo.ao"}
              style={{
                height: "32px",
                padding: "0 9px",
                borderRadius: "8px",
                border: "1px solid var(--bd)",
                background: "var(--card)",
                color: "var(--txt-heading)",
                fontSize: "11.5px",
              }}
            />
          </div>
        </div>
      )}

      {/* Rodapé do cartão: Anexo / Destino + Alterar destino + E-mail + WhatsApp */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "3px", minWidth: 0 }}>
          {templateAtivo === "bilhete" && dados.urlAnexo ? (
            <span style={{ color: "var(--status-pago-txt)", fontSize: "11px", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "5px" }}>
              <SvgIcons.Paperclip />
              <span>Anexo: {dados.nomeAnexo}</span>
            </span>
          ) : templateAtivo === "bilhete" ? (
            <span style={{ color: "var(--mut)", fontSize: "11px", display: "inline-flex", alignItems: "center", gap: "5px" }}>
              <SvgIcons.Paperclip />
              <span>Sem PDF anexado</span>
            </span>
          ) : null}

          <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", fontSize: "10.5px", color: "var(--mut)" }}>
            <span style={{ fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
              {telefoneDestino || "Sem tel"} · {emailFinal || "Sem e-mail"}
            </span>
            <button
              type="button"
              onClick={() => setAlterarDestinoAberto((v) => !v)}
              style={{
                background: "none",
                border: "none",
                padding: 0,
                color: temDestinoAlternativoAtivo ? "var(--status-pago-txt)" : "var(--primary)",
                fontSize: "10.5px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {temDestinoAlternativoAtivo ? "Destino alterado · Editar" : "Alterar destino"}
            </button>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {onEnviarEmail && (
            <button
              type="button"
              onClick={() => onEnviarEmail(emailLimpoAlt || undefined)}
              disabled={aEnviarEmail || !emailFinal || (templateAtivo === "bilhete" && !dados.urlAnexo)}
              className="sec"
              style={{
                height: "32px",
                padding: "0 12px",
                borderRadius: "9px",
                fontSize: "11.5px",
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                opacity: aEnviarEmail || !emailFinal || (templateAtivo === "bilhete" && !dados.urlAnexo) ? 0.45 : 1,
                cursor: aEnviarEmail || !emailFinal || (templateAtivo === "bilhete" && !dados.urlAnexo) ? "not-allowed" : "pointer",
              }}
            >
              <SvgIcons.Mail />
              <span>{aEnviarEmail ? "A enviar..." : "E-mail"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={dispararWhatsAppAutomatico}
            disabled={aEnviar || !telefoneDestino || (templateAtivo === "bilhete" && !dados.urlAnexo)}
            style={{
              height: "32px",
              padding: "0 13px",
              borderRadius: "9px",
              border: "none",
              background: "var(--status-pago-dot)",
              color: "#ffffff",
              fontSize: "11.5px",
              fontWeight: 700,
              cursor: aEnviar || !telefoneDestino || (templateAtivo === "bilhete" && !dados.urlAnexo) ? "not-allowed" : "pointer",
              opacity: aEnviar || !telefoneDestino || (templateAtivo === "bilhete" && !dados.urlAnexo) ? 0.45 : 1,
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <SvgIcons.WhatsApp />
            <span>{aEnviar ? "A enviar..." : "WhatsApp"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  type ExtratoEmpresaItem,
  obterResumoLinhaFinanceira,
} from "@/lib/contabilidade-helpers";
import {
  CONTAS_BANCARIAS_REAIS,
  DADOS_EMPRESA,
  formatarBlocoBancarioWhatsApp,
} from "@/lib/templatesOperacionais";

export type OpcoesExtratoPdf = {
  mesFiltro?: string;
  emitidoPor?: string;
  dataEmissaoIso?: string;
  logoUrl?: string;
  bancoSelecionado?: string;
};

function escaparHtml(valor: unknown): string {
  return String(valor ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatarMoedaAo(valor: number): string {
  const n = Number(valor) || 0;
  const [inteira, decimal] = n.toFixed(2).split(".");
  const inteiraComPontos = inteira.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${inteiraComPontos},${decimal} AOA`;
}

function extrairIsoData(val: any): string {
  if (!val) return "";
  if (typeof val === "object" && val.inicio) return String(val.inicio).slice(0, 10);
  return String(val).slice(0, 10);
}

function formatarDataPt(val: any): string {
  const iso = extrairIsoData(val);
  return iso && iso.length >= 10 ? iso.split("-").reverse().join("/") : "—";
}

function obterNomePaxLimpo(p: any): string {
  const raw =
    p?.ClienteNome ||
    p?.Requerente ||
    p?.["Titulo do Pedido"] ||
    p?.["Referência"] ||
    "Passageiro";
  return String(raw).replace(/\s*\([A-Z0-9]{4,8}\)\s*$/i, "").trim();
}

function formatarPeriodoLegivel(mesFiltro?: string): string {
  if (!mesFiltro || mesFiltro === "todos") return "Período Acumulado (Geral)";
  const partes = mesFiltro.split("-");
  if (partes.length === 2) {
    return `Mês de Referência: ${partes[1]}/${partes[0]}`;
  }
  return `Período: ${mesFiltro}`;
}

export function gerarHtmlExtratoEmpresa(
  extrato: ExtratoEmpresaItem,
  opcoes: OpcoesExtratoPdf = {}
): string {
  const dataEmissaoFmt = formatarDataPt(
    opcoes.dataEmissaoIso || new Date().toISOString().slice(0, 10)
  );
  const periodoTexto = formatarPeriodoLegivel(opcoes.mesFiltro);
  const logoSrc = opcoes.logoUrl || "/logo.png";
  const contaBancaria =
    CONTAS_BANCARIAS_REAIS.find((c) => c.banco === opcoes.bancoSelecionado) ||
    CONTAS_BANCARIAS_REAIS[0];

  const itensComSaldo = extrato.pedidosPendentes.filter(
    (p) => obterResumoLinhaFinanceira(p).pendente > 0
  );
  const itensSemValor = extrato.pedidosPendentes.filter(
    (p) => obterResumoLinhaFinanceira(p).pendente <= 0
  );

  const linhasComSaldoHtml = itensComSaldo
    .map((p, idx) => {
      const resumo = obterResumoLinhaFinanceira(p);
      const dataStr = formatarDataPt(
        p["Data de Emissão"] || p["Data de Solicitação"] || p.criadoEm
      );
      const pax = escaparHtml(obterNomePaxLimpo(p));
      const pnr = escaparHtml(p["PNR/Ref"] || "—");
      const bilhete = escaparHtml(p["Número do Bilhete"] || "—");
      const rota = escaparHtml(p.Rota || p["Companhia Aérea"] || "");
      const estadoLabel = resumo.statusNormalizado === "Parcial" ? "Parcial" : "Em Aberto";

      return `
        <tr>
          <td class="col-center">${idx + 1}</td>
          <td class="nowrap">${escaparHtml(dataStr)}</td>
          <td>
            <div class="pax-nome">${pax}</div>
            ${rota ? `<div class="pax-sub">${rota}</div>` : ""}
          </td>
          <td class="mono">${pnr}</td>
          <td class="mono">${bilhete}</td>
          <td class="num">${escaparHtml(formatarMoedaAo(resumo.venda))}</td>
          <td class="num pago-txt">${escaparHtml(formatarMoedaAo(resumo.pago))}</td>
          <td class="num aberto-txt"><strong>${escaparHtml(formatarMoedaAo(resumo.pendente))}</strong></td>
          <td class="col-center nowrap">
            <span class="tag ${resumo.statusNormalizado === "Parcial" ? "tag-parcial" : "tag-aberto"}">
              ${estadoLabel}
            </span>
          </td>
        </tr>
      `;
    })
    .join("");

  const totalVendaPendentes = itensComSaldo.reduce(
    (acc, p) => acc + obterResumoLinhaFinanceira(p).venda,
    0
  );
  const totalPagoPendentes = itensComSaldo.reduce(
    (acc, p) => acc + obterResumoLinhaFinanceira(p).pago,
    0
  );
  const totalSaldoPendentes = itensComSaldo.reduce(
    (acc, p) => acc + obterResumoLinhaFinanceira(p).pendente,
    0
  );

  const notaSemValorHtml =
    itensSemValor.length > 0
      ? `<div class="aviso-sem-valor">Nota interna de conferência: existem ${itensSemValor.length} registo(s) sem valor monetário registado (0,00 AOA) fora da discriminação de cobrança acima.</div>`
      : "";

  const tabelaPendentesBloco =
    itensComSaldo.length > 0
      ? `
      <section class="secao">
        <div class="secao-topo">
          <h2>Discriminação de Bilhetes com Saldo em Aberto (${itensComSaldo.length})</h2>
          <span class="secao-nota">Valores em Kwanzas (AOA) · Sem custos internos</span>
        </div>

        <table>
          <thead>
            <tr>
              <th class="col-center" style="width:28px">#</th>
              <th style="width:74px">Data</th>
              <th>Passageiro / Rota</th>
              <th style="width:68px">PNR</th>
              <th style="width:104px">Nº Bilhete</th>
              <th class="num" style="width:96px">Faturado</th>
              <th class="num" style="width:92px">Pago</th>
              <th class="num" style="width:102px">Em Aberto</th>
              <th class="col-center" style="width:68px">Estado</th>
            </tr>
          </thead>
          <tbody>
            ${linhasComSaldoHtml}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="5" class="tot-label">TOTAL EM ABERTO (${itensComSaldo.length} bilhete(s))</td>
              <td class="num"><strong>${escaparHtml(formatarMoedaAo(totalVendaPendentes))}</strong></td>
              <td class="num pago-txt"><strong>${escaparHtml(formatarMoedaAo(totalPagoPendentes))}</strong></td>
              <td class="num aberto-txt"><strong>${escaparHtml(formatarMoedaAo(totalSaldoPendentes))}</strong></td>
              <td></td>
            </tr>
          </tfoot>
        </table>
        ${notaSemValorHtml}
      </section>
    `
      : `
      <section class="secao liquidada-box">
        <div class="liquidada-titulo">Conta Corrente Regularizada</div>
        <p>Não existem bilhetes com saldo financeiro em aberto para <strong>${escaparHtml(
          extrato.empresa
        )}</strong> no período selecionado.</p>
        ${notaSemValorHtml}
      </section>
    `;

  return `<!DOCTYPE html>
<html lang="pt">
<head>
  <meta charset="utf-8" />
  <title>Extrato Conta Corrente — ${escaparHtml(extrato.empresa)} — LuandaGate</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm 12mm 14mm 12mm;
    }
    * {
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 18px;
      font-size: 11px;
      line-height: 1.4;
    }
    .folha {
      max-width: 980px;
      margin: 0 auto;
    }
    .barra-acoes {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-bottom: 14px;
      padding-bottom: 10px;
      border-bottom: 1px solid #e2e8f0;
    }
    .btn-print {
      background: #1d4ed8;
      color: #ffffff;
      border: none;
      border-radius: 8px;
      padding: 8px 15px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .btn-close {
      background: #f1f5f9;
      color: #334155;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 8px 13px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .cabecalho {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      padding-bottom: 14px;
      border-bottom: 2px solid #0f172a;
    }
    .marca {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .marca img {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      object-fit: cover;
      border: 1px solid #cbd5e1;
    }
    .marca-nome {
      font-size: 18px;
      font-weight: 800;
      letter-spacing: -0.3px;
      color: #0f172a;
    }
    .marca-sub {
      font-size: 10.5px;
      color: #475569;
      margin-top: 2px;
    }
    .doc-meta {
      text-align: right;
      flex-shrink: 0;
    }
    .doc-titulo {
      font-size: 14px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: #1d4ed8;
    }
    .doc-info {
      font-size: 10.5px;
      color: #475569;
      margin-top: 2px;
    }
    .cliente-box {
      margin-top: 14px;
      padding: 11px 15px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }
    .cliente-label {
      font-size: 9.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #64748b;
    }
    .cliente-nome {
      font-size: 15px;
      font-weight: 800;
      color: #0f172a;
      margin-top: 2px;
    }
    .kpis {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-top: 12px;
    }
    .kpi {
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 10px 12px;
      background: #ffffff;
    }
    .kpi-destaque {
      border-color: #fecaca;
      background: #fef2f2;
    }
    .kpi-titulo {
      font-size: 9.5px;
      font-weight: 700;
      text-transform: uppercase;
      color: #64748b;
      letter-spacing: 0.3px;
    }
    .kpi-valor {
      font-size: 13.5px;
      font-weight: 800;
      color: #0f172a;
      margin-top: 3px;
      font-variant-numeric: tabular-nums;
    }
    .kpi-sub {
      font-size: 10px;
      color: #64748b;
      margin-top: 2px;
    }
    .pago-txt {
      color: #047857;
    }
    .aberto-txt {
      color: #b91c1c;
    }
    .secao {
      margin-top: 18px;
    }
    .secao-topo {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 8px;
    }
    .secao-topo h2 {
      margin: 0;
      font-size: 12px;
      font-weight: 800;
      color: #0f172a;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }
    .secao-nota {
      font-size: 10px;
      color: #64748b;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10.5px;
      table-layout: fixed;
    }
    th {
      background: #f1f5f9;
      color: #334155;
      font-weight: 700;
      text-align: left;
      padding: 7px 6px;
      border-top: 1px solid #cbd5e1;
      border-bottom: 1px solid #cbd5e1;
      font-size: 9.5px;
      text-transform: uppercase;
    }
    td {
      padding: 7px 6px;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: top;
      overflow-wrap: anywhere;
    }
    tr {
      page-break-inside: avoid;
      break-inside: avoid;
    }
    tfoot td {
      background: #f8fafc;
      border-top: 2px solid #94a3b8;
      border-bottom: 2px solid #94a3b8;
      padding: 8px 6px;
      font-variant-numeric: tabular-nums;
    }
    .tot-label {
      font-weight: 800;
      color: #0f172a;
      font-size: 10px;
    }
    .num {
      text-align: right;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
    .col-center {
      text-align: center;
    }
    .nowrap {
      white-space: nowrap;
    }
    .mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-weight: 700;
      font-size: 10px;
      font-variant-numeric: tabular-nums;
    }
    .pax-nome {
      font-weight: 700;
      color: #0f172a;
      line-height: 1.3;
    }
    .pax-sub {
      font-size: 9.5px;
      color: #64748b;
      margin-top: 1px;
    }
    .tag {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 999px;
      font-size: 9px;
      font-weight: 700;
    }
    .tag-aberto {
      background: #fee2e2;
      color: #b91c1c;
    }
    .tag-parcial {
      background: #fef3c7;
      color: #b45309;
    }
    .aviso-sem-valor {
      margin-top: 8px;
      font-size: 10px;
      color: #64748b;
      font-style: italic;
    }
    .liquidada-box {
      padding: 18px;
      border: 1px solid #a7f3d0;
      background: #ecfdf5;
      border-radius: 10px;
      text-align: center;
    }
    .liquidada-titulo {
      font-size: 13.5px;
      font-weight: 800;
      color: #047857;
      margin-bottom: 4px;
    }
    .banco-box {
      margin-top: 16px;
      padding: 12px 15px;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      border-radius: 10px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .banco-topo {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      margin-bottom: 9px;
      padding-bottom: 7px;
      border-bottom: 1px solid #e2e8f0;
    }
    .banco-titulo {
      font-size: 10.5px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: #0f172a;
    }
    .banco-badge {
      font-size: 9.5px;
      font-weight: 800;
      color: #1d4ed8;
      background: #dbeafe;
      padding: 2px 8px;
      border-radius: 999px;
    }
    .banco-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px 18px;
    }
    .banco-item-label {
      font-size: 9px;
      font-weight: 700;
      text-transform: uppercase;
      color: #64748b;
    }
    .banco-item-valor {
      font-size: 11px;
      font-weight: 700;
      color: #0f172a;
      margin-top: 2px;
    }
    .banco-nota {
      margin-top: 9px;
      padding-top: 7px;
      border-top: 1px dashed #cbd5e1;
      font-size: 9.5px;
      color: #475569;
    }
    .rodape {
      margin-top: 22px;
      padding-top: 10px;
      border-top: 1px solid #cbd5e1;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      font-size: 9.5px;
      color: #64748b;
    }
    @media print {
      body {
        padding: 0;
      }
      .no-print {
        display: none !important;
      }
    }
  </style>
</head>
<body>
  <div class="folha">
    <div class="barra-acoes no-print">
      <button type="button" class="btn-close" onclick="window.close()">Fechar</button>
      <button type="button" class="btn-print" onclick="window.print()">Imprimir / Guardar PDF</button>
    </div>

    <header class="cabecalho">
      <div class="marca">
        <img src="${escaparHtml(logoSrc)}" alt="LuandaGate" onerror="this.style.display='none'" />
        <div>
          <div class="marca-nome">LuandaGate</div>
          <div class="marca-sub">${escaparHtml(DADOS_EMPRESA.razaoSocial)} · NIF ${escaparHtml(DADOS_EMPRESA.nif)} · IATA ${escaparHtml(DADOS_EMPRESA.iata)}</div>
          <div class="marca-sub" style="font-size:9.5px;color:#64748b">${escaparHtml(DADOS_EMPRESA.endereco)}</div>
        </div>
      </div>

      <div class="doc-meta">
        <div class="doc-titulo">Extrato de Conta Corrente</div>
        <div class="doc-info">${escaparHtml(periodoTexto)}</div>
        <div class="doc-info">Data de Emissão: ${escaparHtml(dataEmissaoFmt)}</div>
      </div>
    </header>

    <section class="cliente-box">
      <div>
        <div class="cliente-label">Cliente Corporativo / Entidade</div>
        <div class="cliente-nome">${escaparHtml(extrato.empresa)}</div>
      </div>
      <div style="text-align:right">
        <div class="cliente-label">Resumo de Movimento</div>
        <div style="font-size:11.5px;font-weight:700;color:#334155;margin-top:2px">
          ${extrato.totalBilhetes} bilhete(s) emitido(s) · ${extrato.bilhetesPagos} liquidado(s) · ${extrato.bilhetesPendentesCount} pendente(s)
        </div>
      </div>
    </section>

    <section class="kpis">
      <div class="kpi">
        <div class="kpi-titulo">Total Emitido</div>
        <div class="kpi-valor">${escaparHtml(formatarMoedaAo(extrato.totalEmitido))}</div>
        <div class="kpi-sub">${extrato.totalBilhetes} emissão(ões)</div>
      </div>

      <div class="kpi">
        <div class="kpi-titulo">Total Liquidado</div>
        <div class="kpi-valor pago-txt">${escaparHtml(formatarMoedaAo(extrato.totalPago))}</div>
        <div class="kpi-sub">${extrato.bilhetesPagos} bilhete(s) pago(s)</div>
      </div>

      <div class="kpi ${extrato.saldoAberto > 0 ? "kpi-destaque" : ""}">
        <div class="kpi-titulo">Saldo em Aberto</div>
        <div class="kpi-valor ${extrato.saldoAberto > 0 ? "aberto-txt" : ""}">
          ${escaparHtml(formatarMoedaAo(extrato.saldoAberto))}
        </div>
        <div class="kpi-sub">${extrato.bilhetesPendentesCount} bilhete(s) por liquidar</div>
      </div>

      <div class="kpi">
        <div class="kpi-titulo">Estado da Conta</div>
        <div class="kpi-valor" style="font-size:12.5px;color:${extrato.saldoAberto > 0 ? "#b91c1c" : "#047857"}">
          ${extrato.saldoAberto > 0 ? "Pendente de Liquidação" : "Conta Liquidada"}
        </div>
        <div class="kpi-sub">Moeda: Kwanza (AOA)</div>
      </div>
    </section>

    ${tabelaPendentesBloco}

    <section class="banco-box">
      <div class="banco-topo">
        <span class="banco-titulo">Coordenadas Bancárias Oficiais para Liquidação</span>
        <span class="banco-badge">${escaparHtml(contaBancaria.banco)} · ${escaparHtml(contaBancaria.moeda)}</span>
      </div>
      <div class="banco-grid">
        <div>
          <div class="banco-item-label">Titular / Beneficiário</div>
          <div class="banco-item-valor">${escaparHtml(contaBancaria.titular)}</div>
        </div>
        <div>
          <div class="banco-item-label">NIF · Código IATA</div>
          <div class="banco-item-valor mono">${escaparHtml(DADOS_EMPRESA.nif)} · IATA ${escaparHtml(DADOS_EMPRESA.iata)}</div>
        </div>
        <div>
          <div class="banco-item-label">Número de Conta (${escaparHtml(contaBancaria.banco)})</div>
          <div class="banco-item-valor mono">${escaparHtml(contaBancaria.conta)}</div>
        </div>
        <div>
          <div class="banco-item-label">IBAN</div>
          <div class="banco-item-valor mono" style="color:#1d4ed8">${escaparHtml(contaBancaria.iban)}</div>
        </div>
      </div>
      <div class="banco-nota">
        Após a transferência, solicitamos o envio do comprovativo bancário identificando a entidade <strong>${escaparHtml(extrato.empresa)}</strong> para baixa imediata em conta corrente.
      </div>
    </section>

    <footer class="rodape">
      <div>Documento gerado pelo Departamento de Contabilidade · LuandaGate</div>
      ${
        opcoes.emitidoPor
          ? `<div>Emitido por: ${escaparHtml(opcoes.emitidoPor)} em ${escaparHtml(dataEmissaoFmt)}</div>`
          : `<div>Data: ${escaparHtml(dataEmissaoFmt)}</div>`
      }
    </footer>
  </div>

  <script>
    window.addEventListener("load", function () {
      setTimeout(function () {
        try { window.print(); } catch (e) {}
      }, 280);
    });
  </script>
</body>
</html>`;
}

export function abrirExtratoEmpresaParaPdf(
  extrato: ExtratoEmpresaItem,
  opcoes: OpcoesExtratoPdf = {}
): boolean {
  const logoAbsoluto =
    typeof window !== "undefined" ? `${window.location.origin}/logo.png` : "/logo.png";

  const html = gerarHtmlExtratoEmpresa(extrato, {
    ...opcoes,
    logoUrl: opcoes.logoUrl || logoAbsoluto,
  });

  const janela = window.open("", "_blank", "width=1024,height=780");
  if (janela) {
    janela.document.open();
    janela.document.write(html);
    janela.document.close();
    return true;
  }

  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank");
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}

export function gerarMensagemCobrancaB2B(
  extrato: ExtratoEmpresaItem,
  opcoes: { mesFiltro?: string; bancoSelecionado?: string } = {}
): string {
  const periodo = formatarPeriodoLegivel(opcoes.mesFiltro);
  const bancoNome = opcoes.bancoSelecionado || CONTAS_BANCARIAS_REAIS[0].banco;
  const blocoBanco = formatarBlocoBancarioWhatsApp(bancoNome);

  const pendentesComValor = extrato.pedidosPendentes.filter(
    (p) => obterResumoLinhaFinanceira(p).pendente > 0
  );
  const pendentesSemValor = extrato.pedidosPendentes.filter(
    (p) => obterResumoLinhaFinanceira(p).pendente <= 0
  );

  if (extrato.saldoAberto <= 0 || pendentesComValor.length === 0) {
    return (
      "*LUANDAGATE — EXTRATO DE CONTA CORRENTE*\n\n" +
      `Estimada equipa financeira da *${extrato.empresa}*,\n\n` +
      `Confirmamos que a conta corrente referente a *${periodo}* encontra-se *regularizada*, sem saldos financeiros em aberto.\n\n` +
      `• *Total Emitido:* ${formatarMoedaAo(extrato.totalEmitido)} (${extrato.totalBilhetes} bilhete(s))\n` +
      `• *Total Liquidado:* ${formatarMoedaAo(extrato.totalPago)}\n` +
      `• *Saldo em Aberto:* 0,00 AOA\n\n` +
      "Agradecemos a confiança na Luandagate!"
    );
  }

  const maxLinhas = 12;
  const linhasDetalhe = pendentesComValor
    .slice(0, maxLinhas)
    .map((p, idx) => {
      const resumo = obterResumoLinhaFinanceira(p);
      const pax = obterNomePaxLimpo(p);
      const pnr = p["PNR/Ref"] || "S/Ref";
      const dataStr = formatarDataPt(
        p["Data de Emissão"] || p["Data de Solicitação"] || p.criadoEm
      );
      return `${idx + 1}. *${pax}* (${pnr}) · ${dataStr} — *${formatarMoedaAo(resumo.pendente)}*`;
    })
    .join("\n");

  const extraLinha =
    pendentesComValor.length > maxLinhas
      ? `\n_... e mais ${pendentesComValor.length - maxLinhas} bilhete(s) discriminados no Extrato PDF em anexo._`
      : "";

  const notaSemValor =
    pendentesSemValor.length > 0
      ? `\n_(${pendentesSemValor.length} registo(s) sem valor monetário registado omitidos da cobrança.)_`
      : "";

  return (
    "*LUANDAGATE — EXTRATO CONSOLIDADO B2B*\n\n" +
    `Estimada equipa financeira da *${extrato.empresa}*,\n` +
    `Partilhamos o resumo atualizado da conta corrente (${periodo}):\n\n` +
    `• *Total Emitido:* ${formatarMoedaAo(extrato.totalEmitido)} (${extrato.totalBilhetes} bilhete(s))\n` +
    `• *Total Liquidado:* ${formatarMoedaAo(extrato.totalPago)}\n` +
    `• *Saldo em Aberto:* *${formatarMoedaAo(extrato.saldoAberto)}* (${pendentesComValor.length} bilhete(s) com saldo)\n\n` +
    "*Bilhetes Pendentes de Liquidação:*\n" +
    `${linhasDetalhe}${extraLinha}${notaSemValor}\n\n` +
    `${blocoBanco}\n` +
    `• *NIF:* ${DADOS_EMPRESA.nif}\n\n` +
    "Agradecemos o envio do comprovativo bancário assim que a transferência for processada para darmos baixa imediata. Caso já tenha sido regularizado, por favor ignore esta mensagem."
  );
}

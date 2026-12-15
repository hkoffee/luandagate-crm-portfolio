"use client";
import SelectCustom from "@/components/SelectCustom";
import { useEscapeModal } from "@/lib/useEscapeModal";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useRef, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ToastProvider";

const Icons = {
  Close: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  UploadCloud: () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
      <path d="M12 12v9" />
      <path d="m16 16-4-4-4 4" />
    </svg>
  ),
  FileText: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
    </svg>
  ),
};

// Mapeamento em conformidade estrita com as opções registadas no Notion
const COMPANHIAS_IATA: Record<string, string> = {
  DT: "TAAG",
  TP: "TAP",
  TK: "Turkish Airlines",
  EK: "Emirates",
  AF: "Air France",
  ET: "Ethiopian Airlines",
  LH: "Lufthansa",
  AT: "Air Maroc",
  QR: "Qatar Airways",
};

type PedidoImport = {
  pnr?: string;
  passageiro: string;
  cliente: string;
  servico: string;
  tipoViagem: string;
  rota: string;
  companhia: string;
  bilhete: string;
  preco?: number;
  dataIda?: string;
  dataVolta?: string;
  jaExisteNoCRM?: boolean;
  linhaCsv?: number;
  camposEmFalta: string[];
  semPassageiro: boolean;
};

function extrairStr(val: any): string {
  if (!val) return "";
  if (typeof val === "string" || typeof val === "number") return String(val).trim();
  if (Array.isArray(val)) {
    return val
      .map((item: any) =>
        typeof item === "object" ? item?.nome || item?.name || item?.id || "" : String(item)
      )
      .filter(Boolean)
      .join(" ")
      .trim();
  }
  if (typeof val === "object") {
    return String(val?.nome || val?.name || val?.inicio || "").trim();
  }
  return String(val).trim();
}

function normalizarData(dStr?: string): string | undefined {
  if (!dStr) return undefined;
  const limpo = dStr.trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(limpo)) {
    return limpo;
  }

  const meses: Record<string, string> = {
    jan: "01", fev: "02", mar: "03", abr: "04", mai: "05", jun: "06",
    jul: "07", ago: "08", set: "09", out: "10", nov: "11", dez: "12",
  };

  const partes = limpo.toLowerCase().split(/[-/]/);
  if (partes.length === 3) {
    if (partes[0].length === 4) {
      const ano = partes[0];
      const mes = meses[partes[1]] || partes[1].padStart(2, "0");
      const dia = partes[2].padStart(2, "0");
      return `${ano}-${mes}-${dia}`;
    }
    const dia = partes[0].padStart(2, "0");
    const mes = meses[partes[1]] || partes[1].padStart(2, "0");
    let ano = partes[2];
    if (ano.length === 2) ano = "20" + ano;
    return `${ano}-${mes}-${dia}`;
  }
  return undefined;
}

// Normaliza o nome da companhia para as opções válidas do schema
function normalizarCompanhiaSchema(ciaCrua: string, opcoesAceites: string[]): string | undefined {
  if (!ciaCrua) return undefined;
  const limpo = ciaCrua.trim();

  // 1. Match direto
  const exato = opcoesAceites.find((o) => o.toLowerCase() === limpo.toLowerCase());
  if (exato) return exato;

  // 2. Mapeamento de variantes conhecidas
  if (/tap/i.test(limpo)) return opcoesAceites.find((o) => o === "TAP") || "TAP";
  if (/taag/i.test(limpo)) return opcoesAceites.find((o) => o === "TAAG") || "TAAG";
  if (/maroc/i.test(limpo)) return opcoesAceites.find((o) => o.includes("Maroc")) || "Air Maroc";
  if (/turkish/i.test(limpo)) return opcoesAceites.find((o) => o.includes("Turkish")) || "Turkish Airlines";
  if (/emirates/i.test(limpo)) return opcoesAceites.find((o) => o.includes("Emirates")) || "Emirates";
  if (/france/i.test(limpo)) return opcoesAceites.find((o) => o.includes("France")) || "Air France";
  if (/ethiopian/i.test(limpo)) return opcoesAceites.find((o) => o.includes("Ethiopian")) || "Ethiopian Airlines";
  if (/lufthansa/i.test(limpo)) return opcoesAceites.find((o) => o.includes("Lufthansa")) || "Lufthansa";
  if (/qatar/i.test(limpo)) return opcoesAceites.find((o) => o.includes("Qatar")) || "Qatar Airways";

  // 3. Match por inclusão
  const parcial = opcoesAceites.find(
    (o) => limpo.toLowerCase().includes(o.toLowerCase()) || o.toLowerCase().includes(limpo.toLowerCase())
  );
  if (parcial) return parcial;

  // Se a opção não existir no Notion, retorna undefined para evitar erro de validação
  return undefined;
}

export default function ModalImportarPedidos({
  pedidosExistentes = [],
  onFechar,
  onConcluido,
}: {
  pedidosExistentes?: any[];
  onFechar: () => void;
  onConcluido: () => void;
}) {
  const router = useRouter();
  const { mostrarToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [ficheiro, setFicheiro] = useState<File | null>(null);
  const [pedidosParsed, setPedidosParsed] = useState<PedidoImport[]>([]);
  const [ignorarDuplicados, setIgnorarDuplicados] = useState(true);
  const [ignorarSemPassageiro, setIgnorarSemPassageiro] = useState(true);
  const [ignorarIncompletos, setIgnorarIncompletos] = useState(false);
  const [avisoIncompletosAberto, setAvisoIncompletosAberto] = useState(false);
  const [limiteImport, setLimiteImport] = useState<number>(50);
  const [aImportar, setAImportar] = useState(false);
  useEscapeModal(onFechar, aImportar);
  const [progresso, setProgresso] = useState({ atual: 0, total: 0 });
  const [erroImportacao, setErroImportacao] = useState<string>("");
  const [camposSchema, setCamposSchema] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/pedidos/schema", { credentials: "same-origin" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.campos && Array.isArray(d.campos)) {
          setCamposSchema(d.campos);
        }
      })
      .catch(() => {});
  }, []);

  const normalizarNomeChave = (s: string): string => {
    const honorificos = new Set(["mr", "mrs", "ms", "miss", "mstr", "prof", "dr", "dra", "eng"]);
    return String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\([^)]*\)/g, " ")
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .split(/\s+/)
      .filter((t) => t.length > 0 && !honorificos.has(t))
      .join(" ");
  };

  const chavesExistentesNoCRM = useMemo(() => {
    const set = new Set<string>();
    (pedidosExistentes || []).forEach((p) => {
      const pnr = (
        extrairStr(p["PNR/Ref"]) ||
        extrairStr(p["PNR"]) ||
        extrairStr(p["Referência"]) ||
        extrairStr(p["Ref"]) ||
        extrairStr(p.Ref)
      ).toLowerCase();

      const paxBruto =
        extrairStr(p["Requerente"]) ||
        extrairStr(p["Titulo do Pedido"]) ||
        extrairStr(p["Nome do Passageiro"]) ||
        extrairStr(p["ClienteNome"]) ||
        extrairStr(p["Cliente"]);

      const pax = normalizarNomeChave(paxBruto);
      const bilhete = extrairStr(p["Número do Bilhete"]).replace(/\D/g, "");
      const rota = extrairStr(p["Rota"]).toLowerCase().replace(/\s+/g, "");
      const ida = extrairStr(p["Data de Ida"]).slice(0, 10);

      if (pnr && pax) set.add(`${pnr}__${pax}`);
      if (bilhete && bilhete.length >= 10) set.add(`tkt__${bilhete}`);
      if (pax && rota) set.add(`${pax}__${rota}`);
      if (pax && ida) set.add(`${pax}__${ida}`);
    });
    return set;
  }, [pedidosExistentes]);

  function processarFicheiro(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setFicheiro(file);
    setErroImportacao("");
    const reader = new FileReader();

    reader.onload = (event) => {
      const texto = event.target?.result as string;
      if (!texto) return;

      const linhas = texto
        .split(/\r\n|\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0);

      let indiceCabecalho = -1;
      for (let i = 0; i < Math.min(10, linhas.length); i++) {
        const linhaLower = linhas[i].toLowerCase();
        if (linhaLower.includes("pnr") || linhaLower.includes("cliente")) {
          indiceCabecalho = i;
          break;
        }
      }

      if (indiceCabecalho === -1) {
        mostrarToast("Não foi possível localizar o cabeçalho do ficheiro CSV.", "erro");
        return;
      }

      const cabecalhoLinha = linhas[indiceCabecalho];
      const sep = cabecalhoLinha.includes(";") ? ";" : ",";
      const headers = cabecalhoLinha
        .split(sep)
        .map((h) => h.replace(/^["'\uFEFF]+|["']+$/g, "").trim().toLowerCase());

      const lista: PedidoImport[] = [];
      const chavesNoProprioFicheiro = new Set<string>();

      for (let i = indiceCabecalho + 1; i < linhas.length; i++) {
        const valores = linhas[i].split(sep).map((v) => v.replace(/^["']+|["']+$/g, "").trim());
        if (valores.length === 0 || valores.every((v) => !v)) continue;

        const row: Record<string, string> = {};
        headers.forEach((h, idx) => {
          row[h] = valores[idx] || "";
        });

        const nome = row["nome"] || "";
        const sobrenome = row["sobrenome"] || "";
        const passageiroCompleto = [nome, sobrenome].filter(Boolean).join(" ").trim();
        const rota = row["coluna1"] || row["rota"] || row["destino"] || "";
        const ciaBruta = (row["companhia"] || "").trim().toUpperCase();
        const cia = COMPANHIAS_IATA[ciaBruta] || ciaBruta;
        const pnr = (row["pnr"] || "").trim().toUpperCase();
        const bilhete = (row["e-ticket"] || row["eticket"] || "").trim();
        const dtIda = normalizarData(row["data de viagem"]);
        const dtVolta = normalizarData(row["data de volta"]);

        // Deteção flexível da coluna de valor
        let precoNum: number | undefined;
        for (const k of Object.keys(row)) {
          if (/pre[cç]o|valor|total|tarifa|receita/i.test(k)) {
            const val = row[k];
            if (val) {
              const limpo = val
                .replace(/[^\d.,]/g, "")
                .replace(/\.(?=\d{3})/g, "")
                .replace(",", ".");
              const parsed = parseFloat(limpo);
              if (!isNaN(parsed) && parsed > 0) {
                precoNum = parsed;
                break;
              }
            }
          }
        }

        if (passageiroCompleto || pnr || rota) {
          const paxNorm = normalizarNomeChave(passageiroCompleto);
          const rotaNorm = rota.toLowerCase().replace(/\s+/g, "");
          const chaveUnica = `${pnr.toLowerCase()}__${paxNorm}__${i}`;
          const chaveDedup = pnr && paxNorm ? `${pnr.toLowerCase()}__${paxNorm}` : chaveUnica;
          const chaveRota = paxNorm && rotaNorm ? `${paxNorm}__${rotaNorm}` : "";
          const chaveIda = paxNorm && dtIda ? `${paxNorm}__${dtIda}` : "";
          const tktLimpo = bilhete.replace(/\D/g, "");

          if (chavesNoProprioFicheiro.has(chaveDedup)) continue;
          chavesNoProprioFicheiro.add(chaveDedup);

          const jaExiste =
            chavesExistentesNoCRM.has(chaveDedup) ||
            (chaveRota ? chavesExistentesNoCRM.has(chaveRota) : false) ||
            (chaveIda ? chavesExistentesNoCRM.has(chaveIda) : false) ||
            (tktLimpo.length >= 10 && chavesExistentesNoCRM.has(`tkt__${tktLimpo}`));

          const camposEmFalta: string[] = [];
          if (!passageiroCompleto) camposEmFalta.push("Passageiro");
          if (!rota) camposEmFalta.push("Rota");
          if (!cia) camposEmFalta.push("Companhia");
          if (!pnr) camposEmFalta.push("PNR");
          if (!dtIda) camposEmFalta.push("Data de Ida");

          lista.push({
            pnr,
            passageiro: passageiroCompleto || "Passageiro sem nome",
            cliente: row["cliente"] || "Particular",
            servico: "Emissão",
            tipoViagem: row["tipo"] || "One Way",
            rota,
            companhia: cia,
            bilhete,
            preco: precoNum,
            dataIda: dtIda,
            dataVolta: dtVolta,
            jaExisteNoCRM: jaExiste,
            linhaCsv: i + 1,
            camposEmFalta,
            semPassageiro: !passageiroCompleto,
          });
        }
      }

      setPedidosParsed(lista);
      setAvisoIncompletosAberto(false);
      const existentes = lista.filter((p) => p.jaExisteNoCRM).length;
      const incompletos = lista.filter((p) => p.camposEmFalta.length > 0).length;
      mostrarToast(
        `${lista.length} linhas lidas (${existentes} já no CRM, ${incompletos} com campos vazios).`,
        "info"
      );
    };

    reader.readAsText(file, "ISO-8859-1");
  }

  const pedidosFiltradosParaEnvio = useMemo(() => {
    return pedidosParsed.filter((p) => {
      if (ignorarDuplicados && p.jaExisteNoCRM) return false;
      if (ignorarSemPassageiro && p.semPassageiro) return false;
      if (ignorarIncompletos && p.camposEmFalta.length > 0) return false;
      return true;
    });
  }, [pedidosParsed, ignorarDuplicados, ignorarSemPassageiro, ignorarIncompletos]);

  const incompletosNoLoteAtual = useMemo(() => {
    const loteAtual =
      limiteImport === -1
        ? pedidosFiltradosParaEnvio
        : pedidosFiltradosParaEnvio.slice(0, limiteImport);
    return loteAtual.filter((p) => p.camposEmFalta.length > 0);
  }, [pedidosFiltradosParaEnvio, limiteImport]);

  async function executarImportacao(forcarComIncompletos = false) {
    if (pedidosFiltradosParaEnvio.length === 0) {
      mostrarToast("Nenhum pedido novo para importar com os filtros selecionados.", "info");
      return;
    }

    if (!forcarComIncompletos && incompletosNoLoteAtual.length > 0) {
      setAvisoIncompletosAberto(true);
      return;
    }
    setAvisoIncompletosAberto(false);

    const lote =
      limiteImport === -1
        ? pedidosFiltradosParaEnvio
        : pedidosFiltradosParaEnvio.slice(0, limiteImport);

    setAImportar(true);
    setErroImportacao("");
    setProgresso({ atual: 0, total: lote.length });
    let sucessos = 0;
    let falhas = 0;
    let ultimoErro = "";

    // 1. Obter opção válida de Status do Pedido
    const propStatus = camposSchema.find((c: any) => c.nome === "Status do Pedido");
    let valorStatusConcluido = "Concluído";
    if (propStatus?.opcoes && Array.isArray(propStatus.opcoes)) {
      const match = propStatus.opcoes.find((o: string) => o.toLowerCase().startsWith("conclu"));
      if (match) valorStatusConcluido = match;
    }

    // 2. Opções aceites para Companhia Aérea no Notion
    const propCia = camposSchema.find((c: any) => c.nome === "Companhia Aérea");
    const opcoesCia = propCia?.opcoes || [
      "TAAG", "Turkish Airlines", "TAP", "Qatar Airways",
      "Lufthansa", "Air France", "Emirates", "Ethiopian Airlines", "Air Maroc"
    ];

    for (let i = 0; i < lote.length; i++) {
      const p = lote[i];
      setProgresso({ atual: i + 1, total: lote.length });

      try {
        const tituloTexto = p.passageiro
          ? `${p.passageiro}${p.pnr ? ` (${p.pnr})` : ""}`
          : (p.pnr ? `Pedido ${p.pnr}` : "Novo Pedido");

        // Payload estritamente compatível com o schema do Notion
        const payload: Record<string, any> = {
          "Titulo do Pedido": tituloTexto,
          "Status do Pedido": valorStatusConcluido,
          "Status de Pagamento": "Pago",
          "Requerente": p.passageiro,
          "Serviço": ["Emissão"], // Opção válida aceite pelo Notion
        };

        if (p.pnr) {
          payload["PNR/Ref"] = p.pnr;
        }

        if (p.rota) {
          payload["Rota"] = p.rota;
        }

        // Sanitização da Companhia Aérea contra a lista de valores aceites
        if (p.companhia) {
          const ciaValida = normalizarCompanhiaSchema(p.companhia, opcoesCia);
          if (ciaValida) {
            payload["Companhia Aérea"] = ciaValida;
          }
        }

        if (p.bilhete) {
          const digitos = p.bilhete.replace(/\D/g, "");
          if (digitos.length > 0) {
            const num = Number(digitos);
            if (!isNaN(num) && num > 0) payload["Número do Bilhete"] = num;
          }
        }

        if (p.preco && p.preco > 0) {
          payload["Preço de Venda (AOA)"] = p.preco;
          payload["Valor Pago (AOA)"] = p.preco;
        }

        if (p.dataIda) {
          payload["Data de Ida"] = p.dataIda;
        }

        if (p.dataVolta) {
          payload["Data de Regresso"] = p.dataVolta;
        }

        const res = await fetch("/api/pedidos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(payload),
        });

        if (res.status === 401) {
          mostrarToast("A sua sessão expirou. A redirecionar para o login...", "erro");
          setTimeout(() => router.push("/login"), 1000);
          return;
        }

        if (res.ok) {
          sucessos++;
        } else {
          falhas++;
          const d = await res.json().catch(() => ({}));
          ultimoErro = [d.erro, ...(d.detalhes ?? [])].filter(Boolean).join(" — ") || `HTTP ${res.status}`;
        }
      } catch (err) {
        falhas++;
        ultimoErro = (err as Error).message;
      }

      await new Promise((r) => setTimeout(r, 180));
    }

    setAImportar(false);
    if (sucessos > 0) {
      mostrarToast(`${sucessos} bilhetes importados com sucesso como Concluído e Pago!`, "sucesso");
      onConcluido();
      onFechar();
    } else {
      const msgCompleta = `Falha na importação (${falhas} erros): ${ultimoErro || "Erro na validação dos dados"}`;
      setErroImportacao(msgCompleta);
      mostrarToast(msgCompleta, "erro");
    }
  }

  const totalJaRegistados = pedidosParsed.filter((p) => p.jaExisteNoCRM).length;
  const totalSemPassageiro = pedidosParsed.filter((p) => !p.jaExisteNoCRM && p.semPassageiro).length;
  const totalComCamposVazios = pedidosParsed.filter((p) => !p.jaExisteNoCRM && p.camposEmFalta.length > 0).length;
  const totalNovos = pedidosFiltradosParaEnvio.length;

  return (
    <div className="modal-overlay" onClick={aImportar ? undefined : onFechar}>
      <div className="modal-content" style={{ maxWidth: "760px" }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="crm-row">
            <span style={{ color: "var(--primary)", display: "flex" }}>
              <Icons.UploadCloud />
            </span>
            <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: "var(--txt-heading)" }}>
              Importar Relatório de Vendas (CSV)
            </h3>
          </div>
          {!aImportar && (
            <button type="button" onClick={onFechar} className="sec" style={{ padding: "4px 8px", border: "none" }} aria-label="Fechar"><Icons.Close /></button>
          )}
        </div>

        <div className="modal-body" style={{ gap: "16px" }}>
          {erroImportacao && (
            <div className="alert-banner" style={{ margin: 0 }}>
              {erroImportacao}
            </div>
          )}

          <input
            type="file"
            ref={fileInputRef}
            accept=".csv,text/csv"
            onChange={processarFicheiro}
            style={{ display: "none" }}
            disabled={aImportar}
          />

          {!ficheiro ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              style={{
                padding: "36px 20px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "10px",
                cursor: "pointer",
                border: "2px dashed var(--bd)",
                borderRadius: "12px",
                background: "var(--bg)",
                transition: "all 0.15s ease",
              }}
            >
              <span style={{ color: "var(--primary)" }}><Icons.UploadCloud /></span>
              <div style={{ fontSize: "14px", fontWeight: "700", color: "var(--txt-heading)" }}>
                Clique para selecionar o ficheiro de vendas
              </div>
              <div style={{ fontSize: "12px", color: "var(--mut)" }}>
                Suporta o ficheiro exportado do relatório de vendas (.csv)
              </div>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "12px 14px",
                background: "var(--bg)",
                border: "1px solid var(--bd)",
                borderRadius: "8px",
              }}
            >
              <div className="crm-row">
                <span style={{ color: "var(--primary)" }}><Icons.FileText /></span>
                <div>
                  <div style={{ fontSize: "13px", fontWeight: "700", color: "var(--txt-heading)" }}>
                    {ficheiro.name}
                  </div>
                  <div className="crm-meta">
                    {pedidosParsed.length} registos identificados
                  </div>
                </div>
              </div>

              {!aImportar && (
                <button
                  type="button"
                  className="sec"
                  onClick={() => {
                    setFicheiro(null);
                    setPedidosParsed([]);
                  }}
                  style={{ height: "30px", fontSize: "11px" }}
                >
                  Trocar Ficheiro
                </button>
              )}
            </div>
          )}

          {pedidosParsed.length > 0 && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "12px",
                padding: "14px",
                background: "var(--bg)",
                borderRadius: "10px",
                border: "1px solid var(--bd)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--mut)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Auditoria Anti-Duplicação
                </span>

                <div style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "flex-end" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: "600", cursor: "pointer", color: "var(--primary)" }}>
                    <input
                      type="checkbox"
                      checked={ignorarDuplicados}
                      onChange={(e) => setIgnorarDuplicados(e.target.checked)}
                      disabled={aImportar}
                      style={{ accentColor: "var(--pri)" }}
                    />
                    Ignorar bilhetes já existentes no CRM
                  </label>
                  <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: "600", cursor: "pointer", color: "var(--txt)" }}>
                    <input
                      type="checkbox"
                      checked={ignorarSemPassageiro}
                      onChange={(e) => setIgnorarSemPassageiro(e.target.checked)}
                      disabled={aImportar}
                      style={{ accentColor: "var(--pri)" }}
                    />
                    Ignorar linhas sem passageiro ({totalSemPassageiro})
                  </label>
                  <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: "600", cursor: "pointer", color: "var(--txt)" }}>
                    <input
                      type="checkbox"
                      checked={ignorarIncompletos}
                      onChange={(e) => {
                        setIgnorarIncompletos(e.target.checked);
                        if (e.target.checked) setAvisoIncompletosAberto(false);
                      }}
                      disabled={aImportar}
                      style={{ accentColor: "var(--pri)" }}
                    />
                    Ignorar linhas com qualquer campo vazio ({totalComCamposVazios})
                  </label>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px" }}>
                <div style={{ padding: "10px", background: "var(--card)", borderRadius: "8px", border: "1px solid var(--bd)" }}>
                  <div className="crm-meta">Total no Ficheiro</div>
                  <div style={{ fontSize: "16px", fontWeight: "800", color: "var(--txt-heading)", marginTop: "2px" }}>
                    {pedidosParsed.length}
                  </div>
                </div>
                <div style={{ padding: "10px", background: "var(--card)", borderRadius: "8px", border: "1px solid var(--bd)" }}>
                  <div className="crm-meta">Já no CRM (Ignorados)</div>
                  <div style={{ fontSize: "16px", fontWeight: "800", color: "var(--status-parcial-txt)", marginTop: "2px" }}>
                    {totalJaRegistados}
                  </div>
                </div>
                <div style={{ padding: "10px", background: "var(--card)", borderRadius: "8px", border: "1px solid var(--bd)" }}>
                  <div className="crm-meta">Novos para Envio</div>
                  <div style={{ fontSize: "16px", fontWeight: "800", color: "var(--status-pago-txt)", marginTop: "2px" }}>
                    {totalNovos}
                  </div>
                </div>
              </div>
            </div>
          )}

          {pedidosFiltradosParaEnvio.length > 0 && !aImportar && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 14px",
                background: "var(--bg)",
                borderRadius: "8px",
                border: "1px solid var(--bd)",
              }}
            >
              <div style={{ fontSize: "12px", color: "var(--txt)" }}>
                Quantidade de novos registos a sincronizar:
              </div>

              <SelectCustom
                className=""
                value={String(limiteImport)}
                onChange={(val) => setLimiteImport(Number(val))}
                options={[{"value":"20","label":"20 registos"},{"value":"50","label":"50 registos"},{"value":"100","label":"100 registos"},{"value":"200","label":"200 registos"},{"value":"-1","label":"Todos os {pedidosFiltradosParaEnvio.length} novos"}]}
                style={{
                  width: "auto",
                  minWidth: "160px",
                  background: "var(--card)",
                  color: "var(--txt-heading)",
                  border: "1px solid var(--bd)",
                  borderRadius: "8px",
                  padding: "6px 10px",
                  fontSize: "12px",
                }}
              />
            </div>
          )}

          {aImportar && (
            <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "4px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                <span style={{ fontWeight: "600", color: "var(--txt-heading)" }}>
                  A sincronizar bilhetes com a base de dados...
                </span>
                <span style={{ color: "var(--primary)", fontWeight: "700" }}>
                  {progresso.atual} / {progresso.total} ({progresso.total > 0 ? Math.round((progresso.atual / progresso.total) * 100) : 100}%)
                </span>
              </div>
              <div style={{ width: "100%", height: "8px", background: "var(--bd)", borderRadius: "999px", overflow: "hidden" }}>
                <div
                  style={{
                    height: "100%",
                    width: `${progresso.total > 0 ? (progresso.atual / progresso.total) * 100 : 100}%`,
                    background: "var(--pri)",
                    transition: "width 0.2s ease",
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {incompletosNoLoteAtual.length > 0 && !aImportar && (
            <div
              style={{
                padding: "12px 14px",
                borderRadius: "10px",
                background: avisoIncompletosAberto ? "rgba(245, 158, 11, 0.16)" : "rgba(245, 158, 11, 0.09)",
                border: `1.5px solid ${avisoIncompletosAberto ? "#f59e0b" : "rgba(245, 158, 11, 0.45)"}`,
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              <div style={{ fontSize: "12.5px", fontWeight: 800, color: "#FFB95F" }}>
                {avisoIncompletosAberto
                  ? `⚠️ Confirmação necessária: ${incompletosNoLoteAtual.length} registo(s) têm campos vazios!`
                  : `⚠️ Atenção: ${incompletosNoLoteAtual.length} registo(s) neste lote têm campos vazios (Data de Ida, Rota, Companhia ou Passageiro).`}
              </div>

              <div style={{ fontSize: "11.5px", color: "var(--txt)", lineHeight: 1.45 }}>
                Exemplos detetados:{" "}
                <strong>
                  {incompletosNoLoteAtual
                    .slice(0, 4)
                    .map((item) => `${item.pnr || "S/PNR"} (${item.semPassageiro ? "sem passageiro" : item.passageiro} — falta: ${item.camposEmFalta.join(", ")})`)
                    .join(" · ")}
                </strong>
                {incompletosNoLoteAtual.length > 4 ? ` e mais ${incompletosNoLoteAtual.length - 4}...` : ""}
              </div>

              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "2px" }}>
                <button
                  type="button"
                  className="sec"
                  onClick={() => {
                    setIgnorarIncompletos(true);
                    setAvisoIncompletosAberto(false);
                    mostrarToast("Registos com campos vazios ignorados.", "info");
                  }}
                  style={{ height: "30px", fontSize: "11.5px", fontWeight: 700 }}
                >
                  Ignorar campos vazios
                </button>

                {avisoIncompletosAberto && (
                  <button
                    type="button"
                    className="pri"
                    onClick={() => executarImportacao(true)}
                    style={{ height: "30px", fontSize: "11.5px", fontWeight: 700, background: "#d97706", borderColor: "#d97706" }}
                  >
                    Prosseguir mesmo com campos vazios
                  </button>
                )}
              </div>
            </div>
          )}

        {pedidosFiltradosParaEnvio.length > 0 && !aImportar && (
            <details
              style={{
                background: "var(--bg)",
                border: "1px solid var(--bd)",
                borderRadius: "8px",
                padding: "8px 12px",
                fontSize: "12px",
              }}
            >
              <summary style={{ cursor: "pointer", fontWeight: 700, color: "var(--primary)", userSelect: "none" }}>
                Pré-visualizar os {pedidosFiltradosParaEnvio.length} registos novos prontos a importar
              </summary>
              <div style={{ maxHeight: "150px", overflowY: "auto", marginTop: "8px", display: "flex", flexDirection: "column", gap: "4px" }}>
                {pedidosFiltradosParaEnvio.slice(0, 50).map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "8px",
                      padding: "4px 6px",
                      borderRadius: "6px",
                      background: "var(--card)",
                      fontSize: "11.5px",
                    }}
                  >
                    <span style={{ fontWeight: 700, color: "var(--txt-heading)" }}>
                      {item.pnr || "S/PNR"} · {item.passageiro}
                    </span>
                    <span style={{ color: "var(--mut)", whiteSpace: "nowrap" }}>
                      {item.rota || "—"} · {item.dataIda || "—"}
                    </span>
                  </div>
                ))}
              </div>
            </details>
          )}

        <div className="modal-footer">
          <button type="button" className="sec" onClick={onFechar} disabled={aImportar}>
            Cancelar
          </button>
          <button
            type="button"
            className="pri"
            onClick={() => executarImportacao(false)}
            disabled={aImportar || pedidosFiltradosParaEnvio.length === 0}
            style={{
              minWidth: "180px",
              opacity: aImportar || pedidosFiltradosParaEnvio.length === 0 ? 0.45 : 1,
              cursor: aImportar || pedidosFiltradosParaEnvio.length === 0 ? "not-allowed" : "pointer",
            }}
          >
            {aImportar
              ? `A importar (${progresso.atual}/${progresso.total})...`
              : `Importar ${limiteImport === -1 ? pedidosFiltradosParaEnvio.length : Math.min(limiteImport, pedidosFiltradosParaEnvio.length)} Novos`}
          </button>
        </div>
      </div>
    </div>
  );
}
"use client";
import DatePickerCustom from "@/components/DatePickerCustom";
import SelectCustom from "@/components/SelectCustom";
import { useEscapeModal } from "@/lib/useEscapeModal";
import { useToast } from "@/components/ToastProvider";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, useMemo , useRef } from "react";

type Campo = { nome: string; tipo: string; opcoes?: string[] };

const CAMPOS_PADRAO: Campo[] = [
  { nome: "Nome da tarefa", tipo: "title" },
  { nome: "Status", tipo: "select", opcoes: ["Por Fazer", "Em andamento", "Concluído", "Arquivado"] },
  { nome: "Prioridade", tipo: "select", opcoes: ["Baixa", "Média", "Alta"] },
  { nome: "Prazo", tipo: "date" },
  { nome: "Ref do Pedido", tipo: "text" },
  { nome: "Pedido Relacionado", tipo: "relation" },
  { nome: "Agente", tipo: "people" },
  { nome: "Solicitante", tipo: "text" },
  { nome: "Tipo de Pedido", tipo: "select", opcoes: ["Passagem", "Visto", "Hotel", "Pacote", "Seguro"] },
  { nome: "Notas", tipo: "text" },
];

const Icons = {
  Close: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  External: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </svg>
  ),
  AlertTriangle: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  Check: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Trash: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    </svg>
  ),
  Plane: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l6 5.5-3.5 3.5-3.5-1L1 17l4 4 1-1 1-3.5 3.5-3.5 5.5 6l1.2-.7c.4-.2.7-.6.6-1.1Z" />
    </svg>
  ),
};

function extrairPaxPedido(p: any): string {
  const ndp = p["Nome do Passageiro"];
  if (typeof ndp === "string" && ndp.trim()) return ndp.trim();
  if (Array.isArray(ndp) && ndp.length > 0) {
    const s = ndp.map((x: any) => (typeof x === "object" ? x.nome || x.name || "" : String(x))).filter(Boolean).join(", ");
    if (s.trim()) return s.trim();
  }

  const req = p["Requerente"];
  if (typeof req === "string" && req.trim()) return req.trim();
  if (Array.isArray(req) && req.length > 0) {
    const s = req.map((x: any) => (typeof x === "object" ? x.nome || x.name || "" : String(x))).filter(Boolean).join(", ");
    if (s.trim()) return s.trim();
  }

  const tit = p["Titulo do Pedido"] || p["Título do Pedido"] || p.title || p["Titulo"];
  if (typeof tit === "string" && tit.trim() && tit !== "Novo Pedido") {
    return tit.replace(/\s*\([A-Z0-9]+\)$/i, "").trim();
  }
  if (Array.isArray(tit) && tit.length > 0) {
    const s = tit.map((x: any) => (typeof x === "object" ? x.nome || x.name || x.text || "" : String(x))).filter(Boolean).join(" ");
    if (s.trim() && s !== "Novo Pedido") return s.replace(/\s*\([A-Z0-9]+\)$/i, "").trim();
  }

  if (Array.isArray(p["Cliente"]) && p["Cliente"].length > 0) {
    const s = p["Cliente"].map((c: any) => c.nome || c.name || "").filter(Boolean).join(", ");
    if (s.trim()) return s.trim();
  }

  return p["Rota"] || "Passageiro sem nome";
}

function inicial(t: any, c: Campo): any {
  if (!t) {
    if (c.nome === "Status") return "Por Fazer";
    if (c.nome === "Prioridade") return "Média";
    return "";
  }
  const v = t[c.nome];
  switch (c.tipo) {
    case "date":
      return v?.inicio ?? (typeof v === "string" ? v : "");
    case "people": {
      if (Array.isArray(v) && v.length > 0) {
        const item = v[0];
        return typeof item === "object" ? item.id || item.nome || item.name : item;
      }
      return v ?? "";
    }
    case "relation": {
      if (Array.isArray(v) && v.length > 0) {
        const item = v[0];
        return typeof item === "object" ? item.id : item;
      }
      return v ?? "";
    }
    default:
      if (Array.isArray(v)) {
        return v.map((item: any) => (typeof item === "object" ? item.nome || item.id : item)).join(", ");
      }
      return v ?? "";
  }
}

export default function FichaTarefa({
  tarefa,
  perfil,
  agentesDisponiveis = [],
  nomeUsuario = "",
  onFechar,
  onGuardado,
  onArquivado,
}: {
  tarefa: any;
  perfil?: "supervisor" | "agente";
  agentesDisponiveis?: { nome: string; notionUserId: string; perfil?: string }[];
  nomeUsuario?: string;
  onFechar: () => void;
  onGuardado: (t?: any) => void;
  onArquivado?: (id: string) => void;
}) {
  const [campos, setCampos] = useState<Campo[]>(CAMPOS_PADRAO);
  const [form, setForm] = useState<Record<string, any>>({});
  const [erro, setErro] = useState("");
  const [aGuardar, setAGuardar] = useState(false);
  const { confirmar } = useToast();
  const formSnapshotRef = useRef<string>("");
  async function tentarFechar() {
    if (aGuardar) return;
    const alterado = formSnapshotRef.current !== "" && JSON.stringify(form) !== formSnapshotRef.current;
    if (alterado) {
      const descartar = await confirmar({
        titulo: "Descartar alterações?",
        mensagem: "Existem alterações não guardadas nesta tarefa. Queres fechar sem guardar?",
        textoConfirmar: "Descartar",
        variante: "warning",
      });
      if (!descartar) return;
    }
    onFechar();
  }
  useEscapeModal(tentarFechar, aGuardar);
  const [modalConfirmarAberto, setModalConfirmarAberto] = useState(false);

  // Estados de pesquisa e vínculo de pedidos
  const [qPnr, setQPnr] = useState("");
  const [resultadosPnr, setResultadosPnr] = useState<any[]>([]);
  const [aPesquisarPnr, setAPesquisarPnr] = useState(false);
  const [pedidoVinculadoInfo, setPedidoVinculadoInfo] = useState<{ pnr: string; label: string } | null>(null);

  useEffect(() => {
    fetch("/api/tarefas/schema", { credentials: "same-origin" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.campos && Array.isArray(d.campos) && d.campos.length > 0) {
          setCampos(d.campos);
          const ini = Object.fromEntries(d.campos.map((c: Campo) => [c.nome, inicial(tarefa, c)]));
          formSnapshotRef.current = JSON.stringify(ini);
          setForm(ini);
        } else {
          const ini = Object.fromEntries(CAMPOS_PADRAO.map((c) => [c.nome, inicial(tarefa, c)]));
          formSnapshotRef.current = JSON.stringify(ini);
          setForm(ini);
        }
      })
      .catch(() => {
        const ini = Object.fromEntries(CAMPOS_PADRAO.map((c) => [c.nome, inicial(tarefa, c)]));
          formSnapshotRef.current = JSON.stringify(ini);
          setForm(ini);
      });
  }, [tarefa]);

  // Carregar vínculo existente ao abrir tarefa já registada
  useEffect(() => {
    if (tarefa) {
      const refExistente = tarefa["Ref do Pedido"] || tarefa["PNR/Ref"] || tarefa["Pedido Relacionado"] || "";
      if (typeof refExistente === "string" && refExistente.trim()) {
        setPedidoVinculadoInfo({ pnr: refExistente.trim(), label: refExistente.trim() });
      } else if (Array.isArray(refExistente) && refExistente.length > 0) {
        const item = refExistente[0];
        const val = typeof item === "object" ? item.nome || item.name || item.id : String(item);
        if (val) setPedidoVinculadoInfo({ pnr: val, label: val });
      }
    }
  }, [tarefa]);

  // Pesquisa com debounce de pedidos/bilhetes
  useEffect(() => {
    if (qPnr.trim().length < 2) {
      setResultadosPnr([]);
      return;
    }
    setAPesquisarPnr(true);
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/pedidos?limit=5&q=${encodeURIComponent(qPnr.trim())}`, { credentials: "same-origin" });
        const d = await r.json();
        setResultadosPnr(d.items ?? []);
      } catch {
        setResultadosPnr([]);
      } finally {
        setAPesquisarPnr(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [qPnr]);

  const set = (nome: string, v: any) => setForm((f) => ({ ...f, [nome]: v }));

  const agenteSelecionado = useMemo(() => {
    const raw = form["Agente"];
    if (!raw) return "";

    let str = "";
    if (Array.isArray(raw)) {
      if (raw.length === 0) return "";
      const item = raw[0];
      str = typeof item === "object" ? item.id || item.nome || item.name || "" : String(item);
    } else if (typeof raw === "object") {
      str = raw.id || raw.nome || raw.name || "";
    } else {
      str = String(raw).trim();
    }

    if (!str) return "";

    const match = agentesDisponiveis.find(
      (a) =>
        (a.notionUserId && a.notionUserId === str) ||
        (a.nome && a.nome.toLowerCase() === str.toLowerCase())
    );

    return match ? match.notionUserId || match.nome : str;
  }, [form, agentesDisponiveis]);

  const prazoVal = form["Prazo"] || "";
  const hoje = new Date().toISOString().split("T")[0];
  const estaAtrasada = prazoVal && prazoVal < hoje && form["Status"] !== "Concluído";

  async function guardar() {
    setErro("");
    const nomeTarefa = String(form["Nome da tarefa"] || "").trim();
    if (!nomeTarefa) {
      setErro("O Nome da tarefa é obrigatório.");
      return;
    }

    setAGuardar(true);
    try {
      const temCampo = (n: string) => campos.length === 0 || campos.some((c) => c.nome === n);

      const payload: Record<string, any> = {
        "Nome da tarefa": nomeTarefa,
        "Status": form["Status"] || "Por Fazer",
        "Prioridade": form["Prioridade"] || "Normal",
      };

      if (form["Prazo"] && temCampo("Prazo")) payload["Prazo"] = form["Prazo"];

      // Vinculação compatível com Relation ou Texto
      if (form["Pedido Relacionado"] && form["Pedido Relacionado"].length > 0 && temCampo("Pedido Relacionado")) {
        payload["Pedido Relacionado"] = form["Pedido Relacionado"];
      }
      if (form["Ref do Pedido"] && temCampo("Ref do Pedido")) {
        payload["Ref do Pedido"] = form["Ref do Pedido"];
      }

      if (form["Agente"] !== undefined && temCampo("Agente")) {
        payload["Agente"] = form["Agente"] ? (Array.isArray(form["Agente"]) ? form["Agente"] : [form["Agente"]]) : [];
      }

      if (form["Solicitante"] && temCampo("Solicitante")) payload["Solicitante"] = form["Solicitante"];
      if (form["Tipo de Pedido"] && temCampo("Tipo de Pedido")) payload["Tipo de Pedido"] = form["Tipo de Pedido"];
      if (form["Notas"] && temCampo("Notas")) payload["Notas"] = form["Notas"];

      const url = tarefa?.id ? `/api/tarefas/${tarefa.id}` : "/api/tarefas";
      const method = tarefa?.id ? "PATCH" : "POST";

      const r = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const d = await r.json();
      if (!r.ok) {
        const msg = [d.erro, ...(d.detalhes ?? [])].filter(Boolean).join(" — ") || d.mensagem || "Não foi possível guardar a tarefa.";
        setErro(msg);
        return;
      }

      onGuardado(d);
      onFechar();
    } catch {
      setErro("Erro de ligação ao servidor.");
    } finally {
      setAGuardar(false);
    }
  }

  async function confirmarArquivamento() {
    if (!tarefa?.id) return;

    setAGuardar(true);
    setErro("");
    try {
      let r = await fetch(`/api/tarefas/${tarefa.id}`, { method: "DELETE", credentials: "same-origin" });

      if (!r.ok && (r.status === 405 || r.status === 404)) {
        r = await fetch(`/api/tarefas/${tarefa.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ Status: "Arquivado" }),
        });
      }

      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        const msg =
          [d.erro, ...(d.detalhes ?? [])].filter(Boolean).join(" — ") ||
          d.mensagem ||
          "Erro ao arquivar tarefa.";
        setErro(msg);
        setModalConfirmarAberto(false);
        return;
      }

      setModalConfirmarAberto(false);
      onArquivado?.(tarefa.id);
      onFechar();
    } catch {
      setErro("Falha ao comunicar com o servidor.");
      setModalConfirmarAberto(false);
    } finally {
      setAGuardar(false);
    }
  }

  const statusAtual = form["Status"] || "Por Fazer";
  const prioridadeAtual = form["Prioridade"] || "Média";

  return (
    <div
      onClick={tentarFechar}
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.75)",
        backdropFilter: "blur(6px)",
        zIndex: 1000,
        display: "flex",
        justifyContent: "flex-end",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "620px",
          height: "100vh",
          backgroundColor: "var(--card)",
          borderLeft: "1px solid var(--bd)",
          boxShadow: "-12px 0 36px rgba(0, 0, 0, 0.65)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Cabeçalho */}
        <div
          style={{
            padding: "20px 24px 16px 24px",
            borderBottom: "1px solid var(--bd)",
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            backgroundColor: "var(--card)",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <span
                style={{
                  fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums",
                  fontSize: "11px",
                  fontWeight: 800,
                  color: "var(--primary)",
                  background: "var(--pri-light)",
                  padding: "3px 8px",
                  borderRadius: "6px",
                  border: "1px solid rgba(59, 130, 246, 0.25)",
                }}
              >
                {tarefa?.id ? "TAREFA" : "NOVA TAREFA"}
              </span>

              {estaAtrasada && (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    fontSize: "11px",
                    fontWeight: 800,
                    color: "var(--status-pendente-txt)",
                    background: "var(--status-pendente-bg)",
                    padding: "3px 8px",
                    borderRadius: "6px",
                  }}
                >
                  <Icons.AlertTriangle /> Prazo Ultrapassado
                </span>
              )}

              {tarefa?.url && (
                <a
                  href={tarefa.url}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    fontSize: "11px",
                    color: "var(--mut)",
                    textDecoration: "none",
                    padding: "3px 8px",
                    borderRadius: "6px",
                    background: "var(--bg)",
                    border: "1px solid var(--bd)",
                  }}
                >
                  Notion <Icons.External />
                </a>
              )}
            </div>

            <h2
              style={{
                margin: "4px 0 0",
                fontSize: "18px",
                fontWeight: "800",
                color: "var(--txt-heading)",
                letterSpacing: "-0.2px",
              }}
            >
              {form["Nome da tarefa"] || (tarefa ? "Detalhes da Tarefa" : "Criar Nova Tarefa")}
            </h2>
          </div>

          <button
            type="button"
            onClick={tentarFechar}
            className="sec"
            style={{ width: "32px", height: "32px", padding: 0, borderRadius: "8px", flexShrink: 0 }}
            title="Fechar (Esc)"
          >
            <Icons.Close />
          </button>
        </div>

        {/* Formulário */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "24px",
            display: "flex",
            flexDirection: "column",
            gap: "20px",
          }}
        >
          {erro && <div className="alert-banner">{erro}</div>}

          {/* Nome, Estado e Prioridade */}
          <section
            style={{
              padding: "18px",
              background: "var(--bg-subtle)",
              borderRadius: "14px",
              border: "1px solid var(--bd)",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <div className="input-field-group">
              <label className="input-field-label">Nome da Tarefa *</label>
              <input
                type="text"
                value={form["Nome da tarefa"] || ""}
                onChange={(e) => set("Nome da tarefa", e.target.value)}
                placeholder="Ex: Emitir bilhete Luanda / Lisboa para Sr. António..."
                style={{
                  width: "100%",
                  height: "42px",
                  background: "var(--bg)",
                  border: "1px solid var(--bd)",
                  borderRadius: "8px",
                  padding: "0 12px",
                  color: "var(--txt-heading)",
                  fontSize: "14px",
                  fontWeight: 600,
                  outline: "none",
                }}
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <label className="input-field-label">Estado da Tarefa</label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
                {["Por Fazer", "Em andamento", "Concluído"].map((st) => {
                  const ativo = statusAtual === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => set("Status", st)}
                      style={{
                        padding: "8px 10px",
                        borderRadius: "8px",
                        fontSize: "12px",
                        fontWeight: 700,
                        border: `1px solid ${ativo ? "var(--pri)" : "var(--bd)"}`,
                        background: ativo ? "var(--pri)" : "var(--bg)",
                        color: ativo ? "#ffffff" : "var(--txt)",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        transition: "all 0.15s ease",
                      }}
                    >
                      {ativo && <Icons.Check />}
                      <span>{st}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <label className="input-field-label">Nível de Prioridade</label>
              <div style={{ display: "flex", gap: "8px" }}>
                {[
                  { id: "Baixa", label: "Baixa", cor: "var(--status-pago-txt)", bg: "var(--status-pago-bg)" },
                  { id: "Média", label: "Média", cor: "var(--status-parcial-txt)", bg: "var(--status-parcial-bg)" },
                  { id: "Alta", label: "Alta / Urgente", cor: "var(--status-pendente-txt)", bg: "var(--status-pendente-bg)" },
                ].map((p) => {
                  const ativo = prioridadeAtual === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => set("Prioridade", p.id)}
                      style={{
                        flex: 1,
                        padding: "8px 10px",
                        borderRadius: "8px",
                        fontSize: "12px",
                        fontWeight: 700,
                        border: `1px solid ${ativo ? p.cor : "var(--bd)"}`,
                        background: ativo ? p.bg : "var(--bg)",
                        color: ativo ? p.cor : "var(--txt)",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: p.cor }} />
                      <span>{p.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Atribuição, Serviço, Prazo e PNR */}
          <section
            style={{
              padding: "18px",
              background: "var(--bg-subtle)",
              borderRadius: "14px",
              border: "1px solid var(--bd)",
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "14px",
            }}
          >
            <div className="input-field-group">
              <label className="input-field-label">Prazo de Conclusão</label>
              <DatePickerCustom
                value={form["Prazo"] || ""}
                onChange={(val) => set("Prazo", val)}
                style={{ height: "40px" }}
              />
            </div>

            <div className="input-field-group">
              <label className="input-field-label">Tipo de Serviço</label>
              <SelectCustom
                value={form["Tipo de Pedido"] || ""}
                onChange={(val) => set("Tipo de Pedido", val)}
                placeholder="Selecionar..."
                options={[{"value":"","label":"— Selecionar —"},{"value":"Passagem","label":"Passagem Aérea"},{"value":"Visto","label":"Visto"},{"value":"Hotel","label":"Hotel"},{"value":"Pacote","label":"Pacote de Viagem"},{"value":"Seguro","label":"Seguro de Viagem"}]}
                style={{ height: "40px" }}
              />
            </div>

            {/* Seletor de Agente Responsável */}
            <div className="input-field-group">
              <label className="input-field-label">Agente Responsável</label>
              <SelectCustom
                searchable
                value={agenteSelecionado}
                onChange={(val) => set("Agente", val)}
                options={agentesDisponiveis.map((ag: any) => ({ value: ag.nome || ag, label: ag.nome || ag }))}
                style={{ height: "40px" }}
              />
            </div>

            <div className="input-field-group">
              <label className="input-field-label">Solicitante / Cliente</label>
              <input
                type="text"
                value={form["Solicitante"] || ""}
                onChange={(e) => set("Solicitante", e.target.value)}
                placeholder="Quem pediu a tarefa..."
                style={{
                  width: "100%",
                  height: "40px",
                  background: "var(--bg)",
                  border: "1px solid var(--bd)",
                  borderRadius: "8px",
                  padding: "0 12px",
                  color: "var(--txt-heading)",
                  fontSize: "13px",
                  outline: "none",
                }}
              />
            </div>

            {/* Pesquisa & Vinculação de Pedido Relacionado */}
            <div className="input-field-group" style={{ gridColumn: "span 2", position: "relative" }}>
              <label className="input-field-label">Vincular a um Pedido / Bilhete</label>
              
              {pedidoVinculadoInfo ? (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "8px 12px",
                    background: "var(--bg)",
                    border: "1px solid var(--bd-focus)",
                    borderRadius: "8px",
                  }}
                >
                  <div className="crm-row">
                    <span style={{ color: "var(--primary)", display: "flex" }}><Icons.Plane /></span>
                    <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--txt-heading)" }}>
                      {pedidoVinculadoInfo.label}
                    </span>
                    <span style={{ fontSize: "11px", fontWeight: 800, color: "var(--primary)", background: "var(--pri-light)", padding: "2px 6px", borderRadius: "4px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                      {pedidoVinculadoInfo.pnr}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="sec"
                    onClick={() => {
                      setPedidoVinculadoInfo(null);
                      set("Ref do Pedido", "");
                      set("Pedido Relacionado", []);
                      setQPnr("");
                    }}
                    style={{ height: "26px", padding: "0 8px", fontSize: "11px" }}
                  >
                    Alterar
                  </button>
                </div>
              ) : (
                <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                  <input
                    type="text"
                    value={qPnr}
                    onChange={(e) => setQPnr(e.target.value)}
                    placeholder="Pesquisar por PNR (ex: B9KFNQ) ou nome do passageiro..."
                    style={{
                      width: "100%",
                      height: "40px",
                      background: "var(--bg)",
                      border: "1px solid var(--bd)",
                      borderRadius: "8px",
                      padding: "0 12px",
                      color: "var(--txt-heading)",
                      fontSize: "13px",
                      outline: "none",
                    }}
                  />

                  {/* Dropdown de Resultados com Passageiro em Destaque */}
                  {qPnr.trim().length >= 2 && (
                    <div
                      style={{
                        position: "absolute",
                        top: "100%",
                        left: 0,
                        right: 0,
                        marginTop: "6px",
                        background: "var(--card)",
                        border: "1px solid var(--bd)",
                        borderRadius: "10px",
                        boxShadow: "var(--shadow-hover)",
                        zIndex: 100,
                        maxHeight: "220px",
                        overflowY: "auto",
                        display: "flex",
                        flexDirection: "column",
                      }}
                    >
                      {aPesquisarPnr ? (
                        <div style={{ padding: "12px", fontSize: "12px", color: "var(--mut)", textAlign: "center" }}>
                          A procurar pedidos...
                        </div>
                      ) : resultadosPnr.length === 0 ? (
                        <div style={{ padding: "12px", fontSize: "12px", color: "var(--mut)", textAlign: "center" }}>
                          Nenhum pedido encontrado com "{qPnr}".
                        </div>
                      ) : (
                        resultadosPnr.map((p) => {
                          const pnrStr = p["PNR/Ref"] || p["Referência"] || p["PNR"] || p["Ref"] || p.Ref || "S/Ref";
                          const paxStr = extrairPaxPedido(p);
                          const rotaStr = p["Rota"] || "";

                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                setPedidoVinculadoInfo({ pnr: pnrStr, label: paxStr });
                                set("Ref do Pedido", pnrStr);
                                set("Pedido Relacionado", [p.id]);
                                setQPnr("");
                                setResultadosPnr([]);
                              }}
                              style={{
                                padding: "10px 14px",
                                background: "transparent",
                                border: "none",
                                borderBottom: "1px solid var(--bd)",
                                textAlign: "left",
                                cursor: "pointer",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                transition: "background 0.12s ease",
                              }}
                              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-subtle)")}
                              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                            >
                              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                                <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--txt-heading)" }}>
                                  {paxStr}
                                </span>
                                {rotaStr && (
                                  <span className="crm-meta">
                                    {rotaStr}
                                  </span>
                                )}
                              </div>
                              <span style={{ fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", fontSize: "11px", fontWeight: 800, color: "var(--primary)", background: "var(--pri-light)", padding: "2px 7px", borderRadius: "5px" }}>
                                {pnrStr}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Notas */}
          <section
            style={{
              padding: "18px",
              background: "var(--bg-subtle)",
              borderRadius: "14px",
              border: "1px solid var(--bd)",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            }}
          >
            <label className="input-field-label">Observações & Notas Internas</label>
            <textarea
              value={form["Notas"] || ""}
              onChange={(e) => set("Notas", e.target.value)}
              placeholder="Instruções para o agente, detalhes de emissão ou notas de seguimento..."
              rows={4}
              style={{
                width: "100%",
                background: "var(--bg)",
                border: "1px solid var(--bd)",
                borderRadius: "8px",
                padding: "10px 12px",
                color: "var(--txt-heading)",
                fontSize: "13px",
                fontFamily: "inherit",
                resize: "vertical",
                outline: "none",
              }}
            />
          </section>
        </div>

        {/* Rodapé */}
        <div
          style={{
            padding: "16px 24px",
            borderTop: "1px solid var(--bd)",
            backgroundColor: "var(--card)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            {tarefa?.id && perfil === "supervisor" && (
              <button
                type="button"
                onClick={() => {
                  setErro("");
                  setModalConfirmarAberto(true);
                }}
                className="sec"
                disabled={aGuardar}
                style={{
                  color: "var(--status-pendente-txt)",
                  borderColor: "rgba(244, 63, 94, 0.2)",
                  gap: "6px",
                  fontSize: "12px",
                }}
                title="Arquivar ou apagar tarefa"
              >
                <Icons.Trash />
                <span>Apagar</span>
              </button>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button type="button" className="sec" onClick={tentarFechar} disabled={aGuardar}>
              Cancelar
            </button>
            <button
              type="button"
              className="pri"
              onClick={guardar}
              disabled={aGuardar}
              style={{ minWidth: "150px" }}
            >
              {aGuardar ? "A guardar..." : tarefa ? "Guardar Alterações" : "Criar Tarefa"}
            </button>
          </div>
        </div>
      </div>

      {/* Modal de Confirmação Executivo Customizado */}
      {modalConfirmarAberto && (
        <div
          className="modal-overlay"
          onClick={() => !aGuardar && setModalConfirmarAberto(false)}
          style={{ zIndex: 1200 }}
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: "460px",
              padding: "24px",
              display: "flex",
              flexDirection: "column",
              gap: "18px",
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: "14px" }}>
              <div
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "14px",
                  background: "var(--status-pendente-bg)",
                  color: "var(--status-pendente-txt)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Icons.AlertTriangle />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <h3
                  style={{
                    margin: 0,
                    fontSize: "16px",
                    fontWeight: 800,
                    color: "var(--txt-heading)",
                  }}
                >
                  Arquivar Tarefa
                </h3>
                <p style={{ margin: 0, fontSize: "13px", color: "var(--mut)", lineHeight: 1.45 }}>
                  Tem a certeza de que deseja arquivar ou remover a tarefa{" "}
                  <strong style={{ color: "var(--txt-heading)" }}>
                    {form["Nome da tarefa"] || "esta tarefa"}
                  </strong>
                  ? A mesma sairá da lista operacional ativa da agência[cite: 31].
                </p>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                paddingTop: "6px",
              }}
            >
              <button
                type="button"
                className="sec"
                onClick={() => setModalConfirmarAberto(false)}
                disabled={aGuardar}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="pri"
                onClick={confirmarArquivamento}
                disabled={aGuardar}
                style={{
                  backgroundColor: "var(--status-pendente-dot)",
                  color: "#ffffff",
                }}
              >
                {aGuardar ? "A arquivar..." : "Arquivar Tarefa"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
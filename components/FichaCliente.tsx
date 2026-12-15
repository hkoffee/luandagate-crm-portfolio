"use client";
import SelectCustom from "@/components/SelectCustom";
import DatePickerCustom from "@/components/DatePickerCustom";
import { useEscapeModal } from "@/lib/useEscapeModal";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import Ficheiros from "./Ficheiros";
import { useToast } from "./ToastProvider";

type Campo = { nome: string; tipo: string; opcoes?: string[] };
const TIPOS = ["title", "rich_text", "number", "select", "multi_select", "date", "checkbox", "email", "phone_number", "url"];

const Icons = {
  Passaporte: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
      <circle cx="12" cy="10" r="3" />
      <path d="M8 18h8" />
    </svg>
  ),
  Loader: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "spin 0.8s linear infinite" }}>
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  ),
  Check: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Alert: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
};

const kz = (n: number | null | undefined) => (n == null ? "—" : new Intl.NumberFormat("pt-AO").format(n) + " Kz");
const dia = (d: any) => {
  const s = typeof d === "string" ? d : d?.inicio;
  return s ? s.slice(0, 10).split("-").reverse().join("/") : "—";
};

function inicial(c: any, f: Campo, prefill?: Record<string, any>): any {
  if (!c && prefill && prefill[f.nome] !== undefined) {
    return prefill[f.nome];
  }
  const v = c?.[f.nome];
  switch (f.tipo) {
    case "date":
      return v?.inicio ?? "";
    case "number":
      return v == null ? "" : String(v);
    case "multi_select":
      return v ?? [];
    case "checkbox":
      return !!v;
    default:
      return v ?? "";
  }
}

export default function FichaCliente({
  cliente,
  perfil,
  preenchimentoInicial,
  empresasSugeridas = [],
  onFechar,
  onGuardado,
  onArquivado,
}: {
  cliente: any | null;
  perfil: "supervisor" | "agente";
  preenchimentoInicial?: Record<string, any>;
  empresasSugeridas?: string[];
  onFechar: () => void;
  onGuardado: (c: any, criado: boolean) => void;
  onArquivado: (id: string) => void;
}) {
  const { confirmar } = useToast();
  const [campos, setCampos] = useState<Campo[]>([]);
  const [form, setForm] = useState<Record<string, any>>({});
  const [pedidos, setPedidos] = useState<any[] | null>(null);
  const [erro, setErro] = useState("");
  const [sucessoLote, setSucessoLote] = useState("");
  const [aGuardar, setAGuardar] = useState(false);
  const [sujo, setSujo] = useState(false);
  async function tentarFechar() {
    if (aGuardar) return;
    if (sujo) {
      const descartar = await confirmar({
        titulo: "Descartar alterações?",
        mensagem: "Existem alterações não guardadas neste formulário. Queres fechar sem guardar?",
        textoConfirmar: "Descartar",
        variante: "warning",
      });
      if (!descartar) return;
    }
    onFechar();
  }
  useEscapeModal(tentarFechar, aGuardar);

  const [ficheiroPassaporte, setFicheiroPassaporte] = useState<File | null>(null);
  const [estadoPassIa, setEstadoPassIa] = useState<"idle" | "a_ler" | "concluido" | "erro">("idle");
  const [infoExtraPassaporte, setInfoExtraPassaporte] = useState("");
  const [alertaValidadeIa, setAlertaValidadeIa] = useState<"expirado" | "risco" | null>(null);
  const [arrastandoPass, setArrastandoPass] = useState(false);
  const [refreshDocsKey, setRefreshDocsKey] = useState(0);
  const passInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/clientes/schema", { credentials: "same-origin" })
      .then((r) => r.json())
      .then((d) => {
        const cs = (d.campos as Campo[]).filter((c) => TIPOS.includes(c.tipo));
        setCampos(cs);
        setForm(Object.fromEntries(cs.map((c) => [c.nome, inicial(cliente, c, preenchimentoInicial)])));
      })
      .catch(() => setErro("Não foi possível carregar os campos."));
  }, [cliente, preenchimentoInicial]);

  useEffect(() => {
    if (!cliente) return;
    setPedidos(null);
    fetch(`/api/pedidos?cliente=${cliente.id}&limit=50`, { credentials: "same-origin" })
      .then((r) => r.json())
      .then((d) => setPedidos(d.items ?? []))
      .catch(() => setPedidos([]));
  }, [cliente]);

  const set = (nome: string, v: any) => setForm((f) => ({ ...f, [nome]: v }));
  const titulo = campos.find((c) => c.tipo === "title")?.nome;

  async function anexarPassaporteAoCliente(clienteId: string, file: File) {
    const fd = new FormData();
    fd.append("prop", "Passaporte");
    fd.append("file", file);
    const r = await fetch(`/api/clientes/${clienteId}/ficheiros`, {
      method: "POST",
      credentials: "same-origin",
      body: fd,
    });
    if (r.ok) {
      setRefreshDocsKey((k) => k + 1);
    }
  }

  async function processarPassaporteIA(file: File) {
    setErro("");
    setFicheiroPassaporte(file);
    setEstadoPassIa("a_ler");
    setInfoExtraPassaporte("");
    setAlertaValidadeIa(null);

    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/passaportes/extrair-ia", {
        method: "POST",
        credentials: "same-origin",
        body: fd,
      });
      const d = await res.json();

      if (!res.ok || !d?.ok || !d?.dados) {
        setEstadoPassIa("erro");
        setInfoExtraPassaporte(d?.motivo || "Não foi possível ler automaticamente — preencha manualmente.");
        return;
      }

      const p = d.dados;
      setForm((prev) => {
        const next = { ...prev };
        const campoNome = titulo || "Nome do Cliente";
        if (p.nome) next[campoNome] = p.nome;
        if (p.numeroPassaporte && "Nº do Passaporte" in next) {
          next["Nº do Passaporte"] = p.numeroPassaporte;
        }
        if (p.validadePassaporte && "Validade do Passaporte" in next) {
          next["Validade do Passaporte"] = p.validadePassaporte;
        }
        return next;
      });

      const extras = [
        p.nacionalidade ? `Nac.: ${p.nacionalidade}` : "",
        p.dataNascimento ? `Nasc.: ${p.dataNascimento.split("-").reverse().join("/")}` : "",
      ].filter(Boolean);
      setInfoExtraPassaporte(extras.join(" · "));

      if (p.statusValidade === "expirado" || p.statusValidade === "risco") {
        setAlertaValidadeIa(p.statusValidade);
      }

      setEstadoPassIa("concluido");

      if (cliente?.id) {
        await anexarPassaporteAoCliente(cliente.id, file);
      }
    } catch {
      setEstadoPassIa("erro");
      setInfoExtraPassaporte("Falha de rede ao ler passaporte.");
    }
  }

  async function guardar(manterAbertoParaOutro = false) {
    setErro("");
    setSucessoLote("");
    const alteracoes: Record<string, any> = {};

    for (const c of campos) {
      const novo = form[c.nome];
      if (JSON.stringify(novo) === JSON.stringify(inicial(cliente, c))) continue;
      if (c.tipo === "number") {
        if (novo !== "" && isNaN(Number(novo))) return setErro(`"${c.nome}" deve ser um número`);
        alteracoes[c.nome] = novo === "" ? null : Number(novo);
      } else if (c.tipo === "date" || c.tipo === "select") {
        alteracoes[c.nome] = novo || null;
      } else if (c.tipo === "title") {
        if (!String(novo).trim()) return setErro("O nome do cliente não pode ficar vazio");
        alteracoes[c.nome] = String(novo).trim();
      } else {
        alteracoes[c.nome] = novo;
      }
    }

    if (!cliente && titulo && !String(form[titulo] ?? "").trim()) {
      return setErro("Escreva o nome do passageiro/cliente");
    }
    if (!Object.keys(alteracoes).length) return onFechar();

    if (!cliente && titulo) {
      try {
        const r = await fetch(`/api/clientes?limit=3&q=${encodeURIComponent(String(form[titulo]).trim())}`, { credentials: "same-origin" });
        const d = await r.json();
        if (d.items?.length) {
          const nomes = d.items.map((x: any) => x[titulo]).join(", ");
          if (!(await confirmar({ titulo: "Possível cliente duplicado", mensagem: `Já existe(m) registo(s) semelhante(s): ${nomes}. Pretende criar mesmo assim?`, textoConfirmar: "Criar Mesmo Assim", variante: "warning" }))) return;
        }
      } catch {}
    }

    setAGuardar(true);
    try {
      const r = await fetch(cliente ? `/api/clientes/${cliente.id}` : "/api/clientes", {
        method: cliente ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(alteracoes),
      });
      if (r.status === 401) return setErro("A sessão expirou. Recarregue a página e entre de novo.");
      const d = await r.json();
      if (!r.ok) return setErro([d.erro, ...(d.detalhes ?? [])].filter(Boolean).join(" — "));

      if (!cliente && d?.id && ficheiroPassaporte) {
        await anexarPassaporteAoCliente(d.id, ficheiroPassaporte).catch(() => {});
      }

      onGuardado(d, !cliente);

      if (manterAbertoParaOutro && !cliente) {
        const nomeCriado = titulo ? String(form[titulo]).trim() : "Passageiro";
        setForm((prev) => ({
          ...prev,
          ...(titulo ? { [titulo]: "" } : {}),
          "Nº do Passaporte": "",
          "Validade do Passaporte": "",
        }));
        setFicheiroPassaporte(null);
        setEstadoPassIa("idle");
        setInfoExtraPassaporte("");
        setAlertaValidadeIa(null);
        if (passInputRef.current) passInputRef.current.value = "";
        setSucessoLote(`"${nomeCriado}" registado com sucesso. Pode preencher o próximo passageiro abaixo.`);
      } else {
        onFechar();
      }
    } catch {
      setErro("Sem ligação ao servidor");
    } finally {
      setAGuardar(false);
    }
  }

  async function arquivar() {
    if (!cliente) return;
    const nome = titulo ? cliente[titulo] : "este cliente";
    if (!(await confirmar({ titulo: "Arquivar cliente", mensagem: `Arquivar ${nome}? O registo ficará oculto das listas ativas mas preservado na base de dados.`, textoConfirmar: "Arquivar", variante: "danger" }))) return;
    setAGuardar(true);
    try {
      const r = await fetch(`/api/clientes/${cliente.id}`, { method: "DELETE", credentials: "same-origin" });
      const d = await r.json();
      if (!r.ok) return setErro(d.erro ?? "Não foi possível arquivar");
      onArquivado(cliente.id);
      onFechar();
    } catch {
      setErro("Sem ligação ao servidor");
    } finally {
      setAGuardar(false);
    }
  }

  function campo(c: Campo) {
    const v = form[c.nome];
    if (v === undefined) return null;

    if (c.nome === "Empresa" && empresasSugeridas.length > 0) {
      return (
        <SelectCustom
          searchable
          allowCustom
          value={v}
          onChange={(val) => set(c.nome, val)}
          placeholder="Selecione ou escreva o nome da empresa..."
          options={empresasSugeridas}
        />
      );
    }

    switch (c.tipo) {
      case "checkbox":
        return <input type="checkbox" checked={!!v} onChange={(e) => set(c.nome, e.target.checked)} />;
      case "multi_select":
        return (
          <div className="multi">
            {(c.opcoes ?? []).map((o) => (
              <label key={o}>
                <input
                  type="checkbox"
                  checked={v.includes(o)}
                  onChange={(e) => set(c.nome, e.target.checked ? [...v, o] : v.filter((x: string) => x !== o))}
                />
                {o}
              </label>
            ))}
          </div>
        );
      case "select":
        return (
          <SelectCustom
            value={v}
            onChange={(val) => set(c.nome, val)}
            placeholder="—"
            options={[{ value: "", label: "—" }, ...(c.opcoes ?? []).map((o) => ({ value: o, label: o }))]}
          />
        );
      case "date":
        return <DatePickerCustom value={v} onChange={(val) => set(c.nome, val)} />;
      case "number":
        return <input type="number" value={v} onChange={(e) => set(c.nome, e.target.value)} />;
      default:
        return <input type="text" value={v} onChange={(e) => set(c.nome, e.target.value)} />;
    }
  }

  const empresaVinculada = form["Empresa"] || preenchimentoInicial?.["Empresa"];

  return (
    <div className="fundo" onClick={tentarFechar}>
      <div className="ficha" onClick={(e) => e.stopPropagation()} onChangeCapture={() => setSujo(true)}>
        <div className="topo">
          <div>
            <strong>
              {cliente
                ? "Ficha do cliente"
                : empresaVinculada
                ? `Novo passageiro · ${empresaVinculada}`
                : "Novo cliente"}
            </strong>
          </div>
          {cliente?.url && (
            <a href={cliente.url} target="_blank" rel="noreferrer">
              Abrir no Notion
            </a>
          )}
        </div>

        {cliente && (
          <div className="pequeno">
            {cliente["Nº de Pedidos"] ?? 0} pedido(s) · Total gasto: {kz(cliente["Total Gasto (AOA)"])}
          </div>
        )}

        {sucessoLote && (
          <div
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              background: "rgba(16, 185, 129, 0.12)",
              border: "1px solid rgba(16, 185, 129, 0.35)",
              color: "var(--status-pago-txt)",
              fontSize: "12px",
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Icons.Check />
            <span>{sucessoLote}</span>
          </div>
        )}

        {/* Leitor Inteligente de Passaporte (Foto ou PDF com IA) */}
        <div
          className="dropzone-ia"
          onDragOver={(e) => {
            e.preventDefault();
            setArrastandoPass(true);
          }}
          onDragLeave={() => setArrastandoPass(false)}
          onDrop={(e) => {
            e.preventDefault();
            setArrastandoPass(false);
            const f = e.dataTransfer.files?.[0];
            if (f) processarPassaporteIA(f);
          }}
          onClick={() => passInputRef.current?.click()}
          style={{
            border: `1.5px dashed ${
              arrastandoPass
                ? "var(--pri)"
                : estadoPassIa === "concluido"
                ? "rgba(16, 185, 129, 0.55)"
                : "var(--bd-focus)"
            }`,
            borderRadius: "10px",
            padding: "11px 14px",
            background: arrastandoPass
              ? "var(--pri-light)"
              : estadoPassIa === "concluido"
              ? "rgba(16, 185, 129, 0.08)"
              : "var(--input-bg)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px",
          }}
          title="Carregue foto ou PDF do passaporte para preencher nome, número e validade automaticamente"
        >
          <input
            ref={passInputRef}
            type="file"
            accept="image/*,.pdf,application/pdf"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) processarPassaporteIA(f);
            }}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
            <span
              style={{
                fontSize: "12px",
                fontWeight: 800,
                color: "var(--txt-heading)",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              {estadoPassIa === "a_ler" ? (
                <>
                  <Icons.Loader />
                  <span>IA a extrair dados do passaporte...</span>
                </>
              ) : estadoPassIa === "concluido" ? (
                <>
                  <Icons.Check />
                  <span>Lido por IA{ficheiroPassaporte ? ` (${ficheiroPassaporte.name})` : ""}</span>
                </>
              ) : (
                <>
                  <Icons.Passaporte />
                  <span>Ler Passaporte Automaticamente com IA (Foto ou PDF)</span>
                </>
              )}
            </span>

            <span
              style={{
                fontSize: "11px",
                color: estadoPassIa === "erro" ? "#d97706" : "var(--mut)",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                flexWrap: "wrap",
              }}
            >
              {estadoPassIa === "erro" ? (
                <>
                  <Icons.Alert />
                  <span>{infoExtraPassaporte}</span>
                </>
              ) : estadoPassIa === "concluido" ? (
                <>
                  <span>
                    Campos preenchidos e ficheiro pronto para anexar
                    {infoExtraPassaporte ? ` · ${infoExtraPassaporte}` : ""}
                  </span>
                  {alertaValidadeIa === "expirado" && (
                    <span style={{ color: "#ef4444", fontWeight: 800, display: "inline-flex", alignItems: "center", gap: "3px" }}>
                      <Icons.Alert /> Passaporte expirado
                    </span>
                  )}
                  {alertaValidadeIa === "risco" && (
                    <span style={{ color: "#d97706", fontWeight: 800, display: "inline-flex", alignItems: "center", gap: "3px" }}>
                      <Icons.Alert /> Validade &lt; 6 meses
                    </span>
                  )}
                </>
              ) : (
                <span>Arraste foto do telemóvel ou PDF da página biográfica (lê zona MRZ).</span>
              )}
            </span>
          </div>

          <span
            style={{
              fontSize: "11px",
              fontWeight: 700,
              padding: "4px 10px",
              borderRadius: "6px",
              background: "var(--pri)",
              color: "#ffffff",
              whiteSpace: "nowrap",
            }}
          >
            {ficheiroPassaporte ? "Trocar" : "Carregar"}
          </span>
        </div>

        {campos.map((c) => (
          <label key={c.nome}>
            {c.nome}
            {c.tipo === "title" ? " *" : ""}
            {campo(c)}
          </label>
        ))}

        {cliente && (
          <Ficheiros
            key={`pass-${refreshDocsKey}`}
            recurso="clientes"
            id={cliente.id}
            prop="Passaporte"
            titulo="Passaporte (Digitalização)"
          />
        )}
        {cliente && <Ficheiros recurso="clientes" id={cliente.id} prop="Documentos" titulo="Outros Documentos" />}

        {cliente && (
          <div>
            <span className="pequeno">Histórico de pedidos</span>
            {pedidos === null && (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "8px" }} aria-busy="true" aria-label="A carregar histórico de pedidos">
                {[1, 2, 3].map((n) => (
                  <div key={n} style={{ borderTop: "1px solid var(--bd,#e3e6eb)", padding: "8px 0", display: "flex", justifyContent: "space-between", gap: "12px" }}>
                    <div className="skeleton" style={{ height: "13px", width: "55%", borderRadius: "5px" }} />
                    <div className="skeleton" style={{ height: "13px", width: "22%", borderRadius: "5px" }} />
                  </div>
                ))}
              </div>
            )}
            {pedidos?.length === 0 && <div className="pequeno">Sem pedidos.</div>}
            {pedidos?.map((p: any) => (
              <div key={p.id} style={{ borderTop: "1px solid var(--bd,#e3e6eb)", padding: "6px 0", fontSize: 13 }}>
                <div>
                  <strong>{p.Ref}</strong> · {p["Titulo do Pedido"]}
                </div>
                <div className="pequeno">
                  {[p.Rota, p["Data de Ida"] ? "Ida " + dia(p["Data de Ida"]) : null].filter(Boolean).join(" · ") || "—"}
                </div>
                <div className="pequeno">
                  {p["Status do Pedido"] ?? "—"} · {p["Status de Pagamento"] ?? "—"} · {kz(p["Valor Pago (AOA)"])} /{" "}
                  {kz(p["Preço de Venda (AOA)"])}
                </div>
              </div>
            ))}
          </div>
        )}

        {erro && <div className="erro">{erro}</div>}
        <div className="acoes" style={{ flexWrap: "wrap", gap: "8px" }}>
          {cliente && perfil === "supervisor" && (
            <button type="button" className="sec" onClick={arquivar} disabled={aGuardar} style={{ marginRight: "auto" }}>
              Arquivar
            </button>
          )}
          <button type="button" className="sec" onClick={tentarFechar}>
            Cancelar
          </button>
          {!cliente && empresaVinculada && (
            <button
              type="button"
              className="sec"
              onClick={() => guardar(true)}
              disabled={aGuardar || !campos.length}
              style={{ color: "var(--primary)", borderColor: "var(--bd-focus)" }}
            >
              {aGuardar ? "A guardar..." : "+ Guardar e Adicionar Outro"}
            </button>
          )}
          <button type="button" onClick={() => guardar(false)} disabled={aGuardar || !campos.length}>
            {aGuardar ? "A guardar..." : cliente ? "Guardar" : "Criar cliente"}
          </button>
        </div>
      </div>
    </div>
  );
}

"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState } from "react";
import {
  ANATOMIA_APIS_GALILEO,
  MODULOS_WIKI_GDS,
  type CategoriaModuloGds,
} from "@/lib/wiki-gds";
import {
  DOMINIOS_PLAYBOOK_META,
  type DominioPlaybook,
  type PassoPlaybook,
  type PlaybookOperacional,
} from "@/lib/wiki-playbooks";

type ModoVistaGds = "galileo" | "sabre" | "ambos";
type SubVistaBilhetica = "playbooks" | "cheatsheet";

export function OmniboxWikiGlobal({
  termo,
  onMudarTermo,
  playbooks,
  vistos,
  contas,
  contactos,
  textos,
  onAbrirPlaybook,
  onIrParaCheatSheet,
  onIrParaAba,
  onAbrirVisto,
  onCopiar,
}: {
  termo: string;
  onMudarTermo: (v: string) => void;
  playbooks: PlaybookOperacional[];
  vistos: any[];
  contas: any[];
  contactos: any[];
  textos: any[];
  onAbrirPlaybook: (id: string) => void;
  onIrParaCheatSheet: () => void;
  onIrParaAba: (aba: any) => void;
  onAbrirVisto: (v: any) => void;
  onCopiar: (texto: string, titulo: string) => void;
}) {
  const q = termo.trim().toLowerCase();

  const resultados = useMemo(() => {
    if (q.length < 2) return null;

    const pbsMatch = (playbooks || [])
      .filter(
        (pb) =>
          pb.titulo.toLowerCase().includes(q) ||
          (pb.perguntaGatilho && pb.perguntaGatilho.toLowerCase().includes(q)) ||
          pb.resumo.toLowerCase().includes(q) ||
          pb.tags.some((t) => t.toLowerCase().includes(q)) ||
          pb.passos.some(
            (ps) =>
              ps.titulo.toLowerCase().includes(q) ||
              ps.instrucao.toLowerCase().includes(q) ||
              (ps.galileo && ps.galileo.toLowerCase().includes(q)) ||
              (ps.sabre && ps.sabre.toLowerCase().includes(q))
          )
      )
      .slice(0, 4);

    const cmdsGds = MODULOS_WIKI_GDS.flatMap((m) =>
      m.comandos
        .filter(
          (c) =>
            c.rotulo.toLowerCase().includes(q) ||
            c.galileo.toLowerCase().includes(q) ||
            (c.sabre && c.sabre.toLowerCase().includes(q)) ||
            c.regraCurta.toLowerCase().includes(q) ||
            c.tags.some((t) => t.toLowerCase().includes(q))
        )
        .map((c) => ({ ...c, moduloTitulo: m.titulo }))
    ).slice(0, 4);

    const vistosMatch = (vistos || [])
      .filter(
        (v) =>
          String(v?.pais || "").toLowerCase().includes(q) ||
          String(v?.canalBadge || "").toLowerCase().includes(q) ||
          String(v?.tipo || "").toLowerCase().includes(q)
      )
      .slice(0, 3);

    const contasMatch = (contas || [])
      .filter(
        (b) =>
          String(b?.banco || "").toLowerCase().includes(q) ||
          String(b?.iban || "").toLowerCase().includes(q) ||
          String(b?.moeda || "").toLowerCase().includes(q)
      )
      .slice(0, 3);

    const contactosMatch = (contactos || [])
      .filter(
        (g) =>
          String(g?.companhia || "").toLowerCase().includes(q) ||
          (g?.contactos || []).some(
            (c: any) =>
              String(c?.nome || "").toLowerCase().includes(q) ||
              String(c?.email || "").toLowerCase().includes(q)
          )
      )
      .slice(0, 3);

    const textosMatch = (textos || [])
      .filter(
        (t) =>
          String(t?.titulo || "").toLowerCase().includes(q) ||
          String(t?.descricao || "").toLowerCase().includes(q)
      )
      .slice(0, 2);

    const total =
      pbsMatch.length +
      cmdsGds.length +
      vistosMatch.length +
      contasMatch.length +
      contactosMatch.length +
      textosMatch.length;

    return { total, pbsMatch, cmdsGds, vistosMatch, contactosMatch, contasMatch, textosMatch };
  }, [q, playbooks, vistos, contas, contactos, textos]);

  return (
    <div style={{ marginBottom: "14px", display: "flex", flexDirection: "column", gap: "8px" }}>
      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          background: "var(--card)",
          border: "1px solid var(--bd)",
          borderRadius: "9px",
          padding: "0 12px",
          height: "34px",
        }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--mut)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginRight: "8px" }}>
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <input
          type="text"
          value={termo}
          onChange={(e) => onMudarTermo(e.target.value)}
          placeholder="Pesquisar na Wiki: playbooks, comandos GDS (INF, TCP, SFPD), vistos, IBAN, contactos..."
          style={{
            flex: 1,
            border: "none",
            outline: "none",
            background: "transparent",
            color: "var(--txt-heading)",
            fontSize: "12.5px",
          }}
        />
        {termo && (
          <button
            type="button"
            onClick={() => onMudarTermo("")}
            style={{
              border: "none",
              background: "var(--input-bg)",
              color: "var(--mut)",
              borderRadius: "6px",
              padding: "2px 8px",
              fontSize: "11px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Limpar ✕
          </button>
        )}
      </div>

      {resultados && (
        <div
          style={{
            background: "var(--card)",
            border: "1px solid var(--bd)",
            borderRadius: "10px",
            padding: "10px 12px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--primary)" }}>
              Resultados ({resultados.total})
            </span>
            {resultados.total === 0 && (
              <span style={{ fontSize: "12px", color: "var(--mut)" }}>Nada encontrado para &ldquo;{termo}&rdquo;.</span>
            )}
          </div>

          {resultados.pbsMatch.map((pb) => (
            <div
              key={pb.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "8px",
                flexWrap: "wrap",
                padding: "7px 10px",
                borderRadius: "8px",
                background: "var(--input-bg)",
              }}
            >
              <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--txt-heading)" }}>
                [Playbook] {pb.titulo}
              </span>
              <button
                type="button"
                className="sec"
                onClick={() => {
                  onAbrirPlaybook(pb.id);
                  onMudarTermo("");
                }}
                style={{ height: "24px", padding: "0 9px", fontSize: "11px" }}
              >
                Abrir →
              </button>
            </div>
          ))}

          {resultados.cmdsGds.map((cmd) => (
            <div
              key={cmd.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "8px",
                flexWrap: "wrap",
                padding: "7px 10px",
                borderRadius: "8px",
                background: "var(--input-bg)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--txt-heading)" }}>{cmd.rotulo}:</span>
                <code style={{ fontVariantNumeric: "tabular-nums", fontFamily: '"Source Code Pro", monospace', fontSize: "11.5px", color: "var(--primary)" }}>
                  {cmd.galileo}
                </code>
              </div>
              <div style={{ display: "flex", gap: "6px" }}>
                <button
                  type="button"
                  className="sec"
                  onClick={() => onCopiar(cmd.galileo, cmd.rotulo)}
                  style={{ height: "24px", padding: "0 8px", fontSize: "11px" }}
                >
                  Copiar
                </button>
                <button
                  type="button"
                  className="sec"
                  onClick={() => {
                    onIrParaCheatSheet();
                    onMudarTermo("");
                  }}
                  style={{ height: "24px", padding: "0 8px", fontSize: "11px" }}
                >
                  Cheat Sheet →
                </button>
              </div>
            </div>
          ))}

          {resultados.vistosMatch.map((v: any, idx: number) => (
            <div
              key={`v-${idx}`}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "7px 10px",
                borderRadius: "8px",
                background: "var(--input-bg)",
              }}
            >
              <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--txt-heading)" }}>
                [Visto] {v.pais} · <span style={{ color: "var(--mut)", fontWeight: 500 }}>{v.precoCurto}</span>
              </span>
              <button
                type="button"
                className="sec"
                onClick={() => {
                  onIrParaAba("vistos");
                  onAbrirVisto(v);
                  onMudarTermo("");
                }}
                style={{ height: "24px", padding: "0 9px", fontSize: "11px" }}
              >
                Abrir →
              </button>
            </div>
          ))}

          {resultados.contasMatch.map((b: any, idx: number) => (
            <div
              key={`b-${idx}`}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "7px 10px",
                borderRadius: "8px",
                background: "var(--input-bg)",
                gap: "8px",
                flexWrap: "wrap",
              }}
            >
              <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--txt-heading)" }}>
                [{b.banco}] <code style={{ fontVariantNumeric: "tabular-nums", fontFamily: '"Source Code Pro", monospace', color: "var(--primary)" }}>{b.iban}</code>
              </span>
              <button
                type="button"
                className="sec"
                onClick={() => onCopiar(b.iban, `IBAN ${b.banco}`)}
                style={{ height: "24px", padding: "0 9px", fontSize: "11px" }}
              >
                Copiar IBAN
              </button>
            </div>
          ))}

          {(resultados.contactosMatch.length > 0 || resultados.textosMatch.length > 0) && (
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              {resultados.contactosMatch.map((g: any, idx: number) => (
                <button
                  key={`c-${idx}`}
                  type="button"
                  className="sec"
                  onClick={() => {
                    onIrParaAba("contactos");
                    onMudarTermo("");
                  }}
                  style={{ height: "24px", padding: "0 9px", fontSize: "11px" }}
                >
                  {g.companhia} →
                </button>
              ))}
              {resultados.textosMatch.map((t: any, idx: number) => (
                <button
                  key={`t-${idx}`}
                  type="button"
                  className="sec"
                  onClick={() => onCopiar(t.conteudo, t.titulo)}
                  style={{ height: "24px", padding: "0 9px", fontSize: "11px" }}
                >
                  Script: {t.titulo}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function TerminalGdsWiki({
  playbooks,
  isSupervisor,
  subVistaExterna,
  onMudarSubVistaExterna,
  playbookFocadoId,
  buscaExterna = "",
  onSalvarPlaybook,
  onRemoverPlaybook,
  onCopiar,
}: {
  playbooks: PlaybookOperacional[];
  isSupervisor: boolean;
  subVistaExterna?: SubVistaBilhetica;
  onMudarSubVistaExterna?: (v: SubVistaBilhetica) => void;
  playbookFocadoId?: string | null;
  buscaExterna?: string;
  onSalvarPlaybook: (pb: PlaybookOperacional) => Promise<boolean>;
  onRemoverPlaybook: (id: string, isOficial?: boolean) => Promise<void>;
  onCopiar: (texto: string, titulo: string) => void;
}) {
  const [subVistaLocal, setSubVistaLocal] = useState<SubVistaBilhetica>("playbooks");
  const subVista = subVistaExterna ?? subVistaLocal;
  const setSubVista = (v: SubVistaBilhetica) => {
    setSubVistaLocal(v);
    onMudarSubVistaExterna?.(v);
  };

  const [modoGds, setModoGds] = useState<ModoVistaGds>("galileo");
  const [copiadoKey, setCopiadoKey] = useState<string | null>(null);

  // Cheat Sheet: recolhido por defeito para leitura rápida
  const [filtroModulo, setFiltroModulo] = useState<"todos" | CategoriaModuloGds>("todos");
  const [mostrarAnatomia, setMostrarAnatomia] = useState(false);
  const [abertosCheat, setAbertosCheat] = useState<Record<string, boolean>>({});

  // Playbooks: todos recolhidos por defeito, exceto quando focado via pesquisa
  const [filtroDominio, setFiltroDominio] = useState<"todos" | DominioPlaybook>("todos");
  const [abertosPb, setAbertosPb] = useState<Record<string, boolean>>({});
  const [favoritosPb, setFavoritosPb] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = localStorage.getItem("wiki_playbooks_favoritos");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  function alternarFavorito(id: string) {
    setFavoritosPb((prev) => {
      const prox = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      try {
        localStorage.setItem("wiki_playbooks_favoritos", JSON.stringify(prox));
      } catch {}
      return prox;
    });
  }

  useEffect(() => {
    if (playbookFocadoId) {
      setAbertosPb((prev) => ({ ...prev, [playbookFocadoId]: true }));
    }
  }, [playbookFocadoId]);

  // Modal Supervisor
  const [modalAberto, setModalAberto] = useState(false);
  const [aGravar, setAGravar] = useState(false);
  const [formId, setFormId] = useState("");
  const [formDominio, setFormDominio] = useState<DominioPlaybook>("pos_venda_pnr");
  const [formTitulo, setFormTitulo] = useState("");
  const [formPergunta, setFormPergunta] = useState("");
  const [formResumo, setFormResumo] = useState("");
  const [formAlerta, setFormAlerta] = useState("");
  const [formVerificacao, setFormVerificacao] = useState("");
  const [formTags, setFormTags] = useState("");
  const [formPassos, setFormPassos] = useState<PassoPlaybook[]>([
    { titulo: "", instrucao: "", galileo: "", sabre: "" },
  ]);

  function dispararCopia(texto: string, rotulo: string, key: string) {
    onCopiar(texto, rotulo);
    setCopiadoKey(key);
    setTimeout(() => setCopiadoKey((prev) => (prev === key ? null : prev)), 1500);
  }

  function abrirModalNovo() {
    setFormId(`pb-custom-${Date.now()}`);
    setFormDominio("pos_venda_pnr");
    setFormTitulo("");
    setFormPergunta("");
    setFormResumo("");
    setFormAlerta("");
    setFormVerificacao("");
    setFormTags("");
    setFormPassos([{ titulo: "", instrucao: "", galileo: "", sabre: "" }]);
    setModalAberto(true);
  }

  function abrirModalEditar(pb: PlaybookOperacional) {
    setFormId(pb.id);
    setFormDominio(pb.dominio);
    setFormTitulo(pb.titulo);
    setFormPergunta(pb.perguntaGatilho || "");
    setFormResumo(pb.resumo || "");
    setFormAlerta(pb.alertaCritico || "");
    setFormVerificacao(pb.verificacaoFinal || "");
    setFormTags((pb.tags || []).join(", "));
    setFormPassos(
      pb.passos.length > 0
        ? pb.passos.map((ps) => ({
            titulo: ps.titulo,
            instrucao: ps.instrucao,
            galileo: ps.galileo || "",
            sabre: ps.sabre || "",
          }))
        : [{ titulo: "", instrucao: "", galileo: "", sabre: "" }]
    );
    setModalAberto(true);
  }

  async function submeterModal(e: React.FormEvent) {
    e.preventDefault();
    if (!formTitulo.trim()) return;
    setAGravar(true);
    const ok = await onSalvarPlaybook({
      id: formId || `pb-custom-${Date.now()}`,
      dominio: formDominio,
      titulo: formTitulo.trim(),
      perguntaGatilho: formPergunta.trim() || undefined,
      resumo: formResumo.trim(),
      alertaCritico: formAlerta.trim() || undefined,
      verificacaoFinal: formVerificacao.trim() || undefined,
      tags: formTags
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
      passos: formPassos
        .map((p) => ({
          titulo: p.titulo.trim(),
          instrucao: p.instrucao.trim(),
          galileo: p.galileo?.trim() || undefined,
          sabre: p.sabre?.trim() || undefined,
        }))
        .filter((p) => p.titulo || p.instrucao || p.galileo || p.sabre),
    });
    setAGravar(false);
    if (ok) {
      setAbertosPb((prev) => ({ ...prev, [formId]: true }));
      setModalAberto(false);
    }
  }

  const playbooksFiltrados = useMemo(() => {
    const q = buscaExterna.trim().toLowerCase();
    const filtrados = playbooks.filter((pb) => {
      if (filtroDominio !== "todos" && pb.dominio !== filtroDominio) return false;
      if (!q) return true;
      return (
        pb.titulo.toLowerCase().includes(q) ||
        (pb.perguntaGatilho && pb.perguntaGatilho.toLowerCase().includes(q)) ||
        pb.resumo.toLowerCase().includes(q) ||
        pb.tags.some((t) => t.toLowerCase().includes(q)) ||
        pb.passos.some(
          (ps) =>
            ps.titulo.toLowerCase().includes(q) ||
            ps.instrucao.toLowerCase().includes(q) ||
            (ps.galileo && ps.galileo.toLowerCase().includes(q)) ||
            (ps.sabre && ps.sabre.toLowerCase().includes(q))
        )
      );
    });
    return filtrados.sort((a, b) => {
      const fa = favoritosPb.includes(a.id) ? 1 : 0;
      const fb = favoritosPb.includes(b.id) ? 1 : 0;
      return fb - fa;
    });
  }, [playbooks, filtroDominio, buscaExterna, favoritosPb]);

  const modulosFiltrados = useMemo(() => {
    const q = buscaExterna.trim().toLowerCase();
    return MODULOS_WIKI_GDS.filter((m) => filtroModulo === "todos" || m.id === filtroModulo)
      .map((m) => {
        if (!q) return m;
        const comandos = m.comandos.filter(
          (c) =>
            c.rotulo.toLowerCase().includes(q) ||
            c.galileo.toLowerCase().includes(q) ||
            (c.sabre && c.sabre.toLowerCase().includes(q)) ||
            c.regraCurta.toLowerCase().includes(q) ||
            c.tags.some((t) => t.toLowerCase().includes(q))
        );
        return { ...m, comandos };
      })
      .filter((m) => m.comandos.length > 0);
  }, [filtroModulo, buscaExterna]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      {/* Barra Única de Controlo */}
      <div
        style={{
          background: "var(--card)",
          border: "1px solid var(--bd)",
          borderRadius: "14px",
          padding: "10px 12px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
          <div style={{ display: "inline-flex", padding: "2px", borderRadius: "8px", background: "var(--input-bg)", border: "1px solid var(--bd)" }}>
            <button
              type="button"
              onClick={() => setSubVista("playbooks")}
              style={{
                height: "28px",
                padding: "0 11px",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                border: "none",
                background: subVista === "playbooks" ? "var(--card)" : "transparent",
                color: subVista === "playbooks" ? "var(--txt-heading)" : "var(--mut)",
                boxShadow: subVista === "playbooks" ? "0 1px 2px rgba(0,0,0,0.25)" : "none",
              }}
            >
              Playbooks ({playbooks.length})
            </button>
            <button
              type="button"
              onClick={() => setSubVista("cheatsheet")}
              style={{
                height: "28px",
                padding: "0 11px",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                border: "none",
                background: subVista === "cheatsheet" ? "var(--card)" : "transparent",
                color: subVista === "cheatsheet" ? "var(--txt-heading)" : "var(--mut)",
                boxShadow: subVista === "cheatsheet" ? "0 1px 2px rgba(0,0,0,0.25)" : "none",
              }}
            >
              Comandos PNR
            </button>
          </div>

          {subVista === "playbooks" ? (
            <select
              className="text-input"
              value={filtroDominio}
              onChange={(e) => setFiltroDominio(e.target.value as "todos" | DominioPlaybook)}
              style={{ borderRadius: "9px", height: "34px", padding: "0 26px 0 10px", lineHeight: "34px", fontSize: "12px", width: "auto" }}
            >
              <option value="todos">Todos os temas</option>
              {DOMINIOS_PLAYBOOK_META.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          ) : (
            <>
              <select
                className="text-input"
                value={filtroModulo}
                onChange={(e) => {
                  const val = e.target.value as "todos" | CategoriaModuloGds;
                  setFiltroModulo(val);
                  if (val === "apis") setMostrarAnatomia(true);
                }}
                style={{ borderRadius: "9px", height: "34px", padding: "0 26px 0 10px", lineHeight: "34px", fontSize: "12px", width: "auto" }}
              >
                <option value="todos">Todas as etapas</option>
                {MODULOS_WIKI_GDS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.ordem}. {m.titulo.split("(")[0].trim()}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="sec"
                onClick={() => setMostrarAnatomia((v) => !v)}
                style={{ height: "30px", padding: "0 9px", fontSize: "11px" }}
              >
                {mostrarAnatomia ? "Ocultar APIS/SFPD" : "APIS/SFPD"}
              </button>
            </>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
          <select
            className="text-input"
            value={modoGds}
            onChange={(e) => setModoGds(e.target.value as ModoVistaGds)}
            style={{ borderRadius: "9px", height: "34px", padding: "0 26px 0 10px", lineHeight: "34px", fontSize: "12px", width: "auto" }}
          >
            <option value="galileo">Galileo (1G)</option>
            <option value="sabre">Sabre (1S)</option>
            <option value="ambos">Galileo + Sabre</option>
          </select>

          {isSupervisor && (
            <button
              type="button"
              onClick={abrirModalNovo}
              style={{
                height: "34px",
                padding: "0 12px",
                borderRadius: "7px",
                border: "1px solid var(--pri)",
                background: "var(--pri)",
                color: "#ffffff",
                fontSize: "11.5px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              + Novo
            </button>
          )}
        </div>
      </div>

      {/* MODO 1: PLAYBOOKS (COMPACTOS POR DEFEITO) */}
      {subVista === "playbooks" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {playbooksFiltrados.map((pb) => {
            const metaDom = DOMINIOS_PLAYBOOK_META.find((d) => d.id === pb.dominio);
            const estaAberto =
              Boolean(buscaExterna.trim()) ||
              playbookFocadoId === pb.id ||
              Boolean(abertosPb[pb.id]);

            return (
              <div
                key={pb.id}
                style={{
                  background: "var(--card)",
                  border: playbookFocadoId === pb.id ? "1px solid var(--pri)" : "1px solid var(--bd)",
                  borderRadius: "11px",
                  overflow: "hidden",
                }}
              >
                <div
                  onClick={() => setAbertosPb((prev) => ({ ...prev, [pb.id]: !estaAberto }))}
                  style={{
                    padding: "11px 14px",
                    borderBottom: estaAberto ? "1px solid var(--bd)" : "none",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "7px", flexWrap: "wrap", marginBottom: "2px" }}>
                      <span style={{ fontSize: "10.5px", fontWeight: 800, color: metaDom?.cor || "var(--primary)" }}>
                        {metaDom?.label || pb.dominio}
                      </span>
                      <span style={{ fontSize: "10.5px", color: "var(--mut)" }}>· {pb.passos.length} passos</span>
                      {pb.editadoSupervisor && (
                        <span style={{ fontSize: "10px", fontWeight: 700, color: "var(--primary)" }}>· Editado</span>
                      )}
                    </div>
                    <div style={{ fontSize: "13.5px", fontWeight: 800, color: "var(--txt-heading)" }}>{pb.titulo}</div>
                    <div
                      style={{
                        fontSize: "11.5px",
                        color: "var(--mut)",
                        whiteSpace: estaAberto ? "normal" : "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {pb.resumo}
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="sec"
                      title={favoritosPb.includes(pb.id) ? "Remover dos favoritos" : "Fixar no topo"}
                      onClick={() => alternarFavorito(pb.id)}
                      style={{
                        height: "26px",
                        width: "26px",
                        padding: 0,
                        fontSize: "13px",
                        color: favoritosPb.includes(pb.id) ? "#f59e0b" : "var(--mut)",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {favoritosPb.includes(pb.id) ? "★" : "☆"}
                    </button>
                    <button
                      type="button"
                      className="sec"
                      onClick={() => setAbertosPb((prev) => ({ ...prev, [pb.id]: !estaAberto }))}
                      style={{ height: "26px", padding: "0 10px", fontSize: "11px", fontWeight: 700 }}
                    >
                      {estaAberto ? "Fechar ▴" : "Abrir ▾"}
                    </button>
                  </div>
                </div>

                {estaAberto && (
                  <div style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: "10px" }}>
                    {pb.alertaCritico && (
                      <div
                        style={{
                          padding: "9px 12px",
                          borderRadius: "8px",
                          background: "rgba(245, 158, 11, 0.1)",
                          border: "1px solid rgba(245, 158, 11, 0.3)",
                          fontSize: "12px",
                          lineHeight: 1.45,
                          color: "var(--txt)",
                        }}
                      >
                        <strong style={{ color: "var(--status-parcial-txt, #f59e0b)" }}>Atenção: </strong>
                        {pb.alertaCritico}
                      </div>
                    )}

                    {pb.passos.map((passo, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: "10px 12px",
                          borderRadius: "9px",
                          background: "var(--input-bg)",
                          border: "1px solid var(--bd)",
                          display: "flex",
                          flexDirection: "column",
                          gap: "5px",
                        }}
                      >
                        <div style={{ fontSize: "12.5px", fontWeight: 800, color: "var(--txt-heading)" }}>
                          {idx + 1}. {passo.titulo}
                        </div>
                        {passo.instrucao && (
                          <div style={{ fontSize: "12px", color: "var(--txt)", lineHeight: 1.45 }}>{passo.instrucao}</div>
                        )}
                        {(modoGds === "galileo" || modoGds === "ambos") && passo.galileo && (
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap", padding: "5px 9px", borderRadius: "6px", background: "var(--card)", border: "1px solid var(--bd)" }}>
                            <code style={{ fontVariantNumeric: "tabular-nums", fontFamily: '"Source Code Pro", monospace', fontSize: "11.5px", fontWeight: 700, color: "var(--txt-heading)", wordBreak: "break-all" }}>
                              1G · {passo.galileo}
                            </code>
                            <button
                              type="button"
                              className="sec"
                              onClick={() => dispararCopia(passo.galileo!, `${pb.titulo} (1G)`, `${pb.id}-${idx}-1g`)}
                              style={{ height: "23px", padding: "0 8px", fontSize: "10.5px" }}
                            >
                              {copiadoKey === `${pb.id}-${idx}-1g` ? "✓ Copiado" : "Copiar"}
                            </button>
                          </div>
                        )}
                        {(modoGds === "sabre" || modoGds === "ambos") && passo.sabre && (
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap", padding: "5px 9px", borderRadius: "6px", background: "var(--card)", border: "1px solid var(--bd)" }}>
                            <code style={{ fontVariantNumeric: "tabular-nums", fontFamily: '"Source Code Pro", monospace', fontSize: "11.5px", fontWeight: 700, color: "var(--txt-heading)", wordBreak: "break-all" }}>
                              1S · {passo.sabre}
                            </code>
                            <button
                              type="button"
                              className="sec"
                              onClick={() => dispararCopia(passo.sabre!, `${pb.titulo} (1S)`, `${pb.id}-${idx}-1s`)}
                              style={{ height: "23px", padding: "0 8px", fontSize: "10.5px" }}
                            >
                              {copiadoKey === `${pb.id}-${idx}-1s` ? "✓ Copiado" : "Copiar"}
                            </button>
                          </div>
                        )}
                      </div>
                    ))}

                    {(pb.verificacaoFinal || isSupervisor) && (
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap", paddingTop: "4px", borderTop: "1px solid var(--bd)" }}>
                        <div style={{ fontSize: "11.5px", color: "var(--status-pago-txt, #10b981)", fontWeight: 600 }}>
                          {pb.verificacaoFinal ? `✓ ${pb.verificacaoFinal}` : ""}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                          {(() => {
                            const cmds = pb.passos
                              .map((ps) => (modoGds === "galileo" ? ps.galileo : ps.sabre))
                              .filter(Boolean) as string[];
                            if (cmds.length === 0) return null;
                            return (
                              <button
                                type="button"
                                className="sec"
                                onClick={() => onCopiar(cmds.join("\n"), `Todos os comandos (${modoGds === "galileo" ? "1G" : "1S"})`)}
                                style={{ height: "25px", padding: "0 9px", fontSize: "11px", fontWeight: 700, color: "var(--primary)" }}
                              >
                                Copiar todos ({cmds.length})
                              </button>
                            );
                          })()}
                        {isSupervisor && (
                          <>
                            <button
                              type="button"
                              className="sec"
                              onClick={() => abrirModalEditar(pb)}
                              style={{ height: "25px", padding: "0 9px", fontSize: "11px" }}
                            >
                              Editar Playbook
                            </button>
                            {(!pb.oficial || pb.editadoSupervisor) && (
                              <button
                                type="button"
                                className="sec"
                                onClick={() => onRemoverPlaybook(pb.id, pb.oficial)}
                                style={{ height: "25px", padding: "0 9px", fontSize: "11px", color: "#f87171" }}
                              >
                                {pb.oficial ? "Repor Padrão" : "Apagar"}
                              </button>
                            )}
                          </>
                        )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* MODO 2: COMANDOS PNR (CHEAT SHEET) */}
      {subVista === "cheatsheet" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {mostrarAnatomia && modoGds !== "sabre" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "10px" }}>
              {[ANATOMIA_APIS_GALILEO.internacional, ANATOMIA_APIS_GALILEO.sfpdDomestico].map((bloco, bIdx) => (
                <div
                  key={bIdx}
                  style={{
                    background: "var(--card)",
                    border: "1px solid var(--bd)",
                    borderRadius: "11px",
                    padding: "11px 13px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "7px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                    <span style={{ fontSize: "11.5px", fontWeight: 800, color: "var(--primary)" }}>{bloco.titulo}</span>
                    <button
                      type="button"
                      className="sec"
                      onClick={() => dispararCopia(bloco.exemplo, bloco.titulo, `anat-${bIdx}`)}
                      style={{ height: "23px", padding: "0 8px", fontSize: "10.5px" }}
                    >
                      {copiadoKey === `anat-${bIdx}` ? "✓ Copiado" : "Copiar"}
                    </button>
                  </div>
                  <code style={{ fontVariantNumeric: "tabular-nums", fontFamily: '"Source Code Pro", monospace', fontSize: "11px", padding: "6px 8px", borderRadius: "6px", background: "var(--input-bg)", color: "var(--txt-heading)", wordBreak: "break-all" }}>
                    {bloco.exemplo}
                  </code>
                  <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                    {bloco.campos.map((c) => (
                      <div key={c.pos} style={{ fontSize: "11px", color: "var(--txt)" }}>
                        <strong style={{ fontVariantNumeric: "tabular-nums", fontFamily: '"Source Code Pro", monospace', color: "var(--primary)" }}>{c.token}</strong>{" "}
                        <span style={{ color: "var(--mut)" }}>· {c.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {modulosFiltrados.map((modulo) => {
            const estaAberto = Boolean(buscaExterna.trim()) || Boolean(abertosCheat[modulo.id]);
            return (
              <div
                key={modulo.id}
                style={{
                  background: "var(--card)",
                  border: "1px solid var(--bd)",
                  borderRadius: "11px",
                  overflow: "hidden",
                }}
              >
                <button
                  type="button"
                  onClick={() => setAbertosCheat((prev) => ({ ...prev, [modulo.id]: !estaAberto }))}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    background: "transparent",
                    border: "none",
                    borderBottom: estaAberto ? "1px solid var(--bd)" : "none",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "10px",
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <div>
                    <span style={{ fontSize: "13px", fontWeight: 800, color: "var(--txt-heading)" }}>
                      {modulo.ordem}. {modulo.titulo}
                    </span>
                    <span style={{ fontSize: "11.5px", color: "var(--mut)", marginLeft: "8px" }}>
                      ({modulo.comandos.length})
                    </span>
                  </div>
                  <span style={{ fontSize: "11.5px", fontWeight: 700, color: "var(--mut)" }}>
                    {estaAberto ? "Fechar ▴" : "Abrir ▾"}
                  </span>
                </button>

                {estaAberto && (
                  <div style={{ padding: "10px 14px", display: "flex", flexDirection: "column", gap: "8px" }}>
                    {modulo.comandos.map((cmd) => (
                      <div
                        key={cmd.id}
                        style={{
                          padding: "9px 11px",
                          borderRadius: "8px",
                          background: "var(--input-bg)",
                          border: "1px solid var(--bd)",
                          display: "flex",
                          flexDirection: "column",
                          gap: "5px",
                        }}
                      >
                        <div style={{ fontSize: "12px", fontWeight: 800, color: "var(--txt-heading)" }}>{cmd.rotulo}</div>
                        {(modoGds === "galileo" || modoGds === "ambos") && (
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap", padding: "5px 9px", borderRadius: "6px", background: "var(--card)", border: "1px solid var(--bd)" }}>
                            <code style={{ fontVariantNumeric: "tabular-nums", fontFamily: '"Source Code Pro", monospace', fontSize: "11.5px", fontWeight: 700, color: "var(--txt-heading)", wordBreak: "break-all" }}>
                              1G · {cmd.galileo}
                            </code>
                            <button
                              type="button"
                              className="sec"
                              onClick={() => dispararCopia(cmd.galileo, `${cmd.rotulo} (1G)`, `${cmd.id}-1g`)}
                              style={{ height: "23px", padding: "0 8px", fontSize: "10.5px" }}
                            >
                              {copiadoKey === `${cmd.id}-1g` ? "✓ Copiado" : "Copiar"}
                            </button>
                          </div>
                        )}
                        {(modoGds === "sabre" || modoGds === "ambos") && cmd.sabre && (
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap", padding: "5px 9px", borderRadius: "6px", background: "var(--card)", border: "1px solid var(--bd)" }}>
                            <code style={{ fontVariantNumeric: "tabular-nums", fontFamily: '"Source Code Pro", monospace', fontSize: "11.5px", fontWeight: 700, color: "var(--txt-heading)", wordBreak: "break-all" }}>
                              1S · {cmd.sabre}
                            </code>
                            <button
                              type="button"
                              className="sec"
                              onClick={() => dispararCopia(cmd.sabre!, `${cmd.rotulo} (1S)`, `${cmd.id}-1s`)}
                              style={{ height: "23px", padding: "0 8px", fontSize: "10.5px" }}
                            >
                              {copiadoKey === `${cmd.id}-1s` ? "✓ Copiado" : "Copiar"}
                            </button>
                          </div>
                        )}
                        <div style={{ fontSize: "11.5px", color: "var(--mut)" }}>{cmd.regraCurta}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL SUPERVISOR */}
      {modalAberto && (
        <div
          onClick={() => setModalAberto(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0,0,0,0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={submeterModal}
            style={{
              width: "100%",
              maxWidth: "740px",
              maxHeight: "90vh",
              overflowY: "auto",
              background: "var(--card)",
              border: "1px solid var(--bd)",
              borderRadius: "14px",
              padding: "18px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: "var(--txt-heading)" }}>
                Playbook / Procedimento
              </h3>
              <button type="button" className="sec" onClick={() => setModalAberto(false)} style={{ height: "26px", padding: "0 9px" }}>
                Fechar ✕
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "8px" }}>
              <select
                className="text-input"
                value={formDominio}
                onChange={(e) => setFormDominio(e.target.value as DominioPlaybook)}
                style={{ borderRadius: "9px", height: "34px" }}
              >
                {DOMINIOS_PLAYBOOK_META.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
              <input
                className="text-input"
                required
                value={formTitulo}
                onChange={(e) => setFormTitulo(e.target.value)}
                placeholder="Título do procedimento *"
                style={{ borderRadius: "9px", height: "34px" }}
              />
            </div>

            <input
              className="text-input"
              value={formResumo}
              onChange={(e) => setFormResumo(e.target.value)}
              placeholder="Resumo curto"
              style={{ borderRadius: "9px", height: "34px" }}
            />

            <input
              className="text-input"
              value={formAlerta}
              onChange={(e) => setFormAlerta(e.target.value)}
              placeholder="Alerta / prevenção de ADM (opcional)"
              style={{ borderRadius: "9px", height: "34px" }}
            />

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "12px", fontWeight: 800, color: "var(--txt-heading)" }}>Passos</span>
                <button
                  type="button"
                  className="sec"
                  onClick={() => setFormPassos((prev) => [...prev, { titulo: "", instrucao: "", galileo: "", sabre: "" }])}
                  style={{ height: "25px", padding: "0 9px", fontSize: "11px" }}
                >
                  + Passo
                </button>
              </div>
              {formPassos.map((ps, idx) => (
                <div key={idx} style={{ padding: "9px", borderRadius: "8px", background: "var(--input-bg)", border: "1px solid var(--bd)", display: "flex", flexDirection: "column", gap: "6px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--primary)" }}>Passo {idx + 1}</span>
                    {formPassos.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setFormPassos((prev) => prev.filter((_, i) => i !== idx))}
                        style={{ border: "none", background: "transparent", color: "#f87171", fontSize: "11px", cursor: "pointer" }}
                      >
                        Remover
                      </button>
                    )}
                  </div>
                  <input
                    className="text-input"
                    value={ps.titulo}
                    onChange={(e) => setFormPassos((prev) => prev.map((item, i) => (i === idx ? { ...item, titulo: e.target.value } : item)))}
                    placeholder="Título do passo"
                    style={{ height: "30px", fontSize: "12px" }}
                  />
                  <input
                    className="text-input"
                    value={ps.instrucao}
                    onChange={(e) => setFormPassos((prev) => prev.map((item, i) => (i === idx ? { ...item, instrucao: e.target.value } : item)))}
                    placeholder="Instrução"
                    style={{ height: "30px", fontSize: "12px" }}
                  />
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
                    <input
                      className="text-input"
                      value={ps.galileo || ""}
                      onChange={(e) => setFormPassos((prev) => prev.map((item, i) => (i === idx ? { ...item, galileo: e.target.value } : item)))}
                      placeholder="Comando 1G"
                      style={{ fontVariantNumeric: "tabular-nums", height: "30px", fontSize: "12px", fontFamily: '"Source Code Pro", monospace' }}
                    />
                    <input
                      className="text-input"
                      value={ps.sabre || ""}
                      onChange={(e) => setFormPassos((prev) => prev.map((item, i) => (i === idx ? { ...item, sabre: e.target.value } : item)))}
                      placeholder="Comando 1S"
                      style={{ fontVariantNumeric: "tabular-nums", height: "30px", fontSize: "12px", fontFamily: '"Source Code Pro", monospace' }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <input
                className="text-input"
                value={formVerificacao}
                onChange={(e) => setFormVerificacao(e.target.value)}
                placeholder="Verificação final (opcional)"
                style={{ borderRadius: "9px", height: "34px", fontSize: "12px" }}
              />
              <input
                className="text-input"
                value={formTags}
                onChange={(e) => setFormTags(e.target.value)}
                placeholder="Tags (separadas por vírgula)"
                style={{ borderRadius: "9px", height: "34px", fontSize: "12px" }}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "4px" }}>
              <button type="button" className="sec" onClick={() => setModalAberto(false)} style={{ borderRadius: "9px", height: "34px", padding: "0 12px" }}>
                Cancelar
              </button>
              <button
                type="submit"
                disabled={aGravar}
                style={{
                  height: "34px",
                  padding: "0 14px",
                  borderRadius: "7px",
                  border: "none",
                  background: "var(--pri)",
                  color: "#ffffff",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {aGravar ? "A guardar..." : "Guardar"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

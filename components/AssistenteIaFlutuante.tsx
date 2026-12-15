"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

interface MensagemChat {
  id: string;
  autor: "utilizador" | "ia";
  texto: string;
  meta?: string;
}

interface AtalhoRapido {
  rotulo: string;
  empresa?: string;
  estado?: "todos" | "expirado" | "critico" | "a_expirar";
  pergunta: string;
}

function obterSaudacao(): string {
  const h = new Date().getHours();
  if (h < 12) return "Bom dia";
  if (h < 19) return "Boa tarde";
  return "Boa noite";
}

function montarBoasVindas(primeiroNome?: string): string {
  const saudacao = obterSaudacao();
  const nome = primeiroNome ? `, ${primeiroNome}` : "";
  return `${saudacao}${nome}! Sou a Luana, a tua assistente operacional da Luandagate. Podes perguntar-me sobre passageiros, bilhetes, vistos, empresas B2B ou comandos GDS.`;
}

function obterAtalhosPorPagina(pathname: string): AtalhoRapido[] {
  if (pathname.startsWith("/wiki")) {
    return [
      {
        rotulo: "VOID no Galileo",
        empresa: "",
        pergunta: "Como faço VOID no Galileo?",
      },
      {
        rotulo: "APIS Internacional",
        empresa: "",
        pergunta: "Qual é o comando de APIS internacional?",
      },
      {
        rotulo: "Bebé INF no PNR",
        empresa: "",
        pergunta: "Como adiciono um bebé INF no PNR?",
      },
    ];
  }

  if (pathname.startsWith("/pedidos") || pathname.startsWith("/vendas")) {
    return [
      {
        rotulo: "Resumo do mês",
        empresa: "",
        pergunta: "Quanto vendemos este mês e quantos pedidos temos?",
      },
      {
        rotulo: "Viagens 7 dias",
        empresa: "",
        pergunta: "Quais são as próximas viagens nos próximos 7 dias?",
      },
      {
        rotulo: "Saldos em aberto",
        empresa: "",
        pergunta: "Quais pedidos têm saldo em aberto neste momento?",
      },
    ];
  }

  return [
    {
      rotulo: "Lulo · Resumo & Aviso RH",
      empresa: "Sociedade Mineira do Lulo",
      pergunta:
        "Quais são os documentos expirados e críticos da Sociedade Mineira do Lulo e escreve um aviso curto para o RH pedir a renovação?",
    },
    {
      rotulo: "Críticos até 30d",
      empresa: "Sociedade Mineira do Lulo",
      estado: "critico",
      pergunta: "Lista os documentos críticos até 30 dias.",
    },
    {
      rotulo: "Panorama Geral",
      empresa: "",
      pergunta: "Dá um resumo geral do estado documental atual no CRM.",
    },
  ];
}

export default function AssistenteIaFlutuante() {
  const pathname = usePathname();
  const [aberto, setAberto] = useState(false);
  const [expandido, setExpandido] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [primeiroNome, setPrimeiroNome] = useState<string | undefined>(undefined);
  const [empresa, setEmpresa] = useState("Sociedade Mineira do Lulo");
  const [inputPergunta, setInputPergunta] = useState("");
  const [aCarregar, setACarregar] = useState(false);
  const [copiadoId, setCopiadoId] = useState<string | null>(null);
  const [tarefaCriandoId, setTarefaCriandoId] = useState<string | null>(null);
  const [tarefaCriadaIds, setTarefaCriadaIds] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [anexoPendente, setAnexoPendente] = useState<File | null>(null);
  const [arrastandoFicheiro, setArrastandoFicheiro] = useState(false);

  const [mensagens, setMensagens] = useState<MensagemChat[]>([
    {
      id: "boas-vindas",
      autor: "ia",
      texto: montarBoasVindas(),
      meta: "Luana · Online",
    },
  ]);

  useEffect(() => {
    let ativo = true;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!ativo || !d) return;
        const nomeCompleto = String(d?.nome || d?.user?.nome || "").trim();
        const nome = nomeCompleto.split(/\s+/)[0];
        if (!nome) return;
        setPrimeiroNome(nome);
        setMensagens((prev) =>
          prev.map((m) =>
            m.id === "boas-vindas"
              ? { ...m, texto: montarBoasVindas(nome) }
              : m
          )
        );
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    const atualizarViewport = () => {
      setIsMobile(typeof window !== "undefined" && window.innerWidth < 640);
    };
    atualizarViewport();
    window.addEventListener("resize", atualizarViewport);
    return () => window.removeEventListener("resize", atualizarViewport);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [mensagens, aCarregar, aberto, expandido]);

  if (!pathname || pathname.startsWith("/login") || pathname.startsWith("/trocar-senha")) {
    return null;
  }

  const atalhosRapidos = obterAtalhosPorPagina(pathname);

  function novaConversa() {
    if (aCarregar) return;
    setMensagens([
      {
        id: "boas-vindas",
        autor: "ia",
        texto: montarBoasVindas(primeiroNome),
        meta: "Luana · Online",
      },
    ]);
    setInputPergunta("");
    setAnexoPendente(null);
  }

  async function copiarTexto(id: string, texto: string) {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiadoId(id);
      setTimeout(() => setCopiadoId((atual) => (atual === id ? null : atual)), 1800);
    } catch {
      // ignora se o navegador bloquear clipboard
    }
  }

  async function criarTarefaRapida(idMensagem: string, texto: string) {
    if (tarefaCriandoId || tarefaCriadaIds[idMensagem]) return;
    const primeiraLinha = texto.split(/\n+/)[0].replace(/\s+/g, " ").trim();
    const sugestaoTitulo =
      primeiraLinha.length > 72
        ? `Follow-up Luana: ${primeiraLinha.slice(0, 68)}...`
        : `Follow-up Luana: ${primeiraLinha || "Ação operacional"}`;

    const tituloEscolhido = (sugestaoTitulo || "").trim();
    if (!tituloEscolhido || !tituloEscolhido.trim()) return;

    const matchRef = texto.match(/\b(LG-\d{3,6})\b/i);
    const refPedido = matchRef ? matchRef[1].toUpperCase() : undefined;

    setTarefaCriandoId(idMensagem);
    try {
      const resp = await fetch("/api/tarefas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          Tarefa: tituloEscolhido.trim(),
          Descrição: texto.slice(0, 1500),
          Prioridade: /cr[ií]tic|expirad|urgente|hoje|atrasad/i.test(texto) ? "Alta" : "Média",
          Status: "Por Fazer",
          ...(refPedido ? { "Ref do Pedido": refPedido } : {}),
        }),
      });
      if (!resp.ok) {
        const erroData = await resp.json().catch(() => ({}));
        throw new Error(erroData?.erro || "Não foi possível criar a tarefa.");
      }
      setTarefaCriadaIds((prev) => ({ ...prev, [idMensagem]: true }));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erro ao criar tarefa.";
      
    } finally {
      setTarefaCriandoId(null);
    }
  }

  function abrirWhatsApp(texto: string) {
    const url = `https://wa.me/?text=${encodeURIComponent(texto)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function selecionarFicheiro(file: File | null | undefined) {
    if (!file) return;
    const ehPdfOuImg =
      file.type === "application/pdf" ||
      file.type.startsWith("image/") ||
      /\.(pdf|png|jpe?g|webp)$/i.test(file.name);
    if (!ehPdfOuImg) {
      
      return;
    }
    if (file.size > 4.4 * 1024 * 1024) {
      
      return;
    }
    setAnexoPendente(file);
  }

  async function enviarAnexoComPergunta(ficheiro: File, textoPergunta: string) {
    if (aCarregar) return;
    const legendaUser = textoPergunta.trim()
      ? `📎 ${ficheiro.name}\n${textoPergunta.trim()}`
      : `📎 Analisar documento: ${ficheiro.name}`;

    setMensagens((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, autor: "utilizador", texto: legendaUser },
    ]);
    setInputPergunta("");
    setAnexoPendente(null);
    setACarregar(true);

    try {
      const fd = new FormData();
      fd.append("file", ficheiro);
      if (textoPergunta.trim()) fd.append("pergunta", textoPergunta.trim());
      if (empresa.trim()) fd.append("empresa", empresa.trim());

      const resp = await fetch("/api/mcp/conformidade/assistente/anexo", {
        method: "POST",
        body: fd,
      });
      const data = await resp.json();
      if (!resp.ok || !data?.ok) {
        throw new Error(data?.error || "Falha ao analisar o anexo.");
      }

      setMensagens((prev) => [
        ...prev,
        {
          id: `ia-${Date.now()}`,
          autor: "ia",
          texto: String(data.resposta || "Documento analisado."),
          meta: `Luana · ${data.modelo || "Visão IA"}`,
        },
      ]);
    } catch (err: unknown) {
      const msgErro = err instanceof Error ? err.message : "Erro ao ler anexo.";
      setMensagens((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          autor: "ia",
          texto: `Não consegui analisar este ficheiro: ${msgErro}`,
          meta: "Erro de leitura",
        },
      ]);
    } finally {
      setACarregar(false);
    }
  }

  async function enviarPergunta(
    textoPergunta: string,
    empresaOverride?: string,
    estadoOverride?: "todos" | "expirado" | "critico" | "a_expirar"
  ) {
    const perguntaLimpa = textoPergunta.trim();
    if (!perguntaLimpa || aCarregar) return;

    const idUser = `u-${Date.now()}`;
    setMensagens((prev) => [
      ...prev,
      { id: idUser, autor: "utilizador", texto: perguntaLimpa },
    ]);
    setInputPergunta("");
    setACarregar(true);

    try {
      const resp = await fetch("/api/mcp/conformidade/assistente", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pergunta: perguntaLimpa,
          empresa:
            (empresaOverride !== undefined ? empresaOverride : empresa).trim() ||
            undefined,
          estado: estadoOverride,
          diasLimite: 60,
          limiteItens: 15,
          historico: (Array.isArray(mensagens) ? mensagens : [])
            .slice(-6)
            .map((m) => ({
              role: m.autor === "utilizador" ? "user" : "assistant",
              content: String(m.texto || "").slice(0, 400),
            })),
        }),
      });

      const data = await resp.json();
      if (!resp.ok || !data?.ok) {
        throw new Error(data?.error || "Não foi possível obter resposta da Luana.");
      }

      const etiquetaModo =
        data.modo === "ia_gratuita"
          ? `Luana · ${data.modelo || "IA"}`
          : "Modo local · 0 tokens";

      setMensagens((prev) => [
        ...prev,
        {
          id: `ia-${Date.now()}`,
          autor: "ia",
          texto: String(data.resposta || "Sem resposta."),
          meta: etiquetaModo,
        },
      ]);
    } catch (err: unknown) {
      const msgErro =
        err instanceof Error ? err.message : "Erro ao comunicar com a Luana.";
      setMensagens((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          autor: "ia",
          texto: `Não consegui concluir o pedido agora: ${msgErro}`,
          meta: "Erro de ligação",
        },
      ]);
    } finally {
      setACarregar(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        top: isMobile && aberto ? 0 : "auto",
        left: isMobile && aberto ? 0 : isMobile ? 12 : "auto",
        right: isMobile && aberto ? 0 : isMobile ? 12 : expandido ? 36 : 20,
        bottom: isMobile && aberto ? 0 : isMobile ? 74 : expandido ? 24 : 20,
        zIndex: 99999,
        fontFamily: "\"Instrument Sans\", sans-serif",
        display: "flex",
        flexDirection: "column",
        alignItems: isMobile ? "stretch" : "flex-end",
        gap: isMobile && aberto ? 0 : 8,
      }}
    >
      {aberto && (
        <section
          aria-label="Luana Assistente IA do CRM"
          onDragOver={(e) => {
            e.preventDefault();
            if (!arrastandoFicheiro) setArrastandoFicheiro(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setArrastandoFicheiro(false);
            }
          }}
          onDrop={(e) => {
            e.preventDefault();
            setArrastandoFicheiro(false);
            const f = e.dataTransfer?.files?.[0];
            if (f) selecionarFicheiro(f);
          }}
          style={{
            width: isMobile && aberto ? "100vw" : isMobile ? "100%" : expandido ? "min(520px, calc(100vw - 96px))" : "min(395px, calc(100vw - 36px))",
            height: isMobile && aberto ? "100dvh" : "auto",
            maxHeight: isMobile && aberto ? "100dvh" : "calc(100dvh - 48px)",
            backgroundColor: "var(--card, #0D131F)",
            border: arrastandoFicheiro ? "1.5px dashed #38bdf8" : "1px solid var(--bd, #434655)",
            borderRadius: isMobile && aberto ? 0 : 16,
            boxShadow: "0 20px 50px rgba(0, 0, 0, 0.55)",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            transition: "width 0.2s ease",
          }}
        >
          {/* Cabeçalho */}
          <div
            style={{
              background: "var(--card, #0D131F)",
              borderBottom: "1px solid var(--bd, rgba(67, 70, 85, 0.55))",
              padding: isMobile ? "10px 12px" : "12px 14px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div
                style={{
                  position: "relative",
                  width: 34,
                  height: 34,
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, #2563EB 0%, #10b981 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: 14,
                  flexShrink: 0,
                }}
              >
                L
                <span
                  style={{
                    position: "absolute",
                    right: 0,
                    bottom: 0,
                    width: 9,
                    height: 9,
                    borderRadius: "50%",
                    backgroundColor: "#10b981",
                    border: "2px solid var(--card, #0D131F)",
                  }}
                />
              </div>
              <div>
                <div style={{ color: "var(--txt, #DDE2F4)", fontWeight: 700, fontSize: 14, lineHeight: 1.2 }}>
                  <span style={{ fontFamily: "\"Wix Madefor Display\", sans-serif" }}>Luana · Luandagate</span>
                </div>
                {!isMobile && (
                  <div style={{ color: "var(--mut, #8D90A0)", fontSize: 11.5, marginTop: 2 }}>
                    Assistente operacional 360° · Online
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <button
                type="button"
                onClick={novaConversa}
                title="Nova conversa"
                style={{
                  backgroundColor: "var(--input-bg, #1A202C)",
                  border: "1px solid var(--bd, #434655)",
                  color: "var(--txt, #C3C6D7)",
                  borderRadius: 8,
                  padding: "4px 8px",
                  fontSize: 11.5,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Limpar
              </button>
              <button
                type="button"
                onClick={() => setExpandido((v) => !v)}
                title={expandido ? "Reduzir janela" : "Expandir janela"}
                style={{
                  backgroundColor: "var(--input-bg, #1A202C)",
                  border: "1px solid var(--bd, #434655)",
                  color: "var(--txt, #C3C6D7)",
                  borderRadius: 8,
                  padding: "4px 8px",
                  fontSize: 11.5,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {expandido ? "Reduzir" : "Expandir"}
              </button>
              <button
                type="button"
                onClick={() => setAberto(false)}
                aria-label="Fechar Luana"
                style={{
                  backgroundColor: "var(--input-bg, #1A202C)",
                  border: "1px solid var(--bd, #434655)",
                  color: "var(--mut, #8D90A0)",
                  borderRadius: 8,
                  width: 26,
                  height: 26,
                  fontSize: 13,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                ✕
              </button>
            </div>
          </div>

          {/* Filtro de Conta + Atalhos */}
          <div
            style={{
              backgroundColor: "var(--bg, #161C28)",
              borderBottom: "1px solid var(--bd, rgba(67, 70, 85, 0.55))",
              padding: "10px 12px",
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 11.5, color: "var(--mut, #8D90A0)", fontWeight: 600 }}>Conta:</span>
              <input
                type="text"
                value={empresa}
                onChange={(e) => setEmpresa(e.target.value)}
                placeholder="Todas as contas (ou nome da empresa)"
                style={{
                  flex: 1,
                  backgroundColor: "var(--input-bg, #1A202C)",
                  color: "var(--txt, #DDE2F4)",
                  border: "1px solid var(--bd, #434655)",
                  borderRadius: 8,
                  padding: "5px 9px",
                  fontSize: 11.5,
                  outline: "none",
                }}
              />
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {atalhosRapidos.map((atalho) => (
                <button
                  key={atalho.rotulo}
                  type="button"
                  disabled={aCarregar}
                  onClick={() => {
                    if (atalho.empresa !== undefined) setEmpresa(atalho.empresa);
                    enviarPergunta(atalho.pergunta, atalho.empresa, atalho.estado);
                  }}
                  style={{
                    backgroundColor: "var(--input-bg, #1A202C)",
                    color: "var(--txt, #C3C6D7)",
                    border: "1px solid var(--bd, #434655)",
                    borderRadius: 999,
                    padding: "4px 10px",
                    fontSize: 11.5,
                    fontWeight: 500,
                    cursor: aCarregar ? "not-allowed" : "pointer",
                    opacity: aCarregar ? 0.5 : 1,
                  }}
                >
                  {atalho.rotulo}
                </button>
              ))}
            </div>
          </div>

          {/* Área de Mensagens */}
          <div
            ref={scrollRef}
            style={{
              flex: isMobile && aberto ? 1 : "none",
              height: isMobile && aberto ? "auto" : isMobile ? (expandido ? "46dvh" : "34dvh") : expandido ? 400 : 340,
              minHeight: isMobile && aberto ? 140 : isMobile ? 180 : 240,
              overflowY: "auto",
              padding: 12,
              backgroundColor: "var(--card, #0D131F)",
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            {mensagens.map((m) => {
              const ehUser = m.autor === "utilizador";
              return (
                <div
                  key={m.id}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: ehUser ? "flex-end" : "flex-start",
                  }}
                >
                  <div
                    style={{
                      maxWidth: "92%",
                      backgroundColor: ehUser ? "var(--primary, #2563EB)" : "var(--input-bg, #1A202C)",
                      color: ehUser ? "#ffffff" : "var(--txt, #DDE2F4)",
                      border: ehUser ? "none" : "1px solid var(--bd, #434655)",
                      borderRadius: ehUser ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
                      padding: "9px 12px",
                      fontSize: 13,
                      lineHeight: 1.5,
                      whiteSpace: "pre-line",
                      overflowWrap: "anywhere",
                      wordBreak: "break-word",
                    }}
                  >
                    {m.texto}
                  </div>
                  <div
                    style={{
                      marginTop: 4,
                      display: "flex",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: isMobile ? 12 : 10,
                      fontSize: 11.5,
                      color: "var(--mut, #8D90A0)",
                      padding: "0 4px",
                    }}
                  >
                    {m.meta && <span>{m.meta}</span>}
                    {!ehUser && m.id !== "boas-vindas" && (
                      <>
                        <button
                          type="button"
                          onClick={() => copiarTexto(m.id, m.texto)}
                          style={{
                            background: "none",
                            border: "none",
                            padding: 0,
                            color: "var(--primary, #B4C5FF)",
                            fontWeight: 600,
                            fontSize: 11.5,
                            cursor: "pointer",
                          }}
                        >
                          {copiadoId === m.id ? "✓ Copiado" : "Copiar"}
                        </button>
                        <button
                          type="button"
                          onClick={() => abrirWhatsApp(m.texto)}
                          style={{
                            background: "none",
                            border: "none",
                            padding: 0,
                            color: "var(--status-pago-txt, #4EDEA3)",
                            fontWeight: 600,
                            fontSize: 11.5,
                            cursor: "pointer",
                          }}
                        >
                          WhatsApp
                        </button>
                        <button
                          type="button"
                          disabled={tarefaCriandoId === m.id || Boolean(tarefaCriadaIds[m.id])}
                          onClick={() => criarTarefaRapida(m.id, m.texto)}
                          style={{
                            background: "none",
                            border: "none",
                            padding: 0,
                            color: tarefaCriadaIds[m.id] ? "#a7f3d0" : "#FFB95F",
                            fontWeight: 600,
                            fontSize: 11.5,
                            cursor: tarefaCriadaIds[m.id] ? "default" : "pointer",
                          }}
                        >
                          {tarefaCriadaIds[m.id]
                            ? "✓ Tarefa criada"
                            : tarefaCriandoId === m.id
                              ? "A criar..."
                              : "+ Tarefa"}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
            {aCarregar && (
              <div
                style={{
                  alignSelf: "flex-start",
                  backgroundColor: "var(--input-bg, #1A202C)",
                  border: "1px solid var(--bd, #434655)",
                  color: "var(--mut, #8D90A0)",
                  borderRadius: 12,
                  padding: "7px 11px",
                  fontSize: 13,
                  fontStyle: "italic",
                }}
              >
                A Luana está a verificar...
              </div>
            )}
          </div>

          {/* Chip de Anexo Pendente */}
          {anexoPendente && (
            <div
              style={{
                backgroundColor: "var(--bg, #161C28)",
                borderTop: "1px solid var(--bd, rgba(67, 70, 85, 0.55))",
                padding: "6px 12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                fontSize: 11.5,
                color: "var(--primary, #B4C5FF)",
              }}
            >
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                📎 {anexoPendente.name} ({(anexoPendente.size / 1024).toFixed(0)} KB)
              </span>
              <button
                type="button"
                onClick={() => setAnexoPendente(null)}
                style={{
                  background: "none",
                  border: "none",
                  color: "#f87171",
                  fontWeight: 700,
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                ✕
              </button>
            </div>
          )}

          {/* Input de Envio */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (anexoPendente) {
                enviarAnexoComPergunta(anexoPendente, inputPergunta);
              } else {
                enviarPergunta(inputPergunta);
              }
            }}
            style={{
              backgroundColor: "var(--bg, #161C28)",
              borderTop: "1px solid var(--bd, rgba(67, 70, 85, 0.55))",
              padding: isMobile && aberto ? "10px 10px calc(10px + env(safe-area-inset-bottom, 0px))" : 10,
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp"
              style={{ display: "none" }}
              onChange={(e) => {
                selecionarFicheiro(e.target.files?.[0]);
                e.currentTarget.value = "";
              }}
            />
            <button
              type="button"
              disabled={aCarregar}
              onClick={() => fileInputRef.current?.click()}
              title="Anexar PDF ou imagem (Passaporte, Bilhete, Comprovativo)"
              style={{
                backgroundColor: anexoPendente ? "var(--primary, #2563EB)" : "var(--input-bg, #1A202C)",
                color: "var(--txt, #DDE2F4)",
                border: "1px solid var(--bd, #434655)",
                borderRadius: 10,
                width: 36,
                height: 36,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 14,
                cursor: aCarregar ? "not-allowed" : "pointer",
                flexShrink: 0,
              }}
            >
              📎
            </button>
            <input
              type="text"
              value={inputPergunta}
              onChange={(e) => setInputPergunta(e.target.value)}
              onPaste={(e) => {
                const itemImg = Array.from(e.clipboardData?.items || []).find((it) =>
                  it.type.startsWith("image/")
                );
                if (itemImg) {
                  const f = itemImg.getAsFile();
                  if (f) selecionarFicheiro(f);
                }
              }}
              placeholder={
                anexoPendente
                  ? "Nota opcional..."
                  : isMobile
                    ? "Pergunta ou anexa..."
                    : "Pergunta ou arrasta PDF/foto..."
              }
              disabled={aCarregar}
              style={{
                flex: 1,
                minWidth: 0,
                backgroundColor: "var(--input-bg, #1A202C)",
                color: "var(--txt, #DDE2F4)",
                border: "1px solid var(--bd, #434655)",
                borderRadius: 10,
                padding: "9px 12px",
                fontSize: 13,
                outline: "none",
              }}
            />
            <button
              type="submit"
              disabled={aCarregar || (!inputPergunta.trim() && !anexoPendente)}
              style={{
                backgroundColor: "#2563EB",
                color: "#ffffff",
                border: "none",
                borderRadius: 10,
                padding: "9px 14px",
                fontSize: 13,
                fontWeight: 600,
                cursor: aCarregar || (!inputPergunta.trim() && !anexoPendente) ? "not-allowed" : "pointer",
                opacity: aCarregar || (!inputPergunta.trim() && !anexoPendente) ? 0.5 : 1,
                flexShrink: 0,
              }}
            >
              Enviar
            </button>
          </form>
        </section>
      )}

      {/* Botão Flutuante */}
      {!(isMobile && aberto) && (
        <button
          type="button"
          onClick={() => setAberto((v) => !v)}
          style={{
            background: aberto
              ? "var(--card, #1A202C)"
              : "linear-gradient(135deg, #2563EB 0%, #2563EB 100%)",
            color: aberto ? "var(--txt, #ffffff)" : "#ffffff",
          border: "1px solid var(--bd, rgba(255,255,255,0.12))",
            borderRadius: 999,
            padding: isMobile ? "10px 14px" : "10px 16px",
            alignSelf: isMobile ? "flex-end" : "auto",
            fontSize: 13,
            fontWeight: 600,
            boxShadow: "0 10px 25px rgba(0, 0, 0, 0.35)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              backgroundColor: "#10b981",
            }}
          />
          <span>{aberto ? "Fechar Luana" : "Falar com a Luana"}</span>
        </button>
      )}
    </div>
  );
}

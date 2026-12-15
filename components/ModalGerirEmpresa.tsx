"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { ContaEmpresaResumo, EmpresaB2B } from "@/lib/clientes-helpers";

interface ModalGerirEmpresaProps {
  aberto: boolean;
  empresaInicial?: Partial<EmpresaB2B> | ContaEmpresaResumo | null;
  todasEmpresas: Array<{
    id?: string | null;
    nome: string;
    passageiros?: unknown[];
  }>;
  podeGerir?: boolean;
  podeEliminar?: boolean;
  onFechar: () => void;
  onSucesso: (mensagem: string, empresaSalva?: EmpresaB2B | null) => void;
}

function obterIniciais(nome: string) {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "B2B";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0] || ""}${partes[1][0] || ""}`.toUpperCase();
}

export default function ModalGerirEmpresa({
  aberto,
  empresaInicial,
  todasEmpresas,
  podeGerir = true,
  podeEliminar = false,
  onFechar,
  onSucesso,
}: ModalGerirEmpresaProps) {
  const idEdicao = empresaInicial?.id ? String(empresaInicial.id) : null;

  const [nome, setNome] = useState("");
  const [nif, setNif] = useState("");
  const [telefonePadrao, setTelefonePadrao] = useState("");
  const [emailCorporativo, setEmailCorporativo] = useState("");
  const [notas, setNotas] = useState("");

  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [acaoCritica, setAcaoCritica] = useState<
    "nenhum" | "mesclar" | "eliminar"
  >("nenhum");
  const [destinoMesclaId, setDestinoMesclaId] = useState("");

  const iniciais = useMemo(
    () => obterIniciais(nome || empresaInicial?.nome || "B2B"),
    [nome, empresaInicial?.nome]
  );

  const valoresIniciais = useMemo(() => {
    const telInit =
      (empresaInicial as any)?.telefonePadrao ??
      (empresaInicial as any)?.telefone ??
      "";
    const mailInit =
      (empresaInicial as any)?.emailCorporativo ??
      (empresaInicial as any)?.email ??
      "";
    return {
      nome: empresaInicial?.nome || "",
      nif: empresaInicial?.nif || "",
      telefonePadrao: telInit,
      emailCorporativo: mailInit,
      notas: empresaInicial?.notas || "",
    };
  }, [empresaInicial]);

  useEffect(() => {
    if (!aberto) return;
    setNome(valoresIniciais.nome);
    setNif(valoresIniciais.nif);
    setTelefonePadrao(valoresIniciais.telefonePadrao);
    setEmailCorporativo(valoresIniciais.emailCorporativo);
    setNotas(valoresIniciais.notas);
    setErro(null);
    setAcaoCritica("nenhum");
    setDestinoMesclaId("");
  }, [aberto, valoresIniciais]);

  const temAlteracoes =
    nome.trim() !== valoresIniciais.nome.trim() ||
    nif.trim() !== valoresIniciais.nif.trim() ||
    telefonePadrao.trim() !== valoresIniciais.telefonePadrao.trim() ||
    emailCorporativo.trim() !== valoresIniciais.emailCorporativo.trim() ||
    notas.trim() !== valoresIniciais.notas.trim();

  useEffect(() => {
    if (!aberto || salvando) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") onFechar();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [aberto, salvando, onFechar]);

  const qtdPassageirosOrigem = useMemo(() => {
    if (Array.isArray((empresaInicial as any)?.passageiros)) {
      return (empresaInicial as any).passageiros.length;
    }
    const encontrada = todasEmpresas.find(
      (e) =>
        (idEdicao && e.id && String(e.id) === idEdicao) ||
        e.nome.toLowerCase() === (empresaInicial?.nome || "").toLowerCase()
    );
    return Array.isArray(encontrada?.passageiros)
      ? encontrada.passageiros.length
      : 0;
  }, [empresaInicial, todasEmpresas, idEdicao]);

  if (!aberto) return null;

  const candidatasMescla = todasEmpresas.filter(
    (e) => e.id && String(e.id) !== idEdicao
  );
  const empresaDestinoSelecionada = candidatasMescla.find(
    (e) => String(e.id) === destinoMesclaId
  );

  const podeSubmeter =
    podeGerir && !salvando && Boolean(nome.trim()) && (!idEdicao || temAlteracoes);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!podeGerir) {
      setErro("Sem permissão para gerir empresas B2B.");
      return;
    }
    const nomeLimpo = nome.trim();
    if (!nomeLimpo) {
      setErro("O nome oficial da empresa é obrigatório.");
      return;
    }
    if (idEdicao && !temAlteracoes) {
      onFechar();
      return;
    }

    setSalvando(true);
    setErro(null);
    try {
      const payload = {
        nome: nomeLimpo,
        nif: nif.trim() || null,
        telefonePadrao: telefonePadrao.trim() || null,
        emailCorporativo: emailCorporativo.trim() || null,
        notas: notas.trim() || null,
      };

      const url = idEdicao
        ? `/api/empresas/${encodeURIComponent(idEdicao)}`
        : "/api/empresas";
      const method = idEdicao ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.erro || "Falha ao guardar empresa.");
      }

      onSucesso(
        idEdicao
          ? `Conta "${json.nome || nomeLimpo}" atualizada.`
          : `Conta "${json.nome || nomeLimpo}" criada.`,
        json
      );
      onFechar();
    } catch (err: any) {
      setErro(err?.message || "Erro inesperado ao guardar empresa.");
    } finally {
      setSalvando(false);
    }
  }

  async function executarMesclagem() {
    if (!idEdicao || !destinoMesclaId) {
      setErro("Selecione a empresa de destino para concluir a fusão.");
      return;
    }
    setSalvando(true);
    setErro(null);
    try {
      const res = await fetch(
        `/api/empresas/${encodeURIComponent(idEdicao)}/mesclar`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ destinoId: destinoMesclaId }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.erro || "Falha ao mesclar empresas.");
      }
      onSucesso(
        `Conta "${nome}" mesclada em "${
          empresaDestinoSelecionada?.nome || "destino"
        }".`,
        null
      );
      onFechar();
    } catch (err: any) {
      setErro(err?.message || "Erro ao mesclar empresas.");
    } finally {
      setSalvando(false);
    }
  }

  async function executarEliminacao() {
    if (!idEdicao) return;
    setSalvando(true);
    setErro(null);
    try {
      const res = await fetch(
        `/api/empresas/${encodeURIComponent(idEdicao)}?modo=desvincular`,
        { method: "DELETE" }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.erro || "Falha ao eliminar empresa.");
      }
      onSucesso(
        `Conta "${nome}" removida; colaboradores mantidos como Particulares.`,
        null
      );
      onFechar();
    } catch (err: any) {
      setErro(err?.message || "Erro ao eliminar empresa.");
    } finally {
      setSalvando(false);
    }
  }

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: "10.5px",
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.55px",
    marginBottom: "6px",
    color: "var(--mut)",
  };

  const inputBaseStyle: React.CSSProperties = {
    width: "100%",
    height: "36px",
    fontFamily: "inherit",
    fontSize: "13px",
    padding: "0 11px",
    borderRadius: "8px",
    background: "var(--bg)",
    border: "1px solid var(--bd)",
    color: "var(--txt)",
  };

  const sectionHeaderStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: "7px",
    fontSize: "12.5px",
    fontWeight: 700,
    color: "var(--txt-heading)",
    marginBottom: "10px",
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 80,
        background: "rgba(8, 14, 26, 0.76)",
        backdropFilter: "blur(3px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
      onClick={() => !salvando && onFechar()}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "560px",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          background: "var(--card)",
          border: "1px solid var(--bd)",
          borderRadius: "14px",
          boxShadow: "0 24px 64px rgba(0,0,0,0.52)",
          overflow: "hidden",
          color: "var(--txt)",
        }}
      >
        {/* Cabeçalho */}
        <div
          style={{
            padding: "16px 22px",
            borderBottom: "1px solid var(--bd)",
            background: "var(--bg)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              minWidth: 0,
            }}
          >
            <div
              style={{
                width: "38px",
                height: "38px",
                borderRadius: "9px",
                background: "var(--pri-light)",
                border: "1px solid rgba(59, 130, 246, 0.35)",
                color: "#60a5fa",
                fontWeight: 800,
                fontSize: "13.5px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {iniciais}
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  flexWrap: "wrap",
                }}
              >
                <h3
                  style={{
                    margin: 0,
                    fontSize: "17px",
                    fontWeight: 800,
                    color: "var(--txt-heading)",
                    letterSpacing: "-0.2px",
                  }}
                >
                  {idEdicao ? "Perfil da Conta B2B" : "Nova Conta Corporativa"}
                </h3>
                {temAlteracoes && (
                  <span
                    style={{
                      fontSize: "10.5px",
                      fontWeight: 700,
                      padding: "1px 8px",
                      borderRadius: "999px",
                      background: "rgba(245, 158, 11, 0.14)",
                      color: "#FFB95F",
                      border: "1px solid rgba(245, 158, 11, 0.35)",
                    }}
                  >
                    Não guardado
                  </span>
                )}
              </div>
              <div
                style={{
                  fontSize: "12px",
                  color: "var(--mut)",
                  marginTop: "2px",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {nome || empresaInicial?.nome || "Configuração de ficha empresarial"}
                {nif ? ` · NIF ${nif}` : ""}
                {idEdicao ? ` · ${qtdPassageirosOrigem} pax` : ""}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="sec"
            onClick={onFechar}
            disabled={salvando}
            aria-label="Fechar modal"
            style={{
              height: "30px",
              width: "30px",
              padding: 0,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "14px",
            }}
          >
            ✕
          </button>
        </div>

        {/* Corpo Linear sem Caixas Aninhadas */}
        <form
          id="form-gerir-empresa"
          onSubmit={handleSubmit}
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "20px 22px",
            display: "flex",
            flexDirection: "column",
            gap: "18px",
          }}
        >
          {erro && (
            <div
              style={{
                padding: "10px 13px",
                borderRadius: "8px",
                background: "rgba(239, 68, 68, 0.12)",
                border: "1px solid rgba(239, 68, 68, 0.35)",
                color: "#f87171",
                fontSize: "12px",
                fontWeight: 600,
              }}
            >
              {erro}
            </div>
          )}

          {/* Secção 1: Identificação */}
          <div>
            <div style={sectionHeaderStyle}>
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#60a5fa"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
                <path d="M9 22v-4h6v4" />
                <path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01" />
              </svg>
              <span>Identificação &amp; Fiscalidade</span>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr) 165px",
                gap: "12px",
              }}
            >
              <div>
                <label style={labelStyle}>Nome Oficial da Empresa *</label>
                <input
                  type="text"
                  required
                  disabled={!podeGerir || salvando}
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: INZAG GERMANY GMBH"
                  style={inputBaseStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>NIF</label>
                <input
                  type="text"
                  disabled={!podeGerir || salvando}
                  value={nif}
                  onChange={(e) => setNif(e.target.value)}
                  placeholder="5000000000"
                  style={{
                    ...inputBaseStyle,
                    fontVariantNumeric: "tabular-nums",
                  }}
                />
              </div>
            </div>
          </div>

          <div style={{ height: "1px", background: "var(--bd)" }} />

          {/* Secção 2: Contactos */}
          <div>
            <div style={sectionHeaderStyle}>
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#60a5fa"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
              <span>Contactos de Serviço &amp; Faturação</span>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                gap: "12px",
              }}
            >
              <div>
                <label style={labelStyle}>Telefone Padrão</label>
                <input
                  type="text"
                  disabled={!podeGerir || salvando}
                  value={telefonePadrao}
                  onChange={(e) => setTelefonePadrao(e.target.value)}
                  placeholder="+244 900 000 000"
                  style={{
                    ...inputBaseStyle,
                    fontVariantNumeric: "tabular-nums",
                  }}
                />
              </div>
              <div>
                <label style={labelStyle}>E-mail Corporativo</label>
                <input
                  type="email"
                  disabled={!podeGerir || salvando}
                  value={emailCorporativo}
                  onChange={(e) => setEmailCorporativo(e.target.value)}
                  placeholder="demo@exemplo.ao"
                  style={inputBaseStyle}
                />
              </div>
            </div>
          </div>

          <div style={{ height: "1px", background: "var(--bd)" }} />

          {/* Secção 3: Política Operacional (com fonte Sans-Serif herdada) */}
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "8px",
                marginBottom: "10px",
              }}
            >
              <div style={{ ...sectionHeaderStyle, marginBottom: 0 }}>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#60a5fa"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                <span>Política Operacional &amp; Notas Internas</span>
              </div>
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  padding: "2px 7px",
                  borderRadius: "5px",
                  background: "var(--pri-light)",
                  color: "#60a5fa",
                }}
              >
                Visível no Painel Operacional
              </span>
            </div>

            <label style={labelStyle}>
              SLA, Aprovadores, Crédito &amp; Condições de Emissão
            </label>
            <textarea
              rows={3}
              disabled={!podeGerir || salvando}
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Ex: SLA 2h · Faturação a 30 dias · Aprovação prévia obrigatória por e-mail de RH..."
              style={{
                width: "100%",
                fontFamily: "inherit",
                fontSize: "13px",
                lineHeight: 1.5,
                padding: "9px 11px",
                borderRadius: "8px",
                background: "var(--bg)",
                border: "1px solid var(--bd)",
                color: "var(--txt)",
                resize: "vertical",
              }}
            />
          </div>

          {/* Secção 4: Manutenção Avançada */}
          {idEdicao && podeGerir && podeEliminar && (
            <details
              open={acaoCritica !== "nenhum"}
              style={{
                padding: "11px 14px",
                borderRadius: "10px",
                background: "var(--bg)",
                border: "1px solid var(--bd)",
              }}
            >
              <summary
                style={{
                  cursor: "pointer",
                  listStyle: "none",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "var(--txt-heading)",
                    }}
                  >
                    Manutenção da Conta (Avançado)
                  </div>
                  <div style={{ fontSize: "11px", color: "var(--mut)" }}>
                    Fundir duplicados ou remover conta preservando{" "}
                    {qtdPassageirosOrigem} passageiro(s)
                  </div>
                </div>
                <span
                  style={{
                    fontSize: "11px",
                    color: "var(--mut)",
                    fontWeight: 600,
                    padding: "2px 8px",
                    borderRadius: "6px",
                    background: "var(--card)",
                    border: "1px solid var(--bd)",
                  }}
                >
                  Opções ▾
                </span>
              </summary>

              <div
                style={{
                  marginTop: "12px",
                  paddingTop: "12px",
                  borderTop: "1px solid var(--bd)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                {candidatasMescla.length > 0 && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "10px",
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: 700,
                          color: "var(--txt)",
                        }}
                      >
                        Fundir empresa duplicada
                      </div>
                      <div style={{ fontSize: "11px", color: "var(--mut)" }}>
                        Transfere passageiros e histórico para outra conta B2B.
                      </div>
                    </div>
                    <button
                      type="button"
                      className="sec"
                      onClick={() =>
                        setAcaoCritica(
                          acaoCritica === "mesclar" ? "nenhum" : "mesclar"
                        )
                      }
                      style={{
                        height: "28px",
                        padding: "0 11px",
                        fontFamily: "inherit",
                        fontSize: "11.5px",
                        fontWeight: 700,
                      }}
                    >
                      {acaoCritica === "mesclar"
                        ? "Cancelar"
                        : "Selecionar destino..."}
                    </button>
                  </div>
                )}

                {acaoCritica === "mesclar" && (
                  <div
                    style={{
                      padding: "10px 12px",
                      borderRadius: "8px",
                      background: "var(--card)",
                      border: "1px solid var(--bd)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <select
                      value={destinoMesclaId}
                      onChange={(e) => setDestinoMesclaId(e.target.value)}
                      style={{
                        width: "100%",
                        height: "34px",
                        fontFamily: "inherit",
                        fontSize: "12px",
                      }}
                    >
                      <option value="">
                        — Selecionar empresa de destino —
                      </option>
                      {candidatasMescla.map((c) => (
                        <option key={String(c.id)} value={String(c.id)}>
                          {c.nome}
                        </option>
                      ))}
                    </select>
                    <div
                      style={{
                        display: "flex",
                        gap: "8px",
                        justifyContent: "flex-end",
                      }}
                    >
                      <button
                        type="button"
                        className="pri"
                        disabled={!destinoMesclaId || salvando}
                        onClick={executarMesclagem}
                        style={{
                          height: "28px",
                          padding: "0 12px",
                          fontFamily: "inherit",
                          fontSize: "11.5px",
                          fontWeight: 700,
                        }}
                      >
                        Confirmar Fusão
                      </button>
                    </div>
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "10px",
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: "12px",
                        fontWeight: 700,
                        color: "#f87171",
                      }}
                    >
                      Remover conta B2B
                    </div>
                    <div style={{ fontSize: "11px", color: "var(--mut)" }}>
                      Mantém os passageiros registados como Particulares.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setAcaoCritica(
                        acaoCritica === "eliminar" ? "nenhum" : "eliminar"
                      )
                    }
                    style={{
                      height: "28px",
                      padding: "0 11px",
                      fontFamily: "inherit",
                      fontSize: "11.5px",
                      fontWeight: 700,
                      borderRadius: "7px",
                      background: "rgba(239, 68, 68, 0.14)",
                      color: "#fca5a5",
                      border: "1px solid rgba(239, 68, 68, 0.38)",
                      cursor: "pointer",
                    }}
                  >
                    {acaoCritica === "eliminar"
                      ? "Cancelar"
                      : "Remover Empresa"}
                  </button>
                </div>

                {acaoCritica === "eliminar" && (
                  <div
                    style={{
                      padding: "10px 12px",
                      borderRadius: "8px",
                      background: "rgba(239,68,68,0.09)",
                      border: "1px solid rgba(239,68,68,0.35)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <span style={{ fontSize: "12px", color: "#fca5a5" }}>
                      Confirma a remoção da ficha corporativa? Os{" "}
                      <strong>{qtdPassageirosOrigem}</strong> passageiro(s)
                      continuarão intactos como <strong>Particular</strong>.
                    </span>
                    <div
                      style={{
                        display: "flex",
                        gap: "8px",
                        justifyContent: "flex-end",
                      }}
                    >
                      <button
                        type="button"
                        disabled={salvando}
                        onClick={executarEliminacao}
                        style={{
                          height: "28px",
                          padding: "0 12px",
                          fontFamily: "inherit",
                          fontSize: "11.5px",
                          fontWeight: 700,
                          background: "#dc2626",
                          color: "#fff",
                          border: "none",
                          borderRadius: "7px",
                          cursor: "pointer",
                        }}
                      >
                        Sim, Desvincular e Remover
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </details>
          )}
        </form>

        {/* Rodapé com Estado Inteligente do Botão Guardar */}
        <div
          style={{
            padding: "13px 22px",
            borderTop: "1px solid var(--bd)",
            background: "var(--bg)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <span
            style={{
              fontSize: "11.5px",
              color: "var(--mut)",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {idEdicao
              ? `${qtdPassageirosOrigem} passageiro(s) vinculado(s)`
              : "Campos obrigatórios (*)"}
          </span>
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              className="sec"
              onClick={onFechar}
              disabled={salvando}
              style={{
                height: "34px",
                padding: "0 14px",
                fontFamily: "inherit",
                fontSize: "12px",
              }}
            >
              {idEdicao && !temAlteracoes ? "Fechar" : "Cancelar"}
            </button>
            {podeGerir && (
              <button
                type="submit"
                form="form-gerir-empresa"
                className={podeSubmeter ? "pri" : "sec"}
                disabled={!podeSubmeter}
                style={{
                  height: "34px",
                  padding: "0 16px",
                  fontFamily: "inherit",
                  fontSize: "12px",
                  fontWeight: 700,
                  opacity: podeSubmeter ? 1 : 0.55,
                  cursor: podeSubmeter ? "pointer" : "not-allowed",
                }}
              >
                {salvando
                  ? "A guardar..."
                  : idEdicao
                  ? temAlteracoes
                    ? "Guardar Alterações"
                    : "Sem alterações"
                  : "Criar Empresa"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

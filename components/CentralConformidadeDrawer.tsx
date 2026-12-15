"use client";

import React, { useMemo, useState } from "react";
import {
  type ClienteCRM,
  construirResumoConformidade,
} from "@/lib/clientes-helpers";

interface CentralConformidadeDrawerProps {
  aberto: boolean;
  onFechar: () => void;
  clientes: ClienteCRM[];
  empresaEscopo: string;
  onAplicarFiltroTabela: (empresa: string) => void;
  onEditarPassageiro: (cliente: ClienteCRM) => void;
}

export default function CentralConformidadeDrawer({
  aberto,
  onFechar,
  clientes,
  empresaEscopo,
  onAplicarFiltroTabela,
  onEditarPassageiro,
}: CentralConformidadeDrawerProps) {
  const [estadoFiltro, setEstadoFiltro] = useState<"todos" | "expirado" | "critico" | "a_expirar">("todos");
  const [tipoFiltro, setTipoFiltro] = useState<"todos" | "passaporte" | "bi">("todos");
  const [copiadoId, setCopiadoId] = useState<string | null>(null);

  const escopoClientes = useMemo(() => {
    if (!empresaEscopo || empresaEscopo === "todas") return clientes;
    const alvo = empresaEscopo.toLowerCase();
    return clientes.filter((c) => {
      const emp = String(c.Empresa || "").toLowerCase();
      return emp === alvo;
    });
  }, [clientes, empresaEscopo]);

  const resumo = useMemo(() => construirResumoConformidade(escopoClientes), [escopoClientes]);

  const itensFiltrados = useMemo(() => {
    return resumo.itens.filter((item) => {
      if (estadoFiltro === "expirado" && item.status !== "expirado") return false;
      if (estadoFiltro === "critico" && (item.status !== "a_expirar" || item.dias > 30)) return false;
      if (estadoFiltro === "a_expirar" && item.status !== "a_expirar") return false;

      const docLower = item.tipoDoc.toLowerCase();
      if (tipoFiltro === "passaporte" && docLower.includes("bi")) return false;
      if (tipoFiltro === "bi" && !docLower.includes("bi")) return false;
      return true;
    });
  }, [resumo.itens, estadoFiltro, tipoFiltro]);

  if (!aberto) return null;

  async function copiarLembrete(itemIndex: number, nome: string, tipoDoc: string, rotulo: string, data: string) {
    const msg = `Olá ${nome}, o vosso ${tipoDoc} encontra-se em conformidade pendente (${rotulo}, validade: ${data || "verificar"}). Pedimos envio atualizado para gestão de viagem.`;
    try {
      await navigator.clipboard.writeText(msg);
      setCopiadoId(String(itemIndex));
      setTimeout(() => setCopiadoId(null), 1800);
    } catch {
      setCopiadoId(null);
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 80,
        background: "rgba(2, 6, 23, 0.65)",
        display: "flex",
        justifyContent: "flex-end",
      }}
      onClick={onFechar}
    >
      <aside
        style={{
          width: "min(680px, 100vw)",
          height: "100%",
          background: "var(--card, #0D131F)",
          color: "var(--txt, #e2e8f0)",
          borderLeft: "1px solid var(--bd, rgba(148,163,184,0.2))",
          display: "flex",
          flexDirection: "column",
          padding: "20px",
          gap: "16px",
          overflowY: "auto",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
          <div>
            <div style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "#FFB95F" }}>
              Central de Conformidade Documental
            </div>
            <h2 style={{ margin: "4px 0 0", fontSize: "18px", fontWeight: 800, color: "var(--txt-heading, #fff)" }}>
              {empresaEscopo && empresaEscopo !== "todas" ? empresaEscopo : "Todas as Contas e Passageiros"}
            </h2>
          </div>
          <button type="button" className="sec" onClick={onFechar} style={{ height: "34px", padding: "0 12px" }}>
            Fechar
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "10px" }}>
          <div style={{ padding: "12px", borderRadius: "10px", border: "1px solid var(--bd, rgba(148,163,184,0.2))" }}>
            <div style={{ fontSize: "11px", color: "var(--mut, #8D90A0)" }}>Total em Risco</div>
            <div style={{ fontSize: "20px", fontWeight: 800 }}>{resumo.total}</div>
          </div>
          <div style={{ padding: "12px", borderRadius: "10px", border: "1px solid rgba(248,113,113,0.35)" }}>
            <div style={{ fontSize: "11px", color: "#f87171" }}>Expirados</div>
            <div style={{ fontSize: "20px", fontWeight: 800, color: "#f87171" }}>{resumo.expirados}</div>
          </div>
          <div style={{ padding: "12px", borderRadius: "10px", border: "1px solid rgba(251,191,36,0.35)" }}>
            <div style={{ fontSize: "11px", color: "#FFB95F" }}>Críticos (&le;30d)</div>
            <div style={{ fontSize: "20px", fontWeight: 800, color: "#FFB95F" }}>{resumo.criticos30d}</div>
          </div>
          <div style={{ padding: "12px", borderRadius: "10px", border: "1px solid var(--bd, rgba(148,163,184,0.2))" }}>
            <div style={{ fontSize: "11px", color: "var(--mut, #8D90A0)" }}>Passaporte / BI</div>
            <div style={{ fontSize: "14px", fontWeight: 700, marginTop: "4px" }}>
              {resumo.passaportesEmRisco} Pass. · {resumo.biEmRisco} BI
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
          {(["todos", "expirado", "critico", "a_expirar"] as const).map((st) => (
            <button
              key={st}
              type="button"
              className={estadoFiltro === st ? "pri" : "sec"}
              onClick={() => setEstadoFiltro(st)}
              style={{ height: "30px", padding: "0 10px", fontSize: "12px" }}
            >
              {st === "todos" ? "Todos" : st === "expirado" ? "Expirados" : st === "critico" ? "Até 30 dias" : "A expirar (≤180d)"}
            </button>
          ))}

          <select
            value={tipoFiltro}
            onChange={(e) => setTipoFiltro(e.target.value as "todos" | "passaporte" | "bi")}
            style={{ height: "30px", borderRadius: "8px", padding: "0 8px", fontSize: "12px", background: "transparent", color: "inherit", border: "1px solid var(--bd, rgba(148,163,184,0.25))" }}
          >
            <option value="todos">Tipo: Passaporte & BI</option>
            <option value="passaporte">Apenas Passaporte</option>
            <option value="bi">Apenas BI</option>
          </select>

          <button
            type="button"
            className="sec"
            onClick={() => {
              onAplicarFiltroTabela(empresaEscopo || "todas");
              onFechar();
            }}
            style={{ height: "30px", padding: "0 10px", fontSize: "12px", marginLeft: "auto" }}
          >
            Ver na tabela →
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px", flex: 1 }}>
          {itensFiltrados.length === 0 ? (
            <div style={{ padding: "28px", textAlign: "center", color: "var(--mut, #8D90A0)", fontSize: "13px" }}>
              Nenhum documento pendente para os filtros selecionados.
            </div>
          ) : (
            itensFiltrados.map((item, idx) => (
              <div
                key={`${item.cliente.id ?? item.nome}-${idx}`}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                  padding: "12px",
                  borderRadius: "10px",
                  border: "1px solid var(--bd, rgba(148,163,184,0.2))",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: "13px" }}>{item.nome}</div>
                  <div style={{ fontSize: "12px", color: "var(--mut, #8D90A0)" }}>
                    {item.empresa} · {item.tipoDoc} ({item.numeroDoc}) · <strong style={{ color: item.status === "expirado" ? "#f87171" : "#FFB95F" }}>{item.rotulo}</strong>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
                  <button
                    type="button"
                    className="sec"
                    onClick={() => copiarLembrete(idx, item.nome, item.tipoDoc, item.rotulo, item.data)}
                    style={{ height: "30px", padding: "0 10px", fontSize: "11.5px" }}
                  >
                    {copiadoId === String(idx) ? "Copiado ✓" : "Pedir renovação"}
                  </button>
                  <button
                    type="button"
                    className="pri"
                    onClick={() => {
                      onFechar();
                      onEditarPassageiro(item.cliente);
                    }}
                    style={{ height: "30px", padding: "0 10px", fontSize: "11.5px" }}
                  >
                    Atualizar doc
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}

"use client";

import DatePickerCustom from "@/components/DatePickerCustom";
import {
  type ItemDocumentoLido,
  estadoValidadeDocumento,
} from "@/lib/pdf-documentos";

export default function CartaoDocumentoLido({
  item,
  telefoneGrupo,
  onAtualizar,
  onRemover,
  onRetentar,
}: {
  item: ItemDocumentoLido;
  telefoneGrupo: string;
  onAtualizar: (uid: string, patch: Partial<ItemDocumentoLido>) => void;
  onRemover: (uid: string) => void;
  onRetentar: (item: ItemDocumentoLido) => void;
}) {
  const stVal = estadoValidadeDocumento(item.validadeDocumento);
  const isIgnorado = Boolean(item.clienteExistenteId && item.acaoDuplicado === "ignorar");

  return (
    <div
      style={{
        background: "var(--card)",
        border: `1px solid ${
          isIgnorado
            ? "var(--bd)"
            : stVal === "expirado"
            ? "#ef4444"
            : stVal === "risco"
            ? "#f59e0b"
            : "var(--bd)"
        }`,
        borderRadius: "10px",
        padding: "12px",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        opacity: isIgnorado ? 0.58 : 1,
        transition: "opacity 0.18s ease, border-color 0.18s ease",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "6px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", display: "flex", alignItems: "center", gap: "4px" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
            {item.file.name}
          </span>
          {item.origemMultiPdf && (
            <span
              style={{
                fontSize: "10px",
                fontWeight: 700,
                padding: "2px 6px",
                borderRadius: "4px",
                background: "var(--input-bg)",
                border: "1px solid var(--bd)",
                color: "var(--mut)",
              }}
              title={`Extraído automaticamente de ${item.origemMultiPdf}`}
            >
              {item.origemMultiPdf}
            </span>
          )}

          {item.status === "na_fila" && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "10px", fontWeight: 700, padding: "2px 7px", borderRadius: "999px", background: "var(--input-bg)", color: "var(--mut)" }}>
              Na fila...
            </span>
          )}
          {item.status === "a_ler" && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "10px", fontWeight: 700, padding: "2px 7px", borderRadius: "999px", background: "var(--pri-light)", color: "var(--primary)" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "spin 0.8s linear infinite" }}>
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
              IA a extrair...
            </span>
          )}
          {item.status === "concluido" && (
            <>
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: 800,
                  padding: "2px 7px",
                  borderRadius: "5px",
                  background: item.tipoDocumento === "BI" ? "rgba(139, 92, 246, 0.15)" : "var(--pri-light)",
                  color: item.tipoDocumento === "BI" ? "#a78bfa" : "var(--pri)",
                  textTransform: "uppercase",
                }}
              >
                {item.tipoDocumento}
              </span>
              <span className="badge-ia-pop" style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "10px", fontWeight: 700, padding: "2px 7px", borderRadius: "999px", background: "var(--status-pago-bg)", color: "var(--status-pago-txt)" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Lido por IA {item.nacionalidade ? `(${item.nacionalidade})` : ""}
              </span>
            </>
          )}
          {item.status === "erro" && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "10px", fontWeight: 700, padding: "2px 7px", borderRadius: "999px", background: "rgba(245, 158, 11, 0.15)", color: "#d97706" }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              {item.motivoErro}
            </span>
          )}

          {stVal === "expirado" && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "10px", fontWeight: 800, padding: "2px 7px", borderRadius: "999px", background: "rgba(239, 68, 68, 0.15)", color: "#ef4444" }}>
              {item.tipoDocumento === "BI" ? "BI EXPIRADO" : "PASSAPORTE EXPIRADO"}
            </span>
          )}
          {stVal === "risco" && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "10px", fontWeight: 800, padding: "2px 7px", borderRadius: "999px", background: "rgba(245, 158, 11, 0.15)", color: "#d97706" }}>
              {item.tipoDocumento === "BI" ? "BI EXPIRA EM < 6 MESES" : "VALIDADE < 6 MESES"}
            </span>
          )}
          {item.pedidosAssociados && item.pedidosAssociados.length > 0 && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                fontSize: "10px",
                fontWeight: 700,
                padding: "2px 7px",
                borderRadius: "999px",
                background: "rgba(16, 185, 129, 0.14)",
                color: "#10b981",
              }}
              title="Estes pedidos serão associados automaticamente a este passageiro ao guardar"
            >
              Pedido(s): {item.pedidosAssociados.join(", ")}
            </span>
          )}
        </div>

        <div className="crm-row-sm">
          {item.status === "erro" && (
            <button
              type="button"
              className="sec"
              onClick={() => onRetentar(item)}
              style={{ height: "24px", padding: "0 8px", fontSize: "11px", color: "var(--primary)" }}
            >
              Tentar de novo
            </button>
          )}
          <button
            type="button"
            className="sec"
            onClick={() => onRemover(item.uid)}
            style={{ height: "24px", padding: "0 8px", fontSize: "11px" }}
          >
            Remover
          </button>
        </div>
      </div>

      {/* Barra de Decisão para Cliente Já Existente no Sistema */}
      {item.clienteExistenteId && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "8px",
            padding: "7px 10px",
            borderRadius: "8px",
            background: isIgnorado ? "var(--input-bg)" : "rgba(59, 130, 246, 0.1)",
            border: `1px solid ${isIgnorado ? "var(--bd)" : "rgba(59, 130, 246, 0.35)"}`,
          }}
        >
          <span style={{ fontSize: "11px", fontWeight: 700, color: isIgnorado ? "var(--mut)" : "var(--txt-heading)" }}>
            Já registado no CRM: <strong>{item.clienteExistenteNome}</strong>
          </span>

          <div style={{ display: "flex", gap: "4px", background: "var(--card)", padding: "2px", borderRadius: "6px", border: "1px solid var(--bd)" }}>
            <button
              type="button"
              onClick={() => onAtualizar(item.uid, { acaoDuplicado: "atualizar" })}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                border: "none",
                borderRadius: "4px",
                padding: "3px 8px",
                fontSize: "10.5px",
                fontWeight: 700,
                cursor: "pointer",
                background: item.acaoDuplicado === "atualizar" ? "var(--pri)" : "transparent",
                color: item.acaoDuplicado === "atualizar" ? "#ffffff" : "var(--mut)",
              }}
            >
              <span>Atualizar ficha</span>
            </button>

            <button
              type="button"
              onClick={() => onAtualizar(item.uid, { acaoDuplicado: "ignorar" })}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                border: "none",
                borderRadius: "4px",
                padding: "3px 8px",
                fontSize: "10.5px",
                fontWeight: 700,
                cursor: "pointer",
                background: item.acaoDuplicado === "ignorar" ? "var(--mut)" : "transparent",
                color: item.acaoDuplicado === "ignorar" ? "#ffffff" : "var(--mut)",
              }}
            >
              <span>Ignorar</span>
            </button>
          </div>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1.75fr 0.95fr 0.85fr 0.95fr", gap: "8px" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
          <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)" }}>Nome Completo *</label>
          <input
            className="text-input"
            disabled={isIgnorado}
            value={item.nome}
            onChange={(e) => onAtualizar(item.uid, { nome: e.target.value })}
            placeholder="Nome do titular"
            style={{ height: "30px", fontSize: "12px", fontWeight: 700 }}
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
          <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)" }}>Nº Passaporte / BI</label>
          <input
            className="text-input"
            disabled={isIgnorado}
            value={item.numeroDocumento}
            onChange={(e) => onAtualizar(item.uid, { numeroDocumento: e.target.value.toUpperCase() })}
            placeholder="Ex: N1234567 ou 001234LA042"
            style={{ height: "30px", fontSize: "12px", fontFamily: "monospace", fontWeight: 700 }}
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
          <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)" }}>Validade</label>
          <DatePickerCustom
            disabled={isIgnorado}
            value={item.validadeDocumento}
            onChange={(val) => onAtualizar(item.uid, { validadeDocumento: val })}
            style={{ height: "30px", fontSize: "11px" }}
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
          <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)" }}>Telefone Individual</label>
          <input
            className="text-input"
            disabled={isIgnorado}
            value={item.telefone}
            onChange={(e) => onAtualizar(item.uid, { telefone: e.target.value })}
            placeholder={telefoneGrupo || "+244 9..."}
            style={{ height: "30px", fontSize: "11px" }}
          />
        </div>
      </div>
    </div>
  );
}

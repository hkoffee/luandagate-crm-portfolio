"use client";

import { useEscapeModal } from "@/lib/useEscapeModal";
export default function ModalConfirmarExclusaoClientes({
  alvo,
  aEliminar,
  onCancelar,
  onConfirmar,
}: {
  alvo: { ids: string[]; label: string } | null;
  aEliminar: boolean;
  onCancelar: () => void;
  onConfirmar: () => void;
}) {
  useEscapeModal(onCancelar, !alvo || aEliminar);
  if (!alvo) return null;

  return (
    <div
      className="modal-overlay"
      onClick={() => !aEliminar && onCancelar()}
      style={{ zIndex: 13000 }}
    >
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: "440px", padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "10px",
              background: "var(--status-pendente-bg)",
              color: "var(--status-pendente-txt)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            </svg>
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "var(--txt-heading)" }}>
              Confirmar Eliminação
            </h3>
            <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "var(--mut)" }}>
              Ação permanente exclusiva de Administrador / Supervisor
            </p>
          </div>
        </div>

        <p style={{ margin: 0, fontSize: "13px", color: "var(--txt)", lineHeight: 1.55 }}>
          Tem a certeza que pretende apagar <strong>{alvo.label}</strong>? Os documentos anexados (Passaporte / BI) serão removidos, mantendo o histórico financeiro dos pedidos existentes.
        </p>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "4px" }}>
          <button
            type="button"
            className="sec"
            onClick={onCancelar}
            disabled={aEliminar}
          >
            Cancelar
          </button>
          <button
            type="button"
            className={`pri${aEliminar ? " is-loading" : ""}`}
            onClick={onConfirmar}
            disabled={aEliminar}
            style={{
              background: "var(--status-pendente-dot)",
              borderColor: "var(--status-pendente-dot)",
              color: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            </svg>
            <span>{aEliminar ? "A apagar..." : "Sim, Apagar"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

"use client";
import React from "react";

interface EmptyStateProps {
  titulo: string;
  descricao?: string;
  icone?: "search" | "inbox" | "building";
  textoAcao?: string;
  onAcao?: () => void;
}

export default function EmptyState({
  titulo,
  descricao,
  icone = "search",
  textoAcao,
  onAcao,
}: EmptyStateProps) {
  return (
    <div
      style={{
        padding: "48px 24px",
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "10px",
      }}
    >
      <div
        style={{
          width: "44px",
          height: "44px",
          borderRadius: "12px",
          background: "var(--bg-subtle, rgba(148, 163, 184, 0.1))",
          border: "1px solid var(--bd)",
          color: "var(--mut)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: "2px",
        }}
      >
        {icone === "building" ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect width="16" height="20" x="4" y="2" rx="2" ry="2" />
            <path d="M9 22v-4h6v4" />
            <path d="M8 6h.01" />
            <path d="M16 6h.01" />
            <path d="M12 6h.01" />
            <path d="M12 10h.01" />
            <path d="M12 14h.01" />
            <path d="M16 10h.01" />
            <path d="M16 14h.01" />
            <path d="M8 10h.01" />
            <path d="M8 14h.01" />
          </svg>
        ) : icone === "inbox" ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
            <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
        )}
      </div>

      <div style={{ fontSize: "14px", fontWeight: 600, color: "var(--txt-heading)" }}>
        {titulo}
      </div>

      {descricao && (
        <p style={{ margin: 0, fontSize: "12.5px", color: "var(--mut)", maxWidth: "360px", lineHeight: 1.5 }}>
          {descricao}
        </p>
      )}

      {textoAcao && onAcao && (
        <button
          type="button"
          className="sec"
          onClick={onAcao}
          style={{ marginTop: "6px", height: "32px", padding: "0 14px", fontSize: "12px" }}
        >
          {textoAcao}
        </button>
      )}
    </div>
  );
}

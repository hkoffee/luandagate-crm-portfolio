"use client";
import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from "react";

type TipoToast = "sucesso" | "erro" | "info";
type VarianteConfirmacao = "danger" | "warning" | "primary";

interface Toast {
  id: string;
  mensagem: string;
  tipo: TipoToast;
}

export interface OpcoesConfirmacao {
  titulo?: string;
  mensagem: string;
  textoConfirmar?: string;
  textoCancelar?: string;
  variante?: VarianteConfirmacao;
}

interface EstadoConfirmacao extends Required<OpcoesConfirmacao> {
  resolver: (valor: boolean) => void;
}

interface ToastContextType {
  mostrarToast: (mensagem: string, tipo?: TipoToast) => void;
  confirmar: (opcoes: OpcoesConfirmacao | string) => Promise<boolean>;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

const Icons = {
  Sucesso: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  ),
  Erro: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" x2="12" y1="8" y2="12" />
      <line x1="12" x2="12.01" y1="16" y2="16" />
    </svg>
  ),
  Info: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" x2="12" y1="16" y2="12" />
      <line x1="12" x2="12.01" y1="8" y2="8" />
    </svg>
  ),
  Alerta: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  Close: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" x2="6" y1="6" y2="18" />
      <line x1="6" x2="18" y1="6" y2="18" />
    </svg>
  ),
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [dialogo, setDialogo] = useState<EstadoConfirmacao | null>(null);

  const mostrarToast = useCallback((mensagem: string, tipo: TipoToast = "info") => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, mensagem, tipo }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3300);
  }, []);

  const confirmar = useCallback((opcoes: OpcoesConfirmacao | string): Promise<boolean> => {
    const cfg: OpcoesConfirmacao = typeof opcoes === "string" ? { mensagem: opcoes } : opcoes;
    return new Promise((resolve) => {
      setDialogo({
        titulo: cfg.titulo || "Confirmar ação",
        mensagem: cfg.mensagem,
        textoConfirmar: cfg.textoConfirmar || "Confirmar",
        textoCancelar: cfg.textoCancelar || "Cancelar",
        variante: cfg.variante || "primary",
        resolver: resolve,
      });
    });
  }, []);

  const responderDialogo = useCallback((resposta: boolean) => {
    setDialogo((atual) => {
      if (atual) atual.resolver(resposta);
      return null;
    });
  }, []);

  useEffect(() => {
    if (!dialogo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        responderDialogo(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dialogo, responderDialogo]);

  const removerToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const corDestaque =
    dialogo?.variante === "danger"
      ? "#ef4444"
      : dialogo?.variante === "warning"
      ? "#f59e0b"
      : "var(--pri, #2563EB)";

  const bgIcone =
    dialogo?.variante === "danger"
      ? "rgba(239, 68, 68, 0.14)"
      : dialogo?.variante === "warning"
      ? "rgba(245, 158, 11, 0.14)"
      : "rgba(37, 99, 235, 0.14)";

  return (
    <ToastContext.Provider value={{ mostrarToast, confirmar }}>
      {children}

      {/* Diálogo de Confirmação Global do Design System */}
      {dialogo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="crm-confirm-title"
          onClick={() => responderDialogo(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: "var(--z-toast, 20000)" as any,
            background: "rgba(6, 10, 20, 0.68)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            animation: "modalOverlayFade 0.16s ease-out",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "410px",
              background: "var(--card)",
              border: "1px solid var(--bd)",
              borderRadius: "16px",
              padding: "22px",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.45)",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
              animation: "modalCardGlide 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
              <div
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "10px",
                  background: bgIcone,
                  color: corDestaque,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Icons.Alerta />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3
                  id="crm-confirm-title"
                  style={{
                    margin: 0,
                    fontSize: "15px",
                    fontWeight: 700,
                    color: "var(--txt-heading)",
                    lineHeight: 1.3,
                  }}
                >
                  {dialogo.titulo}
                </h3>
                <p
                  style={{
                    margin: "6px 0 0",
                    fontSize: "13px",
                    color: "var(--mut)",
                    lineHeight: 1.5,
                  }}
                >
                  {dialogo.mensagem}
                </p>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "4px" }}>
              <button
                type="button"
                className="sec"
                autoFocus
                onClick={() => responderDialogo(false)}
                style={{ height: "34px", padding: "0 14px", fontSize: "12.5px" }}
              >
                {dialogo.textoCancelar}
              </button>
              <button
                type="button"
                className="pri"
                onClick={() => responderDialogo(true)}
                style={{
                  height: "34px",
                  padding: "0 16px",
                  fontSize: "12.5px",
                  background: dialogo.variante === "danger" ? "#ef4444" : undefined,
                  borderColor: dialogo.variante === "danger" ? "#ef4444" : undefined,
                }}
              >
                {dialogo.textoConfirmar}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Zona de renderização dos Toasts */}
      <div className="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className={`toast-message toast-${t.tipo}`} style={{ "--duracao": "3s" } as React.CSSProperties}>
            <span className="toast-icon">
              {t.tipo === "sucesso" ? <Icons.Sucesso /> : t.tipo === "erro" ? <Icons.Erro /> : <Icons.Info />}
            </span>
            <span className="toast-texto">{t.mensagem}</span>
            <button type="button" onClick={() => removerToast(t.id)} className="toast-fechar" aria-label="Fechar notificação">
              <Icons.Close />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast deve ser usado dentro de um ToastProvider");
  }
  return context;
}

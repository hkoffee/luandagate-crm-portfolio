"use client";
import { useEffect, useState } from "react";

const COOKIE_NAME = "luandagate_cookie_consent";

function lerConsentimento(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${COOKIE_NAME}=`));
  if (match) return match.split("=")[1] || null;
  try {
    return localStorage.getItem(COOKIE_NAME);
  } catch {
    return null;
  }
}

export default function AvisoCookies() {
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const atual = lerConsentimento();
    if (!atual) {
      setVisivel(true);
    }
  }, []);

  function guardarPreferencia(valor: "todos" | "essenciais") {
    const umAno = 365 * 24 * 3600;
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${COOKIE_NAME}=${valor}; path=/; max-age=${umAno}; SameSite=Lax${secure}`;
    try {
      localStorage.setItem(COOKIE_NAME, valor);
    } catch {
      // ignora em modo privado restrito
    }
    setVisivel(false);
  }

  if (!visivel) return null;

  return (
    <div
      className="cookie-banner-float"
      role="region"
      aria-label="Preferências de cookies"
      style={{
        position: "fixed",
        left: "16px",
        right: "16px",
        bottom: "20px",
        zIndex: 9990,
        maxWidth: "560px",
        margin: "0 auto",
        background: "var(--card)",
        border: "1px solid var(--bd-focus)",
        borderRadius: "14px",
        padding: "14px 16px",
        boxShadow: "0 12px 32px rgba(0, 0, 0, 0.45)",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
        <span
          style={{
            width: "28px",
            height: "28px",
            borderRadius: "8px",
            background: "var(--pri-light)",
            color: "var(--primary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            fontSize: "14px",
          }}
        >
          🍪
        </span>
        <div style={{ fontSize: "12px", lineHeight: 1.45, color: "var(--txt)" }}>
          <strong style={{ color: "var(--txt-heading)", display: "block", marginBottom: "2px", fontSize: "13px" }}>
            Cookies &amp; Sessão Operacional
          </strong>
          Utilizamos cookies no site todo para manter a sua sessão ativa, guardar preferências de tema e sincronizar tarefas e reservas.
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
        <button
          type="button"
          onClick={() => guardarPreferencia("essenciais")}
          className="sec"
          style={{ height: "36px", fontSize: "12px", fontWeight: 700, justifyContent: "center" }}
        >
          Apenas Essenciais
        </button>
        <button
          type="button"
          onClick={() => guardarPreferencia("todos")}
          className="pri"
          style={{ height: "36px", fontSize: "12px", fontWeight: 800, justifyContent: "center" }}
        >
          Aceitar Cookies
        </button>
      </div>
    </div>
  );
}

"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import { useEscapeModal } from "@/lib/useEscapeModal";
import QRCode from "qrcode";

type Estado2FA = {
  twoFactorEnabled: boolean;
  twoFactorMethod: "totp" | "email" | null;
  exigido: boolean;
  obrigatorio: boolean;
  diasRestantes: number;
};

export default function Guarda2FA() {
  const [estado, setEstado] = useState<Estado2FA | null>(null);
  const [metodoEscolhido, setMetodoEscolhido] = useState<"totp" | "email">("totp");
  const [secretTotp, setSecretTotp] = useState("");
  const [otpauthUri, setOtpauthUri] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState("");
  const [info, setInfo] = useState("");
  const [aProcessar, setAProcessar] = useState(false);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (!otpauthUri) {
      setQrDataUrl("");
      return;
    }
    let ativo = true;
    QRCode.toDataURL(otpauthUri, { width: 176, margin: 1 })
      .then((url) => {
        if (ativo) setQrDataUrl(url);
      })
      .catch(() => {
        if (ativo) setQrDataUrl("");
      });
    return () => {
      ativo = false;
    };
  }, [otpauthUri]);

  async function copiarChave() {
    if (!secretTotp) return;
    try {
      await navigator.clipboard.writeText(secretTotp);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // ignora se o browser bloquear clipboard
    }
  }

  const verificarEstado = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/2fa", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      setEstado(data);
    } catch {
      // ignora falha transitória de rede
    }
  }, []);

  useEffect(() => {
    verificarEstado();
    const onFocus = () => verificarEstado();
    const onVisibility = () => {
      if (document.visibilityState === "visible") verificarEstado();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [verificarEstado]);

  function atualizarDigito(idx: number, valorBruto: string) {
    const limpo = valorBruto.replace(/\D/g, "");
    setErro("");
    if (!limpo) {
      const arr = Array.from({ length: 6 }, (_, i) => codigo[i] || "");
      arr[idx] = "";
      setCodigo(arr.join("").trimEnd());
      return;
    }
    if (limpo.length > 1) {
      const chars = limpo.slice(0, 6).split("");
      const arr = Array.from({ length: 6 }, (_, i) => codigo[i] || "");
      const inicio = limpo.length >= 6 ? 0 : idx;
      chars.forEach((ch, offset) => {
        if (inicio + offset < 6) arr[inicio + offset] = ch;
      });
      setCodigo(arr.join(""));
      otpRefs.current[Math.min(5, inicio + chars.length)]?.focus();
      return;
    }
    const arr = Array.from({ length: 6 }, (_, i) => codigo[i] || "");
    arr[idx] = limpo;
    setCodigo(arr.join(""));
    if (idx < 5) otpRefs.current[idx + 1]?.focus();
  }

  function handleOtpKeyDown(idx: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace") {
      if (!(codigo[idx] || "") && idx > 0) {
        e.preventDefault();
        const arr = Array.from({ length: 6 }, (_, i) => codigo[i] || "");
        arr[idx - 1] = "";
        setCodigo(arr.join("").trimEnd());
        otpRefs.current[idx - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && idx > 0) {
      e.preventDefault();
      otpRefs.current[idx - 1]?.focus();
    } else if (e.key === "ArrowRight" && idx < 5) {
      e.preventDefault();
      otpRefs.current[idx + 1]?.focus();
    }
  }

  function handleOtpPaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const texto = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!texto) return;
    e.preventDefault();
    setErro("");
    setCodigo(texto);
    const prox = Math.min(5, texto.length - 1);
    if (prox >= 0) otpRefs.current[prox]?.focus();
  }

  async function prepararMetodo(metodo: "totp" | "email") {
    setMetodoEscolhido(metodo);
    setCodigo("");
    setErro("");
    setInfo("");
    setAProcessar(true);
    try {
      const acao = metodo === "totp" ? "iniciar_totp" : "iniciar_email";
      const res = await fetch("/api/auth/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ acao }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.erro || "Falha ao preparar 2FA");
      if (metodo === "totp") {
        setSecretTotp(data.secret || "");
        setOtpauthUri(data.otpauthUri || "");
        setInfo("Leia o QR Code ou copie a chave no seu App Authenticator e introduza os 6 dígitos abaixo.");
      } else {
        setInfo(data.mensagem || "Código de 6 dígitos enviado para o seu e-mail.");
      }
      setTimeout(() => otpRefs.current[0]?.focus(), 60);
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setAProcessar(false);
    }
  }

  async function confirmarAtivacao(e: React.FormEvent) {
    e.preventDefault();
    const codigoLimpo = codigo.replace(/\D/g, "").trim();
    if (codigoLimpo.length < 6) {
      setErro("Introduza os 6 dígitos do código de verificação.");
      return;
    }
    setErro("");
    setAProcessar(true);
    try {
      const res = await fetch("/api/auth/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          acao: "confirmar_ativacao",
          metodo: metodoEscolhido,
          codigo: codigoLimpo,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.erro || "Código inválido");
      setEstado({
        twoFactorEnabled: true,
        twoFactorMethod: metodoEscolhido,
        exigido: false,
        obrigatorio: false,
        diasRestantes: 0,
      });
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setAProcessar(false);
    }
  }

  const adiarPorHoje = useCallback(async () => {
    if (!estado || estado.obrigatorio || aProcessar) return;
    setErro("");
    setAProcessar(true);
    try {
      const res = await fetch("/api/auth/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ acao: "adiar" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.erro || "Não foi possível adiar");
      setEstado((prev) => (prev ? { ...prev, exigido: false } : null));
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setAProcessar(false);
    }
  }, [estado, aProcessar]);

  const modalBloqueado = !estado || estado.twoFactorEnabled || !estado.exigido;
  useEscapeModal(adiarPorHoje, modalBloqueado || Boolean(estado?.obrigatorio) || aProcessar);

  if (modalBloqueado) return null;

  const codigoPronto = codigo.replace(/\D/g, "").length === 6;

  return (
    <div
      className="modal-overlay"
      onClick={() => !estado.obrigatorio && !aProcessar && adiarPorHoje()}
      style={{ zIndex: 13000 }}
    >
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: "480px",
          borderRadius: "14px",
          padding: "24px",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }}
      >
        {/* Cabeçalho */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: "38px",
              height: "38px",
              borderRadius: "10px",
              background: estado.obrigatorio ? "var(--status-pendente-bg)" : "rgba(37, 99, 235, 0.12)",
              border: estado.obrigatorio ? "1px solid rgba(239, 68, 68, 0.35)" : "1px solid rgba(37, 99, 235, 0.28)",
              color: estado.obrigatorio ? "var(--status-pendente-txt)" : "var(--primary, var(--pri))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "var(--txt-heading)", letterSpacing: "-0.2px" }}>
              Autenticação em Dois Passos (2FA)
            </h3>
            <p
              style={{
                margin: "3px 0 0 0",
                fontSize: "12px",
                color: estado.obrigatorio ? "var(--status-pendente-txt)" : "var(--mut)",
                fontWeight: estado.obrigatorio ? 600 : 500,
              }}
            >
              {estado.obrigatorio ? (
                "Prazo concluído · Ativação obrigatória para continuar"
              ) : (
                <>
                  <span style={{ fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", fontWeight: 700 }}>
                    {estado.diasRestantes}
                  </span>{" "}
                  dia(s) restante(s) antes de se tornar obrigatório
                </>
              )}
            </p>
          </div>
        </div>

        <p style={{ margin: 0, fontSize: "12.5px", color: "var(--txt)", lineHeight: 1.55 }}>
          {estado.obrigatorio
            ? "Escolha um método abaixo e valide o código de 6 dígitos para desbloquear o acesso ao CRM."
            : "Escolha como pretende confirmar os próximos acessos na sua conta corporativa."}
        </p>

        {/* Seletor de método */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
          <button
            type="button"
            disabled={aProcessar}
            onClick={() => prepararMetodo("totp")}
            style={{
              padding: "12px",
              borderRadius: "10px",
              border: metodoEscolhido === "totp" ? "1.5px solid var(--primary, var(--pri))" : "1px solid var(--bd)",
              background: metodoEscolhido === "totp" ? "rgba(37, 99, 235, 0.08)" : "var(--bg-subtle)",
              color: "var(--txt-heading)",
              textAlign: "left",
              cursor: aProcessar ? "not-allowed" : "pointer",
              display: "flex",
              flexDirection: "column",
              gap: "3px",
            }}
          >
            <span style={{ fontSize: "12.5px", fontWeight: 700, color: metodoEscolhido === "totp" ? "var(--primary, var(--pri))" : "var(--txt-heading)" }}>
              Authenticator (TOTP)
            </span>
            <span style={{ fontSize: "11px", color: "var(--mut)" }}>
              App autenticadora (6 dígitos)
            </span>
          </button>

          <button
            type="button"
            disabled={aProcessar}
            onClick={() => prepararMetodo("email")}
            style={{
              padding: "12px",
              borderRadius: "10px",
              border: metodoEscolhido === "email" ? "1.5px solid var(--primary, var(--pri))" : "1px solid var(--bd)",
              background: metodoEscolhido === "email" ? "rgba(37, 99, 235, 0.08)" : "var(--bg-subtle)",
              color: "var(--txt-heading)",
              textAlign: "left",
              cursor: aProcessar ? "not-allowed" : "pointer",
              display: "flex",
              flexDirection: "column",
              gap: "3px",
            }}
          >
            <span style={{ fontSize: "12.5px", fontWeight: 700, color: metodoEscolhido === "email" ? "var(--primary, var(--pri))" : "var(--txt-heading)" }}>
              OTP por E-mail
            </span>
            <span style={{ fontSize: "11px", color: "var(--mut)" }}>
              Código enviado por e-mail
            </span>
          </button>
        </div>

        {metodoEscolhido === "totp" && secretTotp && (
          <div
            style={{
              padding: "14px",
              borderRadius: "12px",
              background: "var(--bg-subtle)",
              border: "1px solid var(--bd)",
              fontSize: "12px",
              color: "var(--txt)",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            {qrDataUrl && (
              <div style={{ display: "flex", justifyContent: "center" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrDataUrl}
                  alt="QR Code Authenticator 2FA"
                  width={176}
                  height={176}
                  style={{
                    borderRadius: "10px",
                    background: "#ffffff",
                    padding: "8px",
                    border: "1px solid var(--bd)",
                  }}
                />
              </div>
            )}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
              <div style={{ minWidth: 0, wordBreak: "break-all" }}>
                <span style={{ display: "block", fontSize: "10.5px", color: "var(--mut)", marginBottom: "2px" }}>
                  Chave manual (caso não consiga ler o QR)
                </span>
                <code
                  style={{
                    color: "var(--txt-heading)",
                    fontWeight: 700,
                    fontFamily: '"Source Code Pro", monospace',
                    fontSize: "11.5px",
                  }}
                >
                  {secretTotp}
                </code>
              </div>
              <button
                type="button"
                className="sec"
                onClick={copiarChave}
                style={{ height: "34px", padding: "0 12px", borderRadius: "9px", fontSize: "11.5px", fontWeight: 600, whiteSpace: "nowrap", flexShrink: 0 }}
              >
                {copiado ? "Copiado!" : "Copiar chave"}
              </button>
            </div>
          </div>
        )}

        {info && !erro && (
          <div
            style={{
              padding: "9px 12px",
              borderRadius: "9px",
              background: "rgba(37, 99, 235, 0.08)",
              border: "1px solid rgba(37, 99, 235, 0.25)",
              fontSize: "12px",
              color: "var(--primary, var(--pri))",
              fontWeight: 600,
              lineHeight: 1.45,
            }}
          >
            {info}
          </div>
        )}

        {erro && (
          <div className="alert-banner" style={{ margin: 0, fontSize: "12px", padding: "9px 12px", borderRadius: "9px" }}>
            {erro}
          </div>
        )}

        <form onSubmit={confirmarAtivacao} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div className="input-field-group">
            <label className="input-field-label">Código de verificação (6 dígitos)</label>
            <div
              onPaste={handleOtpPaste}
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
                gap: "8px",
              }}
            >
              {Array.from({ length: 6 }, (_, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    otpRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={idx === 0 ? "one-time-code" : "off"}
                  maxLength={6}
                  aria-label={`Dígito ${idx + 1} da ativação 2FA`}
                  value={codigo[idx] || ""}
                  onChange={(e) => atualizarDigito(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  disabled={aProcessar}
                  style={{
                    width: "100%",
                    height: "44px",
                    borderRadius: "9px",
                    border: erro ? "1px solid rgba(239, 68, 68, 0.6)" : "1px solid var(--bd)",
                    background: "var(--input-bg, var(--bg-subtle))",
                    color: "var(--txt-heading)",
                    textAlign: "center",
                    fontFamily: '"Source Code Pro", monospace',
                    fontVariantNumeric: "tabular-nums",
                    fontSize: "18px",
                    fontWeight: 800,
                    outline: "none",
                  }}
                />
              ))}
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "2px" }}>
            {!estado.obrigatorio && (
              <button
                type="button"
                className="sec"
                disabled={aProcessar}
                onClick={adiarPorHoje}
                style={{ height: "34px", borderRadius: "9px", padding: "0 14px", fontSize: "12px", fontWeight: 600 }}
              >
                Configurar mais tarde
              </button>
            )}
            <button
              type="submit"
              className={`pri${aProcessar ? " is-loading" : ""}`}
              disabled={aProcessar || !codigoPronto}
              style={{ height: "34px", borderRadius: "9px", padding: "0 16px", fontSize: "12.5px", fontWeight: 700 }}
            >
              {aProcessar ? "A validar..." : "Ativar 2FA"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

const Icons = {
  Mail: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  ),
  Lock: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  ),
  ArrowRight: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  ),
  ArrowLeft: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  ),
  Check: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Alert: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: "1px" }}>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  ),
  Sun: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
    </svg>
  ),
  Moon: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  ),
  Loader: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "lgAuthSpin 0.75s linear infinite" }}>
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  ),
};

function mascararEmail(addr: string): string {
  const limpo = addr.trim();
  const [local, dominio] = limpo.split("@");
  if (!local || !dominio) return limpo;
  if (local.length <= 2) return `${local[0] || ""}***@${dominio}`;
  return `${local.slice(0, 2)}***@${dominio}`;
}

function formatarTimer(segundos: number): string {
  const m = Math.floor(segundos / 60);
  const s = segundos % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [lembrar, setLembrar] = useState(true);
  const [desafio2fa, setDesafio2fa] = useState<{ metodo: "totp" | "email"; email: string } | null>(null);
  const [codigo2fa, setCodigo2fa] = useState("");
  const [info2fa, setInfo2fa] = useState("");
  const [aReenviar, setAReenviar] = useState(false);
  const [cooldownReenvio, setCooldownReenvio] = useState(0);
  const [erro, setErro] = useState("");
  const [aSubmeter, setASubmeter] = useState(false);
  const [dark, setDark] = useState(true);
  const [horaWat, setHoraWat] = useState("");
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    const salvo = localStorage.getItem("luandagate-theme");
    if (salvo === "light") {
      setDark(false);
      document.body.classList.remove("dark");
      document.body.classList.add("light");
    } else {
      setDark(true);
      document.body.classList.remove("dark");
      document.body.classList.remove("light");
    }
  }, []);

  useEffect(() => {
    const atualizarHora = () => {
      try {
        const agora = new Intl.DateTimeFormat("pt-PT", {
          timeZone: "Africa/Luanda",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).format(new Date());
        setHoraWat(`${agora} WAT`);
      } catch {
        setHoraWat("LUANDA · WAT");
      }
    };
    atualizarHora();
    const id = setInterval(atualizarHora, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (cooldownReenvio <= 0) return;
    const timer = setInterval(() => {
      setCooldownReenvio((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownReenvio]);

  useEffect(() => {
    if (desafio2fa) {
      const t = setTimeout(() => otpRefs.current[0]?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [desafio2fa]);

  function alternarTema() {
    setDark((prev) => {
      const novo = !prev;
      if (novo) {
        document.body.classList.remove("dark");
        document.body.classList.remove("light");
        localStorage.setItem("luandagate-theme", "dark");
      } else {
        document.body.classList.remove("dark");
        document.body.classList.add("light");
        localStorage.setItem("luandagate-theme", "light");
      }
      return novo;
    });
  }

  function atualizarDigitoOtp(idx: number, valorBruto: string) {
    const limpo = valorBruto.replace(/\D/g, "");
    setErro("");

    if (!limpo) {
      const arr = Array.from({ length: 6 }, (_, i) => codigo2fa[i] || "");
      arr[idx] = "";
      setCodigo2fa(arr.join("").trimEnd());
      return;
    }

    if (limpo.length > 1) {
      const chars = limpo.slice(0, 6).split("");
      const arr = Array.from({ length: 6 }, (_, i) => codigo2fa[i] || "");
      const inicio = limpo.length >= 6 ? 0 : idx;
      chars.forEach((ch, offset) => {
        if (inicio + offset < 6) arr[inicio + offset] = ch;
      });
      setCodigo2fa(arr.join(""));
      const prox = Math.min(5, inicio + chars.length);
      otpRefs.current[prox]?.focus();
      return;
    }

    const arr = Array.from({ length: 6 }, (_, i) => codigo2fa[i] || "");
    arr[idx] = limpo;
    setCodigo2fa(arr.join(""));
    if (idx < 5) otpRefs.current[idx + 1]?.focus();
  }

  function handleOtpKeyDown(idx: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace") {
      const atual = codigo2fa[idx] || "";
      if (!atual && idx > 0) {
        e.preventDefault();
        const arr = Array.from({ length: 6 }, (_, i) => codigo2fa[i] || "");
        arr[idx - 1] = "";
        setCodigo2fa(arr.join("").trimEnd());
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
    setCodigo2fa(texto);
    const prox = Math.min(5, texto.length - 1);
    if (prox >= 0) otpRefs.current[prox]?.focus();
  }

  async function reenviarCodigo2fa() {
    if (!desafio2fa || desafio2fa.metodo !== "email" || aReenviar || cooldownReenvio > 0) return;
    setErro("");
    setInfo2fa("");
    setAReenviar(true);
    try {
      const res = await fetch("/api/auth/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          acao: "reenviar_login",
          email: desafio2fa.email,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.erro || "Não foi possível reenviar o código.");
      setCodigo2fa("");
      setInfo2fa(data.mensagem || "Novo código enviado para o seu e-mail.");
      setCooldownReenvio(60);
      setTimeout(() => otpRefs.current[0]?.focus(), 40);
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setAReenviar(false);
    }
  }

  async function submeter2faLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!desafio2fa) return;
    const codigoLimpo = codigo2fa.replace(/\D/g, "").trim();
    if (codigoLimpo.length < 6) {
      setErro("Introduza os 6 dígitos do código de verificação.");
      return;
    }
    setErro("");
    setASubmeter(true);
    try {
      const res = await fetch("/api/auth/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          acao: "verificar_login",
          email: desafio2fa.email,
          codigo: codigoLimpo,
          lembrar,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.erro || "Código 2FA inválido ou expirado.");
      router.push("/");
      router.refresh();
    } catch (err) {
      setErro((err as Error).message);
      setASubmeter(false);
    }
  }

  async function submeterLogin(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setASubmeter(true);

    try {
      let res: Response | null = null;
      for (let tentativa = 0; tentativa < 2; tentativa++) {
        try {
          res = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({ email: email.trim(), senha, lembrar }),
          });
          if (![502, 503, 504].includes(res.status) || tentativa === 1) break;
        } catch (netErr) {
          if (tentativa === 1) throw netErr;
        }
        await new Promise((r) => setTimeout(r, 1500));
      }
      if (!res) throw new Error("Falha de ligação ao servidor.");

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.erro || "Credenciais inválidas. Verifique o email e palavra-passe.");
      }

      if (data.requer2fa) {
        const metodo = data.metodo === "email" ? "email" : "totp";
        setDesafio2fa({
          metodo,
          email: data.email || email.trim().toLowerCase(),
        });
        setCodigo2fa("");
        setInfo2fa(metodo === "email" ? "Código de 6 dígitos enviado para o seu e-mail." : "");
        setCooldownReenvio(metodo === "email" ? 60 : 0);
        setASubmeter(false);
        return;
      }

      router.push("/");
      router.refresh();
    } catch (err) {
      setErro((err as Error).message);
      setASubmeter(false);
    }
  }

  const passo2Ativo = Boolean(desafio2fa);
  const codigoPronto = codigo2fa.replace(/\D/g, "").length === 6;

  return (
    <div
      className="lg-auth-page"
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        padding: "72px 16px 28px",
        backgroundColor: "var(--bg)",
        backgroundImage: dark
          ? "radial-gradient(circle at 20% 15%, rgba(37, 99, 235, 0.14), transparent 45%), radial-gradient(circle at 80% 85%, rgba(16, 185, 129, 0.08), transparent 42%)"
          : "radial-gradient(circle at 18% 12%, rgba(37, 99, 235, 0.09), transparent 46%), radial-gradient(circle at 84% 88%, rgba(15, 23, 42, 0.05), transparent 42%)",
        position: "relative",
      }}
    >
      <style>{`
        @keyframes lgAuthSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .lg-auth-card {
          width: 100%;
          max-width: 860px;
          display: grid;
          grid-template-columns: 350px 1fr;
          border-radius: 14px;
          overflow: hidden;
          border: 1px solid var(--bd);
          background: var(--card);
          box-shadow: var(--shadow-hover);
        }
        .lg-auth-aside {
          position: relative;
          padding: 32px 28px 26px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 24px;
          color: #F8FAFC !important;
          background-color: #0F172A !important;
          background-image:
            radial-gradient(circle at 88% 12%, rgba(59, 130, 246, 0.28), transparent 52%),
            linear-gradient(155deg, #0F172A 0%, #111C38 54%, #172554 100%) !important;
          border-right: 1px solid rgba(148, 163, 184, 0.14);
        }
        .lg-auth-aside::before {
          content: "";
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(148, 163, 184, 0.06) 1px, transparent 1px),
            linear-gradient(90deg, rgba(148, 163, 184, 0.06) 1px, transparent 1px);
          background-size: 28px 28px;
          pointer-events: none;
        }
        .lg-auth-aside h2 {
          color: #FFFFFF !important;
        }
        .lg-auth-aside > * {
          position: relative;
          z-index: 1;
        }
        .lg-auth-main {
          padding: 34px 36px 32px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 20px;
          background: var(--card);
        }
        .lg-otp-grid {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 8px;
        }
        .lg-otp-cell {
          width: 100%;
          height: 48px;
          border-radius: 9px;
          border: 1px solid var(--bd);
          background: var(--input-bg, var(--bg-subtle));
          color: var(--txt-heading);
          text-align: center;
          font-family: "Source Code Pro", monospace;
          font-variant-numeric: tabular-nums;
          font-size: 20px;
          font-weight: 800;
          outline: none;
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }
        .lg-otp-cell:focus {
          border-color: var(--primary, var(--pri, #2563EB));
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.18);
        }
        .lg-otp-cell.has-error {
          border-color: rgba(239, 68, 68, 0.6);
        }
        @media (max-width: 780px) {
          .lg-auth-card {
            grid-template-columns: 1fr;
            max-width: 440px;
          }
          .lg-auth-aside {
            padding: 22px 20px 18px;
            gap: 14px;
            border-right: none;
            border-bottom: 1px solid rgba(148, 163, 184, 0.14);
          }
          .lg-auth-trust-list,
          .lg-auth-aside-copy {
            display: none !important;
          }
          .lg-auth-main {
            padding: 24px 20px 24px;
          }
          .lg-otp-cell {
            height: 44px;
            font-size: 18px;
          }
        }
      `}</style>

      {/* Alternador de tema discreto no canto superior direito */}
      <div style={{ position: "absolute", top: "20px", right: "24px" }}>
        <button
          type="button"
          onClick={alternarTema}
          className="sec"
          style={{
            height: "34px",
            padding: "0 12px",
            fontSize: "12px",
            fontWeight: 600,
            borderRadius: "9px",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          {dark ? <Icons.Sun /> : <Icons.Moon />}
          <span>{dark ? "Claro" : "Escuro"}</span>
        </button>
      </div>

      {/* Cartão Duplo de Autenticação */}
      <div className="lg-auth-card">
        {/* Coluna Esquerda: Marca & Selos de Segurança */}
        <div className="lg-auth-aside">
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-round.png"
                loading="eager"
                decoding="sync"
                alt="Luandagate"
                width={44}
                height={44}
                style={{
                  borderRadius: "12px",
                  boxShadow: "0 6px 18px rgba(0, 0, 0, 0.35)",
                  flexShrink: 0,
                }}
              />
              <div>
                <div style={{ fontSize: "15px", fontWeight: 800, color: "#FFFFFF", letterSpacing: "-0.2px", lineHeight: 1.2 }}>
                  Luandagate
                </div>
                <div
                  style={{
                    fontSize: "10px",
                    fontWeight: 700,
                    letterSpacing: "0.09em",
                    textTransform: "uppercase",
                    color: "#93C5FD",
                    marginTop: "2px",
                    fontFamily: '"Source Code Pro", monospace',
                  }}
                >
                  TRAVEL &amp; OPS CRM
                </div>
              </div>
            </div>

            <div className="lg-auth-aside-copy">
              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 800, color: "#FFFFFF", lineHeight: 1.3, letterSpacing: "-0.3px" }}>
                Acesso corporativo protegido em dois passos.
              </h2>
              <p style={{ margin: "8px 0 0", fontSize: "12.5px", color: "#94A3B8", lineHeight: 1.55 }}>
                Gestão integrada de bilhética aérea, vistos, alojamento, seguros e faturação B2B.
              </p>
            </div>
          </div>

          <div className="lg-auth-trust-list" style={{ display: "flex", flexDirection: "column", gap: "9px" }}>
            {[
              { titulo: "Encriptação TLS 1.3", desc: "Tráfego corporativo protegido" },
              { titulo: "2FA TOTP / E-mail", desc: "Validação em dois passos da sessão" },
              { titulo: "Registo de Auditoria", desc: "Controlo de acessos e operações" },
            ].map((item) => (
              <div
                key={item.titulo}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "10px",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: "rgba(15, 23, 42, 0.5)",
                  border: "1px solid rgba(148, 163, 184, 0.14)",
                }}
              >
                <span
                  style={{
                    width: "20px",
                    height: "20px",
                    borderRadius: "999px",
                    background: "rgba(16, 185, 129, 0.16)",
                    color: "#34D399",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    marginTop: "1px",
                  }}
                >
                  <Icons.Check />
                </span>
                <div>
                  <div style={{ fontSize: "12px", fontWeight: 700, color: "#F8FAFC", lineHeight: 1.25 }}>
                    {item.titulo}
                  </div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "2px" }}>
                    {item.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingTop: "14px",
              borderTop: "1px solid rgba(148, 163, 184, 0.14)",
              fontFamily: '"Source Code Pro", monospace',
              fontVariantNumeric: "tabular-nums",
              fontSize: "11px",
              color: "#94A3B8",
            }}
          >
            <span>LAD · NBJ</span>
            <span>{horaWat || "LUANDA · WAT"}</span>
          </div>
        </div>

        {/* Coluna Direita: Stepper + Formulário Login / 2FA */}
        <section className="lg-auth-main">
          {/* Indicador de Passos */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                padding: "4px 10px",
                borderRadius: "999px",
                fontSize: "11px",
                fontWeight: 700,
                background: passo2Ativo ? "rgba(16, 185, 129, 0.14)" : "rgba(37, 99, 235, 0.14)",
                color: passo2Ativo ? "var(--status-pago-txt, #10B981)" : "var(--primary, var(--pri, #3B82F6))",
                border: passo2Ativo ? "1px solid rgba(16, 185, 129, 0.3)" : "1px solid rgba(37, 99, 235, 0.3)",
                whiteSpace: "nowrap",
              }}
            >
              {passo2Ativo ? (
                <Icons.Check />
              ) : (
                <span style={{ fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>01</span>
              )}
              <span>Credenciais</span>
            </span>

            <div style={{ flex: 1, height: "1px", background: "var(--bd)" }} />

            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                padding: "4px 10px",
                borderRadius: "999px",
                fontSize: "11px",
                fontWeight: 700,
                background: passo2Ativo ? "rgba(37, 99, 235, 0.14)" : "var(--input-bg, var(--bg-subtle))",
                color: passo2Ativo ? "var(--primary, var(--pri, #3B82F6))" : "var(--mut)",
                border: passo2Ativo ? "1px solid rgba(37, 99, 235, 0.3)" : "1px solid var(--bd)",
                whiteSpace: "nowrap",
              }}
            >
              <span style={{ fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>02</span>
              <span>Verificação 2FA</span>
            </span>
          </div>

          {!desafio2fa ? (
            <>
              <div>
                <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 800, color: "var(--txt-heading)", letterSpacing: "-0.35px" }}>
                  Luandagate CRM
                </h1>
                <p style={{ margin: "5px 0 0", fontSize: "13px", color: "var(--mut)", lineHeight: 1.45 }}>
                  Introduza as suas credenciais corporativas para aceder à plataforma.
                </p>
              </div>

              {erro && (
                <div
                  className="alert-banner"
                  style={{
                    margin: 0,
                    fontSize: "12px",
                    padding: "10px 12px",
                    borderRadius: "9px",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "8px",
                    lineHeight: 1.4,
                  }}
                >
                  <Icons.Alert />
                  <span>{erro}</span>
                </div>
              )}

              <form onSubmit={submeterLogin} noValidate style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
                <div className="input-field-group">
                  <label className="input-field-label">Email Corporativo</label>
                  <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                    <span style={{ position: "absolute", left: "12px", color: "var(--mut)", display: "flex", pointerEvents: "none" }}>
                      <Icons.Mail />
                    </span>
                    <input
                      className="text-input"
                      style={{
                        height: "38px",
                        borderRadius: "9px",
                        paddingLeft: "36px",
                        fontFamily: '"Source Code Pro", monospace',
                        fontSize: "12.5px",
                      }}
                      type="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (erro) setErro("");
                      }}
                      placeholder="demo@exemplo.ao"
                      autoComplete="email"
                    />
                  </div>
                </div>

                <div className="input-field-group">
                  <label className="input-field-label">Palavra-passe</label>
                  <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                    <span style={{ position: "absolute", left: "12px", color: "var(--mut)", display: "flex", pointerEvents: "none" }}>
                      <Icons.Lock />
                    </span>
                    <input
                      className="text-input"
                      style={{
                        height: "38px",
                        borderRadius: "9px",
                        paddingLeft: "36px",
                        paddingRight: "54px",
                      }}
                      type={mostrarSenha ? "text" : "password"}
                      required
                      value={senha}
                      onChange={(e) => {
                        setSenha(e.target.value);
                        if (erro) setErro("");
                      }}
                      placeholder="••••••••"
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setMostrarSenha((v) => !v)}
                      aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                      style={{
                        position: "absolute",
                        right: "10px",
                        top: "50%",
                        transform: "translateY(-50%)",
                        background: "transparent",
                        border: "none",
                        cursor: "pointer",
                        fontSize: "11.5px",
                        fontWeight: 600,
                        color: "var(--mut)",
                      }}
                    >
                      {mostrarSenha ? "Ocultar" : "Ver"}
                    </button>
                  </div>
                </div>

                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontSize: "12.5px",
                    color: "var(--mut)",
                    cursor: "pointer",
                    userSelect: "none",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={lembrar}
                    onChange={(e) => setLembrar(e.target.checked)}
                    style={{ width: "15px", height: "15px", accentColor: "var(--pri)", cursor: "pointer" }}
                  />
                  <span>
                    Manter sessão iniciada neste dispositivo (
                    <span style={{ fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>30</span> dias)
                  </span>
                </label>

                <button
                  type="submit"
                  className={`pri${aSubmeter ? " is-loading" : ""}`}
                  disabled={aSubmeter}
                  style={{
                    width: "100%",
                    height: "38px",
                    borderRadius: "9px",
                    marginTop: "4px",
                    fontSize: "13px",
                    fontWeight: 700,
                    justifyContent: "center",
                    gap: "8px",
                  }}
                >
                  {aSubmeter && <Icons.Loader />}
                  <span>{aSubmeter ? "A autenticar..." : "Iniciar Sessão"}</span>
                  {!aSubmeter && <Icons.ArrowRight />}
                </button>
              </form>
            </>
          ) : (
            <>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  disabled={aSubmeter || aReenviar}
                  onClick={() => {
                    setDesafio2fa(null);
                    setCodigo2fa("");
                    setInfo2fa("");
                    setCooldownReenvio(0);
                    setErro("");
                  }}
                  style={{
                    background: "transparent",
                    border: "none",
                    padding: 0,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "var(--mut)",
                    cursor: aSubmeter || aReenviar ? "not-allowed" : "pointer",
                  }}
                >
                  <Icons.ArrowLeft />
                  <span>Alterar conta</span>
                </button>

                <span
                  title={desafio2fa.email}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "3px 9px",
                    borderRadius: "999px",
                    border: "1px solid var(--bd)",
                    background: "var(--input-bg, var(--bg-subtle))",
                    fontSize: "11px",
                    color: "var(--txt)",
                    fontFamily: '"Source Code Pro", monospace',
                  }}
                >
                  <Icons.Mail />
                  <span>{mascararEmail(desafio2fa.email)}</span>
                </span>
              </div>

              <div>
                <h1 style={{ margin: 0, fontSize: "21px", fontWeight: 800, color: "var(--txt-heading)", letterSpacing: "-0.35px" }}>
                  Verificação em Dois Passos
                </h1>
                <p style={{ margin: "5px 0 0", fontSize: "13px", color: "var(--mut)", lineHeight: 1.45 }}>
                  {desafio2fa.metodo === "totp"
                    ? "Introduza o código de 6 dígitos gerado pela sua app autenticadora."
                    : "Introduza o código de 6 dígitos enviado para o seu e-mail corporativo."}
                </p>
              </div>

              {erro && (
                <div
                  className="alert-banner"
                  style={{
                    margin: 0,
                    fontSize: "12px",
                    padding: "10px 12px",
                    borderRadius: "9px",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "8px",
                    lineHeight: 1.4,
                  }}
                >
                  <Icons.Alert />
                  <span>{erro}</span>
                </div>
              )}

              {info2fa && !erro && (
                <div
                  style={{
                    padding: "9px 12px",
                    borderRadius: "9px",
                    border: "1px solid rgba(37, 99, 235, 0.28)",
                    background: "rgba(37, 99, 235, 0.08)",
                    fontSize: "12px",
                    color: "var(--primary, var(--pri, #3B82F6))",
                    fontWeight: 600,
                    lineHeight: 1.4,
                  }}
                >
                  {info2fa}
                </div>
              )}

              <form onSubmit={submeter2faLogin} style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
                <div className="lg-otp-grid" onPaste={handleOtpPaste}>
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
                      aria-label={`Dígito ${idx + 1} do código 2FA`}
                      className={`lg-otp-cell${erro ? " has-error" : ""}`}
                      value={codigo2fa[idx] || ""}
                      onChange={(e) => atualizarDigitoOtp(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      disabled={aSubmeter}
                    />
                  ))}
                </div>

                {desafio2fa.metodo === "email" && (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap", fontSize: "12px" }}>
                    <span style={{ color: "var(--mut)" }}>
                      {cooldownReenvio > 0 ? (
                        <>
                          Reenvio disponível em{" "}
                          <strong style={{ color: "var(--txt-heading)", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                            {formatarTimer(cooldownReenvio)}
                          </strong>
                        </>
                      ) : (
                        "Não recebeu o código?"
                      )}
                    </span>

                    <button
                      type="button"
                      disabled={aSubmeter || aReenviar || cooldownReenvio > 0}
                      onClick={reenviarCodigo2fa}
                      style={{
                        background: "transparent",
                        border: "none",
                        padding: 0,
                        fontSize: "12px",
                        fontWeight: 700,
                        color: cooldownReenvio > 0 ? "var(--mut)" : "var(--primary, var(--pri, #3B82F6))",
                        cursor: aSubmeter || aReenviar || cooldownReenvio > 0 ? "not-allowed" : "pointer",
                        opacity: cooldownReenvio > 0 ? 0.65 : 1,
                      }}
                    >
                      {aReenviar ? "A reenviar..." : "Reenviar código"}
                    </button>
                  </div>
                )}

                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontSize: "12.5px",
                    color: "var(--mut)",
                    cursor: "pointer",
                    userSelect: "none",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={lembrar}
                    onChange={(e) => setLembrar(e.target.checked)}
                    style={{ width: "15px", height: "15px", accentColor: "var(--pri)", cursor: "pointer" }}
                  />
                  <span>
                    Confiar neste navegador por{" "}
                    <span style={{ fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>30</span> dias
                  </span>
                </label>

                <button
                  type="submit"
                  className={`pri${aSubmeter ? " is-loading" : ""}`}
                  disabled={aSubmeter || !codigoPronto}
                  style={{
                    width: "100%",
                    height: "38px",
                    borderRadius: "9px",
                    fontSize: "13px",
                    fontWeight: 700,
                    justifyContent: "center",
                    gap: "8px",
                  }}
                >
                  {aSubmeter && <Icons.Loader />}
                  <span>{aSubmeter ? "A verificar código..." : "Confirmar e Entrar"}</span>
                  {!aSubmeter && <Icons.ArrowRight />}
                </button>
              </form>
            </>
          )}
        </section>
      </div>

      <footer style={{ marginTop: "20px", fontSize: "11.5px", color: "var(--mut)", textAlign: "center" }}>
        Ambiente seguro exclusivo para colaboradores Luandagate · Luanda, Angola
      </footer>
    </div>
  );
}

"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const Icons = {
  Lock: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  ),
  Key: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="7.5" cy="15.5" r="5.5" />
      <path d="m21 2-9.6 9.6" />
      <path d="m15.5 7.5 3 3L22 7l-3-3" />
    </svg>
  ),
  CheckCircle: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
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
  ArrowRight: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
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

export default function TrocarSenhaPage() {
  const router = useRouter();
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [mostrarSenhas, setMostrarSenhas] = useState(false);
  const [erro, setErro] = useState("");
  const [aSubmeter, setASubmeter] = useState(false);
  const [dark, setDark] = useState(true);
  const [horaWat, setHoraWat] = useState("");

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

  async function submeterTroca(e: React.FormEvent) {
    e.preventDefault();
    setErro("");

    if (!senhaAtual || !novaSenha || !confirmarSenha) {
      setErro("Preencha todos os campos obrigatórios.");
      return;
    }

    if (novaSenha.length < 6) {
      setErro("A nova palavra-passe deve ter no mínimo 6 caracteres.");
      return;
    }

    if (novaSenha !== confirmarSenha) {
      setErro("A confirmação não coincide com a nova palavra-passe.");
      return;
    }

    if (novaSenha === senhaAtual) {
      setErro("A nova palavra-passe deve ser diferente da atual.");
      return;
    }

    setASubmeter(true);
    try {
      const res = await fetch("/api/auth/trocar-senha", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ senhaAtual, novaSenha }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.erro || "Não foi possível atualizar a palavra-passe.");
      }

      router.push("/");
      router.refresh();
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setASubmeter(false);
    }
  }

  const temMinimo = novaSenha.length >= 6;
  const diferenteAtual = novaSenha.length > 0 && senhaAtual.length > 0 && novaSenha !== senhaAtual;
  const senhasCoincidem = confirmarSenha.length > 0 && novaSenha === confirmarSenha;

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
          gap: 18px;
          background: var(--card);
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

      {/* Cartão Duplo de Primeiro Acesso / Troca de Senha */}
      <div className="lg-auth-card">
        {/* Coluna Esquerda: Marca & Política de Segurança */}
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
                Proteja a sua conta antes de começar.
              </h2>
              <p style={{ margin: "8px 0 0", fontSize: "12.5px", color: "#94A3B8", lineHeight: 1.55 }}>
                Por política de segurança corporativa, substitua a palavra-passe temporária por uma credencial pessoal e exclusiva.
              </p>
            </div>
          </div>

          <div className="lg-auth-trust-list" style={{ display: "flex", flexDirection: "column", gap: "9px" }}>
            {[
              { titulo: "Primeiro Acesso Seguro", desc: "Atualização obrigatória da senha inicial" },
              { titulo: "Encriptação TLS 1.3", desc: "Credenciais protegidas de ponta a ponta" },
              { titulo: "Sessão & Auditoria", desc: "Acesso imediato ao CRM após confirmação" },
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

        {/* Coluna Direita: Stepper + Formulário de Nova Senha */}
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
                background: "rgba(16, 185, 129, 0.14)",
                color: "var(--status-pago-txt, #10B981)",
                border: "1px solid rgba(16, 185, 129, 0.3)",
                whiteSpace: "nowrap",
              }}
            >
              <Icons.Check />
              <span>Sessão Iniciada</span>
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
                background: "rgba(37, 99, 235, 0.14)",
                color: "var(--primary, var(--pri, #3B82F6))",
                border: "1px solid rgba(37, 99, 235, 0.3)",
                whiteSpace: "nowrap",
              }}
            >
              <span style={{ fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>02</span>
              <span>Nova Palavra-passe</span>
            </span>
          </div>

          <div>
            <h1 style={{ margin: 0, fontSize: "21px", fontWeight: 800, color: "var(--txt-heading)", letterSpacing: "-0.35px" }}>
              Segurança da Conta
            </h1>
            <p style={{ margin: "5px 0 0", fontSize: "13px", color: "var(--mut)", lineHeight: 1.45 }}>
              Defina uma nova palavra-passe pessoal para o seu utilizador.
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

          <form onSubmit={submeterTroca} noValidate style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div className="input-field-group">
              <label className="input-field-label">Palavra-passe Atual</label>
              <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                <span style={{ position: "absolute", left: "12px", color: "var(--mut)", display: "flex", pointerEvents: "none" }}>
                  <Icons.Lock />
                </span>
                <input
                  className="text-input"
                  style={{ height: "38px", borderRadius: "9px", paddingLeft: "36px" }}
                  type={mostrarSenhas ? "text" : "password"}
                  required
                  value={senhaAtual}
                  onChange={(e) => {
                    setSenhaAtual(e.target.value);
                    if (erro) setErro("");
                  }}
                  placeholder="Introduza a sua senha atual"
                  autoComplete="current-password"
                />
              </div>
            </div>

            <div className="input-field-group">
              <label className="input-field-label">Nova Palavra-passe</label>
              <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                <span style={{ position: "absolute", left: "12px", color: "var(--mut)", display: "flex", pointerEvents: "none" }}>
                  <Icons.Key />
                </span>
                <input
                  className="text-input"
                  style={{ height: "38px", borderRadius: "9px", paddingLeft: "36px" }}
                  type={mostrarSenhas ? "text" : "password"}
                  required
                  value={novaSenha}
                  onChange={(e) => {
                    setNovaSenha(e.target.value);
                    if (erro) setErro("");
                  }}
                  placeholder="Mínimo de 6 caracteres"
                  autoComplete="new-password"
                />
              </div>
            </div>

            <div className="input-field-group">
              <label className="input-field-label">Confirmar Nova Palavra-passe</label>
              <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                <span style={{ position: "absolute", left: "12px", color: "var(--mut)", display: "flex", pointerEvents: "none" }}>
                  <Icons.CheckCircle />
                </span>
                <input
                  className="text-input"
                  style={{ height: "38px", borderRadius: "9px", paddingLeft: "36px", paddingRight: "54px" }}
                  type={mostrarSenhas ? "text" : "password"}
                  required
                  value={confirmarSenha}
                  onChange={(e) => {
                    setConfirmarSenha(e.target.value);
                    if (erro) setErro("");
                  }}
                  placeholder="Repita a nova senha"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenhas((v) => !v)}
                  aria-label={mostrarSenhas ? "Ocultar senhas" : "Mostrar senhas"}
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
                  {mostrarSenhas ? "Ocultar" : "Ver"}
                </button>
              </div>
            </div>

            {/* Indicadores em tempo real dos requisitos */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "-2px" }}>
              {[
                { ok: temMinimo, rotulo: "6+ caracteres" },
                { ok: diferenteAtual, rotulo: "Diferente da atual" },
                { ok: senhasCoincidem, rotulo: "Confirmação igual" },
              ].map((req) => (
                <span
                  key={req.rotulo}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    padding: "3px 8px",
                    borderRadius: "999px",
                    fontSize: "11px",
                    fontWeight: 600,
                    border: req.ok ? "1px solid rgba(16, 185, 129, 0.35)" : "1px solid var(--bd)",
                    background: req.ok ? "rgba(16, 185, 129, 0.12)" : "var(--input-bg, var(--bg-subtle))",
                    color: req.ok ? "var(--status-pago-txt, #10B981)" : "var(--mut)",
                  }}
                >
                  <span
                    style={{
                      width: "6px",
                      height: "6px",
                      borderRadius: "50%",
                      background: req.ok ? "var(--status-pago-txt, #10B981)" : "var(--mut)",
                      opacity: req.ok ? 1 : 0.45,
                    }}
                  />
                  <span>{req.rotulo}</span>
                </span>
              ))}
            </div>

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
              <span>{aSubmeter ? "A guardar..." : "Guardar e Entrar"}</span>
              {!aSubmeter && <Icons.ArrowRight />}
            </button>
          </form>
        </section>
      </div>

      <footer style={{ marginTop: "20px", fontSize: "11.5px", color: "var(--mut)", textAlign: "center" }}>
        A nova senha será exigida nos próximos inícios de sessão · Luandagate, Angola
      </footer>
    </div>
  );
}

"use client";
import { limparTodoCacheCrm } from "@/lib/query-client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import Link from "next/link";

type PerfilCache = {
  nome?: string;
  email?: string;
  perfil?: string;
  cargo?: string;
  departamento?: string;
  corAvatar?: string;
  corBanner?: string;
  avatarUrl?: string;
};

const TEMAS_BANNER = [
  { id: "azul", nome: "Azul Luandagate", gradiente: "linear-gradient(135deg, #2563EB 0%, #1D4ED8 55%, #0F172A 100%)", destaque: "#2563EB" },
  { id: "indigo", nome: "Índigo Noite", gradiente: "linear-gradient(135deg, #4F46E5 0%, #312E81 60%, #090D16 100%)", destaque: "#4F46E5" },
  { id: "esmeralda", nome: "Esmeralda", gradiente: "linear-gradient(135deg, #059669 0%, #065F46 58%, #06281E 100%)", destaque: "#059669" },
  { id: "grafite", nome: "Grafite Executivo", gradiente: "linear-gradient(135deg, #334155 0%, #1E293B 58%, #090D16 100%)", destaque: "#475569" },
  { id: "ambar", nome: "Âmbar Real", gradiente: "linear-gradient(135deg, #D97706 0%, #92400E 58%, #1C1105 100%)", destaque: "#D97706" },
  { id: "bordo", nome: "Bordô", gradiente: "linear-gradient(135deg, #BE123C 0%, #881337 58%, #1F0710 100%)", destaque: "#BE123C" },
];

async function otimizarFotoPerfil(file: File): Promise<Blob> {
  return new Promise((resolve) => {
    const img = new window.Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const max = 480;
      const escala = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.round(img.width * escala);
      const h = Math.round(img.height * escala);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob(
        (blob) => resolve(blob || file),
        "image/jpeg",
        0.88
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

const STORAGE_KEY = "lg_perfil_cache_v1";
let cachePerfilMemoria: PerfilCache | null = null;

function preCarregarImagem(url?: string) {
  if (!url || typeof window === "undefined") return;
  const img = new window.Image();
  img.src = url;
}

const Icons = {
  Passport: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
      <circle cx="12" cy="10" r="3" />
      <path d="M8 18h8" />
    </svg>
  ),
  ShieldCheck: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
  Hotel: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 22v-6.57" />
      <path d="M12 11h.01" />
      <path d="M12 7h.01" />
      <path d="M14 15.43V22" />
      <path d="M15 16a5 5 0 0 0-6 0" />
      <path d="M16 11h.01" />
      <path d="M16 7h.01" />
      <path d="M8 11h.01" />
      <path d="M8 7h.01" />
      <rect x="4" y="2" width="16" height="20" rx="2" />
    </svg>
  ),
  Wallet: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
      <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
      <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
    </svg>
  ),
  Settings: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  Key: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="7.5" cy="15.5" r="5.5" />
      <path d="m21 2-9.6 9.6" />
      <path d="m15.5 7.5 3 3L22 7l-3-3" />
    </svg>
  ),
  Sun: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  ),
  Logout: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" x2="9" y1="12" y2="12" />
    </svg>
  ),
  ChevronDown: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 9 6 6 6-6" />
    </svg>
  ),
};

export default function MenuUtilizador({
  nome,
  perfil,
  temaEscuro,
  onAlternarTema,
}: {
  nome: string;
  perfil: "supervisor" | "agente" | string;
  temaEscuro?: boolean;
  onAlternarTema?: () => void;
}) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [fotoAmpliada, setFotoAmpliada] = useState(false);
  const [erroAvatarImg, setErroAvatarImg] = useState(false);
  const [editandoPerfil, setEditandoPerfil] = useState(false);
  const [aGuardarPerfil, setAGuardarPerfil] = useState(false);
  const [erroPerfil, setErroPerfil] = useState("");
  const fotoInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [temaInterno, setTemaInterno] = useState(true);
  const [dadosPerfil, setDadosPerfil] = useState<PerfilCache>({});

  // Aplica o cache antes da pintura do navegador (0ms sem flash de iniciais ao mudar de aba)
  useLayoutEffect(() => {
    if (cachePerfilMemoria) {
      setDadosPerfil(cachePerfilMemoria);
      return;
    }
    try {
      const salvo = sessionStorage.getItem(STORAGE_KEY);
      if (salvo) {
        const parsed = JSON.parse(salvo) as PerfilCache;
        cachePerfilMemoria = parsed;
        setDadosPerfil(parsed);
        preCarregarImagem(parsed.avatarUrl);
      }
    } catch {}
  }, []);

  useEffect(() => {
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr) setTemaInterno(attr !== "light");
  }, []);

  useEffect(() => {
    let ativo = true;
    async function carregarPerfil(forcar = false) {
      try {
        if (forcar) {
          cachePerfilMemoria = null;
          try { sessionStorage.removeItem(STORAGE_KEY); } catch {}
          void limparTodoCacheCrm();
        }
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (res.ok && ativo) {
          const d = await res.json();
          const novoPerfil: PerfilCache = {
            nome: d.nome,
            email: d.email,
            perfil: d.perfil,
            cargo: d.cargo,
            departamento: d.departamento,
            corAvatar: d.corAvatar,
            corBanner: d.corBanner,
            avatarUrl: d.avatarUrl,
          };
          cachePerfilMemoria = novoPerfil;
          try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(novoPerfil));
          } catch {}
          preCarregarImagem(d.avatarUrl);
          setDadosPerfil(novoPerfil);
        }
      } catch {
        // Mantém cache em caso de falha de rede
      }
    }

    carregarPerfil(false);
    const onAtualizado = () => carregarPerfil(true);
    window.addEventListener("perfil-atualizado", onAtualizado);
    return () => {
      ativo = false;
      window.removeEventListener("perfil-atualizado", onAtualizado);
    };
  }, []);

  useEffect(() => {
    function handleClickFora(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAberto(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setFotoAmpliada(false);
        setAberto(false);
      }
    }
    document.addEventListener("mousedown", handleClickFora);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickFora);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  async function sair() {
    cachePerfilMemoria = null;
    try { sessionStorage.removeItem(STORAGE_KEY); } catch {}
          void limparTodoCacheCrm();
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }


  useEffect(() => {
    const lerTemaAtual = () => {
      const salvo = localStorage.getItem("luandagate-theme") || localStorage.getItem("lg-theme");
      const isLight = salvo === "light" || document.body.classList.contains("light");
      document.body.classList.toggle("light", isLight);
      setTemaInterno(!isLight);
    };
    lerTemaAtual();
    window.addEventListener("luandagate-theme-change", lerTemaAtual);
    return () => window.removeEventListener("luandagate-theme-change", lerTemaAtual);
  }, []);

  function dispararTransicaoCircularTema(evento?: React.MouseEvent<HTMLButtonElement>) {
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    const reduzMovimento =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!doc.startViewTransition || reduzMovimento) {
      alternarTemaLocal();
      return;
    }

    const x = evento && evento.clientX > 0 ? evento.clientX : window.innerWidth - 48;
    const y = evento && evento.clientY > 0 ? evento.clientY : 28;
    const raioFinal = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transicao = doc.startViewTransition(() => {
      alternarTemaLocal();
    });

    transicao.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${raioFinal}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 380,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      })
      .catch(() => {});
  }

  function alternarTemaLocal() {
    const proximoEscuro = !escuroAtivo;
    setTemaInterno(proximoEscuro);
    document.body.classList.toggle("light", !proximoEscuro);
    document.documentElement.setAttribute("data-theme", proximoEscuro ? "dark" : "light");
    try {
      localStorage.setItem("luandagate-theme", proximoEscuro ? "dark" : "light");
      localStorage.setItem("lg-theme", proximoEscuro ? "dark" : "light");
      window.dispatchEvent(new Event("luandagate-theme-change"));
    } catch {}
    if (onAlternarTema) {
      onAlternarTema();
    }
  }

  function atualizarCacheLocalPerfil(parcial: Partial<PerfilCache>, notificarServidor = false) {
    setDadosPerfil((prev) => {
      const proximo = { ...prev, ...parcial };
      cachePerfilMemoria = proximo;
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(proximo));
      } catch {}
      return proximo;
    });
    if (notificarServidor) {
      window.dispatchEvent(new Event("perfil-atualizado"));
    }
  }

  async function handleTrocarFotoPerfil(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErroPerfil("");
    setAGuardarPerfil(true);
    try {
      const otimizada = await otimizarFotoPerfil(file);
      const fd = new FormData();
      fd.append("file", otimizada, "avatar.jpg");
      const res = await fetch("/api/auth/perfil", {
        method: "POST",
        body: fd,
      });
      const d = await res.json();
      if (!res.ok) {
        setErroPerfil(d.erro || "Não foi possível atualizar a foto.");
        return;
      }
      setErroAvatarImg(false);
      preCarregarImagem(d.avatarUrl);
      atualizarCacheLocalPerfil({ avatarUrl: d.avatarUrl });
    } catch {
      setErroPerfil("Falha de ligação ao enviar foto.");
    } finally {
      setAGuardarPerfil(false);
      if (fotoInputRef.current) fotoInputRef.current.value = "";
    }
  }

  async function handleRemoverFotoPerfil() {
    setErroPerfil("");
    setAGuardarPerfil(true);
    try {
      const res = await fetch("/api/auth/perfil", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl: "" }),
      });
      if (res.ok) {
        atualizarCacheLocalPerfil({ avatarUrl: "" });
      }
    } catch {
      setErroPerfil("Falha ao remover foto.");
    } finally {
      setAGuardarPerfil(false);
    }
  }

  async function handleSelecionarCorBanner(tema: (typeof TEMAS_BANNER)[number]) {
    setErroPerfil("");
    atualizarCacheLocalPerfil({ corBanner: tema.id, corAvatar: tema.destaque });
    try {
      await fetch("/api/auth/perfil", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ corBanner: tema.id, corAvatar: tema.destaque }),
      });
    } catch {}
  }

  const escuroAtivo = typeof temaEscuro === "boolean" ? temaEscuro : temaInterno;
  const perfilAtivo = dadosPerfil.perfil || perfil;
  const isSupervisor = perfilAtivo === "supervisor";
  const nomeExibicao = dadosPerfil.nome || nome;
  const corExibicao = dadosPerfil.corAvatar || (isSupervisor ? "var(--pri)" : "var(--status-pago-dot)");
  const cargoExibicao = dadosPerfil.cargo || (isSupervisor ? "Supervisor" : "Agente");
  const avatarUrlExibicao = !erroAvatarImg ? (dadosPerfil.avatarUrl || "") : "";
  const temaBannerAtivo =
    TEMAS_BANNER.find((t) => t.id === dadosPerfil.corBanner) ||
    TEMAS_BANNER.find((t) => t.destaque.toLowerCase() === String(dadosPerfil.corAvatar || "").toLowerCase()) ||
    TEMAS_BANNER[0];

  const iniciais = (() => {
    const partes = (nomeExibicao || "U").trim().split(/\s+/);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
  })();

  return (
    <div style={{ position: "relative" }} ref={menuRef}>
      <input
        ref={fotoInputRef}
        type="file"
        accept="image/*"
        onChange={handleTrocarFotoPerfil}
        style={{ display: "none" }}
      />
      <button
        type="button"
        onClick={() => setAberto(!aberto)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          height: "36px",
          padding: "0 10px 0 5px",
          borderRadius: "10px",
          backgroundColor: aberto ? "var(--card-hover)" : "var(--bg-subtle)",
          border: `1px solid ${aberto ? "var(--bd-focus)" : "var(--bd)"}`,
          cursor: "pointer",
          transition: "all 0.18s cubic-bezier(0.22, 1, 0.36, 1)",
          color: "var(--txt-heading)",
          whiteSpace: "nowrap",
          flexShrink: 0,
        }}
        title="Definições e Perfil"
      >
        <div
          style={{
            width: "26px",
            height: "26px",
            borderRadius: "7px",
            backgroundColor: corExibicao,
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "11px",
            fontWeight: 800,
            flexShrink: 0,
            overflow: "hidden",
          }}
        >
          {avatarUrlExibicao ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={avatarUrlExibicao}
              alt={nomeExibicao}
              onError={() => setErroAvatarImg(true)}
              decoding="sync"
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          ) : (
            iniciais
          )}
        </div>

        <div className="menu-user-text" style={{ display: "flex", flexDirection: "column", textAlign: "left", lineHeight: 1.15, whiteSpace: "nowrap" }}>
          <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--txt-heading)" }}>
            {nomeExibicao}
          </span>
          <span style={{ fontSize: "10px", color: "var(--mut)" }}>
            {cargoExibicao}
          </span>
        </div>

        <span style={{ color: "var(--mut)", display: "flex", marginLeft: "2px", transform: aberto ? "rotate(180deg)" : "none", transition: "transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)" }}>
          <Icons.ChevronDown />
        </span>
      </button>

      {aberto && (
        <div
          className="dropdown-smooth-enter"
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            right: 0,
            width: "min(284px, calc(100vw - 24px))",
            background: "var(--card)",
            border: "1px solid var(--bd)",
            borderRadius: "14px",
            boxShadow: "var(--shadow-hover)",
            padding: "8px",
            display: "flex",
            flexDirection: "column",
            gap: "2px",
            zIndex: 1000,
          }}
        >
          <div style={{ background: "var(--input-bg)", border: "1px solid var(--bd)", borderRadius: "12px", overflow: "hidden", marginBottom: "6px" }}>
            {/* Capa / Cabeçalho do Perfil */}
            <div
              style={{
                height: "68px",
                background: temaBannerAtivo.gradiente,
                position: "relative",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                padding: "8px 10px",
                transition: "background 0.25s ease",
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setErroPerfil("");
                  setEditandoPerfil((v) => !v);
                }}
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  padding: "3px 8px",
                  borderRadius: "999px",
                  background: editandoPerfil ? "#ffffff" : "rgba(13, 19, 31, 0.58)",
                  color: editandoPerfil ? "#0F172A" : "#ffffff",
                  border: "1px solid rgba(255, 255, 255, 0.25)",
                  backdropFilter: "blur(4px)",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
                title="Editar foto e cor do banner"
              >
                <span>{editandoPerfil ? "Concluir" : "Personalizar"}</span>
              </button>

              <span
                style={{
                  fontSize: "9.5px",
                  fontWeight: 800,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  padding: "3px 8px",
                  borderRadius: "999px",
                  background: "rgba(13, 19, 31, 0.58)",
                  color: "#ffffff",
                  border: "1px solid rgba(255, 255, 255, 0.22)",
                  backdropFilter: "blur(4px)",
                }}
              >
                {perfilAtivo}
              </span>
            </div>

            {/* Avatar em destaque sobreposto + Detalhes */}
            <div style={{ padding: "0 12px 12px 12px", position: "relative" }}>
              

              <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginTop: "-30px", marginBottom: "8px" }}>
                <div style={{ position: "relative" }}>
                  <button
                    type="button"
                    onClick={() => {
                      if (editandoPerfil) {
                        fotoInputRef.current?.click();
                      } else {
                        setAberto(false);
                        setFotoAmpliada(true);
                      }
                    }}
                    title={editandoPerfil ? "Clique para escolher nova foto" : "Clique para expandir foto de perfil"}
                    style={{
                      width: "60px",
                      height: "60px",
                      borderRadius: "15px",
                      border: "3px solid var(--card)",
                      backgroundColor: corExibicao,
                      color: "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "19px",
                      fontWeight: 800,
                      overflow: "hidden",
                      cursor: editandoPerfil ? "pointer" : "zoom-in",
                      padding: 0,
                      boxShadow: "0 6px 16px rgba(0, 0, 0, 0.28)",
                      transition: "transform 0.16s ease",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.04)")}
                    onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
                  >
                    {avatarUrlExibicao ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
              src={avatarUrlExibicao}
              alt={nomeExibicao}
              onError={() => setErroAvatarImg(true)}
                        style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center top", display: "block" }}
                      />
                    ) : (
                      iniciais
                    )}
                  </button>

                  {/* Botão rápido de câmara no canto do avatar */}
                  <button
                    type="button"
                    onClick={() => fotoInputRef.current?.click()}
                    disabled={aGuardarPerfil}
                    title="Alterar foto de perfil"
                    style={{
                      position: "absolute",
                      right: "-4px",
                      bottom: "-4px",
                      width: "22px",
                      height: "22px",
                      borderRadius: "999px",
                      background: "var(--card)",
                      border: "1.5px solid var(--bd)",
                      color: "var(--txt-heading)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      padding: 0,
                      boxShadow: "0 2px 6px rgba(0,0,0,0.25)",
                    }}
                  >
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                      <circle cx="12" cy="13" r="3" />
                    </svg>
                  </button>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <button
                    type="button"
                    onClick={() => {
                      setAberto(false);
                      setFotoAmpliada(true);
                    }}
                    style={{
                      fontSize: "10.5px",
                      fontWeight: 600,
                      color: "var(--mut)",
                      background: "var(--card)",
                      border: "1px solid var(--bd)",
                      borderRadius: "7px",
                      padding: "3px 8px",
                      cursor: "pointer",
                    }}
                  >
                    Ver foto
                  </button>
                </div>
              </div>

              <div style={{ fontSize: "14px", fontWeight: 800, color: "var(--txt-heading)", lineHeight: 1.25 }}>
                {nomeExibicao}
              </div>
              {dadosPerfil.cargo && (
                <div style={{ fontSize: "11.5px", color: "var(--mut)", marginTop: "2px", lineHeight: 1.35 }}>
                  {dadosPerfil.cargo}{dadosPerfil.departamento ? ` · ${dadosPerfil.departamento}` : ""}
                </div>
              )}
              {dadosPerfil.email && (
                <div style={{ fontSize: "11px", color: "var(--mut)", marginTop: "3px", fontFamily: "\"Source Code Pro\", monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {dadosPerfil.email}
                </div>
              )}

              {/* Painel Inline de Edição de Foto & Cor do Banner */}
              {editandoPerfil && (
                <div
                  style={{
                    marginTop: "10px",
                    paddingTop: "10px",
                    borderTop: "1px solid var(--bd)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "10px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--mut)", marginBottom: "6px" }}>
                      Foto de Perfil
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <button
                        type="button"
                        disabled={aGuardarPerfil}
                        onClick={() => fotoInputRef.current?.click()}
                        style={{
                          flex: 1,
                          height: "28px",
                          fontSize: "11px",
                          fontWeight: 700,
                          borderRadius: "7px",
                          border: "1px solid var(--bd-focus)",
                          background: "var(--card)",
                          color: "var(--primary)",
                          cursor: "pointer",
                        }}
                      >
                        {aGuardarPerfil ? "A guardar..." : avatarUrlExibicao ? "Trocar foto" : "Carregar foto"}
                      </button>
                      {avatarUrlExibicao && (
                        <button
                          type="button"
                          disabled={aGuardarPerfil}
                          onClick={handleRemoverFotoPerfil}
                          style={{
                            height: "28px",
                            padding: "0 9px",
                            fontSize: "11px",
                            fontWeight: 600,
                            borderRadius: "7px",
                            border: "1px solid var(--bd)",
                            background: "var(--card)",
                            color: "var(--status-pendente-txt)",
                            cursor: "pointer",
                          }}
                        >
                          Remover
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: "10px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--mut)", marginBottom: "6px" }}>
                      Cor do Banner
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "7px", flexWrap: "wrap" }}>
                      {TEMAS_BANNER.map((tema) => {
                        const selecionado = temaBannerAtivo.id === tema.id;
                        return (
                          <button
                            key={tema.id}
                            type="button"
                            onClick={() => handleSelecionarCorBanner(tema)}
                            title={tema.nome}
                            aria-label={tema.nome}
                            style={{
                              width: "26px",
                              height: "26px",
                              borderRadius: "8px",
                              background: tema.gradiente,
                              border: selecionado ? "2px solid #ffffff" : "1px solid rgba(255,255,255,0.18)",
                              boxShadow: selecionado ? `0 0 0 2px ${tema.destaque}` : "none",
                              cursor: "pointer",
                              padding: 0,
                              transition: "transform 0.14s ease",
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {erroPerfil && (
                    <div style={{ fontSize: "11px", color: "var(--status-pendente-txt)", fontWeight: 600 }}>
                      {erroPerfil}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {isSupervisor && (
            <Link
              href="/definicoes"
              onClick={() => setAberto(false)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "8px 10px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 600,
                color: "var(--txt-heading)",
                textDecoration: "none",
                transition: "background 0.14s ease",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--card-hover)")}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
            >
              <span style={{ color: "var(--primary)", display: "flex" }}><Icons.Settings /></span>
              <span>Definições da Equipa</span>
            </Link>
          )}

          <button
            type="button"
            onClick={(e) => {
              dispararTransicaoCircularTema(e);
              setAberto(false);
            }}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              padding: "8px 10px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 600,
              color: "var(--txt-heading)",
              background: "transparent",
              border: "none",
              cursor: "pointer",
              transition: "background 0.14s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--card-hover)")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span style={{ color: "var(--mut)", display: "flex" }}>
                {escuroAtivo ? <Icons.Sun /> : <Icons.Moon />}
              </span>
              <span>Modo de Exibição</span>
            </div>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", background: "var(--input-bg)", border: "1px solid var(--bd)", padding: "2px 8px", borderRadius: "999px" }}>
              {escuroAtivo ? "Escuro" : "Claro"}
            </span>
          </button>

          <Link
            href="/trocar-senha"
            onClick={() => setAberto(false)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "8px 10px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 600,
              color: "var(--txt-heading)",
              textDecoration: "none",
              transition: "background 0.14s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--card-hover)")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
          >
            <span style={{ color: "var(--mut)", display: "flex" }}><Icons.Key /></span>
            <span>Alterar Senha</span>
          </Link>

          <div style={{ height: "1px", background: "var(--bd)", margin: "4px 0" }} />

          <button
            type="button"
            onClick={sair}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              width: "100%",
              padding: "8px 10px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 600,
              color: "var(--status-pendente-txt)",
              background: "transparent",
              border: "none",
              cursor: "pointer",
              transition: "background 0.14s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--status-pendente-bg)")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
          >
            <span style={{ display: "flex" }}><Icons.Logout /></span>
            <span>Terminar Sessão</span>
          </button>
        </div>
      )}

      {fotoAmpliada && typeof document !== "undefined" && createPortal(
        <div
          onClick={() => setFotoAmpliada(false)}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(6, 10, 18, 0.86)",
            backdropFilter: "blur(10px)",
            WebkitBackdropFilter: "blur(10px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            zIndex: 999999,
            cursor: "zoom-out",
            animation: "lgLightboxFade 0.18s ease-out",
          }}
        >
          <style>{`
            @keyframes lgLightboxFade {
              from { opacity: 0; }
              to { opacity: 1; }
            }
            @keyframes lgLightboxZoom {
              from { opacity: 0; transform: scale(0.94) translateY(6px); }
              to { opacity: 1; transform: scale(1) translateY(0); }
            }
          `}</style>

          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "relative",
              background: "var(--card, #0D131F)",
              border: "1px solid rgba(255, 255, 255, 0.12)",
              borderRadius: "22px",
              padding: "14px",
              width: "min(360px, 90vw)",
              boxShadow: "0 28px 70px rgba(0, 0, 0, 0.65)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "14px",
              cursor: "default",
              animation: "lgLightboxZoom 0.22s cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <button
              type="button"
              onClick={() => setFotoAmpliada(false)}
              aria-label="Fechar foto"
              title="Fechar (Esc)"
              style={{
                position: "absolute",
                top: "22px",
                right: "22px",
                width: "32px",
                height: "32px",
                borderRadius: "999px",
                border: "1px solid rgba(255, 255, 255, 0.2)",
                background: "rgba(13, 19, 31, 0.72)",
                backdropFilter: "blur(6px)",
                color: "#ffffff",
                fontSize: "17px",
                lineHeight: 1,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 2,
              }}
            >
              ×
            </button>

            <div
              style={{
                width: "100%",
                aspectRatio: "1 / 1",
                borderRadius: "16px",
                overflow: "hidden",
                backgroundColor: corExibicao,
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "72px",
                fontWeight: 800,
                boxShadow: "inset 0 0 0 1px rgba(255, 255, 255, 0.08)",
              }}
            >
              {avatarUrlExibicao ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
              src={avatarUrlExibicao}
              alt={nomeExibicao}
              onError={() => setErroAvatarImg(true)}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    objectPosition: "center top",
                    display: "block",
                  }}
                />
              ) : (
                iniciais
              )}
            </div>

            <div style={{ width: "100%", textAlign: "center", padding: "0 6px 4px" }}>
              <div style={{ fontSize: "15px", fontWeight: 800, color: "var(--txt-heading)", letterSpacing: "-0.2px" }}>
                {nomeExibicao}
              </div>
              {dadosPerfil.cargo && (
                <div style={{ fontSize: "12px", color: "var(--mut)", marginTop: "3px" }}>
                  {dadosPerfil.cargo}{dadosPerfil.departamento ? ` · ${dadosPerfil.departamento}` : ""}
                </div>
              )}
              <div style={{ marginTop: "10px", display: "flex", justifyContent: "center", gap: "8px" }}>
                <button
                  type="button"
                  disabled={aGuardarPerfil}
                  onClick={() => fotoInputRef.current?.click()}
                  style={{
                    height: "30px",
                    padding: "0 12px",
                    fontSize: "11.5px",
                    fontWeight: 700,
                    borderRadius: "8px",
                    border: "1px solid var(--bd-focus)",
                    background: "var(--input-bg)",
                    color: "var(--primary)",
                    cursor: "pointer",
                  }}
                >
                  {aGuardarPerfil ? "A guardar..." : "Trocar foto"}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

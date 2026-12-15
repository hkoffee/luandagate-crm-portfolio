"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type SelectOption = string | { value: string; label: string };

interface SelectCustomProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  searchable?: boolean;
  allowCustom?: boolean;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export default function SelectCustom({
  value,
  onChange,
  options,
  placeholder = "Selecionar...",
  searchable = false,
  allowCustom = false,
  disabled = false,
  className = "text-input",
  style,
}: SelectCustomProps) {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const [indiceAtivo, setIndiceAtivo] = useState(-1);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number; acima: boolean } | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const buscaRef = useRef<HTMLInputElement>(null);

  const normalizadas = useMemo(
    () => options.map((o) => (typeof o === "string" ? { value: o, label: o } : o)),
    [options]
  );

  const filtradas = useMemo(() => {
    const t = busca.trim().toLowerCase();
    if (!t) return normalizadas;
    return normalizadas.filter(
      (o) => o.label.toLowerCase().includes(t) || o.value.toLowerCase().includes(t)
    );
  }, [normalizadas, busca]);

  const selecionada = normalizadas.find((o) => o.value === value);
  const textoTrigger = selecionada ? selecionada.label : allowCustom && value ? value : "";
  const buscaLimpa = busca.trim();
  const mostrarCriarCustom =
    allowCustom &&
    buscaLimpa.length > 0 &&
    !normalizadas.some((o) => o.value.toLowerCase() === buscaLimpa.toLowerCase() || o.label.toLowerCase() === buscaLimpa.toLowerCase());

  function atualizarPosicao() {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const alturaMenu = Math.min(260, filtradas.length * 36 + (searchable ? 46 : 12));
    const espacoAbaixo = window.innerHeight - rect.bottom;
    const acima = espacoAbaixo < alturaMenu + 12 && rect.top > alturaMenu + 12;
    setCoords({
      top: acima ? rect.top - 6 : rect.bottom + 6,
      left: rect.left,
      width: Math.max(rect.width, 160),
      acima,
    });
  }

  useEffect(() => {
    if (!aberto) {
      setBusca("");
      setIndiceAtivo(-1);
      return;
    }
    atualizarPosicao();
    if (searchable) {
      setTimeout(() => buscaRef.current?.focus(), 10);
    }
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setAberto(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setAberto(false);
        triggerRef.current?.focus();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setIndiceAtivo((prev) => (prev + 1) % Math.max(1, filtradas.length));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setIndiceAtivo((prev) => (prev <= 0 ? filtradas.length - 1 : prev - 1));
      } else if (e.key === "Enter" && indiceAtivo >= 0 && filtradas[indiceAtivo]) {
        e.preventDefault();
        onChange(filtradas[indiceAtivo].value);
        setAberto(false);
      }
    };
    const onScrollOrResize = () => atualizarPosicao();

    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", onScrollOrResize);
    window.addEventListener("scroll", onScrollOrResize, true);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scroll", onScrollOrResize, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, filtradas.length, indiceAtivo]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        className={className}
        onClick={() => !disabled && setAberto((v) => !v)}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          textAlign: "left",
          cursor: disabled ? "not-allowed" : "pointer",
          width: "100%",
          ...style,
        }}
      >
        <span
          style={{
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            color: textoTrigger ? "var(--txt-heading)" : "var(--mut)",
          }}
        >
          {textoTrigger || placeholder}
        </span>
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            flexShrink: 0,
            color: "var(--mut)",
            transform: aberto ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.15s ease",
          }}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {aberto &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: "fixed",
              top: coords.acima ? undefined : coords.top,
              bottom: coords.acima ? window.innerHeight - coords.top : undefined,
              left: coords.left,
              width: coords.width,
              zIndex: 9999,
              background: "var(--card)",
              border: "1px solid var(--bd-hover)",
              borderRadius: "10px",
              boxShadow: "var(--shadow-hover)",
              padding: "5px",
              display: "flex",
              flexDirection: "column",
              gap: "2px",
            }}
          >
            {searchable && (
              <input
                ref={buscaRef}
                type="text"
                value={busca}
                onChange={(e) => {
                  setBusca(e.target.value);
                  setIndiceAtivo(0);
                }}
                placeholder="Pesquisar..."
                style={{
                  width: "100%",
                  height: "30px",
                  padding: "0 9px",
                  marginBottom: "4px",
                  borderRadius: "7px",
                  border: "1px solid var(--bd)",
                  background: "var(--bg-subtle)",
                  color: "var(--txt-heading)",
                  fontSize: "12px",
                  outline: "none",
                }}
              />
            )}
            <div style={{ maxHeight: "220px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "2px" }}>
              {mostrarCriarCustom && (
                <button type="button" className="lg-custom-trigger"
                  onClick={() => {
                    onChange(buscaLimpa);
                    setAberto(false);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    width: "100%",
                    padding: "7px 10px",
                    borderRadius: "7px",
                    border: "1px dashed var(--pri)",
                    background: "var(--pri-light)",
                    color: "var(--primary)",
                    fontSize: "12px",
                    fontWeight: 700,
                    textAlign: "left",
                    cursor: "pointer",
                    marginBottom: "2px",
                  }}
                >
                  <span>+ Usar "{buscaLimpa}"</span>
                </button>
              )}
              {filtradas.length === 0 && !mostrarCriarCustom ? (
                <div style={{ padding: "8px 10px", fontSize: "12px", color: "var(--mut)", textAlign: "center" }}>
                  Sem opções
                </div>
              ) : (
                filtradas.map((opt, idx) => {
                  const isSel = opt.value === value;
                  const isHover = idx === indiceAtivo;
                  return (
                    <button
                      key={opt.value + idx}
                      type="button"
                      onMouseEnter={() => setIndiceAtivo(idx)}
                      onClick={() => {
                        onChange(opt.value);
                        setAberto(false);
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "8px",
                        width: "100%",
                        padding: "7px 10px",
                        borderRadius: "7px",
                        border: "none",
                        background: isSel ? "var(--pri-light)" : isHover ? "var(--card-hover)" : "transparent",
                        color: isSel ? "var(--pri)" : "var(--txt-heading)",
                        fontSize: "12.5px",
                        fontWeight: isSel ? 700 : 500,
                        textAlign: "left",
                        cursor: "pointer",
                      }}
                    >
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{opt.label}</span>
                      {isSel && (
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

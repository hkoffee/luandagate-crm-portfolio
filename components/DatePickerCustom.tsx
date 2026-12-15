"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface DatePickerCustomProps {
  value: string; // YYYY-MM-DD ou ""
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];
const DIAS_SEMANA = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

function parseYMD(val: string): { ano: number; mes: number; dia: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((val || "").slice(0, 10));
  if (!m) return null;
  return { ano: Number(m[1]), mes: Number(m[2]) - 1, dia: Number(m[3]) };
}

function toYMD(ano: number, mes: number, dia: number): string {
  return `${ano}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

function formatarExibicao(val: string): string {
  const p = parseYMD(val);
  if (!p) return "";
  return `${String(p.dia).padStart(2, "0")}/${String(p.mes + 1).padStart(2, "0")}/${p.ano}`;
}

export default function DatePickerCustom({
  value,
  onChange,
  placeholder = "dd/mm/aaaa",
  disabled = false,
  className = "text-input",
  style,
}: DatePickerCustomProps) {
  const [aberto, setAberto] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; acima: boolean } | null>(null);

  const hoje = useMemo(() => new Date(), []);
  const parsed = useMemo(() => parseYMD(value), [value]);

  const [mesVisivel, setMesVisivel] = useState<number>(parsed ? parsed.mes : hoje.getMonth());
  const [anoVisivel, setAnoVisivel] = useState<number>(parsed ? parsed.ano : hoje.getFullYear());

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (aberto) {
      const p = parseYMD(value);
      setMesVisivel(p ? p.mes : hoje.getMonth());
      setAnoVisivel(p ? p.ano : hoje.getFullYear());
    }
  }, [aberto, value, hoje]);

  function atualizarPosicao() {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popLargura = 276;
    const popAltura = 300;
    const espacoAbaixo = window.innerHeight - rect.bottom;
    const acima = espacoAbaixo < popAltura + 12 && rect.top > popAltura + 12;
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - popLargura - 8);
    setCoords({
      top: acima ? rect.top - 6 : rect.bottom + 6,
      left,
      acima,
    });
  }

  useEffect(() => {
    if (!aberto) return;
    atualizarPosicao();
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setAberto(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setAberto(false);
        triggerRef.current?.focus();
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
  }, [aberto]);

  const celulas = useMemo(() => {
    const primeiroDiaSemana = (new Date(anoVisivel, mesVisivel, 1).getDay() + 6) % 7; // Seg=0 ... Dom=6
    const diasNoMes = new Date(anoVisivel, mesVisivel + 1, 0).getDate();
    const lista: Array<{ dia: number | null }> = [];
    for (let i = 0; i < primeiroDiaSemana; i++) lista.push({ dia: null });
    for (let d = 1; d <= diasNoMes; d++) lista.push({ dia: d });
    return lista;
  }, [anoVisivel, mesVisivel]);

  function mudarMes(delta: number) {
    let m = mesVisivel + delta;
    let a = anoVisivel;
    if (m < 0) {
      m = 11;
      a -= 1;
    } else if (m > 11) {
      m = 0;
      a += 1;
    }
    setMesVisivel(m);
    setAnoVisivel(a);
  }

  const hojeYMD = toYMD(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const textoExibido = formatarExibicao(value);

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
          fontVariantNumeric: "tabular-nums",
          ...style,
        }}
      >
        <span style={{ color: textoExibido ? "var(--txt-heading)" : "var(--mut)" }}>
          {textoExibido || placeholder}
        </span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ flexShrink: 0, color: "var(--mut)" }}
        >
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      </button>

      {aberto &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popRef}
            style={{
              position: "fixed",
              top: coords.acima ? undefined : coords.top,
              bottom: coords.acima ? window.innerHeight - coords.top : undefined,
              left: coords.left,
              width: "276px",
              zIndex: 9999,
              background: "var(--card)",
              border: "1px solid var(--bd-hover)",
              borderRadius: "12px",
              boxShadow: "var(--shadow-hover)",
              padding: "10px",
              userSelect: "none",
            }}
          >
            {/* Cabeçalho Mês / Ano */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px", gap: "4px" }}>
              <button type="button" className="lg-custom-trigger"
                onClick={() => mudarMes(-1)}
                style={{ width: "26px", height: "26px", borderRadius: "7px", border: "1px solid var(--bd)", background: "var(--bg-subtle)", color: "var(--txt-heading)", cursor: "pointer", display: "grid", placeItems: "center" }}
                aria-label="Mês anterior"
              >
                ‹
              </button>
              <div style={{ fontSize: "12.5px", fontWeight: 800, color: "var(--txt-heading)" }}>
                {MESES[mesVisivel]} {anoVisivel}
              </div>
              <button
                type="button"
                onClick={() => mudarMes(1)}
                style={{ width: "26px", height: "26px", borderRadius: "7px", border: "1px solid var(--bd)", background: "var(--bg-subtle)", color: "var(--txt-heading)", cursor: "pointer", display: "grid", placeItems: "center" }}
                aria-label="Mês seguinte"
              >
                ›
              </button>
            </div>

            {/* Dias da semana */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "2px", marginBottom: "4px" }}>
              {DIAS_SEMANA.map((d) => (
                <div key={d} style={{ textAlign: "center", fontSize: "10px", fontWeight: 700, color: "var(--mut)", padding: "3px 0" }}>
                  {d}
                </div>
              ))}
            </div>

            {/* Grelha de dias */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "2px" }}>
              {celulas.map((c, idx) => {
                if (!c.dia) return <div key={`e-${idx}`} />;
                const ymd = toYMD(anoVisivel, mesVisivel, c.dia);
                const isSel = ymd === (value || "").slice(0, 10);
                const isHoje = ymd === hojeYMD;
                return (
                  <button
                    key={ymd}
                    type="button"
                    onClick={() => {
                      onChange(ymd);
                      setAberto(false);
                    }}
                    style={{
                      height: "30px",
                      borderRadius: "7px",
                      border: isHoje && !isSel ? "1px solid var(--pri)" : "1px solid transparent",
                      background: isSel ? "var(--pri)" : "transparent",
                      color: isSel ? "#ffffff" : "var(--txt-heading)",
                      fontSize: "12px",
                      fontWeight: isSel || isHoje ? 700 : 500,
                      cursor: "pointer",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {c.dia}
                  </button>
                );
              })}
            </div>

            {/* Rodapé rápido: Limpar / Hoje */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "8px", paddingTop: "8px", borderTop: "1px solid var(--bd)" }}>
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setAberto(false);
                }}
                style={{ background: "transparent", border: "none", color: "var(--mut)", fontSize: "11.5px", fontWeight: 700, cursor: "pointer", padding: "2px 4px" }}
              >
                Limpar
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange(hojeYMD);
                  setAberto(false);
                }}
                style={{ background: "var(--pri-light)", border: "none", color: "var(--primary)", fontSize: "11.5px", fontWeight: 700, cursor: "pointer", padding: "4px 9px", borderRadius: "6px" }}
              >
                Hoje
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

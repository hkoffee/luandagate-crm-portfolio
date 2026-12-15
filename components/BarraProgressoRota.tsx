"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export default function BarraProgressoRota() {
  const pathname = usePathname();
  const [progresso, setProgresso] = useState(0);
  const [visivel, setVisivel] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function limparTimers() {
    if (timerRef.current) clearInterval(timerRef.current);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
  }

  function iniciarBarra() {
    limparTimers();
    setVisivel(true);
    setProgresso(18);
    timerRef.current = setInterval(() => {
      setProgresso((prev) => {
        if (prev >= 86) return prev;
        return prev + (90 - prev) * 0.18;
      });
    }, 110);
  }

  function concluirBarra() {
    limparTimers();
    setProgresso(100);
    hideTimerRef.current = setTimeout(() => {
      setVisivel(false);
      setProgresso(0);
    }, 220);
  }

  useEffect(() => {
    concluirBarra();
    return limparTimers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    function onDocumentClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const destino = href.split("?")[0].split("#")[0];
      if (destino && destino !== window.location.pathname) {
        iniciarBarra();
      }
    }

    document.addEventListener("click", onDocumentClick, true);
    return () => document.removeEventListener("click", onDocumentClick, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!visivel) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: "2.5px",
        zIndex: 99999,
        pointerEvents: "none",
        background: "transparent",
      }}
    >
      <div
        style={{
          height: "100%",
          width: `${progresso}%`,
          background: "linear-gradient(90deg, #3b82f6 0%, #60a5fa 60%, #B4C5FF 100%)",
          boxShadow: "0 0 10px rgba(59, 130, 246, 0.75)",
          transition: progresso === 100
            ? "width 0.18s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease"
            : "width 0.14s ease-out",
          opacity: progresso === 100 ? 0.85 : 1,
        }}
      />
    </div>
  );
}

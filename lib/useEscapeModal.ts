import { useEffect } from "react";

export function useEscapeModal(onFechar: () => void, bloqueado = false) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || bloqueado) return;
      // Se existir um ConfirmDialog global aberto por cima, deixa o diálogo tratar o Escape primeiro
      if (document.querySelector('[aria-labelledby="crm-confirm-title"]')) return;
      e.preventDefault();
      onFechar();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onFechar, bloqueado]);
}

"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */import { useEffect, useRef } from "react";
import { obterRegraCompanhia } from "@/lib/companhias";

export default function MonitorAlertasOperacionais() {
  const alertasDisparadosRef = useRef<Set<string>>(new Set());
  const tarefasConhecidasRef = useRef<Set<string>>(new Set());
  const primeiraCargaTarefasRef = useRef(true);

  // 1. Solicita permissão nativa de notificações no primeiro acesso
  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "default") {
        Notification.requestPermission();
      }
    }
  }, []);

  // 2. Ciclo de Monitorização (Tarefas Atribuídas + Riscos de Viagem)
  useEffect(() => {
    // Função auxiliar para obter o nome/identificador do utilizador logado
    function obterUsuarioLogado(): string {
      if (typeof window === "undefined") return "";
      try {
        const u = localStorage.getItem("usuario") || localStorage.getItem("user") || localStorage.getItem("agente");
        if (!u) return "";
        if (u.startsWith("{")) {
          const parsed = JSON.parse(u);
          return (parsed.nome || parsed.name || parsed.email || "").toLowerCase().trim();
        }
        return u.toLowerCase().trim();
      } catch {
        return "";
      }
    }

    async function verificarNovasTarefasAtribuidas() {
      if (
        typeof window === "undefined" ||
        !("Notification" in window) ||
        Notification.permission !== "granted"
      ) {
        return;
      }

      const usuarioLogado = obterUsuarioLogado();

      try {
        const res = await fetch("/api/tarefas?limit=40", { cache: "no-store" });
        if (!res.ok) return;

        const dados = await res.json();
        const tarefas = dados.items || dados.tarefas || [];

        // Na primeira execução, apenas memoriza os IDs já existentes para evitar spam
        if (primeiraCargaTarefasRef.current) {
          tarefas.forEach((t: any) => tarefasConhecidasRef.current.add(t.id));
          primeiraCargaTarefasRef.current = false;
          return;
        }

        // Verifica se há novas tarefas atribuídas ao operador
        for (const t of tarefas) {
          if (!tarefasConhecidasRef.current.has(t.id)) {
            tarefasConhecidasRef.current.add(t.id);

            // Deteta o responsável da tarefa no Notion / Base de dados
            const respRaw = t.Responsável || t["Atribuído a"] || t.Agente || "";
            let respNome = "";

            if (Array.isArray(respRaw) && respRaw.length > 0) {
              respNome = (respRaw[0]?.name || respRaw[0]?.nome || respRaw[0]?.email || String(respRaw[0])).toLowerCase();
            } else if (typeof respRaw === "object" && respRaw !== null) {
              respNome = (respRaw.name || respRaw.nome || respRaw.email || "").toLowerCase();
            } else {
              respNome = String(respRaw).toLowerCase();
            }

            // Se a tarefa foi direcionada a este utilizador (ou se não houver filtro definido)
            const eParaMim = !usuarioLogado || respNome.includes(usuarioLogado) || usuarioLogado.includes(respNome);

            if (eParaMim && t.Status !== "Concluída" && t.Status !== "Feito") {
              const titulo = t["Nome da tarefa"] || t.Tarefa || t.Nome || "Nova Tarefa Operacional";
              const prioridade = t.Prioridade ? `[${t.Prioridade}] ` : "";
              const prazo = t.Prazo?.inicio || t.Prazo ? ` • Prazo: ${String(t.Prazo?.inicio || t.Prazo).substring(0, 10).split("-").reverse().join("/")}` : "";

              new Notification("📋 NOVA TAREFA ATRIBUÍDA", {
                body: `${prioridade}${titulo}${prazo}`,
                icon: "/logo-round.png",
                requireInteraction: true,
              });
            }
          }
        }
      } catch {}
    }

    async function verificarRiscosOperacionais() {
      if (
        typeof window === "undefined" ||
        !("Notification" in window) ||
        Notification.permission !== "granted"
      ) {
        return;
      }

      try {
        const res = await fetch("/api/pedidos?limit=50", { cache: "no-store" });
        if (!res.ok) return;

        const dados = await res.json();
        const pedidos = dados.items || [];
        const agora = new Date();

        for (const p of pedidos) {
          const pnr = p["PNR/Ref"] || p.Referência || p.id;
          const pax = p.Requerente || p["Titulo do Pedido"] || "Passageiro";
          const dataIdaStr = p["Data de Ida"]?.inicio || p["Data de Ida"];
          const cia = p["Companhia Aérea"] || "";

          // Check-in Aberto sem Emissão
          if (dataIdaStr && !p["Check-in Feito ?"]) {
            const regra = obterRegraCompanhia(cia);
            const dataVoo = new Date(String(dataIdaStr).substring(0, 10));
            const horasAteVoo = (dataVoo.getTime() - agora.getTime()) / (1000 * 3600);

            if (horasAteVoo <= regra.horasCheckin && horasAteVoo > 0) {
              const chave = `critico_checkin_${pnr}_${dataIdaStr}`;
              if (!alertasDisparadosRef.current.has(chave)) {
                new Notification(`🚨 CHECK-IN PENDENTE: ${regra.nome}`, {
                  body: `PNR ${pnr} (${pax}) parte em menos de ${Math.round(horasAteVoo)}h. Faça a emissão!`,
                  icon: "/logo-round.png",
                  requireInteraction: true,
                });
                alertasDisparadosRef.current.add(chave);
              }
            }
          }

          // Passaporte Vencido / Menos de 6 Meses
          if (dataIdaStr && p.Cliente && Array.isArray(p.Cliente) && p.Cliente.length > 0) {
            const dataVoo = new Date(String(dataIdaStr).substring(0, 10));
            const diasAteVoo = (dataVoo.getTime() - agora.getTime()) / (1000 * 3600 * 24);

            if (diasAteVoo <= 7 && diasAteVoo >= 0) {
              const valPassaporte = p.ValidadePassaporte || p["Validade do Passaporte"];
              if (valPassaporte) {
                const dtValidade = new Date(String(valPassaporte).substring(0, 10));
                const diffMeses = (dtValidade.getTime() - dataVoo.getTime()) / (1000 * 3600 * 24 * 30);

                if (diffMeses < 6) {
                  const chave = `critico_passaporte_${pnr}`;
                  if (!alertasDisparadosRef.current.has(chave)) {
                    new Notification("⚠️ ALERTA CONSULAR GRAVE", {
                      body: `Passaporte de ${pax} (PNR: ${pnr}) tem validade inferior a 6 meses. Risco de recusa de embarque.`,
                      icon: "/logo-round.png",
                      requireInteraction: true,
                    });
                    alertasDisparadosRef.current.add(chave);
                  }
                }
              }
            }
          }
        }
      } catch {}
    }

    function executarRotinaCompleta() {
      verificarNovasTarefasAtribuidas();
      verificarRiscosOperacionais();
    }

    const timerInicial = setTimeout(executarRotinaCompleta, 3000);
    // Varredura de tarefas a cada 60 segundos
    const intervalTarefas = setInterval(verificarNovasTarefasAtribuidas, 60 * 1000);
    // Varredura de riscos de voo a cada 5 minutos
    const intervalRiscos = setInterval(verificarRiscosOperacionais, 5 * 60 * 1000);

    return () => {
      clearTimeout(timerInicial);
      clearInterval(intervalTarefas);
      clearInterval(intervalRiscos);
    };
  }, []);

  return null;
}
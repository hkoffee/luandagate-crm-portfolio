"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */import { useEffect, useState, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ToastProvider";

const Icons = {
  Search: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  ),
  Plane: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l6 5.5-3.5 3.5-3.5-1L1 17l4 4 1-1 1-3.5 3.5-3.5 5.5 6l1.2-.7c.4-.2.7-.6.6-1.1Z" />
    </svg>
  ),
  Hub: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
  Pedidos: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M9 3v18" />
      <path d="M15 3v18" />
    </svg>
  ),
  Clientes: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  Tarefas: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 11 3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  ),
  Dashboard: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="7" height="9" x="3" y="3" rx="1" />
      <rect width="7" height="5" x="14" y="3" rx="1" />
      <rect width="7" height="9" x="14" y="12" rx="1" />
      <rect width="7" height="5" x="3" y="16" rx="1" />
    </svg>
  ),
  Wiki: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z" />
      <path d="M6 6h10" />
      <path d="M6 10h10" />
    </svg>
  ),
  Plus: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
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
  User: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  CornerDownLeft: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 10 4 15 9 20" />
      <path d="M20 4v7a4 4 0 0 1-4 4H4" />
    </svg>
  ),
};

type ItemComando = {
  id: string;
  titulo: string;
  subtitulo?: string;
  categoria: "Ações" | "Navegação" | "Pedidos" | "Clientes" | "Tarefas";
  icone: React.ReactNode;
  acao: () => void;
  badge?: string;
};

export default function ComandoK() {
  const router = useRouter();
  const { mostrarToast } = useToast();

  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const [indiceSelecionado, setIndiceSelecionado] = useState(0);

  const [pedidosEncontrados, setPedidosEncontrados] = useState<any[]>([]);
  const [clientesEncontrados, setClientesEncontrados] = useState<any[]>([]);
  const [tarefasEncontradas, setTarefasEncontradas] = useState<any[]>([]);
  const [aPesquisar, setAPesquisar] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const listaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setAberto((prev) => !prev);
        return;
      }
      if (e.key === "Escape" && aberto) {
        e.preventDefault();
        setAberto(false);
        return;
      }

      // Atalhos Power-User (apenas fora de inputs e sem modais abertos)
      if (aberto || e.metaKey || e.ctrlKey || e.altKey) return;
      const alvo = e.target as HTMLElement | null;
      const emCampoTexto =
        alvo &&
        (alvo.tagName === "INPUT" ||
          alvo.tagName === "TEXTAREA" ||
          alvo.tagName === "SELECT" ||
          alvo.isContentEditable);
      if (emCampoTexto) return;
      if (document.querySelector('.fundo, [role="dialog"]')) return;

      const tecla = e.key.toLowerCase();
      const agora = Date.now();
      const win = window as Window & { __crmUltimaTeclaG?: number };

      if (tecla === "/") {
        const campoPesquisa = document.querySelector<HTMLInputElement>(
          'input[type="search"], input[placeholder*="Pesquis"], input[placeholder*="Filtrar"], input[placeholder*="Procurar"]'
        );
        if (campoPesquisa) {
          e.preventDefault();
          campoPesquisa.focus();
          campoPesquisa.select();
        }
        return;
      }

      if (win.__crmUltimaTeclaG && agora - win.__crmUltimaTeclaG < 800) {
        win.__crmUltimaTeclaG = 0;
        const mapaRotas: Record<string, string> = {
          h: "/",
          p: "/pedidos",
          c: "/clientes",
          t: "/tarefas",
          f: "/contabilidade",
          d: "/dashboard",
          v: "/vistos",
          w: "/wiki",
        };
        if (mapaRotas[tecla]) {
          e.preventDefault();
          router.push(mapaRotas[tecla]);
        }
        return;
      }

      if (tecla === "g") {
        win.__crmUltimaTeclaG = agora;
        return;
      }

      if (tecla === "n") {
        e.preventDefault();
        router.push("/pedidos?id=novo");
      }
    }
    const abrirViaEvento = () => setAberto(true);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("luandagate:abrir-comandok", abrirViaEvento);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("luandagate:abrir-comandok", abrirViaEvento);
    };
  }, [aberto]);

  useEffect(() => {
    if (aberto) {
      setBusca("");
      setIndiceSelecionado(0);
      setPedidosEncontrados([]);
      setClientesEncontrados([]);
      setTarefasEncontradas([]);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [aberto]);

  function alternarTema() {
    const atual = localStorage.getItem("luandagate-theme");
    const novo = atual === "light" ? "dark" : "light";
    if (novo === "light") {
      document.body.classList.add("light");
    } else {
      document.body.classList.remove("light");
    }
    localStorage.setItem("luandagate-theme", novo);
    mostrarToast(`Modo ${novo === "light" ? "Claro" : "Escuro"} ativado.`, "info");
  }

  // Pesquisa unificada em tempo real (Pedidos, Clientes e Tarefas)
  useEffect(() => {
    const q = busca.trim();
    if (q.length < 2) {
      setPedidosEncontrados([]);
      setClientesEncontrados([]);
      setTarefasEncontradas([]);
      setAPesquisar(false);
      return;
    }

    setAPesquisar(true);
    const timer = setTimeout(async () => {
      try {
        const [resPedidos, resClientes, resTarefas] = await Promise.all([
          fetch(`/api/pedidos?limit=5&q=${encodeURIComponent(q)}`).then((r) => r.json()).catch(() => ({ items: [] })),
          fetch(`/api/clientes?limit=4&q=${encodeURIComponent(q)}`).then((r) => r.json()).catch(() => ({ items: [] })),
          fetch(`/api/tarefas?limit=4&q=${encodeURIComponent(q)}`).then((r) => r.json()).catch(() => ({ items: [] })),
        ]);

        setPedidosEncontrados(resPedidos.items || []);
        setClientesEncontrados(resClientes.items || []);
        setTarefasEncontradas(resTarefas.items || []);
      } catch {
        setPedidosEncontrados([]);
        setClientesEncontrados([]);
        setTarefasEncontradas([]);
      } finally {
        setAPesquisar(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [busca]);

  const itens = useMemo<ItemComando[]>(() => {
    const q = busca.toLowerCase().trim();
    const lista: ItemComando[] = [];

    // 1. RESULTADOS REAIS DE PEDIDOS
    if (pedidosEncontrados.length > 0) {
      pedidosEncontrados.forEach((p) => {
        const pnr = p["PNR/Ref"] || p["Referência"] || p["PNR"] || "S/Ref";
        const pax = p["Nome do Passageiro"] || p["Requerente"] || p["Titulo do Pedido"] || "Passageiro";
        const rota = p["Rota"] || "";
        const cia = p["Companhia Aérea"] || "";

        lista.push({
          id: `pedido-${p.id}`,
          titulo: `${pnr} · ${pax}`,
          subtitulo: `${rota} ${cia ? `(${cia})` : ""}`,
          categoria: "Pedidos",
          icone: <Icons.Plane />,
          badge: "Abrir Pedido",
          acao: () => {
            setAberto(false);
            if (typeof window !== "undefined") {
              sessionStorage.setItem("luandagate:abrir-pedido-id", p.id);
              sessionStorage.setItem("luandagate:abrir-pedido-obj", JSON.stringify(p));
              if ((window as any).__abrirPedidoModal) {
                (window as any).__abrirPedidoModal(p);
              }
              window.dispatchEvent(new CustomEvent("luandagate:abrir-pedido", { detail: p }));
            }
            router.push(`/pedidos?id=${p.id}`);
          },
        });
      });
    }

    // 2. RESULTADOS REAIS DE CLIENTES
    if (clientesEncontrados.length > 0) {
      clientesEncontrados.forEach((c) => {
        const nomeCli = c["Nome do Cliente"] || "Cliente";
        const empresa = c.Empresa || "";
        const tel = c.Telefone || "";

        lista.push({
          id: `cliente-${c.id}`,
          titulo: nomeCli,
          subtitulo: empresa ? `${empresa} ${tel ? `· ${tel}` : ""}` : tel || "Passageiro",
          categoria: "Clientes",
          icone: <Icons.User />,
          badge: "Abrir Passageiro",
          acao: () => {
            setAberto(false);
            if (typeof window !== "undefined") {
              sessionStorage.setItem("luandagate:abrir-cliente-id", c.id);
              sessionStorage.setItem("luandagate:abrir-cliente-obj", JSON.stringify(c));
              if ((window as any).__abrirClienteModal) {
                (window as any).__abrirClienteModal(c);
              }
              window.dispatchEvent(new CustomEvent("luandagate:abrir-cliente", { detail: c }));
            }
            router.push(`/clientes?id=${c.id}`);
          },
        });
      });
    }

    // 3. RESULTADOS REAIS DE TAREFAS
    if (tarefasEncontradas.length > 0) {
      tarefasEncontradas.forEach((t) => {
        const tituloT = t["Nome da tarefa"] || t.Titulo || t["Nome da Tarefa"] || "Tarefa";
        const pnr = t["Ref do Pedido"] || t["PNR/Ref"] || "";
        const st = t.Status || "Pendente";

        lista.push({
          id: `tarefa-${t.id}`,
          titulo: tituloT,
          subtitulo: `${st} ${pnr ? `· PNR: ${pnr}` : ""}`,
          categoria: "Tarefas",
          icone: <Icons.Tarefas />,
          badge: "Abrir Tarefa",
          acao: () => {
            setAberto(false);
            if (typeof window !== "undefined") {
              sessionStorage.setItem("luandagate:abrir-tarefa-id", t.id);
              sessionStorage.setItem("luandagate:abrir-tarefa-obj", JSON.stringify(t));
              if ((window as any).__abrirTarefaModal) {
                (window as any).__abrirTarefaModal(t);
              }
              window.dispatchEvent(new CustomEvent("luandagate:abrir-tarefa", { detail: t }));
            }
            router.push(`/tarefas?id=${t.id}`);
          },
        });
      });
    }

    // 4. AÇÕES RÁPIDAS
    const acoesEstaticas: ItemComando[] = [
      {
        id: "novo-pedido",
        titulo: "Novo Pedido de Viagem",
        subtitulo: "Emitir ou registar nova reserva com PNR",
        categoria: "Ações",
        icone: <Icons.Plus />,
        badge: "Criar",
        acao: () => {
          setAberto(false);
          if (typeof window !== "undefined") {
            sessionStorage.setItem("luandagate:abrir-pedido-id", "novo");
            if ((window as any).__abrirPedidoModal) (window as any).__abrirPedidoModal("novo");
            window.dispatchEvent(new CustomEvent("luandagate:abrir-pedido", { detail: "novo" }));
          }
          router.push("/pedidos?id=novo");
        },
      },
      {
        id: "novo-cliente",
        titulo: "Registar Novo Passageiro",
        subtitulo: "Guardar cliente e dados de passaporte",
        categoria: "Ações",
        icone: <Icons.Clientes />,
        badge: "Criar",
        acao: () => {
          setAberto(false);
          if (typeof window !== "undefined") {
            sessionStorage.setItem("luandagate:abrir-cliente-id", "novo");
            if ((window as any).__abrirClienteModal) (window as any).__abrirClienteModal("novo");
            window.dispatchEvent(new CustomEvent("luandagate:abrir-cliente", { detail: "novo" }));
          }
          router.push("/clientes?id=novo");
        },
      },
      {
        id: "nova-tarefa",
        titulo: "Criar Nova Tarefa",
        subtitulo: "Adicionar emissão, check-in ou follow-up",
        categoria: "Ações",
        icone: <Icons.Tarefas />,
        badge: "Criar",
        acao: () => {
          setAberto(false);
          if (typeof window !== "undefined") {
            sessionStorage.setItem("luandagate:abrir-tarefa-id", "novo");
            if ((window as any).__abrirTarefaModal) (window as any).__abrirTarefaModal("novo");
            window.dispatchEvent(new CustomEvent("luandagate:abrir-tarefa", { detail: "novo" }));
          }
          router.push("/tarefas?id=novo");
        },
      },
      {
        id: "alternar-tema",
        titulo: "Alternar Tema Claro / Escuro",
        subtitulo: "Mudar contraste de exibição do CRM",
        categoria: "Ações",
        icone: <Icons.Sun />,
        badge: "Aparência",
        acao: () => {
          alternarTema();
          setAberto(false);
        },
      },
    ];

    // 5. NAVEGAÇÃO
    const navegacaoEstatica: ItemComando[] = [
      {
        id: "nav-pedidos",
        titulo: "Gestão de Pedidos",
        subtitulo: "Quadro de reservas, voos ativos e check-in",
        categoria: "Navegação",
        icone: <Icons.Pedidos />,
        acao: () => { setAberto(false); router.push("/pedidos"); },
      },
      {
        id: "nav-hub",
        titulo: "Hub Central",
        subtitulo: "Painel operacional e coordenadas bancárias",
        categoria: "Navegação",
        icone: <Icons.Hub />,
        acao: () => { setAberto(false); router.push("/"); },
      },
      {
        id: "nav-clientes",
        titulo: "Base de Clientes & Passageiros",
        subtitulo: "Histórico e validade de passaportes",
        categoria: "Navegação",
        icone: <Icons.Clientes />,
        acao: () => { setAberto(false); router.push("/clientes"); },
      },
      {
        id: "nav-tarefas",
        titulo: "Tarefas & Follow-up",
        subtitulo: "Controlo diário da equipa comercial",
        categoria: "Navegação",
        icone: <Icons.Tarefas />,
        acao: () => { setAberto(false); router.push("/tarefas"); },
      },
      {
        id: "nav-dashboard",
        titulo: "Painel do Supervisor (Dashboard)",
        subtitulo: "Métricas de faturação e volumes",
        categoria: "Navegação",
        icone: <Icons.Dashboard />,
        acao: () => { setAberto(false); router.push("/dashboard"); },
      },
      {
        id: "nav-wiki",
        titulo: "Wiki & Processos",
        subtitulo: "Requisitos consulares e seguros",
        categoria: "Navegação",
        icone: <Icons.Wiki />,
        acao: () => { setAberto(false); router.push("/wiki"); },
      },
      {
        id: "nav-contabilidade",
        titulo: "Contabilidade",
        subtitulo: "Faturação, recebimentos e contas corporativas",
        categoria: "Navegação",
        icone: (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect width="16" height="20" x="4" y="2" rx="2" />
            <line x1="8" x2="16" y1="6" y2="6" />
            <line x1="8" x2="16" y1="10" y2="10" />
            <line x1="8" x2="12" y1="14" y2="14" />
          </svg>
        ),
        acao: () => { setAberto(false); router.push("/contabilidade"); },
      },
      {
        id: "nav-vistos",
        titulo: "Vistos",
        subtitulo: "Processos consulares e documentação",
        categoria: "Navegação",
        icone: (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect width="18" height="14" x="3" y="5" rx="2" />
            <line x1="3" x2="21" y1="10" y2="10" />
          </svg>
        ),
        acao: () => { setAberto(false); router.push("/vistos"); },
      },
      {
        id: "nav-hoteis",
        titulo: "Hotéis",
        subtitulo: "Reservas de alojamento e vouchers",
        categoria: "Navegação",
        icone: (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 21h18" />
            <path d="M5 21V7l8-4v18" />
            <path d="M19 21V11l-6-4" />
          </svg>
        ),
        acao: () => { setAberto(false); router.push("/hoteis"); },
      },
      {
        id: "nav-seguros",
        titulo: "Seguros",
        subtitulo: "Apólices de viagem e assistência",
        categoria: "Navegação",
        icone: (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
        ),
        acao: () => { setAberto(false); router.push("/seguros"); },
      },
      {
        id: "nav-definicoes",
        titulo: "Definições da Equipa",
        subtitulo: "Utilizadores, permissões e preferências",
        categoria: "Navegação",
        icone: (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z" />
          </svg>
        ),
        acao: () => { setAberto(false); router.push("/definicoes"); },
      },
    ];

    if (!q) {
      lista.push(...acoesEstaticas, ...navegacaoEstatica);
    } else {
      const acoesFiltradas = acoesEstaticas.filter((a) =>
        a.titulo.toLowerCase().includes(q) || (a.subtitulo && a.subtitulo.toLowerCase().includes(q))
      );
      const navFiltrada = navegacaoEstatica.filter((n) =>
        n.titulo.toLowerCase().includes(q) || (n.subtitulo && n.subtitulo.toLowerCase().includes(q))
      );
      lista.push(...acoesFiltradas, ...navFiltrada);
    }

    return lista;
  }, [busca, pedidosEncontrados, clientesEncontrados, tarefasEncontradas, router]);

  useEffect(() => {
    setIndiceSelecionado(0);
  }, [itens.length]);

  function handleKeyDownLista(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndiceSelecionado((prev) => (prev + 1) % Math.max(1, itens.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndiceSelecionado((prev) => (prev - 1 + itens.length) % Math.max(1, itens.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (itens[indiceSelecionado]) {
        itens[indiceSelecionado].acao();
      }
    }
  }

  const grupos = useMemo(() => {
    const mapa = new Map<string, { item: ItemComando; indiceGlobal: number }[]>();
    itens.forEach((it, idx) => {
      if (!mapa.has(it.categoria)) mapa.set(it.categoria, []);
      mapa.get(it.categoria)!.push({ item: it, indiceGlobal: idx });
    });
    return Array.from(mapa.entries());
  }, [itens]);

  if (!aberto) return null;

  return (
    <div
      onClick={() => setAberto(false)}
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.72)",
        backdropFilter: "blur(10px)",
        zIndex: 15000,
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        paddingTop: "12vh",
        paddingLeft: "16px",
        paddingRight: "16px",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "620px",
          backgroundColor: "var(--card)",
          border: "1px solid var(--bd-focus)",
          borderRadius: "16px",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(59, 130, 246, 0.2)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            padding: "16px 18px",
            borderBottom: "1px solid var(--bd)",
          }}
        >
          <span style={{ color: "var(--primary)", display: "flex", flexShrink: 0 }}>
            <Icons.Search />
          </span>

          <input
            ref={inputRef}
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            onKeyDown={handleKeyDownLista}
            placeholder="Pesquisar PNR, passageiro, cliente, tarefa ou comando..."
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              outline: "none",
              fontSize: "15px",
              fontWeight: 600,
              color: "var(--txt-heading)",
              fontFamily: "inherit",
            }}
          />

          {aPesquisar && (
            <span style={{ fontSize: "11px", color: "var(--mut)", flexShrink: 0 }}>
              A procurar...
            </span>
          )}

          <span className="lg-spotlight-esc"><kbd
            style={{
              fontSize: "10px",
              fontWeight: 800,
              color: "var(--mut)",
              background: "var(--input-bg)",
              border: "1px solid var(--bd)",
              padding: "2px 6px",
              borderRadius: "5px",
              fontFamily: "monospace",
            }}
          >
            ESC
          </kbd></span>
        </div>

        <div
          ref={listaRef}
          style={{
            maxHeight: "380px",
            overflowY: "auto",
            padding: "8px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          {itens.length === 0 ? (
            <div style={{ padding: "36px", textAlign: "center", fontSize: "13px", color: "var(--mut)" }}>
              Nenhum registo encontrado para "{busca}".
            </div>
          ) : (
            grupos.map(([categoria, entradas]) => (
              <div key={categoria} style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.6px",
                    color: "var(--mut)",
                    padding: "6px 10px 2px",
                  }}
                >
                  {categoria}
                </span>

                {entradas.map(({ item, indiceGlobal }) => {
                  const selecionado = indiceGlobal === indiceSelecionado;
                  return (
                    <div
                      key={item.id}
                      onClick={() => item.acao()}
                      onMouseEnter={() => setIndiceSelecionado(indiceGlobal)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        background: selecionado ? "var(--input-bg)" : "transparent",
                        border: `1px solid ${selecionado ? "var(--bd)" : "transparent"}`,
                        cursor: "pointer",
                        transition: "background 0.1s ease",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", overflow: "hidden" }}>
                        <span
                          style={{
                            color: selecionado ? "var(--primary)" : "var(--mut)",
                            display: "flex",
                            flexShrink: 0,
                          }}
                        >
                          {item.icone}
                        </span>

                        <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.25, overflow: "hidden" }}>
                          <span
                            style={{
                              fontSize: "13px",
                              fontWeight: 700,
                              color: selecionado ? "var(--txt-heading)" : "var(--txt)",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {item.titulo}
                          </span>
                          {item.subtitulo && (
                            <span
                              style={{
                                fontSize: "11px",
                                color: "var(--mut)",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {item.subtitulo}
                            </span>
                          )}
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                        {item.badge && (
                          <span
                            style={{
                              fontSize: "10px",
                              fontWeight: 700,
                              padding: "2px 6px",
                              borderRadius: "4px",
                              background: "var(--pri-light)",
                              color: "var(--primary)",
                              textTransform: "uppercase",
                            }}
                          >
                            {item.badge}
                          </span>
                        )}

                        {selecionado && (
                          <span style={{ color: "var(--primary)", display: "flex" }}>
                            <Icons.CornerDownLeft />
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div
          style={{
            padding: "10px 16px",
            borderTop: "1px solid var(--bd)",
            background: "var(--bg-subtle)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "11px",
            color: "var(--mut)",
          }}
        >
          <div className="lg-spotlight-shortcuts" style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <kbd style={{ background: "var(--card)", border: "1px solid var(--bd)", padding: "1px 5px", borderRadius: "4px", fontWeight: 700 }}>↑↓</kbd>
              Navegar
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <kbd style={{ background: "var(--card)", border: "1px solid var(--bd)", padding: "1px 5px", borderRadius: "4px", fontWeight: 700 }}>↵</kbd>
              Abrir
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <kbd style={{ background: "var(--card)", border: "1px solid var(--bd)", padding: "1px 5px", borderRadius: "4px", fontWeight: 700 }}>esc</kbd>
              Fechar
            </span>
          </div>

          <span style={{ fontWeight: 700, color: "var(--primary)" }}>
            Luandagate Spotlight
          </span>
        </div>
      </div>
    </div>
  );
}
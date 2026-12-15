"use client";
import DatePickerCustom from "@/components/DatePickerCustom";
import SelectCustom from "@/components/SelectCustom";
import BarraSuperior from "@/components/BarraSuperior";
import EmptyState from "@/components/EmptyState";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ToastProvider";
import MenuUtilizador from "@/components/MenuUtilizador";
import Notificacoes from "@/components/Notificacoes";

const Icons = {
  Trash: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    </svg>
  ),
  Hub: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
  Dashboard: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="7" height="9" x="3" y="3" rx="1" />
      <rect width="7" height="5" x="14" y="3" rx="1" />
      <rect width="7" height="9" x="14" y="12" rx="1" />
      <rect width="7" height="5" x="3" y="16" rx="1" />
    </svg>
  ),
  Pedidos: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M9 3v18" />
      <path d="M15 3v18" />
    </svg>
  ),
  Clientes: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  Tarefas: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 11 3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  ),
  Wiki: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z" />
      <path d="M6 6h10" />
      <path d="M6 10h10" />
    </svg>
  ),
  Search: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  ),
  Plus: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  Check: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Clock: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  AlertTriangle: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  User: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  Refresh: ({ spinning }: { spinning: boolean }) => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ animation: spinning ? "spin 0.8s linear infinite" : "none" }}
    >
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 21h5v-5" />
    </svg>
  ),
  Close: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Download: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" x2="12" y1="15" y2="3" />
    </svg>
  ),
  ChevronLeft: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m15 18-6-6 6-6" />
    </svg>
  ),
  ChevronRight: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 18 6-6-6-6" />
    </svg>
  ),
  Notes: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <line x1="10" y1="9" x2="8" y2="9" />
    </svg>
  ),
  CornerDownLeft: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 10 4 15 9 20" />
      <path d="M20 4v7a4 4 0 0 1-4 4H4" />
    </svg>
  ),
};

export type AgenteItem = {
  nome: string;
  notionUserId: string;
  perfil?: string;
};

export type Tarefa = {
  id: string;
  url?: string;
  "Nome da tarefa"?: string;
  Titulo?: string;
  "Nome da Tarefa"?: string;
  Status?: string;
  Prioridade?: "Alta" | "Média" | "Baixa" | string;
  Prazo?: string | { inicio?: string };
  "Ref do Pedido"?: string;
  "PNR/Ref"?: string;
  PNR?: string;
  Notas?: string;
  Observacoes?: string;
  Agente?: any;
  Responsavel?: any;
  [key: string]: any;
};

function extrairTexto(valor: any): string {
  if (!valor) return "";
  if (typeof valor === "string") return valor.trim();
  if (Array.isArray(valor)) {
    return valor
      .map((item) => (typeof item === "object" ? item?.name || item?.nome || "" : String(item)))
      .filter(Boolean)
      .join(", ");
  }
  if (typeof valor === "object") return valor?.name || valor?.nome || "";
  return String(valor).trim();
}

function obterData(valor: any): string {
  if (!valor) return "";
  if (typeof valor === "string") return valor.substring(0, 10);
  if (valor?.inicio) return String(valor.inicio).substring(0, 10);
  return "";
}

function avaliarPrazo(dataStr: string, concluida: boolean) {
  if (!dataStr || concluida) return { rotulo: dataStr ? dataStr.split("-").reverse().join("/") : "Sem prazo", status: "normal" };
  const hoje = new Date().toISOString().substring(0, 10);
  if (dataStr < hoje) {
    return { rotulo: `Atrasada (${dataStr.split("-").reverse().join("/")})`, status: "atrasada" };
  }
  if (dataStr === hoje) {
    return { rotulo: "Vence Hoje", status: "hoje" };
  }
  return { rotulo: dataStr.split("-").reverse().join("/"), status: "futura" };
}

function extrairNomeAgente(valor: any, lista: AgenteItem[]): string {
  if (!valor) return "Não atribuído";
  const arr = Array.isArray(valor) ? valor : [valor];
  if (arr.length === 0) return "Não atribuído";

  const nomes: string[] = [];
  for (const item of arr) {
    if (!item) continue;
    if (typeof item === "string") {
      const match = lista.find(
        (a) => a.notionUserId === item || a.nome.toLowerCase() === item.toLowerCase()
      );
      nomes.push(match ? match.nome : item);
    } else if (typeof item === "object") {
      const id = item.id;
      const nome = item.nome || item.name;
      if (nome) {
        nomes.push(nome);
      } else if (id) {
        const match = lista.find((a) => a.notionUserId === id);
        nomes.push(match ? match.nome : "Agente");
      }
    }
  }
  return nomes.length > 0 ? nomes.join(", ") : "Não atribuído";
}

function ehMinhaTarefa(t: Tarefa, meuNome: string, meuId: string): boolean {
  const ag = t.Agente || t.Responsavel || t["Responsável"];
  if (!ag) return false;
  const arr = Array.isArray(ag) ? ag : [ag];
  return arr.some((item) => {
    if (!item) return false;
    if (typeof item === "string") {
      return (
        (meuId && item === meuId) ||
        (meuNome && item.toLowerCase().includes(meuNome.toLowerCase()))
      );
    }
    if (typeof item === "object") {
      return (
        (meuId && item.id === meuId) ||
        (meuNome && (item.nome || item.name || "").toLowerCase().includes(meuNome.toLowerCase()))
      );
    }
    return false;
  });
}

export default function Tarefas({
  nome,
  perfil,
  meuNotionUserId = "",
  agentesDisponiveis = [],
}: {
  nome?: string;
  perfil?: string;
  meuNotionUserId?: string;
  agentesDisponiveis?: AgenteItem[];
}) {
  const router = useRouter();
  const { mostrarToast } = useToast();

  const [usuario, setUsuario] = useState<{ nome: string; perfil: "supervisor" | "agente"; notionUserId?: string }>({
    nome: nome || "Utilizador",
    perfil: (perfil as any) || "agente",
    notionUserId: meuNotionUserId || "",
  });
  const [temaEscuro, setTemaEscuro] = useState(true);

  const [listaAgentes, setListaAgentes] = useState<AgenteItem[]>(agentesDisponiveis);
  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const tarefasRef = useRef<Tarefa[]>([]);
  tarefasRef.current = tarefas;

  const [aCarregar, setACarregar] = useState(true);
  const [busca, setBusca] = useState("");
  const [filtroTab, setFiltroTab] = useState<"todas" | "minhas" | "urgentes" | "em_curso" | "concluidas">("minhas");

  // Paginação
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [linhasPorPagina, setLinhasPorPagina] = useState(15);

  // Barra de Criação Rápida Inline
  const [formTituloRapido, setFormTituloRapido] = useState("");
  const [prioridadeRapida, setPrioridadeRapida] = useState<"Média" | "Alta" | "Baixa">("Média");
  const [agenteRapido, setAgenteRapido] = useState<string>(meuNotionUserId || nome || "");
  const [aCriarRapido, setACriarRapido] = useState(false);

  // Bloco de Notas Rápidas
  const [notasRapidas, setNotasRapidas] = useState("");
  const [painelNotasAberto, setPainelNotasAberto] = useState(false);

  // Modal Detalhado
  const [modalAberto, setModalAberto] = useState(false);
  const [tarefaAtiva, setTarefaAtiva] = useState<Tarefa | null>(null);
  const [formTitulo, setFormTitulo] = useState("");
  const [formPrioridade, setFormPrioridade] = useState<"Média" | "Alta" | "Baixa">("Média");
  const [formStatus, setFormStatus] = useState<"Por Fazer" | "Em andamento" | "Concluído">("Por Fazer");
  const [formPrazo, setFormPrazo] = useState("");
  const [formAgente, setFormAgente] = useState("");
  const [formPNR, setFormPNR] = useState("");
  const [formNotas, setFormNotas] = useState("");
  const [aSubmeter, setASubmeter] = useState(false);
  const [podeExportarTarefas, setPodeExportarTarefas] = useState<boolean>(true);
  const [modalErro, setModalErro] = useState("");
  const isSupervisor = usuario.perfil === "supervisor";
  const [confirmarExclusaoTarefa, setConfirmarExclusaoTarefa] = useState<Tarefa | null>(null);
  const [aEliminarTarefa, setAEliminarTarefa] = useState(false);

  const hoje = new Date().toISOString().substring(0, 10);

  // Funções de Gestão de Modal
  const abrirCriarTarefa = useCallback(() => {
    setTarefaAtiva(null);
    setFormTitulo("");
    setFormPrioridade("Média");
    setFormStatus("Por Fazer");
    setFormPrazo(hoje);
    setFormAgente(usuario.notionUserId || meuNotionUserId || usuario.nome);
    setFormPNR("");
    setFormNotas("");
    setModalErro("");
    setModalAberto(true);
  }, [hoje, usuario.notionUserId, meuNotionUserId, usuario.nome]);

  const abrirEditarTarefa = useCallback((t: Tarefa) => {
    setTarefaAtiva(t);
    setFormTitulo(t.Tarefa || t["Título"] || t["Nome da tarefa"] || t.Titulo || t["Nome da Tarefa"] || "");
    const prio = (t.Prioridade as any) || "Média";
    setFormPrioridade(prio === "Urgente" ? "Alta" : prio);
    const st = (t.Status as any) || "Por Fazer";
    setFormStatus(st === "Pendente" ? "Por Fazer" : st === "Em Curso" ? "Em andamento" : st);
    setFormPrazo(obterData(t.Prazo));

    const ag = t.Agente || t.Responsavel || t["Responsável"];
    let idAg = "";
    if (Array.isArray(ag) && ag.length > 0) {
      idAg = ag[0].id || ag[0].nome || "";
    } else if (typeof ag === "object" && ag) {
      idAg = ag.id || ag.nome || "";
    } else if (typeof ag === "string") {
      idAg = ag;
    }
    setFormAgente(idAg || usuario.notionUserId || meuNotionUserId || usuario.nome);

    setFormPNR(t["Ref do Pedido"] || t["PNR/Ref"] || t.PNR || "");
    setFormNotas(t["Descrição"] || t.Notas || t.Observacoes || "");
    setModalErro("");
    setModalAberto(true);
  }, [usuario.notionUserId, meuNotionUserId, usuario.nome]);

  const fecharModalTarefa = useCallback(() => {
    setModalAberto(false);
    setTarefaAtiva(null);
    setModalErro("");
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("luandagate:abrir-tarefa-id");
      sessionStorage.removeItem("luandagate:abrir-tarefa-obj");
      const url = new URL(window.location.href);
      url.searchParams.delete("id");
      url.searchParams.delete("tarefa");
      window.history.replaceState({}, "", url.pathname + (url.search || ""));
    }
  }, []);

  async function executarExclusaoTarefa() {
    if (!confirmarExclusaoTarefa || !isSupervisor) return;
    const alvo = confirmarExclusaoTarefa;
    setAEliminarTarefa(true);
    try {
      const r = await fetch(`/api/tarefas/${alvo.id}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      if (r.ok) {
        setTarefas((prev) => prev.filter((t) => t.id !== alvo.id));
        if (tarefaAtiva?.id === alvo.id) {
          fecharModalTarefa();
        }
        mostrarToast("Tarefa eliminada com sucesso.", "sucesso");
      } else {
        const d = await r.json().catch(() => ({}));
        const msgErro = [d?.erro, d?.detalhe].filter(Boolean).join(": ");
        mostrarToast(msgErro || "Não foi possível eliminar a tarefa.", "erro");
      }
    } catch {
      mostrarToast("Erro de ligação ao eliminar a tarefa.", "erro");
    } finally {
      setAEliminarTarefa(false);
      setConfirmarExclusaoTarefa(null);
    }
  }

  // 1. REGISTO DO OUVINTE GLOBAL SPOTLIGHT (Executa apenas uma vez no mount)
  useEffect(() => {
    (window as any).__abrirTarefaModal = (item: any) => {
      if (item === "novo") abrirCriarTarefa();
      else if (item) abrirEditarTarefa(item);
    };

    const handler = (e: any) => {
      if (e.detail) {
        if (e.detail === "novo") abrirCriarTarefa();
        else abrirEditarTarefa(e.detail);
      }
    };
    window.addEventListener("luandagate:abrir-tarefa", handler);

    return () => {
      delete (window as any).__abrirTarefaModal;
      window.removeEventListener("luandagate:abrir-tarefa", handler);
    };
  }, [abrirCriarTarefa, abrirEditarTarefa]);

  // 2. VERIFICAÇÃO AUTOMÁTICA DE URL (?id=... ou ?q=...) APÓS CARREGAR
  useEffect(() => {
    const normalizarId = (idStr?: string | null) => (idStr ? idStr.replace(/-/g, "").toLowerCase() : "");
    const idGuardado = typeof window !== "undefined" ? sessionStorage.getItem("luandagate:abrir-tarefa-id") : null;
    const urlParams = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const idAlvo = idGuardado || urlParams?.get("id") || urlParams?.get("tarefa");
    const qParam = urlParams?.get("q");

    if (qParam) {
      setBusca(qParam);
    }

    if (!idAlvo) return;

    if (idAlvo === "novo") {
      abrirCriarTarefa();
      sessionStorage.removeItem("luandagate:abrir-tarefa-id");
      sessionStorage.removeItem("luandagate:abrir-tarefa-obj");
      return;
    }

    try {
      const objStr = sessionStorage.getItem("luandagate:abrir-tarefa-obj");
      if (objStr) {
        const obj = JSON.parse(objStr);
        if (obj && (normalizarId(obj.id) === normalizarId(idAlvo) || !idAlvo)) {
          abrirEditarTarefa(obj);
          sessionStorage.removeItem("luandagate:abrir-tarefa-id");
          sessionStorage.removeItem("luandagate:abrir-tarefa-obj");
          return;
        }
      }
    } catch {}

    const achado = tarefasRef.current.find((t) => normalizarId(t.id) === normalizarId(idAlvo));
    if (achado) {
      abrirEditarTarefa(achado);
      sessionStorage.removeItem("luandagate:abrir-tarefa-id");
      sessionStorage.removeItem("luandagate:abrir-tarefa-obj");
    } else if (tarefasRef.current.length > 0) {
      fetch(`/api/tarefas/${idAlvo}`, { credentials: "same-origin" })
        .then((r) => r.json())
        .then((d) => {
          if (d?.id) abrirEditarTarefa(d);
          sessionStorage.removeItem("luandagate:abrir-tarefa-id");
          sessionStorage.removeItem("luandagate:abrir-tarefa-obj");
        })
        .catch(() => {});
    }
  }, [tarefas.length, abrirCriarTarefa, abrirEditarTarefa]);

  useEffect(() => {
    const salvo = localStorage.getItem("luandagate-theme");
    if (salvo === "light") {
      setTemaEscuro(false);
      document.body.classList.add("light");
    } else {
      setTemaEscuro(true);
      document.body.classList.remove("light");
    }

    try {
      const notasSalvas = localStorage.getItem("luandagate_notas_rapidas");
      if (notasSalvas) setNotasRapidas(notasSalvas);
    } catch {}

    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        const ehSup = (d?.perfil || d?.role) === "supervisor";
        const perms = d?.permissoes || d?.utilizador?.permissoes;
        if (perms && typeof perms === "object") setPodeExportarTarefas(ehSup || Boolean(perms.exportarDados));
      })
      .catch(() => {});
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.nome) {
          setUsuario(d);
          if (d.notionUserId) {
            setAgenteRapido(d.notionUserId);
          }
        }
      })
      .catch(() => {});

    if (listaAgentes.length === 0) {
      fetch("/api/admin/usuarios", { credentials: "same-origin" })
        .then((r) => r.json())
        .then((dados) => {
          if (Array.isArray(dados)) {
            setListaAgentes(dados.map((u: any) => ({ nome: u.nome, notionUserId: u.notionUserId || "", perfil: u.perfil })));
          }
        })
        .catch(() => {});
    }
  }, [listaAgentes.length]);

  function alternarTema() {
    setTemaEscuro((prev) => {
      const novo = !prev;
      if (novo) {
        document.body.classList.remove("light");
        localStorage.setItem("luandagate-theme", "dark");
      } else {
        document.body.classList.add("light");
        localStorage.setItem("luandagate-theme", "light");
      }
      return novo;
    });
  }

  function handleSalvarNotas(valor: string) {
    setNotasRapidas(valor);
    try {
      localStorage.setItem("luandagate_notas_rapidas", valor);
    } catch {}
  }

  const carregarDados = useCallback(async () => {
    setACarregar(true);
    try {
      const res = await fetch("/api/tarefas?limit=150", { credentials: "same-origin" });
      if (!res.ok) throw new Error("Falha HTTP");
      const d = await res.json();
      const listaTarefas = d.items || d || [];
      setTarefas(Array.isArray(listaTarefas) ? listaTarefas : []);
    } catch {
      mostrarToast("Erro ao sincronizar tarefas.", "erro");
    } finally {
      setACarregar(false);
    }
  }, [mostrarToast]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  async function alternarConclusao(tarefa: Tarefa, e: React.MouseEvent) {
    e.stopPropagation();
    const stAtual = String(tarefa.Status || "").toLowerCase();
    const jaConcluida = stAtual.includes("conclu");
    const novoStatus = jaConcluida ? "Por Fazer" : "Concluído";

    setTarefas((prev) =>
      prev.map((t) => (t.id === tarefa.id ? { ...t, Status: novoStatus } : t))
    );

    try {
      const res = await fetch(`/api/tarefas/${tarefa.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ Status: novoStatus }),
      });
      if (!res.ok) throw new Error();
      mostrarToast(
        novoStatus === "Concluído" ? "Tarefa marcada como concluída!" : "Tarefa reaberta como pendente.",
        "sucesso"
      );
    } catch {
      setTarefas((prev) =>
        prev.map((t) => (t.id === tarefa.id ? { ...t, Status: tarefa.Status } : t))
      );
      mostrarToast("Não foi possível atualizar a tarefa.", "erro");
    }
  }

  // Submissão Rápida Inline com Responsável Atribuído Automaticamente
  async function submeterTarefaRapida(e: React.FormEvent) {
    e.preventDefault();
    const titulo = formTituloRapido.trim();
    if (!titulo) return;

    setACriarRapido(true);

    const agenteDestino = agenteRapido || usuario.notionUserId || meuNotionUserId || usuario.nome;

    const payload: Record<string, any> = {
      Tarefa: titulo,
      "Nome da tarefa": titulo,
      Status: "Por Fazer",
      Prioridade: prioridadeRapida,
      Prazo: hoje,
    };

    if (agenteDestino) {
      payload["Agente"] = [agenteDestino];
    }

    const tempId = `temp-${Date.now()}`;
    const tarefaOtimista: Tarefa = {
      id: tempId,
      Tarefa: titulo,
      "Nome da tarefa": titulo,
      Status: "Por Fazer",
      Prioridade: prioridadeRapida,
      Prazo: hoje,
      ...(agenteDestino ? { Agente: [agenteDestino] } : {}),
    };

    setFormTituloRapido("");
    setACriarRapido(false);
    setTarefas((prev) => [tarefaOtimista, ...prev]);

    try {
      const res = await fetch("/api/tarefas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) {
        const detalhe = d.detalhes ? d.detalhes.join(" — ") : d.erro;
        throw new Error(detalhe || "Falha ao criar tarefa rápida");
      }
      setTarefas((prev) => prev.map((item) => (item.id === tempId ? d : item)));
      mostrarToast(`Tarefa "${titulo}" adicionada com sucesso!`, "sucesso");
    } catch (err: any) {
      setTarefas((prev) => prev.filter((item) => item.id !== tempId));
      setFormTituloRapido(titulo);
      mostrarToast(err?.message || "Erro ao criar tarefa rápida.", "erro");
    }
  }

  const metricas = useMemo(() => {
    let minhas = 0;
    let urgentes = 0;
    let emCurso = 0;
    let concluidas = 0;

    tarefas.forEach((t) => {
      const st = String(t.Status || "").toLowerCase();
      const isConcluida = st.includes("conclu") || st.includes("arquiv");
      const prazo = obterData(t.Prazo);
      const prioridade = String(t.Prioridade || "").toLowerCase();

      if (ehMinhaTarefa(t, usuario.nome, usuario.notionUserId || meuNotionUserId || "")) {
        minhas++;
      }
      if (!isConcluida && (prazo <= hoje || prioridade === "alta" || prioridade === "urgente")) {
        urgentes++;
      }
      if (st.includes("andamento") || st.includes("curso") || st.includes("progresso")) {
        emCurso++;
      }
      if (isConcluida) {
        concluidas++;
      }
    });

    return { todas: tarefas.length, minhas, urgentes, emCurso, concluidas };
  }, [tarefas, usuario.nome, usuario.notionUserId, meuNotionUserId, hoje]);

  const filtradas = useMemo(() => {
    return tarefas.filter((t) => {
      const st = String(t.Status || "").toLowerCase();
      const isConcluida = st.includes("conclu") || st.includes("arquiv");
      const prazo = obterData(t.Prazo);
      const prioridade = String(t.Prioridade || "").toLowerCase();

      if (filtroTab === "minhas" && !ehMinhaTarefa(t, usuario.nome, usuario.notionUserId || meuNotionUserId || "")) {
        return false;
      }
      if (filtroTab === "urgentes" && (isConcluida || (prazo > hoje && prioridade !== "alta" && prioridade !== "urgente"))) {
        return false;
      }
      if (filtroTab === "em_curso" && !(st.includes("andamento") || st.includes("curso") || st.includes("progresso"))) {
        return false;
      }
      if (filtroTab === "concluidas" && !isConcluida) {
        return false;
      }

      const termo = busca.trim().toLowerCase();
      if (!termo) return true;

      const titulo = (t.Tarefa || t["Título"] || t["Nome da tarefa"] || t.Titulo || t["Nome da Tarefa"] || "").toLowerCase();
      const pnr = (t["Ref do Pedido"] || t["PNR/Ref"] || t.PNR || "").toLowerCase();
      const nomeAg = extrairNomeAgente(t.Agente || t.Responsavel || t["Responsável"], listaAgentes).toLowerCase();
      return titulo.includes(termo) || pnr.includes(termo) || nomeAg.includes(termo);
    });
  }, [tarefas, filtroTab, busca, usuario.nome, usuario.notionUserId, meuNotionUserId, listaAgentes, hoje]);

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / linhasPorPagina));
  const tarefasPaginadas = filtradas.slice(
    (paginaAtual - 1) * linhasPorPagina,
    paginaAtual * linhasPorPagina
  );

  async function submeterFormulario(e: React.FormEvent) {
    e.preventDefault();
    if (!formTitulo.trim()) {
      setModalErro("O título da tarefa é obrigatório.");
      return;
    }

    setASubmeter(true);
    setModalErro("");

    const payload: Record<string, any> = {
      Tarefa: formTitulo.trim(),
      "Nome da tarefa": formTitulo.trim(),
      Prioridade: formPrioridade,
      Status: formStatus,
      Prazo: formPrazo || null,
    };

    if (usuario.perfil === "supervisor" || !tarefaAtiva) {
      if (formAgente) {
        payload["Agente"] = [formAgente];
      } else {
        payload["Agente"] = [];
      }
    }

    if (formPNR.trim()) payload["Ref do Pedido"] = formPNR.trim();
    if (formNotas.trim()) payload["Notas"] = formNotas.trim();

    try {
      const url = tarefaAtiva ? `/api/tarefas/${tarefaAtiva.id}` : "/api/tarefas";
      const method = tarefaAtiva ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = d.detalhes ? d.detalhes.join(" — ") : d.erro || "Falha ao gravar tarefa";
        throw new Error(msg);
      }

      if (tarefaAtiva) {
        const idAlvo = tarefaAtiva.id;
        setTarefas((prev) =>
          prev.map((item) => (item.id === idAlvo ? ({ ...item, ...payload } as Tarefa) : item))
        );
        mostrarToast("Tarefa atualizada com sucesso!", "sucesso");
      } else {
        setTarefas((prev) => [d as Tarefa, ...prev]);
        mostrarToast("Tarefa criada com sucesso!", "sucesso");
      }
      fecharModalTarefa();
    } catch (err: any) {
      setModalErro(err.message || "Erro de ligação ao servidor.");
    } finally {
      setASubmeter(false);
    }
  }

  function exportarCSV() {
    if (!podeExportarTarefas) {
      mostrarToast("Sem permissão para exportar relatórios ou listas.", "erro");
      return;
    }
    if (filtradas.length === 0) {
      mostrarToast("Nenhuma tarefa para exportar.", "info");
      return;
    }

    const cabecalho = ["Título da Tarefa", "Status", "Prioridade", "Prazo", "Responsável", "PNR/Ref"];
    const linhas = filtradas.map((t) => [
      `"${(t.Tarefa || t["Título"] || t["Nome da tarefa"] || t.Titulo || t["Nome da Tarefa"] || "").replace(/"/g, '""')}"`,
      `"${t.Status || "Por Fazer"}"`,
      `"${t.Prioridade || "Média"}"`,
      `"${obterData(t.Prazo)}"`,
      `"${extrairNomeAgente(t.Agente || t.Responsavel || t["Responsável"], listaAgentes)}"`,
      `"${t["Ref do Pedido"] || t["PNR/Ref"] || t.PNR || ""}"`,
    ]);

    const csvContent = "\uFEFF" + [cabecalho.join(";"), ...linhas.map((l) => l.join(";"))].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `tarefas_luandagate_${hoje}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    mostrarToast(`${filtradas.length} tarefa(s) exportada(s).`, "sucesso");
  }

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "var(--bg)", display: "flex", flexDirection: "column" }}>
      {/* 1. Header Global com Gatilho Spotlight Oficial */}
      <BarraSuperior nome={usuario.nome} perfil={usuario.perfil} temaEscuro={temaEscuro} onAlternarTema={alternarTema} buscaAtiva={busca} onLimparBusca={() => {
          setBusca("");
          const url = new URL(window.location.href);
          url.searchParams.delete("q");
          window.history.replaceState({}, "", url.pathname + (url.search || ""));
        }} placeholderBusca="Pesquisar tarefa ou PNR..." />

      {/* 2. Conteúdo Principal */}
      <main className="view-container" style={{ flex: 1, paddingBottom: "60px", display: "flex", flexDirection: "column", gap: "14px" }}>
        
        {/* Cabeçalho da Página com Ações de Contexto */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "16px", marginTop: "10px" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 800, color: "var(--txt-heading)", letterSpacing: "-0.5px" }}>
              Tarefas & Follow-up
            </h1>
            
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <button type="button"
              className="sec"
              onClick={() => setPainelNotasAberto(!painelNotasAberto)}
              style={{
                height: "34px", borderRadius: "9px",
                gap: "6px",
                color: painelNotasAberto ? "var(--pri)" : "var(--txt-heading)",
                borderColor: painelNotasAberto ? "var(--bd-focus)" : "var(--bd)",
              }}
              title="Abrir bloco de rascunho rápido do balcão"
            >
              <Icons.Notes />
              <span>Notas Rápidas</span>
            </button>

            {usuario.perfil === "supervisor" && (
              <button type="button" className="sec" onClick={exportarCSV} title="Exportar tarefas para CSV" style={{ height: "34px", borderRadius: "9px", gap: "6px" }}>
              <Icons.Download />
              <span className="btn-text">Exportar</span>
            </button>
            )}

            <button type="button"
              className="sec"
              onClick={carregarDados}
              disabled={aCarregar}
              title="Atualizar tarefas"
              style={{ padding: "0 10px", height: "32px" }}
            >
              <Icons.Refresh spinning={aCarregar} />
            </button>

            <button type="button" className="pri tarefas-nova-btn" onClick={abrirCriarTarefa} style={{ height: "34px", borderRadius: "9px", gap: "6px" }}>
              <Icons.Plus />
              <span>Nova Tarefa</span>
            </button>
          </div>
        </div>

        {/* Bloco Retrátil de Notas Rápidas */}
        {painelNotasAberto && (
          <div
            style={{
              background: "var(--card)",
              border: "1px solid var(--bd-focus)",
              borderRadius: "14px",
              padding: "16px 20px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div className="crm-between">
              <div className="crm-row">
                <span style={{ color: "var(--primary)", display: "flex" }}><Icons.Notes /></span>
                <span style={{ fontSize: "13px", fontWeight: 800, color: "var(--txt-heading)" }}>
                  Bloco de Notas Rápidas (Rascunho de Balcão)
                </span>
                <span className="crm-meta">
                  · Guarda automaticamente no navegador
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPainelNotasAberto(false)}
                className="sec"
                style={{ height: "24px", padding: "0 8px", fontSize: "11px" }}
              >
                Recolher
              </button>
            </div>

            <textarea
              value={notasRapidas}
              onChange={(e) => handleSalvarNotas(e.target.value)}
              placeholder="Cole aqui notas de chamadas ativas, números de telefone, cotações provisórias de voo ou PNRs para tratar depois..."
              style={{
                width: "100%",
                minHeight: "85px",
                maxHeight: "180px",
                background: "var(--input-bg)",
                border: "1px solid var(--bd)",
                borderRadius: "10px",
                padding: "12px",
                fontSize: "13px",
                color: "var(--txt-heading)",
                outline: "none",
                fontFamily: "inherit",
                resize: "vertical",
                lineHeight: 1.45,
              }}
            />
          </div>
        )}

        {/* 3. BARRA DE CRIAÇÃO RÁPIDA INLINE COM RESPONSÁVEL */}
        <form
          className="form-tarefa-rapida"
          onSubmit={submeterTarefaRapida}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            background: "var(--card)",
            border: "1px solid var(--bd)",
            borderRadius: "14px",
            padding: "10px 14px",
            boxShadow: "var(--shadow-sm)",
            flexWrap: "wrap",
          }}
        >
          <span style={{ color: "var(--primary)", display: "flex" }}>
            <Icons.Plus />
          </span>

          <input
            value={formTituloRapido}
            onChange={(e) => setFormTituloRapido(e.target.value)}
            disabled={aCriarRapido}
            placeholder="Nova tarefa (ex: Ligar à TAAG)..."
            className="input-tarefa-rapida"
            style={{
              flex: 1,
              minWidth: "220px",
              background: "transparent",
              border: "none",
              outline: "none",
              fontSize: "13px",
              color: "var(--txt-heading)",
              fontFamily: "inherit",
            }}
          />

          <SelectCustom
            className=""
            disabled={aCriarRapido}
            value={prioridadeRapida}
            onChange={(val) => setPrioridadeRapida(val as any)}
            options={[{"value":"Média","label":"Prioridade: Média"},{"value":"Alta","label":"Prioridade: Alta"},{"value":"Baixa","label":"Prioridade: Baixa"}]}
            style={{
              width: "auto",
              height: "36px",
              minWidth: "150px",
              padding: "0 10px",
              borderRadius: "9px",
              border: "1px solid var(--bd)",
              background: "var(--bg-subtle)",
              color: "var(--txt-heading)",
              fontSize: "12px",
              fontWeight: 700,
            }}
          />

          {usuario.perfil === "supervisor" && listaAgentes.length > 0 && (
            <SelectCustom
              className=""
              disabled={aCriarRapido}
              value={agenteRapido}
              onChange={setAgenteRapido}
              options={[
                { value: "", label: "Atribuir a mim" },
                ...listaAgentes.map((ag: any) => ({ value: ag.nome || ag, label: ag.nome || ag })),
              ]}
              style={{
                width: "auto",
                height: "36px",
                minWidth: "160px",
                padding: "0 10px",
                borderRadius: "9px",
                border: "1px solid var(--bd)",
                background: "var(--bg-subtle)",
                color: "var(--txt-heading)",
                fontSize: "12px",
                fontWeight: 700,
              }}
            />
          )}

          <button
            type="submit"
            className="pri"
            disabled={aCriarRapido || !formTituloRapido.trim()}
            style={{
              height: "28px",
              padding: "0 10px",
              fontSize: "11px",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            <span>Adicionar</span>
            <Icons.CornerDownLeft />
          </button>
        </form>

        {/* Pílulas de Filtro (Tabs) */}
        <section className="filter-bar-panel">
          <div className="filter-pills-scroll">
            {[
              { id: "minhas", label: "Para Mim", count: metricas.minhas, icon: <Icons.User /> },
              { id: "urgentes", label: "Hoje & Urgentes", count: metricas.urgentes, icon: <Icons.AlertTriangle />, alerta: true },
              { id: "em_curso", label: "Em Andamento", count: metricas.emCurso, icon: <Icons.Clock /> },
              { id: "todas", label: "Todas as Tarefas", count: metricas.todas, icon: <Icons.Tarefas /> },
              { id: "concluidas", label: "Concluídas", count: metricas.concluidas, icon: <Icons.Check /> },
            ].map((tab) => {
              const ativo = filtroTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setFiltroTab(tab.id as any);
                    setPaginaAtual(1);
                  }}
                 className={`filter-pill-btn${ativo ? " active" : ""}${tab.alerta && tab.count > 0 ? " has-danger" : ""}`}>
                  {tab.icon}
                  <span>{tab.label}</span>
                  <span className="filter-pill-badge">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {filtradas.length > 0 && (
            <span style={{ fontSize: "12px", color: "var(--mut)" }}>
              A exibir {tarefasPaginadas.length} de {filtradas.length} tarefas
            </span>
          )}
        </section>

        {/* Tabela de Tarefas */}
        <div className="data-table-card">
          <div className="desktop-only-table" style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: "36px", textAlign: "center" }}></th>
                  <th style={{ minWidth: "260px" }}>Tarefa</th>
                  <th style={{ minWidth: "120px" }}>PNR / Voo</th>
                  <th style={{ minWidth: "110px" }}>Prioridade</th>
                  <th style={{ minWidth: "140px" }}>Prazo</th>
                  <th style={{ minWidth: "160px" }}>Responsável</th>
                  <th style={{ minWidth: "110px" }}>Estado</th>
                  <th style={{ minWidth: "90px", textAlign: "right" }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {aCarregar && tarefas.length === 0 ? (
                  Array.from({ length: 5 }).map((_, idx) => (
                    <tr key={idx}>
                      <td colSpan={8} style={{ padding: "16px" }}>
                        <div className="skeleton skeleton-line" style={{ width: "100%", height: "20px" }} />
                      </td>
                    </tr>
                  ))
                ) : filtradas.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ padding: 0 }}>
                      <EmptyState
                        icone="inbox"
                        titulo="Nenhuma tarefa encontrada"
                        descricao="Não existem tarefas correspondentes ao filtro ou pesquisa atual."
                      />
                    </td>
                  </tr>
                ) : (
                  tarefasPaginadas.map((t) => {
                    const titulo = t.Tarefa || t["Título"] || t["Nome da tarefa"] || t.Titulo || t["Nome da Tarefa"] || "Tarefa sem título";
                    const pnr = t["Ref do Pedido"] || t["PNR/Ref"] || t.PNR || "";
                    const st = String(t.Status || "Por Fazer");
                    const isConcluida = st.toLowerCase().includes("conclu");
                    const prioridade = (t.Prioridade || "Média") as "Alta" | "Média" | "Baixa";
                    const prazoStr = obterData(t.Prazo);
                    const prazoAvaliado = avaliarPrazo(prazoStr, isConcluida);
                    const resp = extrairNomeAgente(t.Agente || t.Responsavel || t["Responsável"], listaAgentes);

                    return (
                      <tr
                        key={t.id}
                        style={{
                          opacity: isConcluida ? 0.65 : 1,
                          transition: "opacity 0.15s ease",
                          cursor: "pointer",
                        }}
                        onClick={() => abrirEditarTarefa(t)}
                      >
                        {/* Checkbox de Conclusão Rápida */}
                        <td style={{ textAlign: "center", padding: "8px 4px 8px 12px" }}>
                          <button
                            type="button"
                            onClick={(e) => alternarConclusao(t, e)}
                            style={{
                              width: "20px",
                              height: "20px",
                              borderRadius: "6px",
                              border: `1.5px solid ${isConcluida ? "var(--status-pago-dot)" : "var(--bd)"}`,
                              background: isConcluida ? "var(--status-pago-dot)" : "var(--input-bg)",
                              color: "#ffffff",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              cursor: "pointer",
                              padding: 0,
                              transition: "all 0.15s ease",
                            }}
                            title={isConcluida ? "Reabrir tarefa" : "Marcar como concluída"}
                          >
                            {isConcluida && <Icons.Check />}
                          </button>
                        </td>

                        {/* Título da Tarefa */}
                        <td>
                          <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                            <span
                              style={{
                                fontWeight: 700,
                                color: isConcluida ? "var(--mut)" : "var(--txt-heading)",
                                textDecoration: isConcluida ? "line-through" : "none",
                              }}
                            >
                              {titulo}
                            </span>
                            {(t.Notas || t.Observacoes) && (
                              <span style={{ fontSize: "11px", color: "var(--mut)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "340px" }}>
                                {t.Notas || t.Observacoes}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* PNR Relacionado */}
                        <td>
                          {pnr ? (
                            <span
                              style={{
                                fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums",
                                fontSize: "12px",
                                fontWeight: 800,
                                color: "var(--primary)",
                                background: "var(--pri-light)",
                                padding: "2px 7px",
                                borderRadius: "5px",
                                border: "1px solid rgba(59, 130, 246, 0.25)",
                              }}
                            >
                              {pnr}
                            </span>
                          ) : (
                            <span style={{ color: "var(--mut)" }}>—</span>
                          )}
                        </td>

                        {/* Prioridade */}
                        <td>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              padding: "2px 7px",
                              borderRadius: "5px",
                              background:
                                prioridade === "Alta"
                                  ? "var(--status-pendente-bg)"
                                  : prioridade === "Média"
                                  ? "var(--status-parcial-bg)"
                                  : "var(--input-bg)",
                              color:
                                prioridade === "Alta"
                                  ? "var(--status-pendente-txt)"
                                  : prioridade === "Média"
                                  ? "var(--status-parcial-txt)"
                                  : "var(--txt)",
                            }}
                          >
                            {prioridade}
                          </span>
                        </td>

                        {/* Prazo */}
                        <td>
                          <span
                            style={{
                              fontSize: "12px",
                              fontWeight: prazoAvaliado.status !== "normal" ? 700 : 500,
                              color:
                                prazoAvaliado.status === "atrasada"
                                  ? "var(--status-pendente-txt)"
                                  : prazoAvaliado.status === "hoje"
                                  ? "#d97706"
                                  : "var(--txt)",
                            }}
                          >
                            {prazoAvaliado.rotulo}
                          </span>
                        </td>

                        {/* Responsável */}
                        <td>
                          <div className="crm-row-sm">
                            <span style={{ color: "var(--mut)" }}><Icons.User /></span>
                            <span style={{ fontSize: "12px", color: "var(--txt-heading)", fontWeight: 600 }}>
                              {resp}
                            </span>
                          </div>
                        </td>

                        {/* Estado */}
                        <td>
                          <span
                            className={`badge-status ${
                              isConcluida
                                ? "status-pago"
                                : st.toLowerCase().includes("andamento")
                                ? "status-parcial"
                                : "status-pendente"
                            }`}
                          >
                            <span className="status-dot" />
                            <span>{st}</span>
                          </span>
                        </td>

                        {/* Ações */}
                        <td style={{ textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                          <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "flex-end", gap: "6px" }}>
                            <button
                              type="button"
                              className="sec"
                              onClick={() => abrirEditarTarefa(t)}
                              style={{ height: "26px", padding: "0 8px", fontSize: "11px" }}
                            >
                              Editar
                            </button>
                            {isSupervisor && (
                              <button
                                type="button"
                                className="sec"
                                onClick={() => setConfirmarExclusaoTarefa(t)}
                                style={{
                                  height: "26px",
                                  width: "26px",
                                  padding: 0,
                                  color: "var(--status-pendente-txt)",
                                  borderColor: "rgba(244, 63, 94, 0.25)",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                }}
                                title="Apagar tarefa (Admin / Supervisor)"
                              >
                                <Icons.Trash />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Vista Cartões Mobile (Tarefas) */}
          <div className="mobile-only-cards">
            {filtradas.length === 0 && !aCarregar ? (
              <EmptyState
                icone="inbox"
                titulo="Nenhuma tarefa encontrada"
                descricao="Não existem tarefas correspondentes ao filtro ou pesquisa atual."
              />
            ) : (
              tarefasPaginadas.map((t) => {
                const titulo = t.Tarefa || t["Título"] || t["Nome da tarefa"] || t.Titulo || t["Nome da Tarefa"] || "Tarefa sem título";
                const pnr = t["Ref do Pedido"] || t["PNR/Ref"] || t.PNR || "";
                const st = String(t.Status || "Por Fazer");
                const isConcluida = st.toLowerCase().includes("conclu");
                const prioridade = (t.Prioridade || "Média") as "Alta" | "Média" | "Baixa";
                const prazoStr = obterData(t.Prazo);
                const prazoAvaliado = avaliarPrazo(prazoStr, isConcluida);
                const resp = extrairNomeAgente(t.Agente || t.Responsavel || t["Responsável"], listaAgentes);

                return (
                  <div
                    key={t.id}
                    onClick={() => abrirEditarTarefa(t)}
                    style={{
                      background: "var(--bg-subtle)",
                      border: "1px solid var(--bd)",
                      borderRadius: "14px",
                      padding: "12px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                      opacity: isConcluida ? 0.65 : 1,
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
                      <button
                        type="button"
                        onClick={(e) => alternarConclusao(t, e)}
                        style={{
                          width: "22px",
                          height: "22px",
                          marginTop: "1px",
                          flexShrink: 0,
                          borderRadius: "6px",
                          border: `1.5px solid ${isConcluida ? "var(--status-pago-dot)" : "var(--bd)"}`,
                          background: isConcluida ? "var(--status-pago-dot)" : "var(--card)",
                          color: "#ffffff",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          padding: 0,
                        }}
                      >
                        {isConcluida && <Icons.Check />}
                      </button>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: "13.5px",
                            fontWeight: 700,
                            color: isConcluida ? "var(--mut)" : "var(--txt-heading)",
                            textDecoration: isConcluida ? "line-through" : "none",
                            lineHeight: 1.35,
                          }}
                        >
                          {titulo}
                        </div>
                        {(t.Notas || t.Observacoes) && (
                          <div style={{ fontSize: "11.5px", color: "var(--mut)", marginTop: "3px", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                            {t.Notas || t.Observacoes}
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "6px", paddingTop: "6px", fontSize: "11px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                        {pnr && (
                          <span style={{ fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", fontWeight: 800, color: "var(--primary)", background: "var(--pri-light)", padding: "2px 6px", borderRadius: "4px" }}>
                            {pnr}
                          </span>
                        )}
                        <span
                          style={{
                            fontWeight: 700,
                            padding: "2px 6px",
                            borderRadius: "4px",
                            background: prioridade === "Alta" ? "var(--status-pendente-bg)" : prioridade === "Média" ? "var(--status-parcial-bg)" : "var(--card)",
                            color: prioridade === "Alta" ? "var(--status-pendente-txt)" : prioridade === "Média" ? "var(--status-parcial-txt)" : "var(--txt)",
                          }}
                        >
                          {prioridade}
                        </span>
                        <span style={{ color: prazoAvaliado.status === "atrasada" ? "var(--status-pendente-txt)" : "var(--mut)", fontWeight: 600 }}>
                          {prazoAvaliado.rotulo}
                        </span>
                      </div>

                      <div className="crm-row">
                        <span style={{ color: "var(--txt-heading)", fontWeight: 600 }}>
                          {resp}
                        </span>
                        {isSupervisor && (
                          <button
                            type="button"
                            className="sec"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmarExclusaoTarefa(t);
                            }}
                            style={{
                              height: "24px",
                              width: "24px",
                              padding: 0,
                              color: "var(--status-pendente-txt)",
                              borderColor: "rgba(244, 63, 94, 0.25)",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                            title="Apagar tarefa"
                          >
                            <Icons.Trash />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Paginação */}
          <div className="pagination-bar">
            {filtradas.length > 0 && (
          <div className="crm-row">
              <span>Linhas por página:</span>
              <SelectCustom
                  className=""
                  value={String(linhasPorPagina)}
                  onChange={(val) => {
                    setLinhasPorPagina(Number(val));
                    setPaginaAtual(1);
                  }}
                  options={["10", "15", "30"]}
                  style={{
                    width: "auto",
                    minWidth: "68px",
                    background: "var(--bg)",
                    color: "var(--txt-heading)",
                    border: "1px solid var(--bd)",
                    borderRadius: "6px",
                    padding: "4px 8px",
                    fontSize: "12px",
                  }}
                />
            </div>
        )}

            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
              <span>
                {filtradas.length === 0
                  ? "0 de 0"
                  : `${(paginaAtual - 1) * linhasPorPagina + 1}–${Math.min(
                      paginaAtual * linhasPorPagina,
                      filtradas.length
                    )} de ${filtradas.length}`}
              </span>

              <div className="crm-row-sm">
                <button type="button"
                  className="pagination-btn"
                  onClick={() => setPaginaAtual((p) => Math.max(p - 1, 1))}
                  disabled={paginaAtual <= 1}
                  title="Página anterior"
                >
                  <Icons.ChevronLeft />
                </button>
                <span style={{ fontWeight: 700, color: "var(--txt-heading)", padding: "0 6px" }}>
                  {paginaAtual} / {totalPaginas}
                </span>
                <button type="button"
                  className="pagination-btn"
                  onClick={() => setPaginaAtual((p) => Math.min(p + 1, totalPaginas))}
                  disabled={paginaAtual >= totalPaginas}
                  title="Próxima página"
                >
                  <Icons.ChevronRight />
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Modal Detalhado de Criação / Edição de Tarefas */}
      {modalAberto && (
        <div className="modal-overlay" onClick={fecharModalTarefa}>
          <div className="modal-content" style={{ maxWidth: "560px" }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "var(--txt-heading)" }}>
                {tarefaAtiva ? "Editar Tarefa" : "Nova Tarefa"}
              </h3>
              <button
                type="button"
                onClick={fecharModalTarefa}
                className="sec"
                style={{ padding: "4px 8px", border: "none", background: "transparent" }}
               aria-label="Fechar"><Icons.Close /></button>
            </div>

            <form onSubmit={submeterFormulario} noValidate style={{ display: "contents" }}>
              <div className="modal-body" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                {modalErro && <div className="alert-banner" style={{ margin: 0 }}>{modalErro}</div>}

                <div className="input-field-group">
                  <label className="input-field-label">Título da Tarefa *</label>
                  <input
                    className="text-input"
                    value={formTitulo}
                    onChange={(e) => setFormTitulo(e.target.value)}
                    placeholder="Ex: Fazer check-in no portal da TAAG"
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div className="input-field-group">
                    <label className="input-field-label">Prioridade</label>
                    <SelectCustom
                      value={formPrioridade}
                      onChange={(val) => setFormPrioridade(val as any)}
                      options={[{"value":"Média","label":"Média"},{"value":"Alta","label":"Alta"},{"value":"Baixa","label":"Baixa"}]}
                    />
                  </div>

                  <div className="input-field-group">
                    <label className="input-field-label">Estado</label>
                    <SelectCustom
                      value={formStatus}
                      onChange={(val) => setFormStatus(val as any)}
                      options={[{"value":"Por Fazer","label":"Por Fazer"},{"value":"Em andamento","label":"Em andamento"},{"value":"Concluído","label":"Concluído"}]}
                    />
                  </div>

                  <div className="input-field-group">
                    <label className="input-field-label">Prazo Limite</label>
                    <DatePickerCustom value={formPrazo} onChange={setFormPrazo} />
                  </div>

                  <div className="input-field-group">
                    <label className="input-field-label">PNR / Ref do Pedido</label>
                    <input
                      className="text-input"
                      value={formPNR}
                      onChange={(e) => setFormPNR(e.target.value.toUpperCase())}
                      placeholder="Ex: N8KPVX"
                    />
                  </div>

                  {/* Campo Agente Responsável */}
                  <div className="input-field-group" style={{ gridColumn: "span 2" }}>
                    <label className="input-field-label">Agente Responsável</label>
                    {usuario.perfil === "supervisor" ? (
                      <SelectCustom
                        searchable
                        value={formAgente}
                        onChange={setFormAgente}
                        options={listaAgentes.map((ag: any) => ({ value: ag.nome || ag, label: ag.nome || ag }))}
                      />
                    ) : (
                      <input
                        className="text-input"
                        value={usuario.nome}
                        disabled
                        style={{ opacity: 0.7, cursor: "not-allowed" }}
                      />
                    )}
                  </div>
                </div>

                <div className="input-field-group">
                  <label className="input-field-label">Notas / Detalhes</label>
                  <textarea
                    className="text-input"
                    value={formNotas}
                    onChange={(e) => setFormNotas(e.target.value)}
                    placeholder="Instruções adicionais para a realização da tarefa..."
                    style={{ minHeight: "65px", resize: "vertical", fontFamily: "inherit" }}
                  />
                </div>
              </div>

              <div className="modal-footer" style={{ justifyContent: "space-between", gap: "8px" }}>
                <div>
                  {isSupervisor && tarefaAtiva?.id && (
                    <button
                      type="button"
                      className="sec"
                      onClick={() => setConfirmarExclusaoTarefa(tarefaAtiva)}
                      disabled={aSubmeter || aEliminarTarefa}
                      style={{
                        color: "var(--status-pendente-txt)",
                        borderColor: "rgba(244, 63, 94, 0.3)",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Icons.Trash />
                      <span>Apagar Tarefa</span>
                    </button>
                  )}
                </div>

                <div className="crm-row">
                  <button type="button" className="sec" onClick={fecharModalTarefa}>
                    Cancelar
                  </button>
                  <button type="submit" className="pri" disabled={aSubmeter}>
                    {aSubmeter ? "A guardar..." : tarefaAtiva ? "Atualizar Tarefa" : "Criar Tarefa"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmarExclusaoTarefa && isSupervisor && (
        <div
          className="modal-overlay"
          onClick={() => !aEliminarTarefa && setConfirmarExclusaoTarefa(null)}
          style={{ zIndex: 13000 }}
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "430px", padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "10px",
                  background: "var(--status-pendente-bg)",
                  color: "var(--status-pendente-txt)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Icons.Trash />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "var(--txt-heading)" }}>
                  Apagar Tarefa
                </h3>
                <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "var(--mut)" }}>
                  Ação permanente exclusiva de Administrador / Supervisor
                </p>
              </div>
            </div>

            <p style={{ margin: 0, fontSize: "13px", color: "var(--txt)", lineHeight: 1.55 }}>
              Tem a certeza que pretende eliminar permanentemente a tarefa{" "}
              <strong>
                {confirmarExclusaoTarefa["Nome da tarefa"] ||
                  confirmarExclusaoTarefa.Titulo ||
                  confirmarExclusaoTarefa["Nome da Tarefa"] ||
                  "selecionada"}
              </strong>
              ?
            </p>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "4px" }}>
              <button
                type="button"
                className="sec"
                onClick={() => setConfirmarExclusaoTarefa(null)}
                disabled={aEliminarTarefa}
              >
                Cancelar
              </button>
              <button
                type="button"
                className={`pri${aEliminarTarefa ? " is-loading" : ""}`}
                onClick={executarExclusaoTarefa}
                disabled={aEliminarTarefa}
                style={{
                  background: "var(--status-pendente-dot)",
                  borderColor: "var(--status-pendente-dot)",
                  color: "#ffffff",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Icons.Trash />
                <span>{aEliminarTarefa ? "A apagar..." : "Sim, Apagar"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
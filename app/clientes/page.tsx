"use client";

export const dynamic = "force-dynamic";
import { prefetchPerfil360, cancelarPrefetchPerfil360 } from "@/components/GavetaPerfil360";
import BarraSuperior from "@/components/BarraSuperior";
import SelectCustom from "@/components/SelectCustom";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useLayoutEffect, useMemo, useState, useRef , useDeferredValue } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useToast } from "@/components/ToastProvider";
import MenuUtilizador from "@/components/MenuUtilizador";
import Notificacoes from "@/components/Notificacoes";
import ModalLeitorPassaportes from "@/components/ModalLeitorPassaportes";
import GavetaBilhetesCliente from "@/components/clientes/GavetaBilhetesCliente";
import ModalFormularioCliente from "@/components/clientes/ModalFormularioCliente";
import ModalLoteGds from "@/components/clientes/ModalLoteGds";
import ModalConfirmarExclusaoClientes from "@/components/clientes/ModalConfirmarExclusaoClientes";
import {
  construirEtiquetaDocumento,
  nomeFicheiroComEtiqueta,
  mesclarNumerosDocumentos,
  escolherMelhorValidade,
} from "@/lib/documentosCliente";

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
  User: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  UserPlus: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <line x1="19" y1="8" x2="19" y2="14" />
      <line x1="22" y1="11" x2="16" y2="11" />
    </svg>
  ),
  Building: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="16" height="20" x="4" y="2" rx="2" ry="2" />
      <path d="M9 22v-4h6v4" />
      <path d="M8 6h.01" />
      <path d="M16 6h.01" />
      <path d="M8 10h.01" />
      <path d="M16 10h.01" />
    </svg>
  ),
  Phone: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  ),
  Mail: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  ),
  Paperclip: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
    </svg>
  ),
  Plane: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l6 5.5-3.5 3.5-3.5-1L1 17l4 4 1-1 1-3.5 3.5-3.5 5.5 6l1.2-.7c.4-.2.7-.6.6-1.1Z" />
    </svg>
  ),
  Download: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" x2="12" y1="15" y2="3" />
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
  External: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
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
  Star: ({ filled, stroke }: { filled?: boolean; stroke?: string }) => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill={filled ? "#eab308" : "none"}
      stroke={filled ? "#eab308" : stroke || "currentColor"}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ cursor: "pointer", transition: "transform 0.15s ease", flexShrink: 0 }}
    >
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  ),
  AlertTriangle: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  WhatsApp: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.41a8.17 8.17 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24m4.52 11.66c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.13-1.06-.39-2.02-1.25-.75-.67-1.26-1.5-1.41-1.75-.15-.25-.02-.39.11-.51.11-.11.25-.29.37-.44.13-.14.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.56-1.34-.76-1.84-.2-.49-.4-.42-.56-.43h-.47c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1 0 1.24.9 2.44 1.03 2.61.13.17 1.78 2.71 4.3 3.8.6.26 1.07.41 1.44.53.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.11-.23-.17-.48-.3Z" />
    </svg>
  ),
  Passport: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
      <circle cx="12" cy="10" r="3" />
      <path d="M8 18h8" />
    </svg>
  ),
  Loader: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "spin 0.8s linear infinite" }}>
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  ),
  Copy: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  ),
  Check: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
};

import {
  type ClienteCRM as Cliente,
  type ContaEmpresaResumo,
  type EmpresaB2B,
  EMPRESAS_IGNORADAS,
  kzFormatado,
  diaFormatado,
  isEmpresaValida,
  extrairTexto,
  obterEmpresaCliente,
  verificarPassaporte,
  construirResumoConformidade,
  lerCacheClientesSessao,
  invalidarCacheClientes,
  invalidarCacheEmpresas,
  carregarClientes,
  carregarEmpresas,
} from "@/lib/clientes-helpers";
import ModalGerirEmpresa from "@/components/ModalGerirEmpresa";
import PainelOperacoesEmpresa, { prefetchOperacoesEmpresa, invalidarCacheOperacoesCliente } from "@/components/PainelOperacoesEmpresa";
import CentralConformidadeDrawer from "@/components/CentralConformidadeDrawer";
import { foiHidratadoNoCliente } from "@/lib/query-client";

export default function ClientesPage() {
  const router = useRouter();
  const { mostrarToast, confirmar } = useToast();

  const [clientes, setClientes] = useState<Cliente[]>(() =>
    foiHidratadoNoCliente() ? lerCacheClientesSessao() ?? [] : []
  );
  const clientesRef = useRef<Cliente[]>([]);
  clientesRef.current = clientes;

  const [camposSchema, setCamposSchema] = useState<any[]>([]);
  const [aCarregar, setACarregar] = useState<boolean>(() =>
    foiHidratadoNoCliente() ? !lerCacheClientesSessao()?.length : true
  );
  const [podeExportar, setPodeExportar] = useState<boolean>(false);
  const [podeGerirEmpresasB2B, setPodeGerirEmpresasB2B] = useState<boolean>(true);
  const [podeEliminarRegistros, setPodeEliminarRegistros] = useState<boolean>(false);
  const [empresasB2B, setEmpresasB2B] = useState<EmpresaB2B[]>([]);
  const [modalEmpresaAberto, setModalEmpresaAberto] = useState<boolean>(false);
  const [empresaEmEdicao, setEmpresaEmEdicao] = useState<Partial<EmpresaB2B> | ContaEmpresaResumo | null>(null);
  const [empresaOperacoesId, setEmpresaOperacoesId] = useState<string | null>(null);
  const [centralConformidadeAberta, setCentralConformidadeAberta] = useState<boolean>(false);
  const [escopoConformidade, setEscopoConformidade] = useState<string>("todas");

  useEffect(() => {
    const onAtualizado = (ev: Event) => {
      const lista = (ev as CustomEvent<Cliente[]>)?.detail;
      if (Array.isArray(lista)) {
        setClientes(lista);
      }
    };
    window.addEventListener("lg:clientes-atualizados", onAtualizado);
    return () => window.removeEventListener("lg:clientes-atualizados", onAtualizado);
  }, []);
  const [erro, setErro] = useState("");
  const [busca, setBusca] = useState("");
  const buscaDiferida = useDeferredValue(busca);
  useEffect(() => {
    // crm_q_clientes_init
    if (typeof window !== "undefined") {
      const qUrl = new URLSearchParams(window.location.search).get("q");
      if (qUrl) setBusca(qUrl);
    }
  }, []);
  const [filtroAtivo, setFiltroAtivo] = useState<string>("todos");
  const [empresaFiltro, setEmpresaFiltro] = useState<string>("todas");
  const [ordenacao, setOrdenacao] = useState<string>("padrao");

  const [usuario, setUsuario] = useState<{ nome: string; perfil: "supervisor" | "agente" } | null>(null);

  useLayoutEffect(() => {
    try {
      const salvo = sessionStorage.getItem("lg_perfil_cache_v1");
      if (salvo) {
        const parsed = JSON.parse(salvo);
        if (parsed?.nome) setUsuario((prev) => prev ?? parsed);
      }
    } catch {}
  }, []);
  const isSupervisor = usuario?.perfil === "supervisor";
  const [confirmarExclusaoClientes, setConfirmarExclusaoClientes] = useState<{ ids: string[]; label: string } | null>(null);
  const [aEliminarClientes, setAEliminarClientes] = useState(false);
  const [temaEscuro, setTemaEscuro] = useState(true);

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [limitePorPagina, setLimitePorPagina] = useState(10);

  // Estados de Seleção Múltipla & Atribuição em Lote a Empresa
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [modalLoteGdsAberto, setModalLoteGdsAberto] = useState(false);
  const [empresaLote, setEmpresaLote] = useState("");
  const [telefoneLote, setTelefoneLote] = useState("");
  const [emailLote, setEmailLote] = useState("");
  const [aplicarContactosLote, setAplicarContactosLote] = useState(false);
  const [aProcessarLote, setAProcessarLote] = useState(false);
  const [progressoLote, setProgressoLote] = useState<{ atual: number; total: number } | null>(null);

  // Estados do Modal de Edição / Criação
  const [modalAberto, setModalAberto] = useState(false);
  const [clienteAtivo, setClienteAtivo] = useState<Cliente | null>(null);
  const [modoCriar, setModoCriar] = useState(false);
  const [modalErro, setModalErro] = useState("");
  const [modalSucessoLote, setModalSucessoLote] = useState("");

  const [formNome, setFormNome] = useState("");
  const [formEmpresa, setFormEmpresa] = useState("");
  const [formTelefone, setFormTelefone] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formTipo, setFormTipo] = useState("Particular");
  const [formFavorito, setFormFavorito] = useState(false);
  const [formPassaporte, setFormPassaporte] = useState("");
  const [formValidadePassaporte, setFormValidadePassaporte] = useState("");
  const [formApelido, setFormApelido] = useState("");
  const [formNomesProprios, setFormNomesProprios] = useState("");
  const [formNacionalidade, setFormNacionalidade] = useState("");
  const [formDataNascimento, setFormDataNascimento] = useState("");
  const [formGenero, setFormGenero] = useState("");
  const [formBi, setFormBi] = useState("");
  const [formValidadeBi, setFormValidadeBi] = useState("");
  const [aSubmeter, setASubmeter] = useState(false);
  const [modalPassaportesLoteAberto, setModalPassaportesLoteAberto] = useState(false);
  const [ficheiroPassaporteModal, setFicheiroPassaporteModal] = useState<File | null>(null);
  const [estadoPassIaModal, setEstadoPassIaModal] = useState<"idle" | "a_ler" | "concluido" | "erro">("idle");
  const [infoExtraPassModal, setInfoExtraPassModal] = useState("");
  const [alertaValidadeModal, setAlertaValidadeModal] = useState<"expirado" | "risco" | null>(null);
  const [tipoDocModal, setTipoDocModal] = useState<"Passaporte" | "BI" | "">("");
  const [nacionalidadeDocModal, setNacionalidadeDocModal] = useState<string>("");
  const [arrastandoPassModal, setArrastandoPassModal] = useState(false);
  const [refreshDocsModalKey, setRefreshDocsModalKey] = useState(0);
  const passModalInputRef = useRef<HTMLInputElement>(null);

  // Estado da Gaveta Rápida de Bilhetes
  const [gavetaBilhetesCliente, setGavetaBilhetesCliente] = useState<Cliente | null>(null);

  // Funções de Gestão de Modal
  const abrirCriarCliente = useCallback((empresaPre?: ContaEmpresaResumo | null) => {
    setModoCriar(true);
    setClienteAtivo(null);
    setModalErro("");
    setModalSucessoLote("");
    setFormNome("");
    setFormEmpresa(empresaPre ? empresaPre.nome : "");
    setFormTelefone(empresaPre?.telefone || "");
    setFormEmail(empresaPre?.email || "");
    setFormTipo(empresaPre ? "Corporativo" : "Particular");
    setFormFavorito(false);
    setFormPassaporte("");
    setFormValidadePassaporte("");
    setFormApelido("");
    setFormNomesProprios("");
    setFormNacionalidade("");
    setFormDataNascimento("");
    setFormGenero("");
    setFormBi("");
    setFormValidadeBi("");
    setFicheiroPassaporteModal(null);
    setEstadoPassIaModal("idle");
    setInfoExtraPassModal("");
    setAlertaValidadeModal(null);
    setTipoDocModal("");
    setNacionalidadeDocModal("");
    setModalAberto(true);
  }, []);

  const abrirEditarCliente = useCallback((c: Cliente) => {
    setModoCriar(false);
    setClienteAtivo(c);
    setModalErro("");
    setModalSucessoLote("");
    const empValida = obterEmpresaCliente(c);
    setFormNome(extrairTexto(c["Nome do Cliente"]));
    setFormEmpresa(empValida);
    setFormTelefone(extrairTexto(c.Telefone));
    setFormEmail(extrairTexto(c.Email));
    setFormTipo(empValida ? (extrairTexto(c["Tipo de Cliente"]) || "Corporativo") : "Particular");
    setFormFavorito(!!(c.Favoritar || c.Favorito));
    setFormPassaporte(c["Nº do Passaporte"] || "");
    const rawValidade = c["Validade do Passaporte"] as any;
    const vDate = rawValidade?.inicio || rawValidade || "";
    setFormValidadePassaporte(typeof vDate === "string" ? vDate.substring(0, 10) : "");
    setFormApelido(extrairTexto(c.Apelido));
    setFormNomesProprios(extrairTexto(c["Nomes Próprios"]));
    const nacExistente = extrairTexto(c.Nacionalidade);
    const docTexto = String(c["Nº do Passaporte"] || "");
    const temBiAngola = /\d{7,9}[A-Z]{2}\d{3}/i.test(docTexto) || (Array.isArray(c.Documentos) && c.Documentos.some((d: any) => String(d?.name || "").includes("AGO")));
    setFormNacionalidade(nacExistente || (temBiAngola ? "AGO" : ""));
    const rawNasc = c["Data de Nascimento"] as any;
    const nDate = rawNasc?.inicio || rawNasc || "";
    setFormDataNascimento(typeof nDate === "string" ? nDate.substring(0, 10) : "");
    setFormGenero(extrairTexto(c["Género"]));
    setFormBi(extrairTexto(c["Nº do BI"]));
    const rawValBi = c["Validade do BI"] as any;
    const vBiDate = rawValBi?.inicio || rawValBi || "";
    setFormValidadeBi(typeof vBiDate === "string" ? vBiDate.substring(0, 10) : "");
    setFicheiroPassaporteModal(null);
    setEstadoPassIaModal("idle");
    setInfoExtraPassModal("");
    setAlertaValidadeModal(null);
    setTipoDocModal("");
    setModalAberto(true);
  }, []);

  const clienteSnapshotRef = useRef<string>("");

  useEffect(() => {
    if (modalAberto) {
      clienteSnapshotRef.current = JSON.stringify({
        formNome,
        formEmpresa,
        formTelefone,
        formEmail,
        formTipo,
        formFavorito,
        formPassaporte,
        formValidadePassaporte,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalAberto, clienteAtivo, modoCriar]);

  const fecharModal = useCallback(() => {
    setModalAberto(false);
    setClienteAtivo(null);
    setModalErro("");
    setModalSucessoLote("");
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("luandagate:abrir-cliente-id");
      sessionStorage.removeItem("luandagate:abrir-cliente-obj");
      const url = new URL(window.location.href);
      url.searchParams.delete("id");
      url.searchParams.delete("cliente");
      window.history.replaceState({}, "", url.pathname + (url.search || ""));
    }
  }, []);

  async function executarExclusaoClientes() {
    if (!confirmarExclusaoClientes || !isSupervisor) return;
    const alvoIds = confirmarExclusaoClientes.ids;
    setAEliminarClientes(true);
    let eliminados = 0;

    for (let i = 0; i < alvoIds.length; i += 3) {
      const lote = alvoIds.slice(i, i + 3);
      await Promise.all(
        lote.map(async (id) => {
          try {
            const r = await fetch(`/api/clientes/${id}`, {
              method: "DELETE",
              credentials: "same-origin",
            });
            if (r.ok) eliminados++;
          } catch {}
        })
      );
    }

    setAEliminarClientes(false);
    setConfirmarExclusaoClientes(null);

    if (eliminados > 0) {
      const setRemovidos = new Set(alvoIds);
      invalidarCacheClientes();
      setClientes((prev) => prev.filter((c) => !setRemovidos.has(c.id)));
      setSelecionados((prev) => prev.filter((id) => !setRemovidos.has(id)));
      if (clienteAtivo && setRemovidos.has(clienteAtivo.id)) {
        fecharModal();
      }
      mostrarToast(
        eliminados === 1
          ? "Cliente eliminado com sucesso."
          : `${eliminados} cliente(s) eliminado(s) com sucesso.`,
        "sucesso"
      );
    } else {
      mostrarToast("Não foi possível eliminar o(s) cliente(s).", "erro");
    }
  }

  // 1. REGISTO DO OUVINTE GLOBAL SPOTLIGHT
  useEffect(() => {
    (window as any).__abrirClienteModal = (item: any) => {
      if (item === "novo") abrirCriarCliente(null);
      else if (item) abrirEditarCliente(item);
    };

    const handler = (e: any) => {
      if (e.detail) {
        if (e.detail === "novo") abrirCriarCliente(null);
        else abrirEditarCliente(e.detail);
      }
    };
    window.addEventListener("luandagate:abrir-cliente", handler);

    return () => {
      delete (window as any).__abrirClienteModal;
      window.removeEventListener("luandagate:abrir-cliente", handler);
    };
  }, [abrirCriarCliente, abrirEditarCliente]);

  // 2. VERIFICAÇÃO AUTOMÁTICA DE URL (?id=... ou ?q=...) APÓS CARREGAR
  useEffect(() => {
    const normalizarId = (idStr?: string | null) => (idStr ? idStr.replace(/-/g, "").toLowerCase() : "");
    const idGuardado = typeof window !== "undefined" ? sessionStorage.getItem("luandagate:abrir-cliente-id") : null;
    const urlParams = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const idAlvo = idGuardado || urlParams?.get("id") || urlParams?.get("cliente");
    const qParam = urlParams?.get("q");

    if (qParam) {
      const empresaEncontrada = clientesRef.current
        .map((c) => obterEmpresaCliente(c))
        .find((emp) => emp && emp.toLowerCase().replace(/\s+/g, "") !== "luandagate" && emp.toLowerCase() === qParam.trim().toLowerCase());

      if (empresaEncontrada) {
        setEmpresaFiltro(empresaEncontrada);
        setFiltroAtivo("Corporativo");
      } else {
        setBusca(qParam);
      }
    }

    if (!idAlvo) return;

    if (idAlvo === "novo") {
      abrirCriarCliente(null);
      sessionStorage.removeItem("luandagate:abrir-cliente-id");
      sessionStorage.removeItem("luandagate:abrir-cliente-obj");
      return;
    }

    try {
      const objStr = sessionStorage.getItem("luandagate:abrir-cliente-obj");
      if (objStr) {
        const obj = JSON.parse(objStr);
        if (obj && (normalizarId(obj.id) === normalizarId(idAlvo) || !idAlvo)) {
          abrirEditarCliente(obj);
          sessionStorage.removeItem("luandagate:abrir-cliente-id");
          sessionStorage.removeItem("luandagate:abrir-cliente-obj");
          return;
        }
      }
    } catch {}

    const achado = clientesRef.current.find((c) => normalizarId(c.id) === normalizarId(idAlvo));
    if (achado) {
      abrirEditarCliente(achado);
      sessionStorage.removeItem("luandagate:abrir-cliente-id");
      sessionStorage.removeItem("luandagate:abrir-cliente-obj");
    } else if (clientesRef.current.length > 0) {
      fetch(`/api/clientes/${idAlvo}`, { credentials: "same-origin" })
        .then((r) => r.json())
        .then((d) => {
          if (d?.id) abrirEditarCliente(d);
          sessionStorage.removeItem("luandagate:abrir-cliente-id");
          sessionStorage.removeItem("luandagate:abrir-cliente-obj");
        })
        .catch(() => {});
    }
  }, [clientes.length, abrirCriarCliente, abrirEditarCliente]);

  useEffect(() => {
    fetch("/api/clientes/schema", { credentials: "same-origin" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.campos && Array.isArray(d.campos)) {
          setCamposSchema(d.campos);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const salvo = localStorage.getItem("luandagate-theme");
    if (salvo === "light") {
      setTemaEscuro(false);
      document.body.classList.add("light");
    } else {
      setTemaEscuro(true);
      document.body.classList.remove("light");
    }


    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.nome) setUsuario(d);
        const ehSup = (d?.perfil || d?.role) === "supervisor";
        const perms = d?.permissoes || d?.utilizador?.permissoes;
        if (perms && typeof perms === "object") {
          setPodeExportar(ehSup || Boolean(perms.exportarDados));
          setPodeGerirEmpresasB2B(ehSup || perms.gerirEmpresasB2B !== false);
          setPodeEliminarRegistros(ehSup || Boolean(perms.eliminarRegistros));
        } else if (d?.perfil || d?.role) {
          setPodeExportar(ehSup);
          setPodeGerirEmpresasB2B(true);
          setPodeEliminarRegistros(ehSup);
        }
      })
      .catch(() => {});
  }, []);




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

  const carregar = useCallback(async (forcar = false) => {
    const emCache = lerCacheClientesSessao();
    if (emCache && emCache.length > 0) {
      setClientes(emCache);
      setErro("");
    }
    setACarregar(true);
    setErro("");
    try {
      let dados: Cliente[] | null = null;
      let ultimoErro: unknown = null;
      for (let tentativa = 0; tentativa < 3; tentativa++) {
        try {
          dados = await carregarClientes(forcar || tentativa > 0);
          break;
        } catch (err) {
          ultimoErro = err;
          if ((err as Error).message === "sessao") throw err;
          await new Promise((r) => setTimeout(r, 650 * (tentativa + 1)));
        }
      }
      if (!dados) throw ultimoErro || new Error("falha");
      setClientes(dados);
      carregarEmpresas(forcar)
        .then((listaEmp) => {
          if (Array.isArray(listaEmp)) setEmpresasB2B(listaEmp);
        })
        .catch(() => {});
    } catch (e) {
      if ((e as Error).message === "sessao") {
        router.push("/login");
      } else if (!lerCacheClientesSessao()) {
        setErro("Não foi possível carregar a lista de clientes.");
        mostrarToast("Erro ao carregar lista de clientes.", "erro");
      }
    } finally {
      setACarregar(false);
    }
  }, [router, mostrarToast]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const propFavoritoNome = useMemo(() => {
    const achado = camposSchema.find((c) => c.nome.toLowerCase().includes("favorit"));
    return achado ? achado.nome : "Favoritar";
  }, [camposSchema]);

  async function alternarFavorito(c: Cliente, e: React.MouseEvent) {
    e.stopPropagation();
    const valorAtual = !!(c.Favoritar ?? c.Favorito);
    const novoValor = !valorAtual;

    setClientes((prev) =>
      prev.map((item) =>
        item.id === c.id ? { ...item, [propFavoritoNome]: novoValor, Favorito: novoValor, Favoritar: novoValor } : item
      )
    );

    try {
      await fetch(`/api/clientes/${c.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ [propFavoritoNome]: novoValor }),
      });
      invalidarCacheClientes();
      mostrarToast(novoValor ? "Marcado como Favorito." : "Removido dos Favoritos.", "info");
    } catch {
      setClientes((prev) =>
        prev.map((item) =>
          item.id === c.id ? { ...item, [propFavoritoNome]: valorAtual, Favorito: valorAtual, Favoritar: valorAtual } : item
        )
      );
    }
  }

  // Agrupamento inteligente por Empresa (ignorando "Geral" / particulares) + Métricas Globais
  const { metricas, empresasAgrupadas } = useMemo(() => {
    let particular = 0;
    let corporativo = 0;
    let favoritos = 0;
    let expirar = 0;
    const mapaEmpresas = new Map<string, ContaEmpresaResumo>();
    const mapaPorId = new Map<string, string>();

    empresasB2B.forEach((eb) => {
      const nomeLimpo = (eb.nome || "").trim();
      const norm = nomeLimpo.toLowerCase().replace(/\s+/g, "");
      if (!nomeLimpo || !isEmpresaValida(nomeLimpo) || norm === "luandagate") return;
      const chave = nomeLimpo.toLowerCase();
      mapaPorId.set(eb.id, chave);
      mapaEmpresas.set(chave, {
        id: eb.id,
        nome: nomeLimpo,
        nif: eb.nif ?? null,
        telefonePadrao: eb.telefonePadrao ?? null,
        emailCorporativo: eb.emailCorporativo ?? null,
        notas: eb.notas ?? null,
        passageiros: [],
        telefone: eb.telefonePadrao || "",
        email: eb.emailCorporativo || "",
        alertasPassaporte: 0,
      });
    });

    clientes.forEach((c) => {
      const emp = obterEmpresaCliente(c);
      const empRaw = extrairTexto(c.Empresa).toLowerCase();
      const isLuandagate = empRaw.replace(/\s+/g, "") === "luandagate";
      const isGeral = EMPRESAS_IGNORADAS.has(empRaw) || isLuandagate;
      const tipo = (extrairTexto(c["Tipo de Cliente"] ?? c.Tipo) || (emp ? "Corporativo" : "Particular")).toLowerCase();
      const isCorp = !isGeral && !isLuandagate && (!!emp || tipo.includes("corp") || tipo.includes("empresa"));

      if (isCorp) corporativo++;
      else particular++;

      if (c.Favoritar || c.Favorito) favoritos++;

      const pStatus = verificarPassaporte(c);
      const temAlertaPass = !!(pStatus && (pStatus.status === "a_expirar" || pStatus.status === "expirado"));
      if (temAlertaPass) {
        expirar++;
      }

      const chavePorId = c.EmpresaId ? mapaPorId.get(String(c.EmpresaId)) : undefined;
      const empNorm = emp.toLowerCase().replace(/\s+/g, "");
      if ((chavePorId || emp) && empNorm !== "luandagate") {
        const chave = chavePorId || emp.toLowerCase();
        const ed = c.EmpresaDados;
        const atual = mapaEmpresas.get(chave) || {
          id: ed?.id ?? c.EmpresaId ?? null,
          nome: ed?.nome || emp,
          nif: ed?.nif ?? null,
          telefonePadrao: ed?.telefonePadrao ?? null,
          emailCorporativo: ed?.emailCorporativo ?? null,
          notas: ed?.notas ?? null,
          passageiros: [],
          telefone: ed?.telefonePadrao || "",
          email: ed?.emailCorporativo || "",
          alertasPassaporte: 0,
        };

        if (!atual.id && (ed?.id || c.EmpresaId)) atual.id = ed?.id ?? c.EmpresaId ?? null;
        if (!atual.nif && ed?.nif) atual.nif = ed.nif;
        if (!atual.notas && ed?.notas) atual.notas = ed.notas;
        if (ed?.telefonePadrao && !atual.telefonePadrao) {
          atual.telefonePadrao = ed.telefonePadrao;
          atual.telefone = ed.telefonePadrao;
        }
        if (ed?.emailCorporativo && !atual.emailCorporativo) {
          atual.emailCorporativo = ed.emailCorporativo;
          atual.email = ed.emailCorporativo;
        }

        atual.passageiros.push(c);
        if (temAlertaPass) atual.alertasPassaporte += 1;

        mapaEmpresas.set(chave, atual);
      }
    });

    const listaEmpresas = Array.from(mapaEmpresas.values()).sort(
      (a, b) => b.passageiros.length - a.passageiros.length || a.nome.localeCompare(b.nome)
    );

    return {
      metricas: {
        total: clientes.length,
        particular,
        corporativo,
        empresas: listaEmpresas.length,
        favoritos,
        expirar,
      },
      empresasAgrupadas: listaEmpresas,
    };
  }, [clientes, empresasB2B]);

  const dadosEmpresaAtiva = useMemo(() => {
    if (empresaFiltro === "todas") return null;
    return empresasAgrupadas.find((e) => e.nome.toLowerCase() === empresaFiltro.toLowerCase()) || {
      nome: empresaFiltro,
      passageiros: [],
      telefone: "",
      email: "",
      alertasPassaporte: 0,
    };
  }, [empresaFiltro, empresasAgrupadas]);

  const empresasFiltradasNaAba = useMemo(() => {
    const termo = buscaDiferida.trim().toLowerCase();
    if (!termo) return empresasAgrupadas;
    return empresasAgrupadas.filter(
      (e) =>
        e.nome.toLowerCase().includes(termo) ||
        (e.nif || "").toLowerCase().includes(termo) ||
        (e.emailCorporativo || e.email || "").toLowerCase().includes(termo) ||
        e.passageiros.some((p) => extrairTexto(p["Nome do Cliente"]).toLowerCase().includes(termo))
    );
  }, [empresasAgrupadas, busca]);

  const filtrados = useMemo(() => {
    let lista = clientes;
    const termo = busca.trim().toLowerCase();

    if (empresaFiltro !== "todas") {
      lista = lista.filter((c) => obterEmpresaCliente(c).toLowerCase() === empresaFiltro.toLowerCase());
    }

    if (filtroAtivo === "Particular") {
      lista = lista.filter((c) => {
        const empRaw = extrairTexto(c.Empresa).toLowerCase();
        if (EMPRESAS_IGNORADAS.has(empRaw)) return true;
        const emp = obterEmpresaCliente(c);
        const tipo = (extrairTexto(c["Tipo de Cliente"]) || (emp ? "Corporativo" : "Particular")).toLowerCase();
        return !emp && !tipo.includes("corp") && !tipo.includes("empresa");
      });
    } else if (filtroAtivo === "Corporativo") {
      lista = lista.filter((c) => {
        const empRaw = extrairTexto(c.Empresa).toLowerCase();
        if (EMPRESAS_IGNORADAS.has(empRaw)) return false;
        const emp = obterEmpresaCliente(c);
        if (emp.toLowerCase().replace(/\s+/g, "") === "luandagate") return false;
        const tipo = (extrairTexto(c["Tipo de Cliente"]) || (emp ? "Corporativo" : "Particular")).toLowerCase();
        return !!emp || tipo.includes("corp") || tipo.includes("empresa");
      });
    } else if (filtroAtivo === "Favoritos") {
      lista = lista.filter((c) => !!(c.Favoritar || c.Favorito));
    } else if (filtroAtivo === "Expirar") {
      lista = lista.filter((c) => {
        const p = verificarPassaporte(c);
        return p && (p.status === "a_expirar" || p.status === "expirado");
      });
    }

    let resultado = !termo
      ? lista
      : lista.filter((c) => {
          const nm = extrairTexto(c["Nome do Cliente"]);
          const empresa = extrairTexto(c.Empresa);
          const telefone = extrairTexto(c.Telefone);
          const email = extrairTexto(c.Email);
          const passaporte = extrairTexto(c["Nº do Passaporte"]);
          return [nm, empresa, telefone, email, passaporte].some((v) => v.toLowerCase().includes(termo));
        });

    if (ordenacao !== "padrao") {
      const getCriacao = (x: any) => {
        const raw = x.criadoEm || x["Data de Criação"] || x["Data de Criacao"] || x.created_time || x.createdAt || "";
        const ts = raw ? new Date(raw).getTime() : 0;
        return Number.isFinite(ts) ? ts : 0;
      };

      resultado = [...resultado].sort((a, b) => {
        if (ordenacao === "nome_asc" || ordenacao === "nome_desc") {
          const cmp = extrairTexto(a["Nome do Cliente"]).localeCompare(extrairTexto(b["Nome do Cliente"]), "pt", {
            sensitivity: "base",
          });
          return ordenacao === "nome_asc" ? cmp : -cmp;
        }
        if (ordenacao === "criacao_desc" || ordenacao === "criacao_asc") {
          const diff = getCriacao(a) - getCriacao(b);
          if (diff !== 0) return ordenacao === "criacao_asc" ? diff : -diff;
          return String(a.id || "").localeCompare(String(b.id || ""));
        }
        if (ordenacao === "empresa_asc") {
          const empA = obterEmpresaCliente(a);
          const empB = obterEmpresaCliente(b);
          if (empA && !empB) return -1;
          if (!empA && empB) return 1;
          const cmpEmp = empA.localeCompare(empB, "pt", { sensitivity: "base" });
          if (cmpEmp !== 0) return cmpEmp;
          return extrairTexto(a["Nome do Cliente"]).localeCompare(extrairTexto(b["Nome do Cliente"]), "pt", {
            sensitivity: "base",
          });
        }
        return 0;
      });
    }

    return resultado;
  }, [clientes, buscaDiferida, filtroAtivo, empresaFiltro, ordenacao]);

  useEffect(() => {
    setPaginaAtual(1);
  }, [busca, filtroAtivo, empresaFiltro, limitePorPagina]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / limitePorPagina));
  const indiceInicio = (paginaAtual - 1) * limitePorPagina;
  const clientesPaginados = filtrados.slice(indiceInicio, indiceInicio + limitePorPagina);

  // Gestão de Seleção Múltipla
  const idsPaginaAtual = useMemo(() => clientesPaginados.map((c) => c.id), [clientesPaginados]);
  const todosDaPaginaSelecionados =
    idsPaginaAtual.length > 0 && idsPaginaAtual.every((id) => selecionados.includes(id));

  function alternarSelecaoCliente(id: string) {
    setSelecionados((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function alternarSelecionarPaginaAtual() {
    if (todosDaPaginaSelecionados) {
      setSelecionados((prev) => prev.filter((id) => !idsPaginaAtual.includes(id)));
    } else {
      setSelecionados((prev) => Array.from(new Set([...prev, ...idsPaginaAtual])));
    }
  }

  // Ao escolher ou escrever a empresa na barra em lote, preenche automaticamente telefone e e-mail padrão
  function handleMudarEmpresaLote(valor: string) {
    setEmpresaLote(valor);
    const achada = empresasAgrupadas.find((e) => e.nome.toLowerCase() === valor.trim().toLowerCase());
    if (achada) {
      setTelefoneLote(achada.telefone || "");
      setEmailLote(achada.email || "");
    }
  }

  async function executarAtribuicaoEmLote() {
    const empFinal = empresaLote.trim();
    if (!empFinal || !isEmpresaValida(empFinal)) {
      mostrarToast("Selecione ou escreva uma empresa válida para vincular.", "erro");
      return;
    }
    if (selecionados.length === 0) return;

    setAProcessarLote(true);
    setProgressoLote({ atual: 0, total: selecionados.length });

    const temCampo = (n: string) =>
      camposSchema.length === 0 || camposSchema.some((c) => c.nome.toLowerCase() === n.toLowerCase());
    const nomeReal = (n: string) =>
      camposSchema.find((c) => c.nome.toLowerCase() === n.toLowerCase())?.nome || n;

    const empConhecida = empresasAgrupadas.find((e) => e.nome.toLowerCase() === empFinal.toLowerCase());
    const payloadBase: Record<string, any> = {};
    if (temCampo("Empresa")) payloadBase[nomeReal("Empresa")] = empConhecida?.nome || empFinal;
    if (empConhecida?.id) payloadBase.EmpresaId = empConhecida.id;
    if (temCampo("Tipo de Cliente")) payloadBase[nomeReal("Tipo de Cliente")] = "Corporativo";
    if (aplicarContactosLote) {
      if (telefoneLote.trim() && temCampo("Telefone")) payloadBase[nomeReal("Telefone")] = telefoneLote.trim();
      if (emailLote.trim() && temCampo("Email")) payloadBase[nomeReal("Email")] = emailLote.trim();
    }

    const atualizadosMap = new Map<string, Cliente>();
    let falhas = 0;

    try {
      // Processa em lotes de 3 requisições simultâneas para respeitar o limite da API do Notion
      for (let i = 0; i < selecionados.length; i += 3) {
        const bloco = selecionados.slice(i, i + 3);
        await Promise.all(
          bloco.map(async (id) => {
            try {
              const res = await fetch(`/api/clientes/${id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify(payloadBase),
              });
              if (res.ok) {
                const d = await res.json();
                atualizadosMap.set(id, d);
              } else {
                falhas++;
              }
            } catch {
              falhas++;
            }
          })
        );
        setProgressoLote({ atual: Math.min(i + bloco.length, selecionados.length), total: selecionados.length });
        if (i + 3 < selecionados.length) {
          await new Promise((r) => setTimeout(r, 250));
        }
      }

      if (atualizadosMap.size > 0) {
        invalidarCacheClientes();
        setClientes((prev) => prev.map((c) => atualizadosMap.get(c.id) || c));
      }

      const qtdSucesso = atualizadosMap.size;
      setSelecionados([]);
      setProgressoLote(null);

      if (falhas === 0) {
        mostrarToast(`${qtdSucesso} passageiro(s) vinculados a "${empFinal}" com sucesso!`, "sucesso");
      } else {
        mostrarToast(`${qtdSucesso} atualizado(s), ${falhas} com erro. Verifique a ligação.`, "info");
      }
    } finally {
      setAProcessarLote(false);
      setProgressoLote(null);
    }
  }

  function exportarCSV() {
    if (!podeExportar) {
      mostrarToast("Sem permissão para exportar relatórios ou listas.", "erro");
      return;
    }
    if (filtrados.length === 0) {
      mostrarToast("Nenhum cliente para exportar nesta vista.", "info");
      return;
    }

    const cabecalho = ["Nome do Cliente", "Empresa", "Telefone", "Email", "Tipo de Cliente", "Nº Documentos", "Favorito", "Passaporte"];
    const linhas = filtrados.map((c) => [
      `"${(extrairTexto(c["Nome do Cliente"]) || "Cliente sem nome").replace(/"/g, '""')}"`,
      `"${obterEmpresaCliente(c).replace(/"/g, '""')}"`,
      `"${extrairTexto(c.Telefone).replace(/"/g, '""')}"`,
      `"${extrairTexto(c.Email).replace(/"/g, '""')}"`,
      `"${(obterEmpresaCliente(c) ? "Corporativo" : "Particular")}"`,
      `"${Array.isArray(c.Documentos) ? c.Documentos.length : 0}"`,
      `"${c.Favoritar || c.Favorito ? "Sim" : "Não"}"`,
      `"${c["Nº do Passaporte"] || ""}"`,
    ]);

    const csvContent = "\uFEFF" + [cabecalho.join(";"), ...linhas.map((l) => l.join(";"))].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `clientes_luandagate_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    mostrarToast(`${filtrados.length} cliente(s) exportado(s).`, "sucesso");
  }

  async function anexarPassaporteAoCliente(
    clienteId: string,
    file: File,
    substituir = false,
    tipoDoc: "Passaporte" | "BI" = "Passaporte",
    nacionalidade = ""
  ) {
    const docTag = construirEtiquetaDocumento(tipoDoc, nacionalidade);
    const nomeEtiquetado = nomeFicheiroComEtiqueta(file.name, tipoDoc, nacionalidade);
    const ficheiroFinal = new File([file], nomeEtiquetado, { type: file.type });

    const fd = new FormData();
    fd.append("prop", "Documentos");
    fd.append("docTag", docTag);
    if (substituir) fd.append("substituir", "true");
    fd.append("file", ficheiroFinal);
    const r = await fetch(`/api/clientes/${clienteId}/ficheiros`, {
      method: "POST",
      credentials: "same-origin",
      body: fd,
    });
    if (r.ok) {
      setRefreshDocsModalKey((k) => k + 1);
      invalidarCacheClientes();
    } else {
      const errDoc = await r.json().catch(() => ({}));
      mostrarToast(errDoc?.erro || "Não foi possível anexar o ficheiro do documento.", "erro");
    }
  }

  async function processarPassaporteNoModal(file: File) {
    setModalErro("");
    setFicheiroPassaporteModal(file);
    setEstadoPassIaModal("a_ler");
    setInfoExtraPassModal("");
    setAlertaValidadeModal(null);
    setTipoDocModal("");

    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/passaportes/extrair-ia", {
        method: "POST",
        credentials: "same-origin",
        body: fd,
      });
      const d = await res.json();

      if (!res.ok || !d?.ok || !d?.dados) {
        setEstadoPassIaModal("erro");
        setInfoExtraPassModal(d?.motivo || "Não foi possível ler automaticamente — preencha manualmente.");
        return;
      }

      const p = d.dados;
      const tipoLido: "Passaporte" | "BI" = p.tipoDocumento === "BI" ? "BI" : "Passaporte";
      const nacLida = String(p.nacionalidade || "");
      const numLido = p.numeroDocumento || p.numeroPassaporte || "";
      const valLida = p.validadeDocumento || p.validadePassaporte || "";

      if (p.nome) setFormNome(p.nome);
      if (p.apelido) setFormApelido(p.apelido);
      if (p.nomesProprios) setFormNomesProprios(p.nomesProprios);
      if (p.dataNascimento) setFormDataNascimento(String(p.dataNascimento).slice(0, 10));
      if (p.genero) setFormGenero(String(p.genero));
      if (numLido) {
        setFormPassaporte((prev) =>
          mesclarNumerosDocumentos(prev, {
            tipoDocumento: tipoLido,
            numeroDocumento: numLido,
            validadeDocumento: valLida,
            nacionalidade: nacLida,
          })
        );
      }
      if (valLida) {
        setFormValidadePassaporte((prev) =>
          escolherMelhorValidade(prev, formPassaporte, {
            tipoDocumento: tipoLido,
            numeroDocumento: numLido,
            validadeDocumento: valLida,
            nacionalidade: nacLida,
          })
        );
      }
      setTipoDocModal(tipoLido);
      if (!nacLida && (tipoLido === "BI" || /\d{7,9}[A-Z]{2}\d{3}/i.test(numLido))) {
        setNacionalidadeDocModal("AGO");
        setFormNacionalidade("AGO");
      }
      setNacionalidadeDocModal(nacLida);

      const extras = [
        p.nacionalidade ? `Nac.: ${p.nacionalidade}` : "",
        p.dataNascimento ? `Nasc.: ${p.dataNascimento.split("-").reverse().join("/")}` : "",
      ].filter(Boolean);
      setInfoExtraPassModal(extras.join(" · "));

      if (p.statusValidade === "expirado" || p.statusValidade === "risco") {
        setAlertaValidadeModal(p.statusValidade);
      }

      setEstadoPassIaModal("concluido");

      if (!modoCriar && clienteAtivo?.id) {
        await anexarPassaporteAoCliente(
          clienteAtivo.id,
          file,
          true,
          p.tipoDocumento === "BI" ? "BI" : "Passaporte",
          String(p.nacionalidade || "")
        );
        mostrarToast(`${p.tipoDocumento === "BI" ? "BI" : "Passaporte"} lido e anexado à ficha!`, "sucesso");
      }
    } catch {
      setEstadoPassIaModal("erro");
      setInfoExtraPassModal("Falha de rede ao ler passaporte.");
    }
  }

    function handleSincronizarIaCliente(dados: any, nomeFicheiro: string) {
    if (!dados || typeof dados !== "object") return;
    if (dados.nome) setFormNome(String(dados.nome).trim());
    if (dados.nomesProprios) setFormNomesProprios(String(dados.nomesProprios).trim());
    if (dados.apelido) setFormApelido(String(dados.apelido).trim());
    if (dados.nacionalidade) setFormNacionalidade(String(dados.nacionalidade).trim().toUpperCase());
    if (dados.dataNascimento) setFormDataNascimento(String(dados.dataNascimento).slice(0, 10));
    if (dados.genero) setFormGenero(String(dados.genero).trim().toUpperCase());

    const numDoc = String(dados.numeroDocumento || "")
      .replace(/^(?:PASSAPORTE|PASSAPOR|PASSPORT|BI|B\.I\.?|IDENTIDADE|CC)\s*[:\-]?\s*/i, "")
      .trim()
      .toUpperCase();
    const valDoc = dados.validadeDocumento ? String(dados.validadeDocumento).slice(0, 10) : "";
    const ehBi =
      String(dados.tipoDocumento || "").toLowerCase().includes("bi") ||
      /^\d{7,9}[A-Z]{2}\d{3}$/.test(numDoc);

    if (numDoc) {
      if (ehBi) {
        setFormBi(numDoc);
        if (valDoc) setFormValidadeBi(valDoc);
      } else {
        setFormPassaporte(numDoc);
        if (valDoc) setFormValidadePassaporte(valDoc);
      }
    }

    mostrarToast(`Dados atualizados pela IA a partir de "${nomeFicheiro}". Clique em Guardar Alterações.`, "sucesso");
  }

  async function guardarFormulario(manterAbertoParaOutro = false) {
    if (!formNome.trim()) {
      setModalErro("O Nome do Cliente é obrigatório.");
      return;
    }

    setASubmeter(true);
    setModalErro("");
    setModalSucessoLote("");

    try {
      const temCampo = (n: string) =>
        camposSchema.length === 0 || camposSchema.some((c) => c.nome.toLowerCase() === n.toLowerCase());
      const nomeReal = (n: string) =>
        camposSchema.find((c) => c.nome.toLowerCase() === n.toLowerCase())?.nome || n;

      const payload: Record<string, any> = {};
      const empresaBruta = isEmpresaValida(formEmpresa) ? formEmpresa.trim() : "";
      const tipoEscolhido = formTipo === "Particular" ? "Particular" : empresaBruta ? "Corporativo" : formTipo || "Particular";
      const empresaLimpa = tipoEscolhido === "Particular" ? null : empresaBruta || null;
      const telefoneLimpo = formTelefone.trim() || null;
      const emailLimpo = formEmail.trim() || null;

      if (temCampo("Nome do Cliente")) payload[nomeReal("Nome do Cliente")] = formNome.trim();
      if (temCampo("Tipo de Cliente")) payload[nomeReal("Tipo de Cliente")] = tipoEscolhido;
      if (temCampo(propFavoritoNome)) payload[propFavoritoNome] = formFavorito;

      if (temCampo("Empresa")) payload[nomeReal("Empresa")] = empresaLimpa;
      if (temCampo("Telefone")) payload[nomeReal("Telefone")] = telefoneLimpo;
      if (temCampo("Email")) payload[nomeReal("Email")] = emailLimpo;

      if (formPassaporte.trim() && temCampo("Nº do Passaporte")) payload[nomeReal("Nº do Passaporte")] = formPassaporte.trim();
      if (formValidadePassaporte && temCampo("Validade do Passaporte")) payload[nomeReal("Validade do Passaporte")] = formValidadePassaporte;
      if (formApelido.trim()) payload["Apelido"] = formApelido.trim();
      if (formNomesProprios.trim()) payload["Nomes Próprios"] = formNomesProprios.trim();
      if (formNacionalidade.trim()) payload["Nacionalidade"] = formNacionalidade.trim().toUpperCase();
      if (formDataNascimento) payload["Data de Nascimento"] = formDataNascimento;
      if (formGenero.trim()) payload["Género"] = formGenero.trim().toUpperCase();
      if (formBi.trim()) payload["Nº do BI"] = formBi.trim().toUpperCase();
      if (formValidadeBi) payload["Validade do BI"] = formValidadeBi;

      if (!modoCriar && clienteAtivo) {
        const alteracoes: Record<string, any> = {};
        for (const [k, v] of Object.entries(payload)) {
          const valAntigo = clienteAtivo[k];
          if (JSON.stringify(v) !== JSON.stringify(valAntigo)) {
            alteracoes[k] = v;
          }
        }

        if (Object.keys(alteracoes).length === 0) {
          fecharModal();
          mostrarToast("Alterações guardadas com sucesso!", "sucesso");
          return;
        }

        const res = await fetch(`/api/clientes/${clienteAtivo.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(alteracoes),
        });

        const d = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg = [d.erro, ...(d.detalhes ?? [])].filter(Boolean).join(" — ") || "Erro ao atualizar cliente";
          throw new Error(msg);
        }

        invalidarCacheClientes();
        setClientes((prev) => prev.map((item) => (item.id === clienteAtivo.id ? d : item)));
        mostrarToast("Cliente atualizado com sucesso!", "sucesso");
        fecharModal();
      } else {
        const res = await fetch("/api/clientes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(payload),
        });

        const d = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg = [d.erro, ...(d.detalhes ?? [])].filter(Boolean).join(" — ") || "Erro ao criar cliente";
          throw new Error(msg);
        }

        if (d?.id && ficheiroPassaporteModal) {
          await anexarPassaporteAoCliente(
            d.id,
            ficheiroPassaporteModal,
            false,
            tipoDocModal === "BI" ? "BI" : "Passaporte",
            nacionalidadeDocModal
          ).catch(() => {});
        }
        invalidarCacheClientes();
        setClientes((prev) => [d, ...prev]);

        if (manterAbertoParaOutro) {
          const nomeCriado = formNome.trim();
          setFormNome("");
          setFormPassaporte("");
          setFormValidadePassaporte("");
          setFormFavorito(false);
          setFicheiroPassaporteModal(null);
          setEstadoPassIaModal("idle");
          setInfoExtraPassModal("");
          setAlertaValidadeModal(null);
    setTipoDocModal("");
          if (passModalInputRef.current) passModalInputRef.current.value = "";
          setModalSucessoLote(`✓ "${nomeCriado}" registado em ${empresaLimpa}! Pode inserir o próximo passageiro.`);
          mostrarToast(`Passageiro "${nomeCriado}" registado!`, "sucesso");
        } else {
          mostrarToast("Cliente registado com sucesso!", "sucesso");
          fecharModal();
        }
      }
    } catch (err) {
      const msg = (err as Error).message;
      setModalErro(msg);
      mostrarToast(msg, "erro");
    } finally {
      setASubmeter(false);
    }
  }

  function submeterFormulario(e: React.FormEvent) {
    e.preventDefault();
    guardarFormulario(false);
  }

  const listaTabs = [
    { id: "todos", label: "Todos os Clientes", count: metricas.total },
    { id: "Empresas", label: "Empresas (B2B)", count: metricas.empresas, icon: <Icons.Building /> },
    { id: "Corporativo", label: "Corporativos", count: metricas.corporativo },
    { id: "Particular", label: "Particulares", count: metricas.particular },
    { id: "Favoritos", label: "Favoritos / VIP", count: metricas.favoritos, icon: <Icons.Star filled={true} /> },
    { id: "Expirar", label: "Documentos em Risco", count: metricas.expirar, alerta: true, icon: <Icons.AlertTriangle /> },
  ];

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "var(--bg)", display: "flex", flexDirection: "column" }}>
      {/* 1. Header Global com Gatilho Spotlight Oficial */}
      <BarraSuperior nome={usuario?.nome || "Utilizador"} perfil={usuario?.perfil || "agente"} temaEscuro={temaEscuro} onAlternarTema={alternarTema} buscaAtiva={busca} onLimparBusca={() => {
          setBusca("");
          const url = new URL(window.location.href);
          url.searchParams.delete("q");
          window.history.replaceState({}, "", url.pathname + (url.search || ""));
        }} placeholderBusca="Pesquisar cliente, empresa..." />

      {/* 2. Conteúdo Principal */}
      <main className="view-container" style={{ flex: 1, paddingBottom: "60px", display: "flex", flexDirection: "column", gap: "20px" }}>
        
        {/* Cabeçalho da Página com Ações de Contexto */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "13px", marginTop: "10px" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 800, color: "var(--txt-heading)", letterSpacing: "-0.5px" }}>
              Clientes & Passageiros
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: "13px", color: "var(--mut)" }}>
              Base de clientes registados, contas corporativas B2B e controlo de passaportes.
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <button
                type="button"
                className="sec"
                onClick={() => {
                  setEscopoConformidade(empresaFiltro || "todas");
                  setCentralConformidadeAberta(true);
                }}
                style={{ height: "34px", borderRadius: "9px", padding: "0 12px", fontSize: "12px", fontWeight: 700, borderColor: "rgba(251,191,36,0.45)", color: "var(--status-parcial-txt, #FFB95F)" }}
              >
                Central de Conformidade
              </button>
              <button type="button" className="sec" onClick={exportarCSV} title="Exportar dados para Excel" style={{ height: "34px", borderRadius: "9px", gap: "6px" }}>
              <Icons.Download />
              <span className="btn-text">Exportar</span>
            </button>

            <button type="button"
              className="sec"
              onClick={() => {
                carregar(true);
                mostrarToast("Dados sincronizados com a base de dados.", "info");
              }}
              disabled={aCarregar}
              title="Atualizar lista"
              style={{ padding: "0 10px", height: "34px", borderRadius: "9px" }}
            >
              <Icons.Refresh spinning={aCarregar} />
            </button>

            <button
              type="button"
              className="sec"
              onClick={() => setModalPassaportesLoteAberto(true)}
              style={{ height: "34px", borderRadius: "9px", gap: "6px", borderColor: "var(--bd-focus)", color: "var(--primary)" }}
              title="Importar 1 ou vários Passaportes ou Bilhetes de Identidade (foto ou PDF) com leitura automática por IA"
            >
              <Icons.Passport />
              <span>Ler Passaportes / BI (IA)</span>
            </button>

            {podeGerirEmpresasB2B && (filtroAtivo === "Empresas" || dadosEmpresaAtiva) && (
              <button
                type="button"
                className="sec"
                onClick={() => {
                  setEmpresaEmEdicao(null);
                  setModalEmpresaAberto(true);
                }}
                style={{ height: "34px", borderRadius: "9px", gap: "6px", display: "inline-flex", alignItems: "center", fontSize: "12px", fontWeight: 700 }}
              >
                <Icons.Building />
                <span>+ Nova Empresa</span>
              </button>
            )}

            <button type="button"
              className="pri clientes-novo-btn"
              onClick={() => abrirCriarCliente(dadosEmpresaAtiva)}
              style={{ height: "34px", borderRadius: "9px", gap: "6px", display: "inline-flex", alignItems: "center" }}
            >
              <Icons.UserPlus />
              <span>
                {dadosEmpresaAtiva ? `Novo Passageiro (${dadosEmpresaAtiva.nome})` : "+ Novo Cliente"}
              </span>
            </button>
          </div>
        </div>

        {/* Faixa Executiva de KPIs */}
        <section
          className="clientes-kpi-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "14px",
            marginTop: 0,
          }}
        >
          <div
            style={{
              background: "var(--card)",
              border: "1px solid var(--bd)",
              borderRadius: "14px",
              padding: "16px 18px",
              display: "flex",
              flexDirection: "column",
              gap: "4px",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Total Registado
            </span>
            <div style={{ fontSize: "20px", fontWeight: 800, color: "var(--txt-heading)", fontFamily: "\"Source Code Pro\", monospace", fontVariantNumeric: "tabular-nums", letterSpacing: "-0.3px", marginTop: "2px" }}>
              {metricas.total} passageiros
            </div>
            <span className="crm-meta">
              {metricas.particular} particulares · {metricas.corporativo} corporativos
            </span>
          </div>

          <div
            onClick={() => {
              setEmpresaFiltro("todas");
              setFiltroAtivo("Empresas");
            }}
            style={{
              background: "var(--card)",
              border: "1px solid var(--bd)",
              borderRadius: "14px",
              padding: "16px 18px",
              display: "flex",
              flexDirection: "column",
              gap: "4px",
              boxShadow: "var(--shadow-sm)",
              cursor: "pointer",
            }}
            title="Clique para abrir as pastas por empresa"
          >
            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--primary)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Contas Corporativas (B2B)
            </span>
            <div style={{ fontSize: "20px", fontWeight: 800, color: "var(--txt-heading)", fontFamily: "\"Source Code Pro\", monospace", fontVariantNumeric: "tabular-nums", letterSpacing: "-0.3px", marginTop: "2px" }}>
              {metricas.empresas} empresas
            </div>
            <span className="crm-meta">
              Clique para ver equipas e adicionar passageiros
            </span>
          </div>

          <div
            onClick={() => {
              setEmpresaFiltro("todas");
              setFiltroAtivo("Expirar");
            }}
            style={{
              background: "var(--card)",
              border: "1px solid var(--bd)",
              borderRadius: "14px",
              padding: "16px 18px",
              display: "flex",
              flexDirection: "column",
              gap: "4px",
              boxShadow: "var(--shadow-sm)",
              cursor: "pointer",
            }}
          >
            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Documentos em Risco
            </span>
            <div style={{ fontSize: "20px", fontWeight: 800, color: metricas.expirar > 0 ? "var(--status-parcial-txt)" : "var(--txt-heading)", fontFamily: "\"Source Code Pro\", monospace", fontVariantNumeric: "tabular-nums", letterSpacing: "-0.3px", marginTop: "2px" }}>
              {metricas.expirar} alertas
            </div>
            <span className="crm-meta">
              Validade inferior a 180 dias ou expirada
            </span>
          </div>

          <div
            onClick={() => {
              setEmpresaFiltro("todas");
              setFiltroAtivo("Favoritos");
            }}
            style={{
              background: "var(--card)",
              border: "1px solid var(--bd)",
              borderRadius: "14px",
              padding: "16px 18px",
              display: "flex",
              flexDirection: "column",
              gap: "4px",
              boxShadow: "var(--shadow-sm)",
              cursor: "pointer",
            }}
          >
            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Clientes VIP / Favoritos
            </span>
            <div style={{ fontSize: "20px", fontWeight: 800, color: "#eab308", fontFamily: "\"Source Code Pro\", monospace", fontVariantNumeric: "tabular-nums", letterSpacing: "-0.3px", marginTop: "2px" }}>
              {metricas.favoritos} favoritos
            </div>
            <span className="crm-meta">
              Passageiros com atendimento preferencial
            </span>
          </div>
        </section>

        {/* Pílulas de Filtros Operacionais + Seletor Direto por Empresa */}
        <section className="filter-bar-panel"
          style={{
            
            display: "flex",
            flexDirection: "column",
            alignItems: "stretch",
            justifyContent: "flex-start",
            gap: "10px",
            width: "100%",
            boxSizing: "border-box",
          }}
        >
          {/* Filtro Direto por Empresa */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              flexWrap: "wrap",
              width: "100%",
            }}
          >
            <div style={{ position: "relative", flex: "1 1 280px", minWidth: "220px" }}>
              <span
                style={{
                  position: "absolute",
                  left: "11px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--mut)",
                  display: "flex",
                  pointerEvents: "none",
                }}
              >
                <Icons.Search />
              </span>
              <input
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Filtrar nome, passaporte, BI, telefone..."
                style={{
                  width: "100%",
                  height: "36px",
                  boxSizing: "border-box",
                  padding: busca ? "0 28px 0 34px" : "0 12px 0 34px",
                  background: "var(--card)",
                  color: "var(--txt-heading)",
                  border: `1px solid ${busca ? "var(--pri)" : "var(--bd)"}`,
                  borderRadius: "8px",
                  fontSize: "12.5px",
                  outline: "none",
                }}
              />
              {busca && (
                <button
                  type="button"
                  onClick={() => setBusca("")}
                  title="Limpar pesquisa"
                  style={{
                    position: "absolute",
                    right: "6px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    color: "var(--mut)",
                    cursor: "pointer",
                    fontSize: "13px",
                    padding: "2px 4px",
                  }}
                >
                  ×
                </button>
              )}
            </div>

            <div style={{ flex: "0 0 240px", minWidth: "200px" }}>
              <SelectCustom
                className=""
                searchable
                value={empresaFiltro}
                onChange={(val) => {
                  setEmpresaFiltro(val);
                  if (val !== "todas" && filtroAtivo === "Empresas") {
                    setFiltroAtivo("Corporativo");
                  }
                }}
                options={[
                  { value: "todas", label: `Empresa: Todas (${empresasAgrupadas.length})` },
                  ...empresasAgrupadas.map((emp) => ({
                    value: emp.nome,
                    label: `${emp.nome} (${emp.passageiros.length})`,
                  })),
                ]}
                style={{
                  width: "100%",
                  height: "36px",
                  boxSizing: "border-box",
                  background: "var(--card)",
                  color: "var(--txt-heading)",
                  border: `1px solid ${empresaFiltro !== "todas" ? "var(--pri)" : "var(--bd)"}`,
                  borderRadius: "8px",
                  padding: "0 10px",
                  fontSize: "12px",
                  fontWeight: empresaFiltro !== "todas" ? 700 : 500,
                }}
              />
            </div>

            <div style={{ flex: "0 0 195px", minWidth: "175px" }}>
              <SelectCustom
                className=""
                value={ordenacao}
                onChange={(val) => {
                  setOrdenacao(val);
                  setPaginaAtual(1);
                }}
                options={[
                  { value: "padrao", label: "Ordenar: Padrão" },
                  { value: "nome_asc", label: "Nome (A – Z)" },
                  { value: "nome_desc", label: "Nome (Z – A)" },
                  { value: "criacao_desc", label: "Criação (Mais recentes)" },
                  { value: "criacao_asc", label: "Criação (Mais antigos)" },
                  { value: "empresa_asc", label: "Empresa (A – Z)" },
                ]}
                style={{
                  width: "100%",
                  height: "36px",
                  boxSizing: "border-box",
                  background: "var(--card)",
                  color: "var(--txt-heading)",
                  border: `1px solid ${ordenacao !== "padrao" ? "var(--pri)" : "var(--bd)"}`,
                  borderRadius: "8px",
                  padding: "0 10px",
                  fontSize: "12px",
                  fontWeight: ordenacao !== "padrao" ? 700 : 500,
                }}
              />
            </div>

            {empresaFiltro !== "todas" && (
              <button
                type="button"
                className="sec"
                onClick={() => setEmpresaFiltro("todas")}
                style={{ height: "36px", padding: "0 12px", fontSize: "12px", flexShrink: 0 }}
              >
                Limpar ✕
              </button>
            )}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              flexWrap: "wrap",
              width: "100%",
              paddingTop: "12px",
              borderTop: "1px solid var(--bd)",
            }}
          >
            {listaTabs.map((tab) => {
              const ativo = filtroAtivo === tab.id && empresaFiltro === "todas";
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setEmpresaFiltro("todas");
                    setFiltroAtivo(tab.id);
                  }}
                 className={`filter-pill-btn${ativo ? " active" : ""}${tab.alerta && tab.count > 0 ? " has-warning" : ""}`}>
                  {tab.icon}
                  <span>{tab.label}</span>
                  <span className="filter-pill-badge">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* BARRA FLUTUANTE DE ATRIBUIÇÃO EM LOTE A EMPRESA (Quando há clientes selecionados) */}
        {selecionados.length > 0 && (
          <section
            style={{
              background: "rgba(59, 130, 246, 0.1)",
              border: "1.5px solid var(--pri)",
              borderRadius: "14px",
              padding: "14px 18px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              boxShadow: "0 6px 20px rgba(0, 0, 0, 0.25)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => setModalLoteGdsAberto(true)}
                  style={{
                    height: "30px",
                    padding: "0 12px",
                    borderRadius: "8px",
                    border: "1px solid #3b82f6",
                    background: "#2563EB",
                    color: "#fff",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  ✈ Lote GDS ({Math.min(selecionados.length, 9)} pax)
                </button>
                <span
                  style={{
                    background: "var(--pri)",
                    color: "#ffffff",
                    fontSize: "12px",
                    fontWeight: 800,
                    padding: "3px 10px",
                    borderRadius: "999px",
                  }}
                >
                  {selecionados.length} selecionado(s)
                </span>
                <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--txt-heading)" }}>
                  Atribuir em lote a uma Empresa (Conta B2B)
                </span>
              </div>

              <div className="crm-row">
                {isSupervisor && (
                  <button
                    type="button"
                    className="sec"
                    onClick={() =>
                      setConfirmarExclusaoClientes({
                        ids: [...selecionados],
                        label: `${selecionados.length} cliente(s) selecionado(s)`,
                      })
                    }
                    disabled={aProcessarLote || aEliminarClientes}
                    style={{
                      height: "28px",
                      padding: "0 10px",
                      fontSize: "11px",
                      color: "var(--status-pendente-txt)",
                      borderColor: "rgba(244, 63, 94, 0.35)",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      fontWeight: 700,
                    }}
                  >
                    <Icons.Trash />
                    <span>Apagar ({selecionados.length})</span>
                  </button>
                )}

                <button
                  type="button"
                  className="sec"
                  onClick={() => setSelecionados([])}
                  disabled={aProcessarLote || aEliminarClientes}
                  style={{ height: "28px", padding: "0 10px", fontSize: "11px" }}
                >
                  Limpar seleção ✕
                </button>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "10px", alignItems: "end" }}>
              <div>
                <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "var(--mut)", marginBottom: "4px" }}>
                  Empresa de Destino *
                </label>
                <SelectCustom
                  searchable
                  allowCustom
                  value={empresaLote}
                  onChange={(val) => handleMudarEmpresaLote(val)}
                  placeholder="Ex: Technologic.ao"
                  options={empresasAgrupadas.map((emp) => emp.nome)}
                  style={{ height: "34px", fontSize: "12px" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "var(--mut)", marginBottom: "4px" }}>
                  Contacto Padrão da Empresa
                </label>
                <input
                  className="text-input"
                  value={telefoneLote}
                  onChange={(e) => setTelefoneLote(e.target.value)}
                  disabled={!aplicarContactosLote}
                  placeholder="+244 900 000 000"
                  style={{ height: "34px", fontSize: "12px", opacity: aplicarContactosLote ? 1 : 0.5 }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "var(--mut)", marginBottom: "4px" }}>
                  E-mail Corporativo Padrão
                </label>
                <input
                  className="text-input"
                  value={emailLote}
                  onChange={(e) => setEmailLote(e.target.value)}
                  disabled={!aplicarContactosLote}
                  placeholder="demo@exemplo.ao"
                  style={{ height: "34px", fontSize: "12px", opacity: aplicarContactosLote ? 1 : 0.5 }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "11px",
                    fontWeight: 600,
                    color: "var(--txt)",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={aplicarContactosLote}
                    onChange={(e) => setAplicarContactosLote(e.target.checked)}
                    style={{ accentColor: "var(--pri)" }}
                  />
                  <span>Aplicar contacto e e-mail padrão</span>
                </label>

                <button
                  type="button"
                  className={`pri${aProcessarLote ? " is-loading" : ""}`}
                  onClick={executarAtribuicaoEmLote}
                  disabled={aProcessarLote || !empresaLote.trim()}
                  style={{ height: "34px", fontSize: "12px", fontWeight: 800, justifyContent: "center", gap: "6px" }}
                >
                  {aProcessarLote ? <Icons.Loader /> : <Icons.Building />}
                  <span>
                    {aProcessarLote && progressoLote
                      ? `A guardar (${progressoLote.atual}/${progressoLote.total})...`
                      : `Vincular ${selecionados.length} à Empresa`}
                  </span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* PORTAL DA EMPRESA SELECIONADA (Banner com Criação Direta de Passageiros) */}
        {dadosEmpresaAtiva && (
          <section
            style={{
              background: "var(--card)",
              border: "1.5px solid rgba(59, 130, 246, 0.45)",
              borderRadius: "14px",
              padding: "18px 22px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "14px",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    padding: "2px 8px",
                    borderRadius: "4px",
                    background: "var(--pri-light)",
                    color: "var(--primary)",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Icons.Building />
                  Conta Corporativa B2B
                </span>
                <span style={{ fontSize: "12px", color: "var(--mut)" }}>
                  {dadosEmpresaAtiva.passageiros.length} passageiro(s) registado(s)
                </span>
              </div>

              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 800, color: "var(--txt-heading)" }}>
                {dadosEmpresaAtiva.nome}
              </h2>

              <div style={{ display: "flex", gap: "13px", flexWrap: "wrap", fontSize: "12px", color: "var(--mut)" }}>
                {dadosEmpresaAtiva.nif && (
                  <span>
                    NIF: <strong style={{ color: "var(--txt)" }}>{dadosEmpresaAtiva.nif}</strong>
                  </span>
                )}
                <span>
                  Telefone da Conta: <strong style={{ color: "var(--txt)" }}>{dadosEmpresaAtiva.telefonePadrao || dadosEmpresaAtiva.telefone || "Não definido"}</strong>
                </span>
                <span>
                  E-mail Corporativo: <strong style={{ color: "var(--txt)" }}>{dadosEmpresaAtiva.emailCorporativo || dadosEmpresaAtiva.email || "Não definido"}</strong>
                </span>
              </div>
              {dadosEmpresaAtiva.notas && (
                <div style={{ fontSize: "11.5px", color: "var(--mut)", marginTop: "2px" }}>
                  Política / Notas: <span style={{ color: "var(--txt)" }}>{dadosEmpresaAtiva.notas}</span>
                </div>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <button
                type="button"
                className="sec"
                onClick={() => {
                  setEmpresaFiltro("todas");
                  setFiltroAtivo("Empresas");
                }}
                style={{ height: "36px", padding: "0 12px", fontSize: "12px" }}
              >
                ← Todas as Empresas
              </button>

              {dadosEmpresaAtiva.id && (
                <button
                  type="button"
                  className="sec"
                  onMouseEnter={() => prefetchOperacoesEmpresa(String(dadosEmpresaAtiva.id))}
                  onFocus={() => prefetchOperacoesEmpresa(String(dadosEmpresaAtiva.id))}
                  onClick={() => setEmpresaOperacoesId(String(dadosEmpresaAtiva.id))}
                  style={{ height: "36px", padding: "0 12px", fontSize: "12px", fontWeight: 700, borderColor: "rgba(59,130,246,0.45)", color: "var(--primary)" }}
                >
                  Operações & Viagens
                </button>
              )}

              {podeGerirEmpresasB2B && (
                <button
                  type="button"
                  className="sec"
                  onClick={() => {
                    setEmpresaEmEdicao(dadosEmpresaAtiva);
                    setModalEmpresaAberto(true);
                  }}
                  style={{ height: "36px", padding: "0 12px", fontSize: "12px" }}
                >
                  Editar Empresa
                </button>
              )}

              <button
                type="button"
                className="pri"
                onClick={() => abrirCriarCliente(dadosEmpresaAtiva)}
                style={{
                  height: "36px",
                  padding: "0 16px",
                  fontSize: "12px",
                  fontWeight: 800,
                  gap: "6px",
                  display: "inline-flex",
                  alignItems: "center",
                }}
              >
                <Icons.UserPlus />
                <span>Adicionar Passageiro à {dadosEmpresaAtiva.nome}</span>
              </button>
            </div>
          </section>
        )}

        {erro && <div className="alert-banner">{erro}</div>}

        {/* VISTA 1: GRELHA DE EMPRESAS (CONTAS B2B) */}
        {filtroAtivo === "Empresas" && empresaFiltro === "todas" ? (
          <section className="clientes-empresas-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))", gap: "14px" }}>
            {aCarregar && clientes.length === 0 ? (
              <div style={{ fontSize: "13px", color: "var(--mut)", padding: "20px" }}>
                A carregar pastas corporativas...
              </div>
            ) : empresasFiltradasNaAba.length === 0 ? (
              <div
                style={{
                  gridColumn: "1 / -1",
                  padding: "36px",
                  textAlign: "center",
                  background: "var(--card)",
                  border: "1px solid var(--bd)",
                  borderRadius: "12px",
                  color: "var(--mut)",
                  fontSize: "13px",
                }}
              >
                Nenhuma empresa encontrada com este termo.
              </div>
            ) : (
              empresasFiltradasNaAba.map((emp) => {
              const selecionada =
                empresaFiltro.toLowerCase() === emp.nome.toLowerCase();
              const partesNome = emp.nome.trim().split(/\s+/).filter(Boolean);
              const iniciaisEmp =
                partesNome.length === 0
                  ? "B2"
                  : partesNome.length === 1
                  ? partesNome[0].slice(0, 2).toUpperCase()
                  : `${partesNome[0][0] || ""}${partesNome[1][0] || ""}`.toUpperCase();
              const telExibicao = (emp as any).telefonePadrao || emp.telefone;
              const emailExibicao = (emp as any).emailCorporativo || emp.email;

              const empAny = emp as any;
              const chaveAlertaNativa = Object.keys(empAny).find(
                (k) =>
                  /alerta|expir|risco/i.test(k) &&
                  typeof empAny[k] === "number"
              );

              const qtdAlertasEmp: number =
                chaveAlertaNativa !== undefined
                  ? Number(empAny[chaveAlertaNativa])
                  : emp.passageiros.filter((px) => {
                      const raw = extrairTexto(
                        (px as any)["Validade do Passaporte"] ??
                          (px as any)["Validade Passaporte"] ??
                          (px as any).validadePassaporte
                      );
                      if (!raw) return false;
                      const ptMatch = raw.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
                      const dt = ptMatch
                        ? new Date(Number(ptMatch[3]), Number(ptMatch[2]) - 1, Number(ptMatch[1]))
                        : new Date(raw);
                      if (Number.isNaN(dt.getTime())) return false;
                      return dt.getTime() <= Date.now() + 180 * 24 * 60 * 60 * 1000;
                    }).length;

              const formatarNomeCompacto = (nomeCompleto: string) => {
                const pedacos = nomeCompleto.trim().split(/\s+/).filter(Boolean);
                if (pedacos.length <= 2) return pedacos.join(" ");
                return `${pedacos[0]} ${pedacos[pedacos.length - 1]}`;
              };

              const nomesEquipaCurto = emp.passageiros
                .slice(0, 2)
                .map((px) => extrairTexto(px["Nome do Cliente"]))
                .filter(Boolean)
                .map(formatarNomeCompacto);

              return (
                <div
                  key={emp.id || emp.nome}
                  className="b2b-card-item"
                  style={{
                    padding: "16px",
                    borderRadius: "12px",
                    background: selecionada
                      ? "rgba(37, 99, 235, 0.08)"
                      : "var(--card)",
                    border: selecionada
                      ? "1px solid rgba(59, 130, 246, 0.65)"
                      : "1px solid rgba(148, 163, 184, 0.24)",
                    boxShadow: selecionada
                      ? "0 0 0 1px rgba(59, 130, 246, 0.35), var(--shadow-sm)"
                      : "var(--shadow-sm)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "13px",
                    transition: "border-color 140ms ease, box-shadow 140ms ease",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "12px", flex: 1 }}>
                    {/* Cabeçalho delimitado: Iniciais + Nome + NIF + Contagem */}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "10px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "11px",
                          minWidth: 0,
                        }}
                      >
                        <div
                          style={{
                            width: "36px",
                            height: "36px",
                            borderRadius: "9px",
                            background: "var(--bg)",
                            border: "1px solid rgba(148, 163, 184, 0.22)",
                            color: selecionada ? "#60a5fa" : "var(--txt-heading)",
                            fontSize: "12px",
                            fontWeight: 700,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          {iniciaisEmp}
                        </div>

                        <div style={{ minWidth: 0 }}>
                          <div
                            title={emp.nome}
                            style={{
                              fontSize: "15px",
                              fontWeight: 700,
                              color: "var(--txt-heading)",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              letterSpacing: "-0.2px",
                            }}
                          >
                            {emp.nome}
                          </div>
                          {emp.nif && (
                            <div
                              style={{
                                fontSize: "11.5px",
                                color: "var(--mut)",
                                fontFamily: "\"Source Code Pro\", monospace",
                                fontVariantNumeric: "tabular-nums",
                                marginTop: "2px",
                              }}
                            >
                              NIF {emp.nif}
                            </div>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setEmpresaFiltro(emp.nome);
                          setFiltroAtivo("Corporativo");
                        }}
                        title="Filtrar colaboradores desta empresa"
                        style={{
                          background: "none",
                          border: "none",
                          padding: "2px 4px",
                          fontFamily: "inherit",
                          fontSize: "12px",
                          fontWeight: 600,
                          color: "var(--txt)",
                          fontVariantNumeric: "tabular-nums",
                          cursor: "pointer",
                          whiteSpace: "nowrap",
                          flexShrink: 0,
                        }}
                      >
                        {emp.passageiros.length} pax
                      </button>
                    </div>

                    {/* Contactos com altura consistente para alinhar a linha da grelha */}
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "center",
                        gap: "5px",
                        minHeight: "34px",
                        fontSize: "12.5px",
                        color: "var(--txt)",
                      }}
                    >
                      {telExibicao && (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          <Icons.Phone />
                          <span>{telExibicao}</span>
                        </div>
                      )}
                      {emailExibicao && (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            minWidth: 0,
                            color: "var(--txt-heading)",
                          }}
                        >
                          <Icons.Mail />
                          <span
                            title={emailExibicao}
                            style={{
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {emailExibicao}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Política B2B ou nomes compactos da equipa */}
                    <div style={{ minHeight: "18px" }}>
                      {emp.notas ? (
                        <div
                          title={emp.notas}
                          style={{
                            fontSize: "12px",
                            color: "var(--txt-heading)",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {emp.notas}
                        </div>
                      ) : nomesEquipaCurto.length > 0 ? (
                        <div
                          title={nomesEquipaCurto.join(" · ")}
                          style={{
                            fontSize: "12px",
                            color: "var(--txt)",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          <span>{nomesEquipaCurto.join(" · ")}</span>
                          {emp.passageiros.length > 2 && (
                            <span style={{ color: "var(--mut)", marginLeft: "4px" }}>
                              +{emp.passageiros.length - 2}
                            </span>
                          )}
                        </div>
                      ) : null}
                    </div>

                    {/* Indicador documental limpo */}
                    <div>
                      {qtdAlertasEmp > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setEmpresaFiltro(emp.nome);
                            setFiltroAtivo("Expirar");
                          }}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            background: "none",
                            border: "none",
                            padding: 0,
                            fontFamily: "inherit",
                            fontSize: "12px",
                            fontWeight: 600,
                            color: "#FFB95F",
                            cursor: "pointer",
                          }}
                        >
                          <span
                            style={{
                              width: "6px",
                              height: "6px",
                              borderRadius: "999px",
                              background: "#FFB95F",
                            }}
                          />
                          <span>{qtdAlertasEmp} {qtdAlertasEmp === 1 ? "passaporte" : "passaportes"} em risco</span>
                        </button>
                      ) : (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            fontSize: "12px",
                            color: "var(--txt)",
                          }}
                        >
                          <span
                            style={{
                              width: "6px",
                              height: "6px",
                              borderRadius: "999px",
                              background: "#4EDEA3",
                            }}
                          />
                          <span>Documentação em dia</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Ações delimitadas na base */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      paddingTop: "11px",
                      borderTop: "1px solid rgba(148, 163, 184, 0.16)",
                    }}
                  >
                    {emp.id && (
                      <button
                        type="button"
                        className="b2b-op-btn"
                        onMouseEnter={() => prefetchOperacoesEmpresa(String(emp.id))}
                        onFocus={() => prefetchOperacoesEmpresa(String(emp.id))}
                        onClick={() => setEmpresaOperacoesId(String(emp.id))}
                        style={{
                          flex: 1,
                          height: "32px",
                          padding: "0 12px",
                          borderRadius: "8px",
                          fontFamily: "inherit",
                          fontSize: "12px",
                          fontWeight: 600,
                          whiteSpace: "nowrap",
                          cursor: "pointer",
                          background: selecionada
                            ? "var(--primary)"
                            : "var(--bg)",
                          color: selecionada ? "#ffffff" : "var(--txt-heading)",
                          border: selecionada
                            ? "1px solid var(--primary)"
                            : "1px solid rgba(148, 163, 184, 0.22)",
                          transition: "all 120ms ease",
                        }}
                      >
                        Controlo Operacional
                      </button>
                    )}

                    {podeGerirEmpresasB2B && (
                      <button
                        type="button"
                        onClick={() => {
                          setEmpresaEmEdicao(emp);
                          setModalEmpresaAberto(true);
                        }}
                        style={{
                          height: "32px",
                          padding: "0 11px",
                          borderRadius: "8px",
                          fontFamily: "inherit",
                          fontSize: "12px",
                          fontWeight: 500,
                          background: "transparent",
                          color: "var(--txt)",
                          border: "1px solid rgba(148, 163, 184, 0.22)",
                          cursor: "pointer",
                        }}
                      >
                        Perfil
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => abrirCriarCliente(emp)}
                      style={{
                        height: "32px",
                        padding: "0 11px",
                        borderRadius: "8px",
                        fontFamily: "inherit",
                        fontSize: "12px",
                        fontWeight: 600,
                        background: "transparent",
                        color: "var(--txt)",
                        border: "1px solid rgba(148, 163, 184, 0.22)",
                        cursor: "pointer",
                        whiteSpace: "nowrap",
                      }}
                    >
                      + Pax
                    </button>
                  </div>
                </div>
              );
            })
            )}
          </section>
        ) : (
          /* VISTA 2: TABELA DE CLIENTES & PASSAGEIROS COM SELEÇÃO MÚLTIPLA */
          <div className="data-table-card">
            <div className="desktop-only-table" style={{ overflowX: "auto" }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: "36px", paddingLeft: "14px", paddingRight: "4px" }}>
                      <input
                        type="checkbox"
                        checked={todosDaPaginaSelecionados}
                        onChange={alternarSelecionarPaginaAtual}
                        title="Selecionar todos desta página"
                        style={{ width: "15px", height: "15px", accentColor: "var(--pri)", cursor: "pointer" }}
                      />
                    </th>
                    <th style={{ width: "32px", paddingLeft: "4px", paddingRight: "4px" }}></th>
                    <th style={{ minWidth: "200px" }}>Nome do Cliente</th>
                    <th style={{ minWidth: "140px" }}>Contacto</th>
                    <th style={{ minWidth: "160px" }}>Email</th>
                    <th style={{ minWidth: "100px" }}>Tipo</th>
                    <th style={{ minWidth: "160px" }}>Validade Doc.</th>
                    <th style={{ minWidth: "110px" }}>Documentos</th>
                    <th style={{ minWidth: "160px", textAlign: "right" }}>Ações Rápidas</th>
                  </tr>
                </thead>
                <tbody>
                  {aCarregar && clientes.length === 0 ? (
                    Array.from({ length: 5 }).map((_, idx) => (
                      <tr key={idx}>
                        <td colSpan={9} style={{ padding: "16px" }}>
                          <div className="skeleton skeleton-line" style={{ width: "100%", height: "20px" }} />
                        </td>
                      </tr>
                    ))
                  ) : filtrados.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ textAlign: "center", padding: "36px", color: "var(--mut)" }}>
                        Nenhum cliente encontrado com este filtro.
                      </td>
                    </tr>
                  ) : (
                    clientesPaginados.map((c) => {
                      const nomeStr = extrairTexto(c["Nome do Cliente"]) || "Cliente sem nome";
                      const empresa = obterEmpresaCliente(c);
                      const empRaw = extrairTexto(c.Empresa).toLowerCase();
                      const isLuandagate = empRaw.replace(/\s+/g, "") === "luandagate";
                      const isGeral = EMPRESAS_IGNORADAS.has(empRaw) || isLuandagate;
                      const telefone = extrairTexto(c.Telefone);
                      const email = extrairTexto(c.Email);
                      const tipo = isGeral
                        ? "Particular"
                        : extrairTexto(c["Tipo de Cliente"]) || (empresa ? "Corporativo" : "Particular");
                      const isCorporativo =
                        !isGeral && (!!empresa || tipo.toLowerCase().includes("corp") || tipo.toLowerCase().includes("empresa"));
                      const nDocs = Array.isArray(c.Documentos) ? c.Documentos.length : 0;
                      const pStatus = verificarPassaporte(c);
                      const isSelecionado = selecionados.includes(c.id);

                      const telLimpo = telefone.replace(/\D/g, "");
                      const linkWhatsApp =
                        pStatus && (pStatus.status === "a_expirar" || pStatus.status === "expirado") && telLimpo
                          ? `https://wa.me/${telLimpo}?text=${encodeURIComponent(
                              (pStatus.tipoDoc === "BI"
                                ? `Olá ${nomeStr}, informamos através da Luandagate que o seu Bilhete de Identidade (${pStatus.numeroDoc || c["Nº do BI"] || ""}) ` +
                                  (pStatus.status === "expirado"
                                    ? "encontra-se expirado."
                                    : `expira em ${pStatus.dias} dias (${pStatus.data}).`) +
                                  " Recomendamos a sua renovação atempada para evitar constrangimentos nas próximas viagens."
                                : `Olá ${nomeStr}, informamos através da Luandagate que o seu passaporte (${pStatus.numeroDoc || c["Nº do Passaporte"] || ""}) ` +
                                  (pStatus.status === "expirado"
                                    ? "encontra-se expirado."
                                    : `expira em ${pStatus.dias} dias (${pStatus.data}).`) +
                                  " Lembramos a importância da antecedência mínima de 6 meses para viagens internacionais.")
                            )}`
                          : null;

                      const isFav = !!(c.Favoritar || c.Favorito);

                      return (
                        <tr
                          key={c.id}
                          style={{
                            background: isSelecionado ? "rgba(59, 130, 246, 0.08)" : undefined,
                          }}
                        >
                          <td style={{ paddingLeft: "14px", paddingRight: "4px" }}>
                            <input
                              type="checkbox"
                              checked={isSelecionado}
                              onChange={() => alternarSelecaoCliente(c.id)}
                              style={{ width: "15px", height: "15px", accentColor: "var(--pri)", cursor: "pointer" }}
                            />
                          </td>

                          <td style={{ paddingLeft: "4px", paddingRight: "4px" }}>
                            <button
                              type="button"
                              onClick={(e) => alternarFavorito(c, e)}
                              title={isFav ? "Remover dos Favoritos" : "Marcar como Favorito"}
                              style={{ background: "none", border: "none", padding: 0, display: "flex", cursor: "pointer" }}
                            >
                              <Icons.Star filled={isFav} />
                            </button>
                          </td>

                          <td>
                            <div className="crm-row">
                              <span style={{ color: "var(--mut-light)", display: "flex" }}>
                                <Icons.User />
                              </span>
                              <div>
                                <div style={{ fontWeight: "700", color: "var(--txt-heading)" }}>{nomeStr}</div>
                                {empresa && !isLuandagate && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEmpresaFiltro(empresa);
                                      setFiltroAtivo("Corporativo");
                                    }}
                                    style={{
                                      marginTop: "2px",
                                      background: "var(--pri-light)",
                                      color: "var(--primary)",
                                      border: "none",
                                      borderRadius: "4px",
                                      padding: "1px 6px",
                                      fontSize: "10.5px",
                                      fontWeight: 700,
                                      cursor: "pointer",
                                    }}
                                    title={`Ver todos os passageiros de ${empresa}`}
                                  >
                                    {empresa}
                                  </button>
                                )}
                              </div>
                            </div>
                          </td>

                          <td>
                            {telefone ? (
                              <div className="crm-row-sm">
                                <span style={{ color: "var(--mut)" }}><Icons.Phone /></span>
                                <span style={{ fontFamily: "\"Source Code Pro\", monospace", fontVariantNumeric: "tabular-nums", fontSize: "12px" }}>{telefone}</span>
                              </div>
                            ) : (
                              <span style={{ color: "var(--mut)" }}>—</span>
                            )}
                          </td>

                          <td>
                            {email ? (
                              <div className="crm-row-sm">
                                <span style={{ color: "var(--mut)" }}><Icons.Mail /></span>
                                <span>{email}</span>
                              </div>
                            ) : (
                              <span style={{ color: "var(--mut)" }}>—</span>
                            )}
                          </td>

                          <td>
                            <span className={`badge-status ${isCorporativo ? "status-parcial" : "status-pago"}`}>
                              <span className="status-dot" />
                              <span>{tipo.replace(/"/g, "")}</span>
                            </span>
                          </td>

                          <td>
                            {pStatus || c["Nº do Passaporte"] ? (
                              <div style={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "flex-start" }}>
                                {c["Nº do Passaporte"] && (
                                  <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                                    <code style={{ fontSize: "11.5px", fontWeight: 700, fontFamily: "\"Source Code Pro\", monospace", fontVariantNumeric: "tabular-nums", color: "var(--txt-heading)", background: "var(--input-bg)", padding: "2px 7px", borderRadius: "6px", border: "1px solid var(--bd)" }}>
                                      {c["Nº do Passaporte"]}
                                    </code>
                                    <button
                                      type="button"
                                      title="Copiar número do passaporte"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        navigator.clipboard?.writeText(String(c["Nº do Passaporte"]));
                                        mostrarToast(`Passaporte ${c["Nº do Passaporte"]} copiado!`, "sucesso");
                                      }}
                                      style={{ background: "none", border: "none", color: "var(--mut)", cursor: "pointer", padding: "2px", display: "inline-flex" }}
                                    >
                                      <Icons.Copy />
                                    </button>
                                  </div>
                                )}
                                {pStatus && (
                                  <div className="crm-row-sm">
                                    <span
                                      style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "5px",
                                        fontSize: "10.5px",
                                        fontWeight: 700,
                                        padding: "2px 7px",
                                        borderRadius: "6px",
                                        background:
                                          pStatus.status === "expirado"
                                            ? "var(--status-pendente-bg)"
                                            : pStatus.status === "a_expirar"
                                            ? "var(--status-parcial-bg)"
                                            : "var(--status-pago-bg)",
                                        color:
                                          pStatus.status === "expirado"
                                            ? "var(--status-pendente-txt)"
                                            : pStatus.status === "a_expirar"
                                            ? "var(--status-parcial-txt)"
                                            : "var(--status-pago-txt)",
                                      }}
                                      title={`Validade: ${pStatus.data}`}
                                    >
                                      {pStatus.status !== "valido" && <Icons.AlertTriangle />}
                                      <span>{pStatus.rotulo}</span>
                                    </span>

                                    {linkWhatsApp && (
                                      <a
                                        href={linkWhatsApp}
                                        target="_blank"
                                        rel="noreferrer"
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          width: "22px",
                                          height: "22px",
                                          borderRadius: "6px",
                                          background: "rgba(16, 185, 129, 0.2)",
                                          color: "var(--status-pago-txt)",
                                          textDecoration: "none",
                                          flexShrink: 0,
                                        }}
                                        title="Enviar aviso de validade pelo WhatsApp"
                                      >
                                        <Icons.WhatsApp />
                                      </a>
                                    )}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span style={{ color: "var(--mut)", fontSize: "12px" }}>—</span>
                            )}
                          </td>

                          <td>
                            <button type="button"
                              className="sec"
                              onClick={() => abrirEditarCliente(c)}
                              style={{ height: "28px", padding: "0 8px", fontSize: "11px" }}
                            >
                              <Icons.Paperclip />
                              <span>{nDocs > 0 ? `${nDocs} anexo(s)` : "Anexar"}</span>
                            </button>
                          </td>

                          <td style={{ textAlign: "right" }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "6px" }}>
                              <button
                                type="button"
                                className="sec"
                                onMouseEnter={() => prefetchPerfil360({ clienteId: c.id, nome: extrairTexto(c["Nome do Cliente"]) })}
                                onMouseLeave={() => cancelarPrefetchPerfil360({ clienteId: c.id, nome: extrairTexto(c["Nome do Cliente"]) })}
                                onClick={() => setGavetaBilhetesCliente(c)}
                                style={{
                                  height: "28px",
                                  padding: "0 8px",
                                  fontSize: "11px",
                                  color: "var(--primary)",
                                  borderColor: "var(--bd-focus)",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                }}
                                title="Consultar todos os bilhetes do passageiro"
                              >
                                <Icons.Plane />
                                <span>360º</span>
                              </button>

                              <button type="button"
                                className="sec"
                                onClick={() => abrirEditarCliente(c)}
                                style={{ height: "28px", padding: "0 8px", fontSize: "11px" }}
                              >
                                Editar
                              </button>
                              {isSupervisor && (
                                <button
                                  type="button"
                                  className="sec"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setConfirmarExclusaoClientes({
                                      ids: [c.id],
                                      label: nomeStr,
                                    });
                                  }}
                                  style={{
                                    height: "28px",
                                    width: "28px",
                                    padding: 0,
                                    color: "var(--status-pendente-txt)",
                                    borderColor: "rgba(244, 63, 94, 0.25)",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                  }}
                                  title="Apagar cliente (Admin / Supervisor)"
                                >
                                  <Icons.Trash />
                                </button>
                              )}
                              {c.url && (
                                <a
                                  href={c.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="sec"
                                  style={{
                                    height: "28px",
                                    padding: "0 8px",
                                    fontSize: "11px",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "3px",
                                    borderRadius: "6px",
                                  }}
                                >
                                  Notion <Icons.External />
                                </a>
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

            {/* Vista Cartões Mobile (Clientes) */}
            <div className="mobile-only-cards">
              {aCarregar && clientes.length === 0 ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="skeleton-card">
                    <div className="skeleton skeleton-line" style={{ width: "55%" }} />
                    <div className="skeleton skeleton-line" style={{ width: "80%" }} />
                    <div className="skeleton skeleton-line" style={{ width: "40%" }} />
                  </div>
                ))
              ) : filtrados.length === 0 ? (
                <div style={{ textAlign: "center", padding: "28px 16px", color: "var(--mut)", fontSize: "13px" }}>
                  Nenhum cliente encontrado com este filtro.
                </div>
              ) : (
                clientesPaginados.map((c) => {
                  const nomeStr = extrairTexto(c["Nome do Cliente"]) || "Cliente sem nome";
                  const empresa = obterEmpresaCliente(c);
                  const empRaw = extrairTexto(c.Empresa).toLowerCase();
                  const isLuandagate = empRaw.replace(/\s+/g, "") === "luandagate";
                  const isGeral = EMPRESAS_IGNORADAS.has(empRaw) || isLuandagate;
                  const telefone = extrairTexto(c.Telefone);
                  const email = extrairTexto(c.Email);
                  const tipo = isGeral
                    ? "Particular"
                    : extrairTexto(c["Tipo de Cliente"]) || (empresa ? "Corporativo" : "Particular");
                  const isCorporativo =
                    !isGeral && (!!empresa || tipo.toLowerCase().includes("corp") || tipo.toLowerCase().includes("empresa"));
                  const nDocs = Array.isArray(c.Documentos) ? c.Documentos.length : 0;
                  const pStatus = verificarPassaporte(c);
                  const isFav = !!(c.Favoritar || c.Favorito);

                  const telLimpo = telefone.replace(/\D/g, "");
                  const linkWhatsApp =
                    pStatus && (pStatus.status === "a_expirar" || pStatus.status === "expirado") && telLimpo
                      ? `https://wa.me/${telLimpo}?text=${encodeURIComponent(
                          (pStatus.tipoDoc === "BI"
                                ? `Olá ${nomeStr}, informamos através da Luandagate que o seu Bilhete de Identidade (${pStatus.numeroDoc || c["Nº do BI"] || ""}) ` +
                                  (pStatus.status === "expirado"
                                    ? "encontra-se expirado."
                                    : `expira em ${pStatus.dias} dias (${pStatus.data}).`) +
                                  " Recomendamos a sua renovação atempada para evitar constrangimentos nas próximas viagens."
                                : `Olá ${nomeStr}, informamos através da Luandagate que o seu passaporte (${pStatus.numeroDoc || c["Nº do Passaporte"] || ""}) ` +
                                  (pStatus.status === "expirado"
                                    ? "encontra-se expirado."
                                    : `expira em ${pStatus.dias} dias (${pStatus.data}).`) +
                                  " Lembramos a importância da antecedência mínima de 6 meses para viagens internacionais.")
                        )}`
                      : null;

                  return (
                    <div
                      key={c.id}
                      onClick={() => abrirEditarCliente(c)}
                      style={{
                        background: "var(--bg-subtle)",
                        border: "1px solid var(--bd)",
                        borderRadius: "12px",
                        padding: "12px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "9px",
                        cursor: "pointer",
                      }}
                    >
                      {/* Linha 1: Favorito + Nome + Badge Tipo */}
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "8px" }}>
                        <div style={{ display: "flex", alignItems: "flex-start", gap: "8px", minWidth: 0 }}>
                          <button
                            type="button"
                            onClick={(e) => alternarFavorito(c, e)}
                            style={{ background: "none", border: "none", padding: "2px 0 0 0", display: "flex", cursor: "pointer", flexShrink: 0 }}
                          >
                            <Icons.Star filled={isFav} />
                          </button>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: "14px", fontWeight: 800, color: "var(--txt-heading)", lineHeight: 1.3 }}>
                              {nomeStr}
                            </div>
                            {empresa && !isLuandagate && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEmpresaFiltro(empresa);
                                  setFiltroAtivo("Corporativo");
                                }}
                                style={{
                                  marginTop: "4px",
                                  background: "var(--pri-light)",
                                  color: "var(--primary)",
                                  border: "none",
                                  borderRadius: "4px",
                                  padding: "2px 7px",
                                  fontSize: "10.5px",
                                  fontWeight: 700,
                                  cursor: "pointer",
                                }}
                              >
                                {empresa}
                              </button>
                            )}
                          </div>
                        </div>

                        <span className={`badge-status ${isCorporativo ? "status-parcial" : "status-pago"}`} style={{ flexShrink: 0 }}>
                          <span className="status-dot" />
                          <span>{tipo.replace(/"/g, "")}</span>
                        </span>
                      </div>

                      {/* Linha 2: Contactos & Passaporte */}
                      <div style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "12px", color: "var(--mut)" }}>
                        {telefone && (
                          <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--txt)" }}>
                            <Icons.Phone />
                            <span>{telefone}</span>
                          </div>
                        )}
                        {email && (
                          <div style={{ display: "flex", alignItems: "center", gap: "6px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            <Icons.Mail />
                            <span>{email}</span>
                          </div>
                        )}
                      </div>

                      {/* Linha 3: Estado do Passaporte + Ações Rápidas */}
                      <div
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          flexWrap: "wrap",
                          gap: "6px",
                          paddingTop: "8px",
                          borderTop: "1px dashed var(--bd)",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                          {pStatus ? (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                fontSize: "10.5px",
                                fontWeight: 700,
                                padding: "3px 7px",
                                borderRadius: "6px",
                                background:
                                  pStatus.status === "expirado"
                                    ? "var(--status-pendente-bg)"
                                    : pStatus.status === "a_expirar"
                                    ? "var(--status-parcial-bg)"
                                    : "var(--status-pago-bg)",
                                color:
                                  pStatus.status === "expirado"
                                    ? "var(--status-pendente-txt)"
                                    : pStatus.status === "a_expirar"
                                    ? "var(--status-parcial-txt)"
                                    : "var(--status-pago-txt)",
                              }}
                            >
                              {pStatus.status !== "valido" && <Icons.AlertTriangle />}
                              <span>{pStatus.rotulo}</span>
                            </span>
                          ) : (
                            <span className="crm-meta">S/ documento</span>
                          )}

                          {linkWhatsApp && (
                            <a
                              href={linkWhatsApp}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                width: "26px",
                                height: "26px",
                                borderRadius: "6px",
                                background: "rgba(16, 185, 129, 0.2)",
                                color: "var(--status-pago-txt)",
                              }}
                              title="Avisar validade no WhatsApp"
                            >
                              <Icons.WhatsApp />
                            </a>
                          )}
                        </div>

                        <div className="crm-row-sm">
                          <button
                            type="button"
                            className="sec"
                            onMouseEnter={() => prefetchPerfil360({ clienteId: c.id, nome: extrairTexto(c["Nome do Cliente"]) })}
                                onMouseLeave={() => cancelarPrefetchPerfil360({ clienteId: c.id, nome: extrairTexto(c["Nome do Cliente"]) })}
                                onClick={() => setGavetaBilhetesCliente(c)}
                            style={{ height: "28px", padding: "0 8px", fontSize: "11px", color: "var(--primary)", borderColor: "var(--bd-focus)" }}
                          >
                            <Icons.Plane />
                            <span>360º</span>
                          </button>

                          <button
                            type="button"
                            className="sec"
                            onClick={() => abrirEditarCliente(c)}
                            style={{ height: "28px", padding: "0 8px", fontSize: "11px" }}
                          >
                            <span>{nDocs > 0 ? `Ficha (${nDocs})` : "Ficha"}</span>
                          </button>
                          {isSupervisor && (
                            <button
                              type="button"
                              className="sec"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmarExclusaoClientes({
                                  ids: [c.id],
                                  label: nomeStr,
                                });
                              }}
                              style={{
                                height: "28px",
                                width: "28px",
                                padding: 0,
                                color: "var(--status-pendente-txt)",
                                borderColor: "rgba(244, 63, 94, 0.25)",
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                              title="Apagar cliente"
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
              <div className="crm-row">
                <span>Linhas por página:</span>
                <SelectCustom
                  className=""
                  value={String(limitePorPagina)}
                  onChange={(val) => setLimitePorPagina(Number(val))}
                  options={["10", "25", "50"]}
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

              <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                <span>
                  {filtrados.length === 0
                    ? "0 de 0"
                    : `${indiceInicio + 1}–${Math.min(indiceInicio + limitePorPagina, filtrados.length)} de ${filtrados.length}`}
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

                  <span style={{ fontWeight: "700", color: "var(--txt-heading)", padding: "0 6px" }}>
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
        )}
      <style>{`.b2b-card-item:hover{border-color:rgba(59,130,246,0.42)!important;box-shadow:var(--shadow-md,var(--shadow-sm))!important}.b2b-card-item:hover .b2b-op-btn{border-color:rgba(59,130,246,0.45)!important;color:var(--txt-heading)!important}`}</style>
      </main>

      <GavetaBilhetesCliente
        cliente={gavetaBilhetesCliente}
        onFechar={() => setGavetaBilhetesCliente(null)}
        onEditarCliente={(cId) => {
          setGavetaBilhetesCliente(null);
          const achado = clientes.find((x) => x.id === cId);
          if (achado) abrirEditarCliente(achado);
        }}
      />

      <ModalLeitorPassaportes
        aberto={modalPassaportesLoteAberto}
        onFechar={() => setModalPassaportesLoteAberto(false)}
        clientesExistentes={clientes}
        empresasSugeridas={empresasAgrupadas.map((e) => e.nome)}
        empresaPreSelecionada={empresaFiltro !== "todas" ? empresaFiltro : ""}
        onConcluido={() => {
          invalidarCacheClientes();
          carregar(true);
        }}
      />

      <ModalFormularioCliente
        aberto={modalAberto}
        modoCriar={modoCriar}
        clienteAtivo={clienteAtivo}
        isSupervisor={isSupervisor}
        empresasAgrupadas={empresasAgrupadas}
        formNome={formNome}
        setFormNome={setFormNome}
        formEmpresa={formEmpresa}
        setFormEmpresa={setFormEmpresa}
        formTelefone={formTelefone}
        setFormTelefone={setFormTelefone}
        formEmail={formEmail}
        setFormEmail={setFormEmail}
        formTipo={formTipo}
        setFormTipo={setFormTipo}
        formFavorito={formFavorito}
        setFormFavorito={setFormFavorito}
        formPassaporte={formPassaporte}
        setFormPassaporte={setFormPassaporte}
        formValidadePassaporte={formValidadePassaporte}
        setFormValidadePassaporte={setFormValidadePassaporte}
        formApelido={formApelido}
        setFormApelido={setFormApelido}
        formNomesProprios={formNomesProprios}
        setFormNomesProprios={setFormNomesProprios}
        formNacionalidade={formNacionalidade}
        setFormNacionalidade={setFormNacionalidade}
        formDataNascimento={formDataNascimento}
        setFormDataNascimento={setFormDataNascimento}
        formGenero={formGenero}
        setFormGenero={setFormGenero}
        formBi={formBi}
        setFormBi={setFormBi}
        formValidadeBi={formValidadeBi}
        setFormValidadeBi={setFormValidadeBi}
        modalErro={modalErro}
        modalSucessoLote={modalSucessoLote}
        aSubmeter={aSubmeter}
        aEliminarClientes={aEliminarClientes}
        estadoPassIaModal={estadoPassIaModal}
        ficheiroPassaporteModal={ficheiroPassaporteModal}
        refreshDocsModalKey={refreshDocsModalKey}
        onFechar={async () => {
          const atual = JSON.stringify({
            formNome,
            formEmpresa,
            formTelefone,
            formEmail,
            formTipo,
            formFavorito,
            formPassaporte,
            formValidadePassaporte,
          });
          const alterado =
            (clienteSnapshotRef.current !== "" && atual !== clienteSnapshotRef.current) ||
            Boolean(ficheiroPassaporteModal);
          if (alterado) {
            const descartar = await confirmar({
              titulo: "Descartar alterações?",
              mensagem: "Existem alterações não guardadas neste formulário. Queres fechar sem guardar?",
              textoConfirmar: "Descartar",
              variante: "warning",
            });
            if (!descartar) return;
          }
          fecharModal();
        }}
        onSubmeter={submeterFormulario}
        onGuardarEAdicionarOutro={() => guardarFormulario(true)}
        onSincronizarIa={handleSincronizarIaCliente}
        onAbrirVisao360={() => {
          if (clienteAtivo) {
            setModalAberto(false);
            setGavetaBilhetesCliente(clienteAtivo);
          }
        }}
        onSolicitarExclusao={(alvo) => setConfirmarExclusaoClientes(alvo)}
      />

      <ModalLoteGds
        aberto={modalLoteGdsAberto}
        onFechar={() => setModalLoteGdsAberto(false)}
        passageiros={selecionados
          .map((id) => clientes.find((c) => c.id === id))
          .filter(Boolean)
          .map((c: any) => ({
            id: c.id,
            nomeCompleto: extrairTexto(c["Nome do Cliente"]),
            apelido: extrairTexto(c.Apelido),
            nomesProprios: extrairTexto(c["Nomes Próprios"]),
            nacionalidade: extrairTexto(c.Nacionalidade),
            numeroPassaporte: extrairTexto(c["Nº do Passaporte"]),
            validadePassaporte: typeof c["Validade do Passaporte"] === "object" ? c["Validade do Passaporte"]?.inicio : c["Validade do Passaporte"],
            numeroBi: extrairTexto(c["Nº do BI"]),
            validadeBi: typeof c["Validade do BI"] === "object" ? c["Validade do BI"]?.inicio : c["Validade do BI"],
            dataNascimento: typeof c["Data de Nascimento"] === "object" ? c["Data de Nascimento"]?.inicio : c["Data de Nascimento"],
            genero: extrairTexto(c["Género"]),
            telefone: extrairTexto(c.Telefone),
            email: extrairTexto(c.Email),
            empresa: extrairTexto(c.Empresa),
          }))}
      />

      <ModalConfirmarExclusaoClientes
        alvo={isSupervisor ? confirmarExclusaoClientes : null}
        aEliminar={aEliminarClientes}
        onCancelar={() => setConfirmarExclusaoClientes(null)}
        onConfirmar={executarExclusaoClientes}
      />

      <ModalGerirEmpresa
        aberto={modalEmpresaAberto}
        empresaInicial={empresaEmEdicao}
        todasEmpresas={empresasAgrupadas}
        podeGerir={podeGerirEmpresasB2B}
        podeEliminar={podeEliminarRegistros}
        onFechar={() => {
          setModalEmpresaAberto(false);
          setEmpresaEmEdicao(null);
        }}
        onSucesso={async (msg, empSalva) => {
          mostrarToast(msg, "sucesso");
          invalidarCacheEmpresas();
          invalidarCacheOperacoesCliente();
          invalidarCacheClientes();
          if (!empSalva && empresaFiltro !== "todas") {
            setEmpresaFiltro("todas");
          } else if (empSalva?.nome && empresaEmEdicao?.nome && empresaFiltro.toLowerCase() === empresaEmEdicao.nome.toLowerCase()) {
            setEmpresaFiltro(empSalva.nome);
          }
          await carregar(true);
        }}
      />

      <CentralConformidadeDrawer
        aberto={centralConformidadeAberta}
        onFechar={() => setCentralConformidadeAberta(false)}
        clientes={clientes}
        empresaEscopo={escopoConformidade}
        onAplicarFiltroTabela={(emp) => {
          setEmpresaFiltro(emp || "todas");
          setFiltroAtivo("Expirar");
        }}
        onEditarPassageiro={(cli) => {
          abrirEditarCliente(cli);
        }}
      />

      <PainelOperacoesEmpresa
        empresaId={empresaOperacoesId}
        empresaPreview={
          empresaOperacoesId
            ? (() => {
                const e = empresasAgrupadas.find((x) => String(x.id) === empresaOperacoesId);
                return e
                  ? {
                      id: String(e.id),
                      nome: e.nome,
                      nif: e.nif,
                      telefonePadrao: e.telefonePadrao || e.telefone || null,
                      emailCorporativo: e.emailCorporativo || e.email || null,
                      notas: e.notas,
                      totalPassageiros: e.passageiros.length,
                      alertasIniciais: e.alertasPassaporte,
                    }
                  : null;
              })()
            : null
        }
        aberto={Boolean(empresaOperacoesId)}
        onFechar={() => setEmpresaOperacoesId(null)}
        onVerPassageiros={(nomeEmp) => {
          setEmpresaOperacoesId(null);
          setEmpresaFiltro(nomeEmp);
          setFiltroAtivo("Expirar");
        }}
        onEditarEmpresa={
          podeGerirEmpresasB2B
            ? (emp) => {
                setEmpresaOperacoesId(null);
                setEmpresaEmEdicao(emp);
                setModalEmpresaAberto(true);
              }
            : undefined
        }
      />
    </div>
  );
}
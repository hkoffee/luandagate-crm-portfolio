"use client";
import { validarNome, validarEmail, validarTelefone, validarSenha } from "../lib/validacaoForm";
import SelectCustom from "@/components/SelectCustom";
import BarraSuperior from "@/components/BarraSuperior";
import { lerCacheInstantaneo, guardarCacheInstantaneo } from "@/lib/fetchResiliente";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useToast } from "@/components/ToastProvider";
import Notificacoes from "@/components/Notificacoes";
import MenuUtilizador from "@/components/MenuUtilizador";

type ModulosVisiveisAgente = {
  hoteis: boolean;
  vistos: boolean;
  seguros: boolean;
  clientes: boolean;
  contabilidade: boolean;
  tarefas: boolean;
  wiki: boolean;
};

type MetricaExclusivaTipo =
  | "reservas_agente"
  | "conversao_vistos"
  | "margem_propria"
  | "tempo_resposta";

type PermissoesAgente = {
  verValoresFinanceiros: boolean;
  exportarDados: boolean;
  arquivarPedidos: boolean;
  gerirEmpresasB2B: boolean;
  eliminarRegistros: boolean;
  aprovarAlteracoesSensiveis: boolean;
  alterarEstadosCriticos: boolean;
  gerirEquipa: boolean;
  verAuditoria: boolean;
  verMetricaExclusiva: boolean;
  metricaExclusivaTipo?: MetricaExclusivaTipo;
  notaMetricaExclusiva?: string;
  modulosVisiveis: ModulosVisiveisAgente;
};

type PerfilUsuario = "supervisor" | "agente" | "contabilista" | "assistente_contabilidade";

type AgenteItem = {
  ativo?: boolean;
  email: string;
  nome: string;
  perfil: PerfilUsuario;
  cargo?: string;
  departamento?: string;
  telefone?: string;
  corAvatar?: string;
  avatarUrl?: string;
  assinatura?: string;
  permissoes?: PermissoesAgente;
  trocarSenha?: boolean;
  twoFactorEnabled?: boolean;
  twoFactorMethod?: string | null;
};

const CORES_AVATAR = [
  { hex: "#3b82f6", nome: "Azul Luandagate" },
  { hex: "#10b981", nome: "Esmeralda" },
  { hex: "#6366f1", nome: "Índigo" },
  { hex: "#f59e0b", nome: "Âmbar" },
  { hex: "#ec4899", nome: "Magenta" },
  { hex: "#06b6d4", nome: "Ciano" },
  { hex: "#8b5cf6", nome: "Violeta" },
  { hex: "#ef4444", nome: "Coral" },
];

const CARGOS_SUGERIDOS = [
  "Consultor de Viagens",
  "Emissor GDS / IATA",
  "Gestor de Contas B2B",
  "Atendimento VIP & Protocolo",
  "Supervisor de Operações",
  "Financeiro & Faturação",
];

const DEPARTAMENTOS_SUGERIDOS = [
  "Operações & Emissões",
  "Corporativo B2B",
  "Atendimento VIP",
  "Financeiro",
  "Direção",
];

const PERMISSOES_DEFAULT_AGENTE: PermissoesAgente = {
  verValoresFinanceiros: true,
  exportarDados: false,
  arquivarPedidos: false,
  gerirEmpresasB2B: true,
  eliminarRegistros: false,
  aprovarAlteracoesSensiveis: false,
  alterarEstadosCriticos: false,
  gerirEquipa: false,
  verAuditoria: false,
  verMetricaExclusiva: false,
  modulosVisiveis: {
    hoteis: true,
    vistos: true,
    seguros: true,
    clientes: true,
    contabilidade: false,
    tarefas: true,
    wiki: true,
  },
};

const PERMISSOES_DEFAULT_SUPERVISOR: PermissoesAgente = {
  verValoresFinanceiros: true,
  exportarDados: true,
  arquivarPedidos: true,
  gerirEmpresasB2B: true,
  eliminarRegistros: true,
  aprovarAlteracoesSensiveis: true,
  alterarEstadosCriticos: true,
  gerirEquipa: true,
  verAuditoria: true,
  verMetricaExclusiva: true,
  modulosVisiveis: {
    hoteis: true,
    vistos: true,
    seguros: true,
    clientes: true,
    contabilidade: true,
    tarefas: true,
    wiki: true,
  },
};

export default function Definicoes({ nome, perfil }: { nome: string; perfil: string }) {
  const { mostrarToast, confirmar } = useToast();
  const [utilizadores, setUtilizadores] = useState<AgenteItem[]>([]);
  const [aCarregar, setACarregar] = useState(true);
  const [abaPrincipal, setAbaPrincipal] = useState<"equipa" | "politicas" | "integracoes" | "auditoria">("equipa");
  const [logsAuditoria, setLogsAuditoria] = useState<Array<{ id: string; evento: string; detalhes: string; executadoEm: string }>>([]);
  const [aCarregarAuditoria, setACarregarAuditoria] = useState(false);
  const [filtroEventoAuditoria, setFiltroEventoAuditoria] = useState("todos");
  const [buscaAuditoria, setBuscaAuditoria] = useState("");

  async function carregarAuditoria() {
    if (perfil !== "supervisor") return;
    setACarregarAuditoria(true);
    try {
      const res = await fetch("/api/admin/auditoria", {
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.erro || "Erro ao carregar auditoria.");
      setLogsAuditoria(Array.isArray(data.logs) ? data.logs : []);
    } catch (err) {
      mostrarToast((err as Error).message || "Erro ao carregar auditoria.", "erro");
    } finally {
      setACarregarAuditoria(false);
    }
  }

  useEffect(() => {
    if (abaPrincipal === "auditoria" && perfil === "supervisor") {
      carregarAuditoria();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abaPrincipal, perfil]);
  const [dropdownMetricaAberto, setDropdownMetricaAberto] = useState(false);

  // Filtros e pesquisa da equipa
  const [busca, setBusca] = useState("");
  const [filtroPerfil, setFiltroPerfil] = useState<"todos" | "supervisor" | "agente" | "contabilidade">("todos");

  // Modal de Criar / Personalizar Agente
  const [modalAgenteAberto, setModalAgenteAberto] = useState(false);
  const [modoEdicao, setModoEdicao] = useState(false);
  const [emailOriginal, setEmailOriginal] = useState("");
  const [formNome, setFormNome] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formTelefone, setFormTelefone] = useState("");
  const [formPerfil, setFormPerfil] = useState<PerfilUsuario>("agente");
  const [formCargo, setFormCargo] = useState("Consultor de Viagens");
  const [formDepartamento, setFormDepartamento] = useState("Operações & Emissões");
  const [formCorAvatar, setFormCorAvatar] = useState("#10b981");
  const [formAvatarUrl, setFormAvatarUrl] = useState("");
  const [aCarregarFoto, setACarregarFoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formAssinatura, setFormAssinatura] = useState("");
  const [formSenhaInicial, setFormSenhaInicial] = useState("LGate@2026");
  const [formTrocarSenha, setFormTrocarSenha] = useState(true);
  const [formPermissoes, setFormPermissoes] = useState<PermissoesAgente>(PERMISSOES_DEFAULT_AGENTE);
  const bloqueadoPorSerSupervisor = Boolean(
    modoEdicao &&
    formPerfil === "supervisor" &&
    emailOriginal.toLowerCase() !== "demo@exemplo.ao"
  );
  const [waSessao, setWaSessao] = useState<{
    conectado: boolean;
    estado: string;
    instancia?: string;
    qr?: string;
    erro?: string;
  }>({ conectado: false, estado: "a_verificar" });
  const [aProcessarWa, setAProcessarWa] = useState(false);

  const [politicasCrm, setPoliticasCrm] = useState(() => {
    if (typeof window === "undefined") {
      return {
        exigirDominioLuandagate: true,
        exigirSenhaForte: true,
        validacaoEstritaFormularios: true,
        diasAlertaVencimento: 7,
      };
    }
    try {
      const salvo = localStorage.getItem("luandagate_crm_politicas_v1");
      if (salvo) {
        const p = JSON.parse(salvo);
        return {
          exigirDominioLuandagate: typeof p.exigirDominioLuandagate === "boolean" ? p.exigirDominioLuandagate : true,
          exigirSenhaForte: typeof p.exigirSenhaForte === "boolean" ? p.exigirSenhaForte : true,
          validacaoEstritaFormularios: typeof p.validacaoEstritaFormularios === "boolean" ? p.validacaoEstritaFormularios : true,
          diasAlertaVencimento: Number.isFinite(Number(p.diasAlertaVencimento)) ? Math.max(1, Math.min(60, Number(p.diasAlertaVencimento))) : 7,
        };
      }
    } catch {}
    return {
      exigirDominioLuandagate: true,
      exigirSenhaForte: true,
      validacaoEstritaFormularios: true,
      diasAlertaVencimento: 7,
    };
  });

  // Modal de Reset de Senha
  const [usuarioAlvo, setUsuarioAlvo] = useState<AgenteItem | null>(null);
  const [novaSenha, setNovaSenha] = useState("");
  const [aProcessar, setAProcessar] = useState(false);
  const [errosAgente, setErrosAgente] = useState<{ nome?: string; email?: string; telefone?: string }>({});
  const [erroSenha, setErroSenha] = useState<string>("");

  useEffect(() => {
    carregarUsuarios();
  }, []);

  async function salvarPoliticasCrm(
    atualizado: typeof politicasCrm,
    silencioso = false
  ) {
    const anterior = politicasCrm;
    setPoliticasCrm(atualizado);
    try {
      localStorage.setItem("luandagate_crm_politicas_v1", JSON.stringify(atualizado));
    } catch {}

    try {
      const res = await fetch("/api/admin/politicas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(atualizado),
      });
      if (!res.ok) throw new Error();
      if (!silencioso) mostrarToast("Política do CRM sincronizada.", "sucesso");
    } catch {
      setPoliticasCrm(anterior);
      try {
        localStorage.setItem("luandagate_crm_politicas_v1", JSON.stringify(anterior));
      } catch {}
      mostrarToast("Erro ao sincronizar política no servidor.", "erro");
    }
  }

  useEffect(() => {
    let ativo = true;
    const consultarEstado = () => {
      fetch("/api/admin/whatsapp", { credentials: "same-origin", cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (!ativo || !d || typeof d !== "object") return;
          setWaSessao((prev) => ({
            ...prev,
            ...d,
            qr: d.conectado ? undefined : (d.qr || prev.qr),
          }));
        })
        .catch(() => {});
    };

    consultarEstado();
    const intervaloWa = setInterval(() => {
      if (waSessao.conectado) return;
      if (waSessao.estado === "aguardando_qr" || waSessao.estado === "a_iniciar") {
        consultarEstado();
      }
    }, 3000);

    return () => {
      ativo = false;
      clearInterval(intervaloWa);
    };
  }, [waSessao.conectado, waSessao.estado]);

  async function acaoSessaoWhatsapp(acao: "conectar" | "desconectar") {
    if (acao === "desconectar") {
      
    }
    setAProcessarWa(true);
    try {
      const res = await fetch("/api/admin/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acao }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        mostrarToast(data.erro || "Falha ao atualizar sessão WhatsApp.", "erro");
        return;
      }
      setWaSessao((prev) => ({
        ...prev,
        ...data,
        qr: data.conectado ? undefined : (data.qr || prev.qr),
      }));
      mostrarToast(
        acao === "conectar"
          ? "Pedido de ligação WhatsApp enviado."
          : "Sessão WhatsApp desconectada.",
        "sucesso"
      );
    } catch {
      mostrarToast("Erro de comunicação com o serviço WhatsApp.", "erro");
    } finally {
      setAProcessarWa(false);
    }
  }

  useEffect(() => {
    fetch("/api/admin/politicas", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((p) => {
        if (!p || typeof p !== "object") return;
        setPoliticasCrm(p);
        try {
          localStorage.setItem("luandagate_crm_politicas_v1", JSON.stringify(p));
        } catch {}
      })
      .catch(() => {});
  }, []);

  async function carregarUsuarios(silencioso = false) {
    const emCache = lerCacheInstantaneo<AgenteItem[]>("definicoes_usuarios");
    if (emCache && Array.isArray(emCache)) {
      setUtilizadores(emCache);
      setACarregar(false);
    } else if (!silencioso) {
      setACarregar(true);
    }
    try {
      const res = await fetch("/api/admin/usuarios");
      if (res.ok) {
        const lista = await res.json();
        setUtilizadores(lista);
        guardarCacheInstantaneo("definicoes_usuarios", lista);
      }
    } catch {
      if (!emCache) mostrarToast("Erro ao carregar utilizadores.", "erro");
    } finally {
      setACarregar(false);
    }
  }

  function abrirModalNovoAgente() {
    setModoEdicao(false);
    setEmailOriginal("");
    setFormNome("");
    setFormEmail("");
    setFormTelefone("");
    setFormPerfil("agente");
    setFormCargo("Consultor de Viagens");
    setFormDepartamento("Operações & Emissões");
    setFormCorAvatar("#10b981");
    setFormAvatarUrl("");
    setFormAssinatura("");
    setFormSenhaInicial("LGate@2026");
    setFormTrocarSenha(true);
    setFormPermissoes({ ...PERMISSOES_DEFAULT_AGENTE });
    setModalAgenteAberto(true);
  }

  function abrirModalEditarAgente(u: AgenteItem) {
    setModoEdicao(true);
    setEmailOriginal(u.email);
    setFormNome(u.nome);
    setFormEmail(u.email);
    setFormTelefone(u.telefone || "");
    setFormPerfil(u.perfil);
    setFormCargo(u.cargo || (u.perfil === "supervisor" ? "Supervisor de Operações" : "Consultor de Viagens"));
    setFormDepartamento(u.departamento || "Operações & Emissões");
    setFormCorAvatar(u.corAvatar || (u.perfil === "supervisor" ? "#3b82f6" : "#10b981"));
    setFormAvatarUrl(u.avatarUrl || "");
    setFormAssinatura(u.assinatura || "");
    setFormTrocarSenha(Boolean(u.trocarSenha));
    const padrao = u.perfil === "supervisor" ? PERMISSOES_DEFAULT_SUPERVISOR : PERMISSOES_DEFAULT_AGENTE;
    setFormPermissoes({
      ...padrao,
      ...(u.permissoes || {}),
      metricaExclusivaTipo: u.permissoes?.metricaExclusivaTipo || "reservas_agente",
      notaMetricaExclusiva: u.permissoes?.notaMetricaExclusiva || "",
      modulosVisiveis: {
        ...padrao.modulosVisiveis,
        ...(u.permissoes?.modulosVisiveis || {}),
      },
    });
    setModalAgenteAberto(true);
  }

  function gerarSenhaAleatoria() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let rand = "";
    for (let i = 0; i < 4; i++) rand += chars[Math.floor(Math.random() * chars.length)];
    setFormSenhaInicial(`LGate@${rand}`);
  }

  async function otimizarAvatarCliente(file: File): Promise<Blob> {
    return new Promise((resolve) => {
      const img = new Image();
      const urlObj = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(urlObj);
        const tamanho = 256;
        const canvas = document.createElement("canvas");
        canvas.width = tamanho;
        canvas.height = tamanho;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }
        const lado = Math.min(img.width, img.height);
        const sx = (img.width - lado) / 2;
        const sy = (img.height - lado) / 2;
        ctx.drawImage(img, sx, sy, lado, lado, 0, 0, tamanho, tamanho);
        canvas.toBlob(
          (blob) => resolve(blob || file),
          "image/jpeg",
          0.86
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(urlObj);
        resolve(file);
      };
      img.src = urlObj;
    });
  }

  async function handleUploadAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setACarregarFoto(true);
    try {
      const imagemOtimizada = await otimizarAvatarCliente(file);
      const fd = new FormData();
      fd.append("file", imagemOtimizada, "avatar.jpg");
      const res = await fetch("/api/admin/usuarios/avatar", {
        method: "POST",
        body: fd,
      });
      const d = await res.json();
      if (!res.ok) {
        mostrarToast(d.detalhe ? `${d.erro} (${d.detalhe})` : (d.erro || "Erro ao carregar foto."), "erro");
        return;
      }
      setFormAvatarUrl(d.urlPublica);
      mostrarToast("Foto carregada! Clique em Guardar para confirmar.", "sucesso");
    } catch {
      mostrarToast("Falha ao enviar imagem.", "erro");
    } finally {
      setACarregarFoto(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function guardarAgente(e: React.FormEvent) {
    e.preventDefault();
    const novos: { nome?: string; email?: string; telefone?: string } = {};
    const errNome = validarNome(formNome, "o nome completo do agente");
    const errEmailBase = validarEmail(formEmail, true);
    const errEmail = errEmailBase || (!formEmail.trim().toLowerCase().endsWith("@luandagate.com") ? "Use um email do domínio luandagate.com (ex.: demo@exemplo.ao)." : undefined);
    const errTel = validarTelefone(formTelefone, false);
    if (errNome) novos.nome = errNome;
    if (errEmail) novos.email = errEmail;
    if (errTel) novos.telefone = errTel;
    setErrosAgente(novos);
    if (Object.keys(novos).length > 0) {
      mostrarToast(Object.values(novos).join(" "), "erro");
      return;
    }

    setAProcessar(true);
    try {
      const payload = modoEdicao
        ? {
            acao: "editar",
            emailOriginal,
            email: formEmail.trim().toLowerCase(),
            nome: formNome.trim(),
            telefone: formTelefone.trim(),
            perfil: formPerfil,
            cargo: formCargo.trim(),
            departamento: formDepartamento.trim(),
            corAvatar: formCorAvatar,
            avatarUrl: formAvatarUrl,
            assinatura: formAssinatura.trim(),
            permissoes: formPermissoes,
            trocarSenha: formTrocarSenha,
          }
        : {
            acao: "criar",
            email: formEmail.trim().toLowerCase(),
            nome: formNome.trim(),
            telefone: formTelefone.trim(),
            perfil: formPerfil,
            cargo: formCargo.trim(),
            departamento: formDepartamento.trim(),
            corAvatar: formCorAvatar,
            avatarUrl: formAvatarUrl,
            assinatura: formAssinatura.trim(),
            permissoes: formPermissoes,
            novaSenha: formSenhaInicial,
            trocarSenha: formTrocarSenha,
          };

      const res = await fetch("/api/admin/usuarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) {
        mostrarToast(d.erro || "Erro ao guardar agente.", "erro");
        return;
      }

      mostrarToast(
        modoEdicao
          ? `Perfil de ${formNome} atualizado!`
          : `Agente ${formNome} criado! Senha inicial: ${formSenhaInicial}`,
        "sucesso"
      );
      setModalAgenteAberto(false);
      window.dispatchEvent(new Event("perfil-atualizado"));
      await carregarUsuarios(true);
    } catch {
      mostrarToast("Falha de comunicação com o servidor.", "erro");
    } finally {
      setAProcessar(false);
    }
  }

  async function resetarSenha(e: React.FormEvent) {
    e.preventDefault();
    const errSenhaBase = validarSenha(novaSenha, 10);
    const senhaLimpa = novaSenha.trim();
    const requisitosExtra: string[] = [];
    if (!/[A-Z]/.test(senhaLimpa)) requisitosExtra.push("1 letra maiúscula");
    if (!/[a-z]/.test(senhaLimpa)) requisitosExtra.push("1 letra minúscula");
    if (!/\d/.test(senhaLimpa)) requisitosExtra.push("1 número");
    if (!/[^A-Za-z0-9]/.test(senhaLimpa)) requisitosExtra.push("1 caractere especial");
    const errSenha = errSenhaBase || (requisitosExtra.length > 0 ? `Senha fraca — inclua: ${requisitosExtra.join(", ")}.` : undefined);
    if (errSenha) {
      setErroSenha(errSenha);
      mostrarToast(errSenha, "erro");
      return;
    }
    if (!usuarioAlvo) return;
    setErroSenha("");
    setAProcessar(true);
    try {
      const res = await fetch("/api/admin/usuarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acao: "resetar", email: usuarioAlvo.email, novaSenha }),
      });
      const d = await res.json();
      if (res.ok) {
        mostrarToast(`Acesso reposto para ${usuarioAlvo.nome}. (Senha Temporária: ${novaSenha})`, "sucesso");
        setUsuarioAlvo(null);
        setNovaSenha("");
        carregarUsuarios();
      } else {
        mostrarToast(d.erro, "erro");
      }
    } catch {
      mostrarToast("Falha de comunicação com o servidor.", "erro");
    } finally {
      setAProcessar(false);
    }
  }

  async function alternarEstadoAtivoAgente(agente: AgenteItem) {
    if (agente.email === "demo@exemplo.ao") {
      mostrarToast("A conta principal da administração não pode ser suspensa.", "erro");
      return;
    }
    const proximoEstado = agente.ativo === false ? true : false;
    const estadoAnterior = utilizadores;
    const listaOtimista = utilizadores.map((u) =>
      u.email === agente.email ? { ...u, ativo: proximoEstado } : u
    );
    setUtilizadores(listaOtimista);
    guardarCacheInstantaneo("definicoes_usuarios", listaOtimista);

    try {
      const res = await fetch("/api/admin/usuarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          acao: "editar",
          emailOriginal: agente.email,
          email: agente.email,
          nome: agente.nome,
          perfil: agente.perfil,
          ativo: proximoEstado,
          permissoes: agente.permissoes,
        }),
      });
      if (res.ok) {
        mostrarToast(
          proximoEstado
            ? `Acesso reativado para ${agente.nome}.`
            : `Acesso suspenso para ${agente.nome} (histórico preservado).`,
          "sucesso"
        );
        carregarUsuarios(true);
      } else {
        setUtilizadores(estadoAnterior);
        guardarCacheInstantaneo("definicoes_usuarios", estadoAnterior);
        const d = await res.json().catch(() => ({}));
        mostrarToast(d.erro || "Não foi possível alterar o estado do agente.", "erro");
      }
    } catch {
      setUtilizadores(estadoAnterior);
      guardarCacheInstantaneo("definicoes_usuarios", estadoAnterior);
      mostrarToast("Erro de rede ao alterar o estado do agente.", "erro");
    }
  }

  async function reiniciar2FA(agente: AgenteItem) {
    if (perfil !== "supervisor") return;
    const ok = await confirmar({
      titulo: "Reiniciar 2FA",
      mensagem: `Deseja reiniciar a Autenticação em Dois Passos (2FA) de ${agente.nome} (${agente.email})? O utilizador terá de configurar novamente.`,
      textoConfirmar: "Reiniciar 2FA",
    });
    if (!ok) return;
    try {
      const res = await fetch("/api/auth/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ acao: "resetar_usuario", emailAlvo: agente.email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.erro || "Erro ao reiniciar 2FA.");
      mostrarToast(`2FA reiniciado para ${agente.nome}.`, "sucesso");
    } catch (e) {
      mostrarToast((e as Error).message || "Erro ao reiniciar 2FA.", "erro");
    }
  }

  async function removerUsuario(email: string, nomeAgente: string) {
    if (!(await confirmar({ titulo: "Revogar acesso ao CRM", mensagem: `Tem a certeza que deseja revogar o acesso de ${nomeAgente} ao CRM?`, textoConfirmar: "Revogar Acesso", variante: "danger" }))) return;
    try {
      const res = await fetch("/api/admin/usuarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acao: "remover", email }),
      });
      if (res.ok) {
        mostrarToast("Acesso removido com sucesso.", "sucesso");
        carregarUsuarios();
      }
    } catch {
      mostrarToast("Erro ao remover utilizador.", "erro");
    }
  }

  const metricas = useMemo(() => {
    const total = utilizadores.length;
    const supervisores = utilizadores.filter((u) => u.perfil === "supervisor").length;
    const agentes = utilizadores.filter((u) => u.perfil === "agente").length;
    const contabilidade = utilizadores.filter((u) => u.perfil === "contabilista" || u.perfil === "assistente_contabilidade").length;
    const pendentes = utilizadores.filter((u) => u.trocarSenha).length;
    return { total, supervisores, agentes, contabilidade, pendentes };
  }, [utilizadores]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return utilizadores.filter((u) => {
      if (filtroPerfil === "contabilidade") {
        if (u.perfil !== "contabilista" && u.perfil !== "assistente_contabilidade") return false;
      } else if (filtroPerfil !== "todos" && u.perfil !== filtroPerfil) {
        return false;
      }
      if (!q) return true;
      return (
        u.nome.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.cargo || "").toLowerCase().includes(q) ||
        (u.departamento || "").toLowerCase().includes(q)
      );
    });
  }, [utilizadores, busca, filtroPerfil]);

  function iniciaisDe(n: string) {
    const partes = n.trim().split(/\s+/);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
  }

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "var(--bg)", display: "flex", flexDirection: "column" }}>
      <BarraSuperior nome={nome} perfil={perfil} placeholderBusca="Pesquisar PNR, agente..." />

      <main className="view-container" style={{ flex: 1, maxWidth: "1240px", margin: "0 auto", width: "100%", display: "flex", flexDirection: "column", gap: "16px" }}>
        {/* Cabeçalho da Página */}
        <div className="def-header-wrap" style={{ display: "flex", flexDirection: "column", gap: "10px", width: "100%" }}>
          <div className="def-header-top" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "12px", width: "100%" }}>
            <div style={{ minWidth: 0 }}>
              <span className="def-eyebrow" style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.8px", color: "var(--primary)" }}>
                Administração RBAC & Perfis
              </span>
              <h1 className="def-title" style={{ fontSize: "22px", fontWeight: 800, color: "var(--txt-heading)", margin: "2px 0 4px 0" }}>
                Gestão de Agentes & Personalização
              </h1>
              <p className="def-subtitle" style={{ fontSize: "12.5px", color: "var(--mut)", margin: 0 }}>
                Adicione membros à equipa, personalize cargos, cores de identificação, contactos WhatsApp e permissões operacionais.
              </p>
            </div>
            {abaPrincipal === "equipa" && (
              <button
                type="button"
                className="pri def-novo-btn"
                onClick={abrirModalNovoAgente}
                style={{ borderRadius: "9px", height: "34px", padding: "0 14px", fontSize: "12.5px", fontWeight: 700, whiteSpace: "nowrap", flexShrink: 0 }}
              >
                + Novo<span className="def-novo-extra"> Agente</span>
              </button>
            )}
          </div>
        <div className="def-tabs-bar" style={{ display: "flex", alignItems: "center", width: "100%", borderBottom: "1px solid var(--bd)", paddingBottom: "10px" }}>
          <div className="def-tabs-scroll" style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "nowrap", overflowX: "auto", WebkitOverflowScrolling: "touch", width: "100%" }}>
            <button
              type="button"
              className={`filter-pill-btn${abaPrincipal === "equipa" ? " active" : ""}`}
              onClick={() => setAbaPrincipal("equipa")}
            >
              Equipa & Permissões
            </button>
            <button
              type="button"
              className={`filter-pill-btn${abaPrincipal === "politicas" ? " active" : ""}`}
              onClick={() => setAbaPrincipal("politicas")}
            >
              Políticas & Segurança do CRM
            </button>
            <button
              type="button"
              className={`filter-pill-btn${abaPrincipal === "integracoes" ? " active" : ""}`}
              onClick={() => setAbaPrincipal("integracoes")}
            >
              Integrações & Canais
            </button>
            {perfil === "supervisor" && (
              <button
                type="button"
                className={`filter-pill-btn${abaPrincipal === "auditoria" ? " active" : ""}`}
                onClick={() => setAbaPrincipal("auditoria")}
              >
                Auditoria de Segurança
              </button>
            )}
          </div>
        </div>
        </div>

        {abaPrincipal === "equipa" && (<>
        {/* Faixa de KPIs da Equipa */}
        <section className="def-kpi-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))", gap: "10px" }}>
          <div className="def-kpi-card" style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "14px 16px" }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>Equipa Ativa</span>
            <div style={{ fontVariantNumeric: "tabular-nums", fontFamily: '"Source Code Pro", monospace', letterSpacing: "-0.3px", fontSize: "20px", fontWeight: 800, color: "var(--txt-heading)", marginTop: "2px" }}>{metricas.total} membros</div>
            <span className="crm-meta">Com acesso ao Luandagate CRM</span>
          </div>

          <div className="def-kpi-card" style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "14px 16px" }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--primary)", textTransform: "uppercase" }}>Supervisores</span>
            <div style={{ fontVariantNumeric: "tabular-nums", fontFamily: '"Source Code Pro", monospace', letterSpacing: "-0.3px", fontSize: "20px", fontWeight: 800, color: "var(--txt-heading)", marginTop: "2px" }}>{metricas.supervisores}</div>
            <span className="crm-meta">Acesso total e gestão de equipa</span>
          </div>

          <div className="def-kpi-card" style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "14px 16px" }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--status-pago-txt)", textTransform: "uppercase" }}>Agentes Operacionais</span>
            <div style={{ fontVariantNumeric: "tabular-nums", fontFamily: '"Source Code Pro", monospace', letterSpacing: "-0.3px", fontSize: "20px", fontWeight: 800, color: "var(--txt-heading)", marginTop: "2px" }}>{metricas.agentes}</div>
            <span className="crm-meta">Emissões, clientes e tarefas</span>
          </div>

          <div className="def-kpi-card" style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "14px 16px" }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--status-parcial-txt)", textTransform: "uppercase" }}>Ativação Pendente</span>
            <div style={{ fontVariantNumeric: "tabular-nums", fontFamily: '"Source Code Pro", monospace', letterSpacing: "-0.3px", fontSize: "20px", fontWeight: 800, color: metricas.pendentes > 0 ? "var(--status-parcial-txt)" : "var(--txt-heading)", marginTop: "2px" }}>
              {metricas.pendentes}
            </div>
            <span className="crm-meta">A aguardar 1ª troca de senha</span>
          </div>
        </section>

        {/* Barra de Filtros & Pesquisa de Agentes */}
        <section className="filter-bar-panel">
          <div className="filter-pills-scroll">
            {[
              { id: "todos", label: "Todos", count: metricas.total },
              { id: "supervisor", label: "Supervisores", count: metricas.supervisores },
              { id: "agente", label: "Agentes", count: metricas.agentes },
              { id: "contabilidade", label: "Contabilidade", count: metricas.contabilidade },
            ].map((tab) => {
              const ativo = filtroPerfil === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFiltroPerfil(tab.id as any)}
                  className={`filter-pill-btn ${ativo ? "active" : ""}`}
                >
                  <span>{tab.label}</span>
                  <span className="filter-pill-badge">{tab.count}</span>
                </button>
              );
            })}
          </div>

          <div className="filter-selects-grid" style={{ minWidth: "240px" }}>
            <input
              type="text"
              className="text-input"
              placeholder="Filtrar por nome, cargo ou departamento..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              style={{ borderRadius: "9px", height: "34px", fontSize: "12.5px", width: "100%" }}
            />
          </div>
        </section>

        {/* Tabela Desktop + Cartões Mobile */}
        <div className="data-table-card">
          <div className="desktop-only-table" style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ minWidth: "230px" }}>Agente</th>
                  <th style={{ minWidth: "180px" }}>Cargo & Departamento</th>
                  <th style={{ minWidth: "150px" }}>Contacto / GDS</th>
                  <th style={{ minWidth: "130px" }}>Perfil RBAC</th>
                  <th style={{ minWidth: "280px", textAlign: "right" }}>Ações & Segurança</th>
                </tr>
              </thead>
              <tbody>
                {aCarregar ? (
                  <tr><td colSpan={5} style={{ textAlign: "center", padding: "30px" }}>A carregar equipa...</td></tr>
                ) : filtrados.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: "center", padding: "30px", color: "var(--mut)" }}>Nenhum agente encontrado.</td></tr>
                ) : (
                  filtrados.map((u) => {
                    const cor = u.corAvatar || (u.perfil === "supervisor" ? "#3b82f6" : "#10b981");
                    return (
                      <tr key={u.email}>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <div
                              style={{
                                width: "36px",
                                height: "36px",
                                borderRadius: "10px",
                                background: cor,
                                color: "#ffffff",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontWeight: 800,
                                fontSize: "13px",
                                flexShrink: 0,
                                overflow: "hidden",
                              }}
                            >
                              {u.avatarUrl ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img src={u.avatarUrl} alt={u.nome} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                              ) : (
                                iniciaisDe(u.nome)
                              )}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, color: "var(--txt-heading)" }}>{u.nome}</div>
                              <div style={{ fontSize: "11.5px", color: "var(--mut)" }}>{u.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ fontSize: "12.5px", fontWeight: 700, color: "var(--txt-heading)" }}>
                            {u.cargo || "Consultor de Viagens"}
                          </div>
                          <div className="crm-meta">
                            {u.departamento || "Operações & Emissões"}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontSize: "12px", color: "var(--txt)" }}>{u.telefone || "—"}</div>
                          {u.assinatura && (
                            <div style={{ fontVariantNumeric: "tabular-nums", fontSize: "10.5px", color: "var(--primary)", fontFamily: '"Source Code Pro", monospace', marginTop: "2px" }}>
                              {u.assinatura}
                            </div>
                          )}
                        </td>
                        <td>
                          <div style={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "flex-start" }}>
                            <span className={`badge-status ${u.perfil === "supervisor" ? "status-pendente" : "status-pago"}`}>
                              <span className="status-dot" /> {u.perfil.toUpperCase()}
                            </span>
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: 800,
                                padding: "2px 7px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: u.twoFactorEnabled ? "rgba(16, 185, 129, 0.14)" : "rgba(245, 158, 11, 0.14)",
                                color: u.twoFactorEnabled ? "#10b981" : "#f59e0b",
                                border: u.twoFactorEnabled ? "1px solid rgba(16, 185, 129, 0.32)" : "1px solid rgba(245, 158, 11, 0.32)",
                              }}
                            >
                              {u.twoFactorEnabled
                                ? u.twoFactorMethod === "totp"
                                  ? "2FA: TOTP"
                                  : "2FA: E-mail"
                                : "2FA Pendente"}
                            </span>
                            {u.ativo === false && (
                              <span style={{ fontSize: "10px", fontWeight: 800, padding: "2px 7px", borderRadius: "999px", background: "rgba(239, 68, 68, 0.14)", color: "#ef4444", border: "1px solid rgba(239, 68, 68, 0.35)" }}>
                                CONTA SUSPENSA
                              </span>
                            )}
                            {u.trocarSenha && (
                              <span style={{ fontSize: "10px", color: "var(--status-parcial-txt)", fontWeight: 600 }}>
                                Troca de senha pendente
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <div style={{ display: "flex", justifyContent: "flex-end", gap: "6px" }}>
                            <button
                              type="button"
                              className="sec"
                              onClick={() => abrirModalEditarAgente(u)}
                              style={{ fontSize: "11.5px", height: "28px", padding: "0 10px", color: "var(--primary)", borderColor: "var(--bd-focus)" , whiteSpace: "nowrap" }}
                            >
                              Personalizar
                            </button>
                            {perfil === "supervisor" && (
                              <button
                                type="button"
                                className="sec"
                                onClick={() => reiniciar2FA(u)}
                                style={{ fontSize: "11.5px", height: "28px", padding: "0 10px", whiteSpace: "nowrap" }}
                              >
                                Reiniciar 2FA
                              </button>
                            )}
                            <button
                              type="button"
                              className="sec"
                              onClick={() => setUsuarioAlvo(u)}
                              style={{ fontSize: "11.5px", height: "28px", padding: "0 10px" , whiteSpace: "nowrap" }}
                            >
                              Senha
                            </button>
                            {u.email !== "demo@exemplo.ao" && (<>
                                <button
                                type="button"
                                className="sec"
                                onClick={() => alternarEstadoAtivoAgente(u)} style={{ fontSize: "11.5px", height: "28px", padding: "0 9px", whiteSpace: "nowrap", color: u.ativo === false ? "#10b981" : "var(--status-parcial-txt, #d97706)", borderColor: u.ativo === false ? "rgba(16,185,129,0.4)" : undefined }}
                              >
                                {u.ativo === false ? "Ativar" : "Suspender"}
                              </button>
                                <button
                                type="button"
                                className="sec"
                                onClick={() => removerUsuario(u.email, u.nome)}
                                style={{ fontSize: "11.5px", height: "28px", padding: "0 10px", color: "var(--status-pendente-txt)" , whiteSpace: "nowrap" }}
                              >
                                Remover
                              </button>
                              </>)}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Vista Cartões Mobile (Equipa & Personalização) */}
          <div className="mobile-only-cards">
            {aCarregar ? (
              <div style={{ textAlign: "center", padding: "24px", color: "var(--mut)", fontSize: "13px" }}>
                A carregar equipa...
              </div>
            ) : filtrados.length === 0 ? (
              <div style={{ textAlign: "center", padding: "24px", color: "var(--mut)", fontSize: "13px" }}>
                Nenhum agente encontrado.
              </div>
            ) : (
              filtrados.map((u) => {
                const cor = u.corAvatar || (u.perfil === "supervisor" ? "#3b82f6" : "#10b981");
                return (
                  <div
                    key={u.email}
                    style={{
                      background: "var(--bg-subtle)",
                      border: "1px solid var(--bd)",
                      borderRadius: "14px",
                      padding: "12px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                        <div
                          style={{
                            width: "38px",
                            height: "38px",
                            borderRadius: "10px",
                            background: cor,
                            color: "#ffffff",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 800,
                            fontSize: "13px",
                            flexShrink: 0,
                            overflow: "hidden",
                          }}
                        >
                          {u.avatarUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={u.avatarUrl} alt={u.nome} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          ) : (
                            iniciaisDe(u.nome)
                          )}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div className="crm-card-title">{u.nome}</div>
                          <div style={{ fontSize: "11.5px", color: "var(--primary)", fontWeight: 700 }}>
                            {u.cargo || "Consultor de Viagens"}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "4px", flexShrink: 0 }}>
                        <span className={`badge-status ${u.perfil === "supervisor" ? "status-pendente" : "status-pago"}`}>
                          <span className="status-dot" /> {u.perfil.toUpperCase()}
                        </span>
                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: 800,
                            padding: "2px 7px",
                            borderRadius: "999px",
                            whiteSpace: "nowrap",
                            background: u.twoFactorEnabled ? "rgba(16, 185, 129, 0.14)" : "rgba(245, 158, 11, 0.14)",
                            color: u.twoFactorEnabled ? "#10b981" : "#f59e0b",
                            border: u.twoFactorEnabled ? "1px solid rgba(16, 185, 129, 0.32)" : "1px solid rgba(245, 158, 11, 0.32)",
                          }}
                        >
                          {u.twoFactorEnabled
                            ? u.twoFactorMethod === "totp"
                              ? "2FA: TOTP"
                              : "2FA: E-mail"
                            : "2FA Pendente"}
                        </span>
                      </div>
                    </div>

                    <div style={{ fontSize: "12px", color: "var(--mut)", display: "flex", flexDirection: "column", gap: "3px" }}>
                      <span style={{ wordBreak: "break-all" }}>{u.email}</span>
                      <span>
                        {u.departamento || "Operações & Emissões"}
                        {u.telefone ? ` · ${u.telefone}` : ""}
                        {u.assinatura ? ` · GDS: ${u.assinatura}` : ""}
                      </span>
                    </div>

                    {u.trocarSenha && (
                      <div style={{ fontSize: "11px", color: "var(--status-parcial-txt)", fontWeight: 600 }}>
                        Pendente troca de senha no próximo login
                      </div>
                    )}

                    <div style={{ display: "flex", flexDirection: "column", gap: "8px", paddingTop: "10px", borderTop: "1px dashed var(--bd)" }}>
                      <button
                        type="button"
                        className="sec"
                        onClick={() => abrirModalEditarAgente(u)}
                        style={{
                          borderRadius: "9px", width: "100%",
                          height: "34px",
                          fontSize: "12px",
                          fontWeight: 700,
                          justifyContent: "center",
                          background: "var(--pri-light)",
                          color: "var(--primary)",
                          borderColor: "var(--bd-focus)",
                        }}
                      >
                        Personalizar perfil e permissões
                      </button>
                      <div style={{ display: "flex", gap: "6px", width: "100%" }}>
                        {perfil === "supervisor" && (
                          <button
                            type="button"
                            className="sec"
                            onClick={() => reiniciar2FA(u)}
                            style={{ flex: 1, height: "30px", padding: "0 6px", fontSize: "11px", justifyContent: "center", whiteSpace: "nowrap" }}
                          >
                            Reset 2FA
                          </button>
                        )}
                        <button
                          type="button"
                          className="sec"
                          onClick={() => setUsuarioAlvo(u)}
                          style={{ flex: 1, height: "30px", padding: "0 6px", fontSize: "11px", justifyContent: "center", whiteSpace: "nowrap" }}
                        >
                          Senha
                        </button>
                        {u.email !== "demo@exemplo.ao" && (<>
                          <button
                            type="button"
                            className="sec"
                            onClick={() => alternarEstadoAtivoAgente(u)}
                            style={{ flex: 1, height: "30px", padding: "0 6px", fontSize: "11px", justifyContent: "center", whiteSpace: "nowrap" }}
                          >
                            {u.ativo === false ? "Ativar" : "Suspender"}
                          </button>
                          <button
                            type="button"
                            className="sec"
                            onClick={() => removerUsuario(u.email, u.nome)}
                            style={{ flex: 1, height: "30px", padding: "0 6px", fontSize: "11px", justifyContent: "center", whiteSpace: "nowrap", color: "var(--status-pendente-txt)" }}
                          >
                            Remover
                          </button>
                        </>)}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </>
        )}
                {abaPrincipal === "politicas" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "16px" }}>
            <div style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <span style={{ fontSize: "10.5px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.6px", color: "var(--primary)" }}>
                  Acesso & Credenciais
                </span>
                <h2 style={{ margin: "2px 0 4px 0", fontSize: "16px", fontWeight: 800, color: "var(--txt-heading)" }}>
                  Regras de Segurança da Equipa
                </h2>
                <p style={{ margin: 0, fontSize: "12.5px", color: "var(--mut)" }}>
                  Políticas aplicadas na criação de contas, redefinição de senhas e validação operacional.
                </p>
              </div>
              {[
                { key: "exigirDominioLuandagate", label: "Exigir domínio @luandagate.com para novos agentes", desc: "Impede registos com emails pessoais externos." },
                { key: "exigirSenhaForte", label: "Exigir senha forte (10+ caracteres, maiúscula, minúscula, número e símbolo)", desc: "Aplicado na reposição de acesso e troca obrigatória." },
                { key: "validacaoEstritaFormularios", label: "Validação estrita nos formulários operacionais", desc: "Bloqueia submissão com campos obrigatórios incompletos." },
              ].map((pol) => (
                <label
                  key={pol.key}
                  style={{ display: "flex", alignItems: "flex-start", gap: "10px", padding: "10px 12px", borderRadius: "10px", background: "var(--bg-subtle)", border: "1px solid var(--bd)", cursor: "pointer" }}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(politicasCrm[pol.key as keyof typeof politicasCrm])}
                    onChange={(e) => {
                      const atualizado = { ...politicasCrm, [pol.key]: e.target.checked };
                      salvarPoliticasCrm(atualizado);
                    }}
                    style={{ width: "16px", height: "16px", marginTop: "2px", accentColor: "var(--pri)" }}
                  />
                  <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                    <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--txt-heading)" }}>{pol.label}</span>
                    <span style={{ fontSize: "11.5px", color: "var(--mut)" }}>{pol.desc}</span>
                  </div>
                </label>
              ))}
            </div>

            <div style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "20px", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "14px" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div>
                  <span style={{ fontSize: "10.5px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.6px", color: "#f59e0b" }}>
                    Governança & Prazos
                  </span>
                  <h2 style={{ margin: "2px 0 4px 0", fontSize: "16px", fontWeight: 800, color: "var(--txt-heading)" }}>
                    Alertas Operacionais & Hierarquia RBAC
                  </h2>
                  <p style={{ margin: 0, fontSize: "12.5px", color: "var(--mut)" }}>
                    Controlo de antecedência de vencimentos e regras fixas de proteção entre supervisores.
                  </p>
                </div>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", padding: "12px", borderRadius: "10px", background: "var(--bg-subtle)", border: "1px solid var(--bd)" }}>
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--txt-heading)" }}>Antecedência de alertas de prazos</div>
                    <div style={{ fontSize: "11.5px", color: "var(--mut)" }}>Dias antes do check-in de hotel, visto ou apólice expirar</div>
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    className="text-input"
                    value={politicasCrm.diasAlertaVencimento}
                    onChange={(e) => {
                      const dias = Math.max(1, Math.min(60, Number(e.target.value) || 7));
                      const atualizado = { ...politicasCrm, diasAlertaVencimento: dias };
                      salvarPoliticasCrm(atualizado, true);
                    }}
                    style={{ width: "80px", textAlign: "center", fontWeight: 700 }}
                  />
                </div>

                <div style={{ padding: "12px", borderRadius: "10px", background: "var(--bg-subtle)", border: "1px solid var(--bd)", fontSize: "12px", color: "var(--mut)", lineHeight: 1.55 }}>
                  <strong style={{ color: "var(--txt-heading)", display: "block", marginBottom: "4px" }}>Regras de Proteção Ativas no Servidor:</strong>
                  • Supervisores não podem alterar o perfil nem as permissões de outros supervisores.<br />
                  • Apenas a administração principal (<code>demo@exemplo.ao</code>) gere permissões de supervisores.<br />
                  • Contas suspensas mantêm todo o histórico, mas perdem sessão e login imediatamente.
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px", padding: "12px", borderRadius: "10px", background: "var(--bg-subtle)", border: "1px solid var(--bd)" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                    <div>
                      <div style={{ fontSize: "11.5px", color: "var(--mut)" }}>
                        Estado: <strong>{waSessao.conectado ? "Conectado" : waSessao.estado || "Desconectado"}</strong>
                        {waSessao.instancia ? ` · ${waSessao.instancia}` : ""}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        className="pri"
                        disabled={aProcessarWa}
                        onClick={() => acaoSessaoWhatsapp("conectar")}
                        style={{ padding: "6px 10px", fontSize: "12px" }}
                      >
                        Conectar
                      </button>
                      <button
                        type="button"
                        className="sec"
                        disabled={aProcessarWa}
                        onClick={() => acaoSessaoWhatsapp("desconectar")}
                        style={{ padding: "6px 10px", fontSize: "12px" }}
                      >
                        Desconectar
                      </button>
                    </div>
                  </div>
                  {waSessao.qr && (
                    <div style={{ display: "flex", justifyContent: "center", paddingTop: "6px" }}>
                      <img
                        src={waSessao.qr.startsWith("data:") ? waSessao.qr : `data:image/png;base64,${waSessao.qr}`}
                        alt="QR Code WhatsApp"
                        style={{ width: "148px", height: "148px", borderRadius: "8px", background: "#fff", padding: "6px" }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

      {abaPrincipal === "auditoria" && perfil === "supervisor" && (
        <div
          style={{
            background: "var(--card)",
            border: "1px solid var(--bd)",
            borderRadius: "14px",
            padding: "20px",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "var(--txt-heading)" }}>
                Registo de Auditoria & Segurança
              </h2>
              <p style={{ margin: "4px 0 0", fontSize: "12.5px", color: "var(--mut)" }}>
                Últimos 150 eventos críticos de autenticação, 2FA e gestão de contas.
              </p>
            </div>
            <button
              type="button"
              className="sec"
              onClick={carregarAuditoria}
              disabled={aCarregarAuditoria}
              style={{ borderRadius: "9px", height: "34px", padding: "0 14px", fontSize: "12.5px" }}
            >
              {aCarregarAuditoria ? "A atualizar..." : "Atualizar"}
            </button>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
            <input
              type="text"
              className="text-input"
              value={buscaAuditoria}
              onChange={(e) => setBuscaAuditoria(e.target.value)}
              placeholder="Pesquisar por e-mail, IP ou detalhe..."
              style={{ borderRadius: "9px", flex: "1 1 240px", height: "34px", fontSize: "12.5px" }}
            />
            <select
              className="text-input"
              value={filtroEventoAuditoria}
              onChange={(e) => setFiltroEventoAuditoria(e.target.value)}
              style={{ borderRadius: "9px", flex: "1 1 180px", minWidth: "160px", height: "34px", padding: "0 12px", lineHeight: "normal", fontSize: "12.5px" }}
            >
              <option value="todos">Todos os eventos</option>
              {Array.from(new Set(logsAuditoria.map((l) => l.evento))).map((ev) => (
                <option key={ev} value={ev}>
                  {ev}
                </option>
              ))}
            </select>
          </div>

          {aCarregarAuditoria ? (
            <div style={{ textAlign: "center", padding: "28px", color: "var(--mut)", fontSize: "13px" }}>
              A carregar registos de segurança...
            </div>
          ) : (
            (() => {
              const termo = buscaAuditoria.trim().toLowerCase();
              const filtradosAud = logsAuditoria.filter((l) => {
                if (filtroEventoAuditoria !== "todos" && l.evento !== filtroEventoAuditoria) return false;
                if (termo && !l.evento.toLowerCase().includes(termo) && !l.detalhes.toLowerCase().includes(termo)) {
                  return false;
                }
                return true;
              });

              if (filtradosAud.length === 0) {
                return (
                  <div style={{ textAlign: "center", padding: "28px", color: "var(--mut)", fontSize: "13px" }}>
                    Nenhum evento de segurança encontrado.
                  </div>
                );
              }

              return (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12.5px" }}>
                    <thead>
                      <tr style={{ borderBottom: "1px solid var(--bd)", textAlign: "left", color: "var(--mut)" }}>
                        <th style={{ padding: "10px 8px", fontWeight: 700 }}>Data / Hora</th>
                        <th style={{ padding: "10px 8px", fontWeight: 700 }}>Evento</th>
                        <th style={{ padding: "10px 8px", fontWeight: 700 }}>Detalhes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtradosAud.map((l) => {
                        const critico = l.evento.includes("BLOQUEADO") || l.evento.includes("SUSPENSA");
                        return (
                          <tr key={l.id} style={{ borderBottom: "1px solid var(--bd)" }}>
                            <td style={{ padding: "10px 8px", whiteSpace: "nowrap", color: "var(--mut)" }}>
                              {new Date(l.executadoEm).toLocaleString("pt-PT")}
                            </td>
                            <td style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>
                              <span className={`badge-status ${critico ? "status-pendente" : "status-pago"}`}>
                                <span className="status-dot" /> {l.evento}
                              </span>
                            </td>
                            <td style={{ padding: "10px 8px", color: "var(--txt)", wordBreak: "break-word" }}>
                              {l.detalhes || "—"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })()
          )}
        </div>
      )}

      {abaPrincipal === "integracoes" && (
        <div className="card" style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "16px" }}>
          <div>
            <span style={{ fontSize: "10.5px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.6px", color: "var(--primary)" }}>
              Canais Operacionais & Microserviços
            </span>
            <h2 style={{ margin: "2px 0 4px 0", fontSize: "16px", fontWeight: 800, color: "var(--txt-heading)" }}>
              Integrações & Canais de Comunicação
            </h2>
            <p style={{ margin: 0, fontSize: "12.5px", color: "var(--mut)" }}>
              Gestão de ligação, emparelhamento por QR Code e estado operacional dos canais ligados ao CRM.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px", padding: "14px", borderRadius: "10px", background: "var(--bg-subtle)", border: "1px solid var(--bd)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
              <div>
                <div style={{ fontSize: "13.5px", fontWeight: 700, color: "var(--txt-heading)" }}>Sessão WhatsApp (Render)</div>
                <div style={{ fontSize: "12px", color: "var(--mut)" }}>
                  Estado: <strong>{waSessao.conectado ? "Conectado" : waSessao.estado || "Desconectado"}</strong>
                  {waSessao.instancia ? ` · ${waSessao.instancia}` : ""}
                </div>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  className="pri"
                  disabled={aProcessarWa}
                  onClick={() => acaoSessaoWhatsapp("conectar")}
                  style={{ padding: "6px 12px", fontSize: "12px" }}
                >
                  Conectar
                </button>
                <button
                  type="button"
                  className="sec"
                  disabled={aProcessarWa}
                  onClick={() => acaoSessaoWhatsapp("desconectar")}
                  style={{ padding: "6px 12px", fontSize: "12px" }}
                >
                  Desconectar
                </button>
              </div>
            </div>
            {waSessao.qr && (
              <div style={{ display: "flex", justifyContent: "center", paddingTop: "8px" }}>
                <img
                  src={waSessao.qr.startsWith("data:") ? waSessao.qr : `data:image/png;base64,${waSessao.qr}`}
                  alt="QR Code WhatsApp"
                  style={{ width: "160px", height: "160px", borderRadius: "8px", background: "#fff", padding: "6px" }}
                />
              </div>
            )}
          </div>
        </div>
      )}
      </main>

      {/* MODAL: ADICIONAR OU PERSONALIZAR AGENTE */}
      {modalAgenteAberto && (
        <div className="modal-overlay" onClick={() => !aProcessar && setModalAgenteAberto(false)}>
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "560px", width: "100%", padding: 0, maxHeight: "90vh", display: "flex", flexDirection: "column", overflow: "hidden" }}
          >
            {/* Cabeçalho Fixo com Pré-visualização do Crachá */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
                padding: "16px 20px",
                background: "var(--bg-subtle)",
                borderBottom: "1px solid var(--bd)",
                flexShrink: 0,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
                <div
                  style={{
                    width: "42px",
                    height: "42px",
                    borderRadius: "11px",
                    background: formCorAvatar,
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "15px",
                    fontWeight: 800,
                    flexShrink: 0,
                    overflow: "hidden",
                  }}
                >
                  {formAvatarUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={formAvatarUrl} alt={formNome || "Avatar"} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : formNome.trim() ? (
                    iniciaisDe(formNome)
                  ) : (
                    "LG"
                  )}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: "15px", fontWeight: 800, color: "var(--txt-heading)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {formNome.trim() || (modoEdicao ? "Editar Agente" : "Novo Membro da Equipa")}
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--mut)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {formCargo || "Consultor de Viagens"} · {formDepartamento || "Operações"}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                <span className={`badge-status ${formPerfil === "supervisor" ? "status-pendente" : "status-pago"}`}>
                  <span className="status-dot" /> {formPerfil.toUpperCase()}
                </span>
                <button
                  type="button"
                  className="sec"
                  onClick={() => !aProcessar && setModalAgenteAberto(false)}
                  style={{ width: "30px", height: "30px", padding: 0, justifyContent: "center", fontSize: "16px" }}
                  title="Fechar"
                >
                  ×
                </button>
              </div>
            </div>

            <form onSubmit={guardarAgente} noValidate style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0, overflow: "hidden" }}>
              <div style={{ flex: 1, overflowY: "auto", padding: "18px 20px", display: "flex", flexDirection: "column", gap: "14px" }}>
              {/* Identidade & Login */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
                <div className="input-field-group">
                  <label className="input-field-label">Nome Completo *</label>
                  <input
                    type="text"
                    className="text-input"
                    value={formNome}
                    onChange={(e) => {
                      setFormNome(e.target.value);
                      if (errosAgente.nome) setErrosAgente((p) => ({ ...p, nome: undefined }));
                    }}
                    placeholder="Ex: Edmilson Fabio"
                    style={{ borderColor: errosAgente.nome ? "var(--err, #ef4444)" : undefined }}
                  />
                  {errosAgente.nome && (
                    <div style={{ color: "var(--err, #ef4444)", fontSize: "11px", fontWeight: 600, marginTop: "4px" }}>
                      {errosAgente.nome}
                    </div>
                  )}
                </div>

                <div className="input-field-group">
                  <label className="input-field-label">Email Corporativo (Login) *</label>
                  <input
                    type="email"
                    className="text-input"
                    value={formEmail}
                    onChange={(e) => {
                      setFormEmail(e.target.value);
                      if (errosAgente.email) setErrosAgente((p) => ({ ...p, email: undefined }));
                    }}
                    placeholder="demo@exemplo.ao"
                    style={{ borderColor: errosAgente.email ? "var(--err, #ef4444)" : undefined }}
                  />
                  {errosAgente.email && (
                    <div style={{ color: "var(--err, #ef4444)", fontSize: "11px", fontWeight: 600, marginTop: "4px" }}>
                      {errosAgente.email}
                    </div>
                  )}
                </div>
              </div>

              {/* Perfil & Contacto */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
                <div className="input-field-group">
                  <label className="input-field-label">Nível de Acesso (RBAC)</label>
                  <SelectCustom
                    value={formPerfil}
                    onChange={(val) => {
                      const novoPerfil = val as PerfilUsuario;
                      setFormPerfil(novoPerfil);
                      if (novoPerfil === "agente") setFormPermissoes((prev: any) => (prev && typeof prev === "object" && !Array.isArray(prev) ? Object.fromEntries(Object.keys(prev).map((k) => [k, false])) : prev));
                    }}
                    options={[{"value":"agente","label":"Agente Operacional"},{"value":"supervisor","label":"Supervisor / Administrador"},{"value":"contabilista","label":"Contabilista"},{"value":"assistente_contabilidade","label":"Assistente de Contabilidade"}]}
                  />
                </div>

                <div className="input-field-group">
                  <label className="input-field-label">WhatsApp / Telefone Direto</label>
                  <input
                    type="text"
                    className="text-input"
                    value={formTelefone}
                    onChange={(e) => {
                      setFormTelefone(e.target.value);
                      if (errosAgente.telefone) setErrosAgente((p) => ({ ...p, telefone: undefined }));
                    }}
                    placeholder="+244 900 000 000"
                    style={{ borderColor: errosAgente.telefone ? "var(--err, #ef4444)" : undefined }}
                  />
                  {errosAgente.telefone && (
                    <div style={{ color: "var(--err, #ef4444)", fontSize: "11px", fontWeight: 600, marginTop: "4px" }}>
                      {errosAgente.telefone}
                    </div>
                  )}
                </div>
              </div>

              {/* Cargo & Departamento */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
                <div className="input-field-group">
                  <label className="input-field-label">Cargo / Função</label>
                  <SelectCustom
                    searchable
                    allowCustom
                    value={formCargo}
                    onChange={setFormCargo}
                    placeholder="Ex: Emissor GDS / IATA"
                    options={CARGOS_SUGERIDOS}
                  />
                </div>

                <div className="input-field-group">
                  <label className="input-field-label">Departamento / Equipa</label>
                  <SelectCustom
                    searchable
                    allowCustom
                    value={formDepartamento}
                    onChange={setFormDepartamento}
                    placeholder="Ex: Corporativo B2B"
                    options={DEPARTAMENTOS_SUGERIDOS}
                  />
                </div>
              </div>

              {/* Foto / Avatar Personalizado */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  padding: "12px",
                  borderRadius: "10px",
                  background: "var(--bg-subtle)",
                  border: "1px solid var(--bd)",
                  flexWrap: "wrap",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <div
                    style={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "10px",
                      background: formCorAvatar,
                      color: "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 800,
                      fontSize: "13px",
                      overflow: "hidden",
                      flexShrink: 0,
                    }}
                  >
                    {formAvatarUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={formAvatarUrl} alt="Avatar" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : formNome.trim() ? (
                      iniciaisDe(formNome)
                    ) : (
                      "LG"
                    )}
                  </div>
                  <div>
                    <div style={{ fontSize: "12.5px", fontWeight: 700, color: "var(--txt-heading)" }}>
                      Foto de Perfil / Avatar
                    </div>
                    <div className="crm-meta">
                      JPG, PNG ou WEBP (máx. 5 MB)
                    </div>
                  </div>
                </div>

                <div className="crm-row">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadAvatar}
                    style={{ display: "none" }}
                  />
                  <button
                    type="button"
                    className="sec"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={aCarregarFoto || aProcessar}
                    style={{ borderRadius: "9px", height: "34px", padding: "0 12px", fontSize: "12px", color: "var(--primary)", borderColor: "var(--bd-focus)" }}
                  >
                    {aCarregarFoto ? "A enviar..." : formAvatarUrl ? "Trocar Foto" : "Carregar Foto"}
                  </button>
                  {formAvatarUrl && (
                    <button
                      type="button"
                      className="sec"
                      onClick={() => setFormAvatarUrl("")}
                      disabled={aCarregarFoto || aProcessar}
                      style={{ borderRadius: "9px", height: "34px", padding: "0 10px", fontSize: "12px", color: "var(--status-pendente-txt)" }}
                    >
                      Remover
                    </button>
                  )}
                </div>
              </div>

              {/* Código GDS & Cor de Identificação */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px", alignItems: "end" }}>
                <div className="input-field-group">
                  <label className="input-field-label">Código GDS / Sign-in</label>
                  <input
                    type="text"
                    className="text-input"
                    value={formAssinatura}
                    onChange={(e) => setFormAssinatura(e.target.value)}
                    placeholder="Ex: 1A/8842LG · Amadeus"
                  />
                </div>

                <div className="input-field-group">
                  <label className="input-field-label">Cor do Crachá / Avatar</label>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", padding: "6px 0" }}>
                    {CORES_AVATAR.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setFormCorAvatar(c.hex)}
                        title={c.nome}
                        style={{
                          width: "26px",
                          height: "26px",
                          borderRadius: "8px",
                          background: c.hex,
                          border: formCorAvatar === c.hex ? "2.5px solid #ffffff" : "2px solid transparent",
                          boxShadow: formCorAvatar === c.hex ? `0 0 0 2px ${c.hex}` : "none",
                          cursor: "pointer",
                          padding: 0,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Senha Inicial (apenas na criação) */}
              {!modoEdicao && (
                <div className="input-field-group" style={{ background: "var(--bg-subtle)", padding: "12px", borderRadius: "10px", border: "1px solid var(--bd)" }}>
                  <label className="input-field-label">Senha Temporária de Acesso *</label>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <input
                      type="text"
                      className="text-input"
                      value={formSenhaInicial}
                      onChange={(e) => setFormSenhaInicial(e.target.value)}
                      required
                      minLength={6}
                    />
                    <button type="button" className="sec" onClick={gerarSenhaAleatoria} style={{ padding: "0 12px" }}>
                      Gerar
                    </button>
                  </div>
                  <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "var(--txt)", marginTop: "8px", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={formTrocarSenha}
                      onChange={(e) => setFormTrocarSenha(e.target.checked)}
                      style={{ width: "16px", height: "16px", accentColor: "var(--pri)" }}
                    />
                    <span>Obrigar o agente a definir uma senha pessoal no 1º acesso</span>
                  </label>
                </div>
              )}

              {/* Permissões Granulares */}
              <div style={{ background: "var(--bg-subtle)", padding: "12px", borderRadius: "10px", border: "1px solid var(--bd)", display: "flex", flexDirection: "column", gap: "8px" }}>
                <span style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--mut)", letterSpacing: "0.5px" }}>
                  Permissões Personalizadas
                </span>
                {bloqueadoPorSerSupervisor && (
                  <div style={{ fontSize: "11.5px", color: "var(--status-pendente-txt, #f59e0b)", fontWeight: 600 }}>
                    Supervisores não podem alterar permissões de outros supervisores.
                  </div>
                )}

                {[
                  { key: "verValoresFinanceiros", label: "Visualizar e editar custos de fornecedor e margens/lucro (AOA)" },
                  { key: "gerirEmpresasB2B", label: "Gerir contas corporativas B2B e passageiros" },
                  { key: "exportarDados", label: "Exportar relatórios e listas (CSV / Excel)" },
                  { key: "arquivarPedidos", label: "Arquivar e restaurar reservas" },
                  { key: "eliminarRegistros", label: "Eliminar registos (hotéis, seguros, vistos, clientes e tarefas)" },
                  { key: "alterarEstadosCriticos", label: "Alterar estados críticos / finais de processos" },
                  { key: "aprovarAlteracoesSensiveis", label: "Aprovar cancelamentos, ajustes financeiros e reposição de acesso" },
                  { key: "gerirEquipa", label: "Gerir equipa, perfis e permissões" },
                  { key: "verAuditoria", label: "Consultar registo de auditoria e atividades" },
                  { key: "verMetricaExclusiva", label: "Exibir métrica exclusiva configurada para este agente" },
                ].map((perm) => (
                  <label
                    key={perm.key}
                    style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12.5px", color: "var(--txt-heading)", cursor: "pointer" }}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(formPermissoes[perm.key as keyof PermissoesAgente])}
                      disabled={bloqueadoPorSerSupervisor}
                      onChange={(e) =>
                        setFormPermissoes((prev) => ({
                          ...prev,
                          [perm.key]: e.target.checked,
                        }))
                      }
                      style={{ width: "16px", height: "16px", accentColor: "var(--pri)" }}
                    />
                    <span>{perm.label}</span>
                  </label>
                ))}
              </div>
              {formPermissoes.verMetricaExclusiva && (
                <div style={{ background: "rgba(59, 130, 246, 0.08)", padding: "12px", borderRadius: "10px", border: "1px solid rgba(59, 130, 246, 0.35)", display: "flex", flexDirection: "column", gap: "10px" }}>
                  <span style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--primary)", letterSpacing: "0.5px" }}>
                    Configuração da Métrica Exclusiva (Introdução Gradual)
                  </span>
                  <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--txt-heading)" }}>
                      Qual métrica extra este agente passa a visualizar?
                    </label>
                    <div style={{ position: "relative" }}>
                      {(() => {
                        const opcoesMetrica: { value: MetricaExclusivaTipo; label: string }[] = [
                          { value: "reservas_agente", label: "Reservas & Emissões Próprias do Agente" },
                          { value: "conversao_vistos", label: "Taxa de Aprovação / Conversão de Vistos" },
                          { value: "margem_propria", label: "Margem Operacional Própria (AOA)" },
                          { value: "tempo_resposta", label: "SLA & Tempo Médio de Resposta" },
                        ];
                        const selecionada =
                          opcoesMetrica.find((o) => o.value === (formPermissoes.metricaExclusivaTipo || "reservas_agente")) ||
                          opcoesMetrica[0];
                        return (
                          <>
                            <button
                              type="button"
                              disabled={bloqueadoPorSerSupervisor}
                              onClick={() => setDropdownMetricaAberto((v) => !v)}
                              className="text-input"
                              style={{
                                width: "100%",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: "8px",
                                textAlign: "left",
                                cursor: bloqueadoPorSerSupervisor ? "not-allowed" : "pointer",
                                opacity: bloqueadoPorSerSupervisor ? 0.6 : 1,
                              }}
                            >
                              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {selecionada.label}
                              </span>
                              <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                style={{
                                  flexShrink: 0,
                                  transform: dropdownMetricaAberto ? "rotate(180deg)" : "rotate(0deg)",
                                  transition: "transform 0.15s ease",
                                  color: "var(--mut)",
                                }}
                              >
                                <polyline points="6 9 12 15 18 9" />
                              </svg>
                            </button>
                            {dropdownMetricaAberto && !bloqueadoPorSerSupervisor && (
                              <div
                                style={{
                                  position: "absolute",
                                  top: "calc(100% + 4px)",
                                  left: 0,
                                  right: 0,
                                  zIndex: 40,
                                  background: "var(--card)",
                                  border: "1px solid var(--bd)",
                                  borderRadius: "10px",
                                  boxShadow: "0 10px 28px rgba(0, 0, 0, 0.22)",
                                  padding: "4px",
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "2px",
                                }}
                              >
                                {opcoesMetrica.map((op) => {
                                  const ativa = op.value === selecionada.value;
                                  return (
                                    <button
                                      key={op.value}
                                      type="button"
                                      onClick={() => {
                                        setFormPermissoes((prev) => ({
                                          ...prev,
                                          metricaExclusivaTipo: op.value,
                                        }));
                                        setDropdownMetricaAberto(false);
                                      }}
                                      style={{
                                        width: "100%",
                                        textAlign: "left",
                                        padding: "8px 10px",
                                        borderRadius: "7px",
                                        border: "none",
                                        background: ativa ? "var(--pri-light)" : "transparent",
                                        color: ativa ? "var(--pri)" : "var(--txt-heading)",
                                        fontWeight: ativa ? 700 : 500,
                                        fontSize: "12.5px",
                                        cursor: "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between",
                                      }}
                                    >
                                      <span>{op.label}</span>
                                      {ativa && <span style={{ fontSize: "11px" }}>✓</span>}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: "var(--txt-heading)" }}>
                      Meta ou nota de acompanhamento (visível para o agente)
                    </label>
                    <input
                      type="text"
                      className="text-input"
                      disabled={bloqueadoPorSerSupervisor}
                      placeholder="Ex: Etapa 1 — focar em tempo de resposta e emissões diárias"
                      value={formPermissoes.notaMetricaExclusiva || ""}
                      onChange={(e) =>
                        setFormPermissoes((prev) => ({
                          ...prev,
                          notaMetricaExclusiva: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>
              )}

              <div style={{ background: "var(--bg-subtle)", padding: "12px", borderRadius: "10px", border: "1px solid var(--bd)", display: "flex", flexDirection: "column", gap: "10px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
                  <span style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--mut)", letterSpacing: "0.5px" }}>
                    Módulos Visíveis no Menu (Introdução Gradual)
                  </span>
                  <span style={{ fontSize: "11px", color: "var(--mut)" }}>
                    Desmarque para ocultar ao agente
                  </span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  {[
                    { k: "vistos", l: "Vistos Consulares" },
                    { k: "hoteis", l: "Reservas de Hotéis" },
                    { k: "seguros", l: "Seguros de Viagem" },
                    { k: "clientes", l: "Clientes & Empresas B2B" },
                    { k: "tarefas", l: "Tarefas da Equipa" },
                    { k: "contabilidade", l: "Contabilidade & Finanças" },
                    { k: "wiki", l: "Wiki & Processos" },
                  ].map((modItem) => {
                    const atual = formPermissoes.modulosVisiveis?.[modItem.k as keyof ModulosVisiveisAgente] ?? true;
                    return (
                      <label
                        key={modItem.k}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          padding: "7px 10px",
                          borderRadius: "8px",
                          border: "1px solid var(--bd)",
                          background: atual ? "var(--card)" : "transparent",
                          opacity: atual ? 1 : 0.6,
                          fontSize: "12px",
                          fontWeight: 600,
                          color: "var(--txt-heading)",
                          cursor: bloqueadoPorSerSupervisor ? "not-allowed" : "pointer",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={atual}
                          disabled={bloqueadoPorSerSupervisor}
                          onChange={(e) =>
                            setFormPermissoes((prev) => ({
                              ...prev,
                              modulosVisiveis: {
                                ...(prev.modulosVisiveis || PERMISSOES_DEFAULT_AGENTE.modulosVisiveis),
                                [modItem.k]: e.target.checked,
                              },
                            }))
                          }
                          style={{ width: "15px", height: "15px", accentColor: "var(--pri)" }}
                        />
                        <span>{modItem.l}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              </div>

              {/* Rodapé Fixo com Botões de Ação */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "8px",
                  padding: "14px 20px",
                  borderTop: "1px solid var(--bd)",
                  background: "var(--card)",
                  flexShrink: 0,
                }}
              >
                <button type="button" className="sec" onClick={() => setModalAgenteAberto(false)} disabled={aProcessar}>
                  Cancelar
                </button>
                <button type="submit" className="pri" disabled={aProcessar}>
                  {aProcessar ? "A guardar..." : modoEdicao ? "Guardar Personalização" : "Criar Agente"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Nova Senha Temporária */}
      {usuarioAlvo && (
        <div className="modal-overlay" onClick={() => { if (!aProcessar) { setErroSenha(""); setUsuarioAlvo(null); } }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "400px", padding: "24px" }}>
            <h3 style={{ margin: "0 0 16px 0", color: "var(--txt-heading)" }}>Repor Acesso de {usuarioAlvo.nome}</h3>
            <form onSubmit={resetarSenha} noValidate style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div className="input-field-group">
                <label className="input-field-label">Definir Senha Temporária</label>
                <input
                  type="text"
                  className="text-input"
                  value={novaSenha}
                  onChange={(e) => {
                    setNovaSenha(e.target.value);
                    if (erroSenha) setErroSenha("");
                  }}
                  placeholder="Ex: Technologic@2026"
                  style={{ borderColor: erroSenha ? "var(--err, #ef4444)" : undefined }}
                />
                {erroSenha && (
                  <div style={{ color: "var(--err, #ef4444)", fontSize: "11px", fontWeight: 600, marginTop: "4px" }}>
                    {erroSenha}
                  </div>
                )}
                <span className="crm-meta">
                  O agente será forçado a alterar esta senha no próximo login.
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                <button type="button" className="sec" onClick={() => { setErroSenha(""); setUsuarioAlvo(null); }}>Cancelar</button>
                <button type="submit" className="pri" disabled={aProcessar}>
                  {aProcessar ? "A repor..." : "Confirmar Reposição"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

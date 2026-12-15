"use client";
import { extrairApelidoCheckin } from "@/lib/templatesOperacionais";
import BlocoSabrePassageiro from "@/components/clientes/BlocoSabrePassageiro";
import ModalLoteGds from "@/components/clientes/ModalLoteGds";
import GavetaPerfil360, { type AlvoPerfil360 } from "@/components/GavetaPerfil360";
import DatePickerCustom from "@/components/DatePickerCustom";
import SelectCustom from "@/components/SelectCustom";
import { useEscapeModal } from "@/lib/useEscapeModal";
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, useMemo } from "react";
import { createPortal } from "react-dom";
import Ficheiros from "./Ficheiros";
import { useToast } from "@/components/ToastProvider";
import { obterRegraCompanhia } from "@/lib/companhias";
import SeletorRota from "./SeletorRota";
import PainelComunicacaoRapida from "@/components/PainelComunicacaoRapida";

type Campo = { nome: string; tipo: string; opcoes?: string[] };

import {
  EDITAVEIS,
  OPCOES_BAGAGEM,
  calcularDias,
  formatarDataPT,
  formatarDataHoraPT,
  detectarZonaSeguro,
  calcularSeguroViagem,
  isRotaDomesticaAngola,
  gerarResumoItinerarioPedido,
} from "@/lib/pedidosHelpers";
import { PedidoIcons as Icons } from "./PedidoIcons";

function inicial(p: any, c: Campo): any {
  if (!p) return c.tipo === "multi_select" || c.tipo === "relation" ? [] : c.tipo === "checkbox" ? false : "";
  const v = p[c.nome];
  switch (c.tipo) {
    case "date":
      return v?.inicio ?? (typeof v === "string" ? v.slice(0, 10) : "");
    case "number":
      return v == null ? "" : String(v);
    case "multi_select":
      return v ?? [];
    case "relation": {
      if (Array.isArray(v)) {
        return v.map((item: any) => (typeof item === "object" ? item.id : String(item)));
      }
      return v ? [typeof v === "object" ? v.id : String(v)] : [];
    }
    case "checkbox":
      return !!v;
    default:
      return v ?? "";
  }
}

export default function FichaPedido({
  pedido,
  onFechar,
  onGuardado,
  preenchimentoInicial,
}: {
  pedido: any;
  onFechar: () => void;
  onGuardado: (p: any) => void;
  perfil?: string;
  onArquivado?: (id: string) => void;
  preenchimentoInicial?: {
    clienteId?: string;
    nome?: string;
    contacto?: string;
    email?: string;
  } | null;
}) {
  let mostrarToast: (msg: string, tipo?: any) => void = () => {};
  try {
    const t = useToast();
    if (t?.mostrarToast) mostrarToast = t.mostrarToast;
  } catch {}

  const [campos, setCampos] = useState<Campo[]>([]);
  const [form, setForm] = useState<Record<string, any>>({});
  const [erro, setErro] = useState("");
  const [aGuardar, setAGuardar] = useState(false);
  const { confirmar } = useToast();
  const [sujo, setSujo] = useState(false);
  const [podeVerCustos, setPodeVerCustos] = useState(false);

  useEffect(() => {
    let ativo = true;
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((r) => r.json())
      .then((d) => {
        if (!ativo) return;
        const ehSup = (d?.perfil || d?.role) === "supervisor";
        const perms = d?.permissoes || d?.utilizador?.permissoes;
        setPodeVerCustos(ehSup || perms?.verValoresFinanceiros !== false);
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, []);

  async function tentarFechar() {
    if (aGuardar) return;
    if (sujo) {
      const descartar = await confirmar({
        titulo: "Descartar alterações?",
        mensagem: "Existem alterações não guardadas neste formulário. Queres fechar sem guardar?",
        textoConfirmar: "Descartar",
        variante: "warning",
      });
      if (!descartar) return;
    }
    onFechar();
  }

  useEscapeModal(tentarFechar, aGuardar);
  const [aAgendarCheckin, setAAgendarCheckin] = useState(false);
  const [aEnviarWhatsApp, setAEnviarWhatsApp] = useState(false);
  const [aEnviarEmail, setAEnviarEmail] = useState(false);
  const [abaAtiva, setAbaAtiva] = useState<"voo" | "financas" | "docs">("voo");
  const isFullscreen = Boolean(pedido);
  const [aConsultarVoo, setAConsultarVoo] = useState(false);
  const [modalLoteGdsAberto, setModalLoteGdsAberto] = useState(false);
  const [resultadoVooLive, setResultadoVooLive] = useState<any>(null);

  async function verificarEstadoVooLive(trecho: "ida" | "regresso") {
    const voo = trecho === "ida" ? form["Voo Ida"] : form["Voo Regresso"];
    const data = trecho === "ida" ? form["Data de Ida"] : form["Data de Regresso"];
    const hora = trecho === "ida" ? form["Hora Ida"] : form["Hora Regresso"];
    if (!voo || !data) {
      setResultadoVooLive({
        trecho,
        erro: `Preenche primeiro o Voo e a Data de ${trecho === "ida" ? "Ida" : "Regresso"}.`,
      });
      return;
    }
    setAConsultarVoo(true);
    setResultadoVooLive(null);
    try {
      const qs = new URLSearchParams({
        voo: String(voo),
        data: String(data).slice(0, 10),
        ...(hora ? { hora: String(hora) } : {}),
      });
      const res = await fetch(`/api/voos/status?${qs.toString()}`);
      const json = await res.json();
      setResultadoVooLive({ trecho, ...json });
    } catch (e: any) {
      setResultadoVooLive({ trecho, erro: e.message || "Falha ao consultar voo." });
    } finally {
      setAConsultarVoo(false);
    }
  }

  // Vínculo com a base de Clientes
  const [alvo360Ficha, setAlvo360Ficha] = useState<AlvoPerfil360 | null>(null);
  const [clienteSelecionado, setClienteSelecionado] = useState<{
    id: string;
    nome: string;
    email?: string;
    telefone?: string;
    empresa?: string;
    passaporteNumero?: string;
    passaporteValidade?: string;
    biNumero?: string;
    biValidade?: string;
    apelido?: string;
    nomesProprios?: string;
    nacionalidade?: string;
    dataNascimento?: string;
    genero?: string;
  } | null>(null);

  const [qCliente, setQCliente] = useState("");
  const [resultadosClientes, setResultadosClientes] = useState<any[]>([]);
  const [aPesquisarCliente, setAPesquisarCliente] = useState(false);

  // Estado do Modal de Criação Completa de Cliente
  const [modalNovoClienteAberto, setModalNovoClienteAberto] = useState(false);
  const [aCriarCliente, setACriarCliente] = useState(false);
  const [novoClienteForm, setNovoClienteForm] = useState({
    nome: "",
    tipo: "Particular",
    empresa: "",
    telefone: "",
    email: "",
    passaporteNumero: "",
    passaporteValidade: "",
  });

  // Bagagem e Seguro
  const [franquiaBagagem, setFranquiaBagagem] = useState(pedido?.Bagagem || "");
  const [notasPedido, setNotasPedido] = useState(pedido?.Notas || pedido?.NP || "");
  const [aCriarFollowUp, setACriarFollowUp] = useState(false);
  const [zonaSeguro, setZonaSeguro] = useState<"africaEuropa" | "restoMundo">("africaEuropa");
  const [incluirSeguroWhatsApp, setIncluirSeguroWhatsApp] = useState(true);

  // Opções limpas de Franquia de Bagagem
  const opcoesBagagemSelect = useMemo(() => {
    const base = Array.isArray(OPCOES_BAGAGEM) ? OPCOES_BAGAGEM : [];
    const lista = [
      { value: "", label: "Selecionar franquia..." },
      ...base.map((op: any) =>
        typeof op === "string"
          ? { value: op, label: op }
          : { value: String(op.value ?? op.valor ?? ""), label: String(op.label ?? op.rotulo ?? op.value ?? "") }
      ),
    ];
    if (franquiaBagagem && !lista.some((o) => o.value === franquiaBagagem)) {
      lista.push({ value: franquiaBagagem, label: franquiaBagagem });
    }
    return lista;
  }, [franquiaBagagem]);

  // 1. Carrega Schema
  useEffect(() => {
    fetch("/api/pedidos/schema")
      .then((r) => r.json())
      .then((d) => {
        const cs = EDITAVEIS.map((n) => (d.campos as Campo[]).find((c) => c.nome === n)).filter(Boolean) as Campo[];
        setCampos(cs);
        const inicialForm = Object.fromEntries(cs.map((c) => [c.nome, inicial(pedido, c)]));
        if (pedido) {
          if (pedido["Custo do Fornecedor"] != null) inicialForm["Custo do Fornecedor"] = String(pedido["Custo do Fornecedor"]);
          if (pedido["Canal de Emissão"] != null) inicialForm["Canal de Emissão"] = pedido["Canal de Emissão"];
          if (pedido["Cartão Utilizado"] != null) inicialForm["Cartão Utilizado"] = pedido["Cartão Utilizado"];
          if (pedido["WhatsApp_Enviado_Em"] != null) inicialForm["WhatsApp_Enviado_Em"] = pedido["WhatsApp_Enviado_Em"];
          if (pedido["WhatsApp_Destino"] != null) inicialForm["WhatsApp_Destino"] = pedido["WhatsApp_Destino"];
          if (pedido["Voo Ida"] != null) inicialForm["Voo Ida"] = pedido["Voo Ida"];
          if (pedido["Hora Ida"] != null) inicialForm["Hora Ida"] = pedido["Hora Ida"];
          if (pedido["Voo Regresso"] != null) inicialForm["Voo Regresso"] = pedido["Voo Regresso"];
          if (pedido["Hora Regresso"] != null) inicialForm["Hora Regresso"] = pedido["Hora Regresso"];
          if (pedido["Bagagem"] != null) setFranquiaBagagem(pedido["Bagagem"]);
          if (pedido["Notas"] != null || pedido["NP"] != null) setNotasPedido(pedido["Notas"] ?? pedido["NP"] ?? "");
        }
        setForm((prev) => ({ ...inicialForm, ...prev }));
      })
      .catch(() => setErro("Não foi possível carregar as propriedades do pedido."));
  }, [pedido]);

  // 2. Carrega Cliente atualmente vinculado (ou pré-selecionado via Visão 360º)
  useEffect(() => {
    if (!pedido && preenchimentoInicial) {
      setForm((prev) => ({
        ...prev,
        ...(preenchimentoInicial.nome && !prev["Titulo do Pedido"]
          ? { "Titulo do Pedido": preenchimentoInicial.nome }
          : {}),
        ...(preenchimentoInicial.nome && !prev["Requerente"]
          ? { Requerente: preenchimentoInicial.nome }
          : {}),
        ...(preenchimentoInicial.contacto && !prev["Telefone"]
          ? { Telefone: preenchimentoInicial.contacto }
          : {}),
        ...(preenchimentoInicial.email && !prev["Email"]
          ? { Email: preenchimentoInicial.email }
          : {}),
        ...(preenchimentoInicial.clienteId
          ? { Cliente: [preenchimentoInicial.clienteId] }
          : {}),
      }));
    }

    const cliRel = pedido?.Cliente;
    let idCliente = "";

    if (Array.isArray(cliRel) && cliRel.length > 0) {
      const primeiro = cliRel[0];
      idCliente = typeof primeiro === "object" ? primeiro.id : String(primeiro);
    } else if (typeof cliRel === "string" && cliRel) {
      idCliente = cliRel;
    } else if (!pedido && preenchimentoInicial?.clienteId) {
      idCliente = preenchimentoInicial.clienteId;
    }

    if (idCliente) {
      fetch(`/api/clientes/${idCliente}`)
        .then((r) => r.json())
        .then((d) => {
          if (d?.id) {
            const rawVal = d["Validade do Passaporte"] || d["Validade"] || "";
            const valStr = typeof rawVal === "object" && rawVal?.inicio ? String(rawVal.inicio) : String(rawVal);

            const rawNasc = d["Data de Nascimento"] as any;
            const nStr = typeof rawNasc === "object" && rawNasc?.inicio ? String(rawNasc.inicio) : String(rawNasc || "");
            setClienteSelecionado({
              id: d.id,
              nome: d["Nome do Cliente"] || "Cliente",
              email: d.Email || "",
              telefone: d.Telefone || "",
              empresa: d.Empresa || "",
              passaporteNumero: d["Nº do Passaporte"] || "",
              passaporteValidade: String(valStr || "").substring(0, 10),
              biNumero: d["Nº do BI"] || "",
              biValidade: String((d["Validade do BI"] && typeof d["Validade do BI"] === "object" ? d["Validade do BI"]?.inicio : d["Validade do BI"]) || "").substring(0, 10),
              apelido: d.Apelido || "",
              nomesProprios: d["Nomes Próprios"] || "",
              nacionalidade: d.Nacionalidade || "",
              dataNascimento: String(nStr || "").substring(0, 10),
              genero: d["Género"] || "",
            });
          }
        })
        .catch(() => {});
    }
  }, [pedido, preenchimentoInicial]);

  // 3. Procura dinâmica de clientes
  useEffect(() => {
    if (qCliente.trim().length < 2) {
      setResultadosClientes([]);
      return;
    }
    setAPesquisarCliente(true);
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/clientes?limit=6&q=${encodeURIComponent(qCliente.trim())}`);
        const d = await r.json();
        setResultadosClientes(d.items ?? []);
      } catch {
        setResultadosClientes([]);
      } finally {
        setAPesquisarCliente(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [qCliente]);

  // 4. Deteta Região de Seguro com base na rota
  useEffect(() => {
    setZonaSeguro(detectarZonaSeguro(form["Rota"] || pedido?.Rota));
  }, [form["Rota"], pedido?.Rota]);

  const set = (nome: string, v: any) => {
    setSujo(true);
    setForm((f) => ({ ...f, [nome]: v }));
  };

  const mapaCampos = useMemo(() => {
    const map = new Map<string, Campo>();
    campos.forEach((c) => map.set(c.nome, c));
    return map;
  }, [campos]);

  const ciaNome = form["Companhia Aérea"] || pedido?.["Companhia Aérea"] || "";
  const regraCia = useMemo(() => obterRegraCompanhia(ciaNome), [ciaNome]);

  const pax = useMemo(() => {
    const limparPnr = (val: any) =>
      String(val || "")
        .replace(/\s*\([A-Z0-9]{4,8}\)\s*/gi, " ")
        .replace(/\s+/g, " ")
        .trim();
    if (clienteSelecionado?.nome) return limparPnr(clienteSelecionado.nome) || clienteSelecionado.nome;
    const req = limparPnr(form["Requerente"] || pedido?.Requerente);
    if (req) return req;
    const tit = String(form["Titulo do Pedido"] || pedido?.["Titulo do Pedido"] || "").trim();
    if (tit && tit !== "Novo Pedido" && tit !== "Teste") {
      const limpo = limparPnr(tit);
      if (limpo) return limpo;
    }
    return "Novo Pedido";
  }, [clienteSelecionado, form, pedido]);

  const emailDestinoMake = clienteSelecionado?.email || form["Email"] || pedido?.Email || "";
  const telefonePassageiro = clienteSelecionado?.telefone || form["Telefone"] || pedido?.Telefone || "";

  const dataIdaRaw = String(form["Data de Ida"] || pedido?.["Data de Ida"]?.inicio || pedido?.["Data de Ida"] || "").slice(0, 10);
  const dataVoltaRaw = String(form["Data de Regresso"] || pedido?.["Data de Regresso"]?.inicio || pedido?.["Data de Regresso"] || "").slice(0, 10);
  const hojeIso = useMemo(() => {
    const agora = new Date();
    const y = agora.getFullYear();
    const m = String(agora.getMonth() + 1).padStart(2, "0");
    const d = String(agora.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }, []);
  const isVooHoje = Boolean(dataIdaRaw && dataIdaRaw === hojeIso);

  const diasViagem = useMemo(() => calcularDias(dataIdaRaw, dataVoltaRaw), [dataIdaRaw, dataVoltaRaw]);
  const dadosSeguro = useMemo(() => calcularSeguroViagem(diasViagem, zonaSeguro), [diasViagem, zonaSeguro]);

  // SEPARAÇÃO RIGOROSA: Referência do CRM (LG-xxxx) vs. Localizador do Voo (PNR)
  const refInterna = pedido?.Referência || pedido?.Ref || (pedido?.id ? String(pedido.id).slice(0, 8).toUpperCase() : "NOVO");
  const pnrVoo = String(form["PNR/Ref"] || pedido?.["PNR/Ref"] || form["PNR"] || pedido?.PNR || "").trim();

  // Extração imediata da URL do PDF anexado
  const [ficheirosBilhetes, setFicheirosBilhetes] = useState<any[]>(() => pedido?.Bilhetes || pedido?.Bilhete || []);

  useEffect(() => {
    setFicheirosBilhetes(pedido?.Bilhetes || pedido?.Bilhete || []);
  }, [pedido?.id]);

  const urlBilhetePdf = useMemo(() => {
    if (!Array.isArray(ficheirosBilhetes) || ficheirosBilhetes.length === 0) return null;
    const f = ficheirosBilhetes[ficheirosBilhetes.length - 1] || ficheirosBilhetes[0];
    return f?.url || f?.file?.url || f?.external?.url || (typeof f === "string" ? f : null);
  }, [ficheirosBilhetes]);

  const stPgto = form["Status de Pagamento"] || pedido?.["Status de Pagamento"] || "Não Pago";
  const rota = form["Rota"] || pedido?.Rota || "—";
  const bilhete = form["Número do Bilhete"] || pedido?.["Número do Bilhete"] || "Pendente de emissão";
  const checkinFeito = !!form["Check-in Feito ?"];
  const dataIdaFormatada = formatarDataPT(dataIdaRaw);
  const dataVoltaFormatada = formatarDataPT(dataVoltaRaw);
  const isPagoReal = String(stPgto).toLowerCase().includes("pago") && !String(stPgto).toLowerCase().includes("não");
  const isParcial = String(stPgto).toLowerCase().includes("parcial");

  const whatsAppEnviadoEm = form["WhatsApp_Enviado_Em"] || pedido?.WhatsApp_Enviado_Em;
  const whatsAppDestino = form["WhatsApp_Destino"] || pedido?.WhatsApp_Destino;

  // CÁLCULOS DE MARGEM LÍQUIDA REAL
  const isVooDomestico = useMemo(() => isRotaDomesticaAngola(form["Rota"] || pedido?.Rota), [form["Rota"], pedido?.Rota]);

  const isClienteEmpresa = useMemo(() => {
    return !!(
      clienteSelecionado?.empresa ||
      (clienteSelecionado as any)?.tipo === "Empresa" ||
      (clienteSelecionado as any)?.["Tipo de Cliente"] === "Empresa"
    );
  }, [clienteSelecionado]);

  const custoFornecedorNum = Number(form["Custo do Fornecedor"] || pedido?.["Custo do Fornecedor"] || 0);
  const precoVendaNum = Number(form["Preço de Venda (AOA)"] || pedido?.["Preço de Venda (AOA)"] || 0);
  const lucroReal = precoVendaNum - custoFornecedorNum;
  const taxaDU = lucroReal > 0 ? lucroReal : 0;
  const margemPercentual = precoVendaNum > 0 ? (lucroReal / precoVendaNum) * 100 : 0;

  function aplicarTaxaDU(valorDU: number) {
    if (custoFornecedorNum > 0) {
      const novoPreco = custoFornecedorNum + valorDU;
      set("Preço de Venda (AOA)", novoPreco);
      set("Valor Pago (AOA)", novoPreco);
      mostrarToast(`Taxa de Serviço de +${valorDU.toLocaleString("pt-PT")} AOA aplicada!`, "info");
    } else {
      mostrarToast("Indique primeiro o Custo do Fornecedor / Sistema.", "aviso");
    }
  }

  // Controlo Consular
  const statusConsular = useMemo(() => {
    if (!clienteSelecionado?.passaporteValidade) {
      return {
        status: "sem_passaporte",
        curto: "Sem Passaporte",
        titulo: "Sem Passaporte Registado",
        mensagem: "Registe o passaporte e respetiva validade na ficha do cliente.",
        cor: "#f59e0b",
        bg: "rgba(245, 158, 11, 0.12)",
        borda: "rgba(245, 158, 11, 0.3)",
      };
    }

    const dataRef = dataVoltaRaw || dataIdaRaw;
    if (!dataRef) {
      return {
        status: "sem_data",
        curto: `Passaporte ${clienteSelecionado.passaporteNumero || "OK"}`,
        titulo: "Defina as Datas da Viagem",
        mensagem: "Preencha a data do voo para verificar a conformidade consular.",
        cor: "var(--mut)",
        bg: "var(--input-bg)",
        borda: "var(--bd)",
      };
    }

    const regressoDt = new Date(String(dataRef).substring(0, 10));
    const validadeDt = new Date(clienteSelecionado.passaporteValidade);

    if (isNaN(regressoDt.getTime()) || isNaN(validadeDt.getTime())) return null;

    const diffMs = validadeDt.getTime() - regressoDt.getTime();
    const diasAposViagem = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (diasAposViagem < 0) {
      return {
        status: "expirado",
        curto: "Passaporte Expirado!",
        titulo: "Passaporte Expirado na Viagem!",
        mensagem: `O passaporte (${clienteSelecionado.passaporteNumero || "S/N"}) expira em ${clienteSelecionado.passaporteValidade.split("-").reverse().join("/")}, ANTES do regresso. Embarque proibido.`,
        cor: "var(--status-pendente-txt)",
        bg: "var(--status-pendente-bg)",
        borda: "rgba(239, 68, 68, 0.35)",
        dias: diasAposViagem,
      };
    }

    if (diasAposViagem < 180) {
      return {
        status: "em_risco",
        curto: `< 6 meses (${diasAposViagem}d)`,
        titulo: `Alerta Consular: Menos de 6 meses (${diasAposViagem} dias)`,
        mensagem: `O passaporte expira em ${clienteSelecionado.passaporteValidade.split("-").reverse().join("/")} (menos de 180 dias após a viagem). Risco de recusa na imigração.`,
        cor: "var(--status-parcial-txt)",
        bg: "var(--status-parcial-bg)",
        borda: "rgba(245, 158, 11, 0.35)",
        dias: diasAposViagem,
      };
    }

    return {
      status: "valido",
      curto: `Passaporte OK (${diasAposViagem}d)`,
      titulo: `Passaporte Conforme (${diasAposViagem} dias após o regresso)`,
      mensagem: `Válido até ${clienteSelecionado.passaporteValidade.split("-").reverse().join("/")}. Cumpre o requisito consular de 6 meses.`,
      cor: "var(--status-pago-txt)",
      bg: "var(--status-pago-bg)",
      borda: "rgba(16, 185, 129, 0.35)",
      dias: diasAposViagem,
    };
  }, [clienteSelecionado, dataIdaRaw, dataVoltaRaw]);

  function vincularCliente(c: any) {
    const rawVal = c["Validade do Passaporte"] || c["Validade"] || "";
    const valStr = typeof rawVal === "object" && rawVal?.inicio ? String(rawVal.inicio) : String(rawVal);

    const rawNasc = c["Data de Nascimento"] as any;
      const nStr = typeof rawNasc === "object" && rawNasc?.inicio ? String(rawNasc.inicio) : String(rawNasc || "");
      setClienteSelecionado({
        id: c.id,
        nome: c["Nome do Cliente"] || c.nome || "Cliente",
        email: c.Email || c.email || "",
        telefone: c.Telefone || c.telefone || "",
        empresa: c.Empresa || c.empresa || "",
        passaporteNumero: c["Nº do Passaporte"] || "",
        passaporteValidade: String(valStr || "").substring(0, 10),
        biNumero: c["Nº do BI"] || "",
        biValidade: String((c["Validade do BI"] && typeof c["Validade do BI"] === "object" ? c["Validade do BI"]?.inicio : c["Validade do BI"]) || "").substring(0, 10),
        apelido: c.Apelido || "",
        nomesProprios: c["Nomes Próprios"] || "",
        nacionalidade: c.Nacionalidade || "",
        dataNascimento: String(nStr || "").substring(0, 10),
        genero: c["Género"] || "",
      });

    set("Cliente", [c.id]);
    if (!form["Requerente"]) set("Requerente", c["Nome do Cliente"] || c.nome);
    setQCliente("");
    setResultadosClientes([]);
    mostrarToast(`Cliente ${c["Nome do Cliente"] || c.nome} associado à reserva!`, "sucesso");
  }

  function desvincularCliente() {
    setClienteSelecionado(null);
    set("Cliente", []);
  }

  function abrirModalCriarCliente(nomeInicial?: string) {
    const nomePre = (nomeInicial || qCliente || pax || "")
      .replace(/\s*\([A-Z0-9]+\)$/i, "")
      .trim();

    setNovoClienteForm({
      nome: nomePre !== "Passageiro sem nome" && nomePre !== "Novo Pedido" ? nomePre : "",
      tipo: "Particular",
      empresa: "",
      telefone: form["Telefone"] || pedido?.Telefone || "",
      email: form["Email"] || pedido?.Email || "",
      passaporteNumero: "",
      passaporteValidade: "",
    });
    setModalNovoClienteAberto(true);
  }

  async function submeterCriacaoClienteCompleto() {
    if (!novoClienteForm.nome.trim()) {
      mostrarToast("O nome do cliente é obrigatório.", "aviso");
      return;
    }

    setACriarCliente(true);
    try {
      const payload: Record<string, any> = {
        "Nome do Cliente": novoClienteForm.nome.trim(),
        "Tipo de Cliente": novoClienteForm.tipo,
      };

      if (novoClienteForm.telefone.trim()) payload["Telefone"] = novoClienteForm.telefone.trim();
      if (novoClienteForm.email.trim()) payload["Email"] = novoClienteForm.email.trim();
      if (novoClienteForm.empresa.trim()) payload["Empresa"] = novoClienteForm.empresa.trim();
      if (novoClienteForm.passaporteNumero.trim()) payload["Nº do Passaporte"] = novoClienteForm.passaporteNumero.trim();
      if (novoClienteForm.passaporteValidade) payload["Validade do Passaporte"] = novoClienteForm.passaporteValidade;

      const res = await fetch("/api/clientes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const d = await res.json();
      if (!res.ok || !d?.id) {
        throw new Error(d?.erro || "Falha ao registar ficha de cliente.");
      }

      vincularCliente({
        id: d.id,
        "Nome do Cliente": novoClienteForm.nome.trim(),
        nome: novoClienteForm.nome.trim(),
        Email: novoClienteForm.email.trim(),
        Telefone: novoClienteForm.telefone.trim(),
        Empresa: novoClienteForm.empresa.trim(),
        "Nº do Passaporte": novoClienteForm.passaporteNumero.trim(),
        "Validade do Passaporte": novoClienteForm.passaporteValidade,
        ...d,
      });

      setModalNovoClienteAberto(false);
      mostrarToast(`Cliente "${novoClienteForm.nome.trim()}" registado e vinculado!`, "sucesso");
    } catch (err: any) {
      mostrarToast(err.message || "Erro ao criar cliente.", "erro");
    } finally {
      setACriarCliente(false);
    }
  }

  async function dispararEmail(emailAlternativo?: string) {
    const emailDestino = (emailAlternativo || "").trim() || clienteSelecionado?.email || form["Email"] || pedido?.Email || "";
    const numBilhete = form["Número do Bilhete"] || pedido?.["Número do Bilhete"] || "";

    if (!emailDestino) {
      mostrarToast("Associe um cliente com e-mail registado antes de enviar.", "aviso");
      return;
    }

    if (!urlBilhetePdf) {
      mostrarToast("Anexe primeiro o PDF do bilhete na ficha para enviar por e-mail.", "aviso");
      return;
    }

    setAEnviarEmail(true);
    mostrarToast("A processar bilhete e a enviar e-mail via Make...", "info");

    try {
      const res = await fetch("/api/automacoes/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pedido: {
            id: pedido?.id,
            ...form,
            Rota: form["Rota"] || pedido?.Rota || "—",
            "Companhia Aérea": form["Companhia Aérea"] || pedido?.["Companhia Aérea"] || "",
            "PNR/Ref": pnrVoo || refInterna,
            Referência: refInterna,
            "Número do Bilhete": numBilhete,
            Bagagem: franquiaBagagem,
            Telefone: clienteSelecionado?.telefone || form["Telefone"] || pedido?.Telefone || "",
            Email: emailDestino,
            pdfUrl: urlBilhetePdf,
          },
        }),
      });

      const data = await res.json();
      if (res.ok && data.ok) {
        set("Email_Enviado_Em", new Date().toISOString());
        set("Email_Destino", data.resultado?.email || emailDestino);
        mostrarToast(`Itinerário e e-Ticket enviados para ${data.resultado?.email || emailDestino}!`, "sucesso");
      } else {
        throw new Error(data.erro || "Falha ao acionar o envio de e-mail.");
      }
    } catch (err: any) {
      mostrarToast(err.message || "Erro ao enviar e-mail pelo Make.", "erro");
    } finally {
      setAEnviarEmail(false);
    }
  }

  async function criarFollowUpRapido() {
    if (!pedido?.id || aCriarFollowUp) return;
    const pnrLabel = String(form["PNR/Ref"] || pedido["PNR/Ref"] || pedido["Referência"] || "").trim();
    const paxLabel = String(clienteSelecionado?.nome || form["Requerente"] || pedido["Requerente"] || pedido["Titulo do Pedido"] || "").trim();
    const resumoNota = notasPedido.trim().split("\n")[0]?.slice(0, 80) || "";
    const tituloTarefa = [resumoNota || "Follow-up pedido", pnrLabel ? `(${pnrLabel})` : "", paxLabel ? `— ${paxLabel}` : ""]
      .filter(Boolean)
      .join(" ");

    setACriarFollowUp(true);
    try {
      const amanhaOuHoje = new Date(Date.now() + 3600 * 1000).toISOString().slice(0, 10);
      const r = await fetch("/api/tarefas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          Tarefa: tituloTarefa,
          Descrição: notasPedido.trim() || null,
          Prioridade: "Alta",
          Status: "Por Fazer",
          Prazo: amanhaOuHoje,
          Pedido: [pedido.id],
        }),
      });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d?.erro || "Falha ao criar tarefa.");
      }
      mostrarToast("Tarefa de follow-up criada e vinculada a este PNR!", "sucesso");
    } catch (err: any) {
      mostrarToast(err?.message || "Erro ao criar follow-up.", "erro");
    } finally {
      setACriarFollowUp(false);
    }
  }

  async function guardar() {
    setErro("");
    const alteracoes: Record<string, any> = {};

    for (const c of campos) {
      const novo = form[c.nome];
      if (pedido && JSON.stringify(novo) === JSON.stringify(inicial(pedido, c))) continue;

      if (c.tipo === "number") {
        if (novo !== "" && isNaN(Number(novo))) return setErro(`"${c.nome}" deve ser um número válido.`);
        alteracoes[c.nome] = novo === "" ? null : Number(novo);
      } else if (c.tipo === "date" || c.tipo === "select") {
        alteracoes[c.nome] = novo || null;
      } else if (c.tipo === "relation") {
        alteracoes[c.nome] = Array.isArray(novo) ? novo : novo ? [novo] : [];
      } else if (c.tipo === "title") {
        if (!String(novo).trim()) return setErro("O título do pedido é obrigatório.");
        alteracoes[c.nome] = novo;
      } else {
        alteracoes[c.nome] = novo;
      }
    }

    // Campos operacionais adicionais fora do schema base se alterados
    const extras = ["Custo do Fornecedor", "Canal de Emissão", "Cartão Utilizado", "Voo Ida", "Hora Ida", "Voo Regresso", "Hora Regresso"];
    for (const k of extras) {
      if (form[k] !== undefined && form[k] !== (pedido?.[k] ?? "")) {
        if (k === "Custo do Fornecedor") {
          alteracoes[k] = form[k] === "" ? null : Number(form[k]);
        } else {
          alteracoes[k] = form[k] || null;
        }
      }
    }

    if (franquiaBagagem !== (pedido?.Bagagem || "")) {
      alteracoes["Bagagem"] = franquiaBagagem || null;
    }
    if (notasPedido !== (pedido?.Notas || pedido?.NP || "")) {
      alteracoes["Notas"] = notasPedido.trim() || null;
    }

    if (pedido && !Object.keys(alteracoes).length) return onFechar();

    setAGuardar(true);
    try {
      const url = pedido ? `/api/pedidos/${pedido.id}` : "/api/pedidos";
      const method = pedido ? "PATCH" : "POST";

      const r = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(alteracoes),
      });
      const d = await r.json();
      if (!r.ok) return setErro([d.erro, ...(d.detalhes ?? [])].filter(Boolean).join(" — "));
      setSujo(false);
      onGuardado(d);

      if (form["Enviar Bilhete"]) {
        const telDestino = clienteSelecionado?.telefone || form["Telefone"] || pedido?.Telefone;
        if (telDestino) {
          mostrarToast("A disparar confirmação e bilhete via WhatsApp...", "info");
          fetch("/api/automacoes/whatsapp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              tipo: "EMISSAO_BILHETE",
              pedido: {
                id: pedido?.id || d?.id,
                ...form,
                Rota: form["Rota"] || pedido?.Rota || "—",
                "Companhia Aérea": form["Companhia Aérea"] || pedido?.["Companhia Aérea"] || "",
                "PNR/Ref": pnrVoo || refInterna,
                Referência: refInterna,
                "Número do Bilhete": bilhete,
                Bagagem: franquiaBagagem,
                Telefone: telDestino,
                Email: clienteSelecionado?.email || form["Email"] || pedido?.Email,
                pdfUrl: urlBilhetePdf,
              },
            }),
          })
            .then((res) => res.json())
            .then((resJson) => {
              if (resJson.ok) {
                set("WhatsApp_Enviado_Em", new Date().toISOString());
                set("WhatsApp_Destino", telDestino);
                mostrarToast("WhatsApp de emissão entregue ao passageiro!", "sucesso");
              }
            })
            .catch(() => {});
        }

        const emailDestino = clienteSelecionado?.email || form["Email"] || pedido?.Email;
        if (emailDestino && urlBilhetePdf) {
          fetch("/api/automacoes/email", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              pedido: {
                id: pedido?.id || d?.id,
                ...form,
                Rota: form["Rota"] || pedido?.Rota || "—",
                "Companhia Aérea": form["Companhia Aérea"] || pedido?.["Companhia Aérea"] || "",
                "PNR/Ref": pnrVoo || refInterna,
                Referência: refInterna,
                "Número do Bilhete": bilhete,
                Bagagem: franquiaBagagem,
                Telefone: telDestino || "",
                Email: emailDestino,
                pdfUrl: urlBilhetePdf,
              },
            }),
          })
            .then((res) => res.json())
            .then((resJson) => {
              if (resJson.ok) {
                mostrarToast(`E-mail de confirmação disparado para ${emailDestino}!`, "sucesso");
              }
            })
            .catch(() => {});
        }
      }

      onFechar();
      mostrarToast("Pedido atualizado com sucesso!", "sucesso");
    } catch {
      setErro("Falha na comunicação com o servidor.");
    } finally {
      setAGuardar(false);
    }
  }

  function renderToggle(nome: string, rotulo?: string, subtitulo?: string) {
    const v = !!form[nome];
    return (
      <div
        onClick={() => set(nome, !v)}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          cursor: "pointer",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--txt-heading)" }}>
            {rotulo || nome}
          </span>
          {subtitulo && (
            <span style={{ fontSize: "11.5px", color: "var(--mut)", marginTop: "2px" }}>
              {subtitulo}
            </span>
          )}
        </div>

        <div
          style={{
            width: "20px",
            height: "20px",
            borderRadius: "50%",
            background: v ? "var(--status-pago-dot)" : "var(--input-bg)",
            border: v ? "1.5px solid var(--status-pago-dot)" : "1.5px solid var(--bd-hover)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#ffffff",
            flexShrink: 0,
            transition: "all 0.15s ease",
          }}
        >
          {v && <Icons.Check />}
        </div>
      </div>
    );
  }

  function renderCampo(nome: string, span: number = 1, rotuloCurto?: string, destacarBorda?: boolean) {
    const c = mapaCampos.get(nome);
    if (!c) return null;
    const v = form[c.nome];
    if (v === undefined) return null;

    const labelTexto = rotuloCurto || c.nome;

    if (c.tipo === "select" || c.tipo === "status") {
      return (
        <div style={{ gridColumn: `span ${span}`, display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
          <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--mut)" }}>
            {labelTexto}
          </label>
          <SelectCustom
            searchable={(c.opcoes ?? []).length > 8}
            value={v}
            onChange={(val) => set(c.nome, val)}
            placeholder="Selecionar..."
            options={[{ value: "", label: "—" }, ...(c.opcoes ?? []).map((o) => ({ value: o, label: o }))]}
            style={{ height: "38px" }}
          />
        </div>
      );
    }

    if (c.tipo === "date") {
      return (
        <div style={{ gridColumn: `span ${span}`, display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
          <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--mut)" }}>
            {labelTexto}
          </label>
          <DatePickerCustom
            value={v}
            onChange={(val) => set(c.nome, val)}
            style={{
              height: "38px",
              ...(destacarBorda ? { borderColor: "rgba(239, 68, 68, 0.55)" } : {}),
            }}
          />
        </div>
      );
    }

    const isPnr = c.nome === "PNR/Ref";
    const isBilhete = c.nome === "Número do Bilhete";
    const isCompanhia = c.nome === "Companhia Aérea";
    const placeholderCampo = isPnr
      ? "Ex: DDTWMY"
      : isBilhete
      ? "Ex: 715889992497"
      : isCompanhia
      ? "Ex: Ethiopian Airlines, TAAG, TAP..."
      : `Indicar ${labelTexto.toLowerCase()}...`;

    return (
      <div style={{ gridColumn: `span ${span}`, display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
        <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--mut)" }}>
          {labelTexto}
        </label>
        <input
          type={c.tipo === "number" ? "number" : "text"}
          inputMode={isBilhete ? "tel" : undefined}
          value={v}
          onChange={(e) => set(c.nome, isPnr ? e.target.value.toUpperCase() : e.target.value)}
          placeholder={placeholderCampo}
          style={{
            width: "100%",
            height: "38px",
            background: "var(--bg)",
            border: "1px solid var(--bd)",
            borderRadius: "8px",
            padding: "0 12px",
            color: "var(--txt-heading)",
            fontSize: "13px",
            fontWeight: isPnr || isBilhete ? 700 : 500,
            fontFamily: isPnr || isBilhete ? "monospace" : "inherit",
            textTransform: isPnr ? "uppercase" : "none",
            letterSpacing: isPnr ? "0.8px" : isBilhete ? "0.4px" : "normal",
            outline: "none",
          }}
        />
      </div>
    );
  }

  // Sub-bloco reutilizável: Cartão de Passageiro & Controlo Consular
  function renderCardPassageiro() {
    return (
      <div
        style={{
          background: "var(--card)",
          flexShrink: 0,
          border: "1px solid var(--bd)",
          borderRadius: "12px",
          padding: "16px 18px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ color: "var(--primary)", display: "flex" }}><Icons.User /></span>
            <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--txt-heading)" }}>
              Passageiro & Controlo Consular
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {(clienteSelecionado || (pax && pax !== "Passageiro sem nome" && pax !== "Novo Pedido")) && (
              <button
                type="button"
                onClick={() =>
                  setAlvo360Ficha({
                    clienteId: clienteSelecionado?.id || undefined,
                    nome: clienteSelecionado?.nome || pax,
                    passaporte: clienteSelecionado?.passaporteNumero || clienteSelecionado?.biNumero || undefined,
                    contacto: clienteSelecionado?.telefone || form["Telefone"] || pedido?.Telefone || undefined,
                    email: clienteSelecionado?.email || form["Email"] || pedido?.Email || undefined,
                  })
                }
                title="Abrir Visão 360º do passageiro"
                style={{
                  height: "24px",
                  padding: "0 8px",
                  borderRadius: "999px",
                  border: "1px solid rgba(59, 130, 246, 0.35)",
                  background: "rgba(59, 130, 246, 0.12)",
                  color: "var(--primary)",
                  fontSize: "11px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                360º
              </button>
            )}
            {clienteSelecionado && (
            <button
              type="button"
              onClick={desvincularCliente}
              style={{
                background: "none",
                border: "none",
                color: "var(--status-pendente-txt)",
                fontSize: "11.5px",
                fontWeight: 700,
                cursor: "pointer",
                padding: 0,
              }}
            >
              Alterar Cliente
            </button>
          )}
          </div>
          <GavetaPerfil360 alvo={alvo360Ficha} onFechar={() => setAlvo360Ficha(null)} />
        </div>

        {clienteSelecionado ? (
          <div
            style={{
              background: "var(--bg)",
              border: "1px solid var(--bd)",
              borderRadius: "10px",
              padding: "12px 14px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
              <span style={{ fontSize: "14px", fontWeight: 800, color: "var(--txt-heading)" }}>
                {clienteSelecionado.nome}
              </span>
              {clienteSelecionado.empresa && (
                <span
                  style={{
                        fontFamily: "var(--font-sans, sans-serif)",
                        fontSize: "11px",
                        fontWeight: 600,
                        color: "var(--primary)",
                        background: "var(--primary-tint-bg)",
                        border: "1px solid var(--primary-tint-bd)",
                        padding: "2px 8px",
                        borderRadius: "6px",
                        whiteSpace: "nowrap",
                      }}
                >
                  {clienteSelecionado.empresa}
                </span>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              {!isVooDomestico && statusConsular && (
                <span
                  title={statusConsular.mensagem}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    padding: "3px 8px",
                    borderRadius: "6px",
                    fontSize: "11px",
                    fontWeight: 700,
                    background: statusConsular.bg,
                    color: statusConsular.cor,
                    border: `1px solid ${statusConsular.borda}`,
                  }}
                >
                  {statusConsular.status !== "valido" && <Icons.AlertTriangle />}
                  <span>{statusConsular.curto}</span>
                </span>
              )}

              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  fontSize: "11.5px",
                  fontWeight: emailDestinoMake ? 500 : 700,
                  color: emailDestinoMake ? "var(--mut)" : "var(--status-pendente-txt)",
                }}
              >
                <Icons.Mail />
                <span>{emailDestinoMake || "Sem e-mail"}</span>
              </span>

              {clienteSelecionado.telefone && (
                <span style={{ fontSize: "11.5px", color: "var(--mut)", fontFamily: "var(--font-mono, monospace)" }}>
                  • {clienteSelecionado.telefone}
                </span>
              )}
            </div>

            {!isVooDomestico && statusConsular && (statusConsular.status === "em_risco" || statusConsular.status === "expirado") && (
              <div
                style={{
                  padding: "8px 10px",
                  borderRadius: "6px",
                  background: statusConsular.bg,
                  color: statusConsular.cor,
                  fontSize: "11px",
                  fontWeight: 700,
                  lineHeight: 1.4,
                }}
              >
                ⚠️ {statusConsular.mensagem}
              </div>
            )}

            <BlocoSabrePassageiro
              compacto
              numeroBi={clienteSelecionado.biNumero}
              validadeBi={clienteSelecionado.biValidade}
              incluirFoidInicial={/taag|\bdt\b/i.test(ciaNome)}
              dados={{
                nomeCompleto: clienteSelecionado.nome,
                apelido: clienteSelecionado.apelido,
                nomesProprios: clienteSelecionado.nomesProprios,
                nacionalidade: clienteSelecionado.nacionalidade,
                numeroDocumento: clienteSelecionado.passaporteNumero,
                tipoDocumento: clienteSelecionado.passaporteNumero?.toUpperCase().startsWith("BI") ? "BI" : "Passaporte",
                validadeDocumento: clienteSelecionado.passaporteValidade,
                dataNascimento: clienteSelecionado.dataNascimento,
                genero: clienteSelecionado.genero,
                telefone: clienteSelecionado.telefone,
                email: clienteSelecionado.email,
              }}
            />

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "6px" }}>
              <button
                type="button"
                className="sec"
                onClick={() => setModalLoteGdsAberto(true)}
                style={{
                  height: "28px",
                  padding: "0 10px",
                  fontSize: "11.5px",
                  fontWeight: 700,
                  color: "var(--primary)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                ✈ Terminal GDS (Disponibilidade + Comandos)
              </button>
            </div>

            {modalLoteGdsAberto && (() => {
              const rotaRaw = String(form["Rota"] || "").toUpperCase();
              const codigos = rotaRaw.match(/\b[A-Z]{3}\b/g) || [];
              const uCia = String(ciaNome || "").toUpperCase();
              const ciaCod =
                uCia.includes("TAAG") || uCia === "DT" ? "DT" :
                uCia.includes("AIR FRANCE") || uCia === "AF" ? "AF" :
                uCia.includes("ETHIOPIAN") || uCia === "ET" ? "ET" :
                uCia.includes("TAP") || uCia === "TP" ? "TP" :
                uCia.includes("MAROC") || uCia === "AT" ? "AT" :
                uCia.includes("EMIRATES") || uCia === "EK" ? "EK" :
                uCia.includes("LUFTHANSA") || uCia === "LH" ? "LH" :
                uCia.includes("QATAR") || uCia === "QR" ? "QR" :
                uCia.includes("TURKISH") || uCia === "TK" ? "TK" :
                uCia.includes("SOUTH AFRICAN") || uCia === "SA" ? "SA" :
                uCia.includes("KENYA") || uCia === "KQ" ? "KQ" :
                uCia.includes("BRUSSELS") || uCia === "SN" ? "SN" :
                uCia.includes("FLY ANGOLA") || uCia === "EQ" ? "EQ" :
                uCia.includes("AIRLINK") || uCia === "4Z" ? "4Z" :
                uCia.includes("ASKY") || uCia === "KP" ? "KP" : "DT";

              const temBi = Boolean(clienteSelecionado.biNumero);
              const temPass = Boolean(clienteSelecionado.passaporteNumero);
              const docSugerido: "Passaporte" | "BI" =
                (isRotaDomesticaAngola(rotaRaw) && temBi) || (!temPass && temBi) ? "BI" : "Passaporte";

              return (
                <ModalLoteGds
                  aberto={modalLoteGdsAberto}
                  onFechar={() => setModalLoteGdsAberto(false)}
                  ciaInicial={ciaCod}
                  docInicial={docSugerido}
                  disponibilidadeInicial={{
                    origem: codigos[0] || "",
                    destino: codigos[1] || "",
                    dataIda: String(form["Data de Ida"] || "").slice(0, 10),
                    dataRegresso: String(form["Data de Regresso"] || form["Regresso"] || "").slice(0, 10),
                  }}
                  passageiros={[
                    {
                      id: String(clienteSelecionado.id || "pax-1"),
                      nomeCompleto: clienteSelecionado.nome || "",
                      apelido: clienteSelecionado.apelido,
                      nomesProprios: clienteSelecionado.nomesProprios,
                      nacionalidade: clienteSelecionado.nacionalidade,
                      numeroPassaporte: clienteSelecionado.passaporteNumero,
                      validadePassaporte: clienteSelecionado.passaporteValidade,
                      numeroBi: clienteSelecionado.biNumero,
                      validadeBi: clienteSelecionado.biValidade,
                      dataNascimento: clienteSelecionado.dataNascimento,
                      genero: clienteSelecionado.genero,
                      telefone: clienteSelecionado.telefone,
                      email: clienteSelecionado.email,
                    },
                  ]}
                />
              );
            })()}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <div style={{ position: "relative" }}>
              <input
                className="text-input"
                value={qCliente}
                onChange={(e) => setQCliente(e.target.value)}
                placeholder="Pesquisar por nome ou empresa..."
                style={{
                  width: "100%",
                  height: "38px",
                  padding: "0 12px",
                  fontFamily: "var(--font-sans, sans-serif)",
                  fontSize: "12.5px",
                  fontWeight: 400,
                  color: "var(--txt-heading)",
                  background: "var(--input-bg)",
                  border: "1px solid var(--bd)",
                  borderRadius: "8px",
                }}
              />

              {aPesquisarCliente && (
                <div style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", fontSize: "11px", color: "var(--mut)" }}>
                  A procurar...
                </div>
              )}

              {qCliente.trim().length >= 2 && !aPesquisarCliente && (
                <div
                  style={{
                    position: "absolute",
                    top: "100%",
                    left: 0,
                    right: 0,
                    marginTop: "4px",
                    background: "var(--card)",
                    border: "1px solid var(--bd)",
                    borderRadius: "10px",
                    boxShadow: "var(--shadow-hover)",
                    zIndex: 60,
                    maxHeight: "230px",
                    overflowY: "auto",
                  }}
                >
                  {resultadosClientes.length > 0 ? (
                    <>
                      {resultadosClientes.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => vincularCliente(c)}
                          style={{
                            width: "100%",
                            padding: "10px 14px",
                            textAlign: "left",
                            border: "none",
                            borderBottom: "1px solid var(--bd)",
                            background: "transparent",
                            cursor: "pointer",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <div>
                            <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--txt-heading)" }}>
                              {c["Nome do Cliente"]}
                            </div>
                            <div className="crm-meta">
                              {[c.Telefone, c.Email, c.Empresa].filter(Boolean).join(" · ") || "Sem contacto"}
                            </div>
                          </div>
                          <span style={{ fontSize: "11px", color: "var(--primary)", fontWeight: 700 }}>Associar</span>
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => abrirModalCriarCliente(qCliente)}
                        style={{
                          width: "100%",
                          padding: "10px 14px",
                          textAlign: "left",
                          border: "none",
                          background: "var(--bg-subtle)",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          color: "var(--primary)",
                          fontSize: "12px",
                          fontWeight: 700,
                        }}
                      >
                        <Icons.UserPlus />
                        <span>+ Registar nova ficha para "{qCliente.trim()}"</span>
                      </button>
                    </>
                  ) : (
                    <div
                      style={{
                        padding: "12px 14px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "10px",
                        background: "var(--bg-subtle)",
                      }}
                    >
                      <span style={{ fontSize: "12px", color: "var(--mut)" }}>
                        Sem resultados para <strong>"{qCliente}"</strong>
                      </span>
                      <button
                        type="button"
                        className="pri"
                        onClick={() => abrirModalCriarCliente(qCliente)}
                        style={{ height: "28px", padding: "0 10px", fontSize: "11px", fontWeight: 700 }}
                      >
                        Criar Ficha
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {!qCliente && pax && pax !== "Passageiro sem nome" && pax !== "Novo Pedido" && pax !== "Teste" && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                  flexWrap: "wrap",
                  padding: "8px 12px",
                  background: "var(--bg)",
                  border: "1px dashed var(--bd)",
                  borderRadius: "8px",
                  fontSize: "11.5px",
                }}
              >
                <span style={{ color: "var(--mut)" }}>
                  Sem ficha associada para <strong style={{ color: "var(--txt-heading)" }}>{pax}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => abrirModalCriarCliente(pax)}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--primary)",
                    fontSize: "11.5px",
                    fontWeight: 700,
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  + Criar ficha rápida
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // Modal de criação rápida de cliente (partilhado entre Fullscreen e Drawer)
  function renderModalNovoCliente() {
    if (!modalNovoClienteAberto) return null;
    return (
      <div
        onClick={() => setModalNovoClienteAberto(false)}
        style={{
          position: "fixed",
          inset: 0,
          backgroundColor: "rgba(0, 0, 0, 0.82)",
          backdropFilter: "blur(4px)",
          zIndex: 1200,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "16px",
        }}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            width: "100%",
            maxWidth: "520px",
            background: "var(--card)",
            border: "1px solid var(--bd)",
            borderRadius: "14px",
            boxShadow: "var(--shadow-hover)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: "16px 20px",
              borderBottom: "1px solid var(--bd)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              background: "var(--bg-subtle)",
            }}
          >
            <div className="crm-row">
              <span style={{ color: "var(--primary)", display: "flex", padding: "6px", background: "var(--pri-light)", borderRadius: "8px" }}>
                <Icons.UserPlus />
              </span>
              <div>
                <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: "var(--txt-heading)" }}>
                  Novo Registo de Cliente
                </h3>
                <p style={{ margin: "2px 0 0", fontSize: "11px", color: "var(--mut)" }}>
                  Preencha os contactos e documento para criar e associar o passageiro ao pedido.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setModalNovoClienteAberto(false)}
              className="sec"
              style={{ width: "28px", height: "28px", padding: 0 }}
            >
              <Icons.Close />
            </button>
          </div>

          <div style={{ padding: "18px 20px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div style={{ gridColumn: "span 2", display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--mut)" }}>
                Nome Completo do Cliente *
              </label>
              <input
                className="text-input"
                value={novoClienteForm.nome}
                onChange={(e) => setNovoClienteForm((prev) => ({ ...prev, nome: e.target.value }))}
                placeholder="Ex: Dany El Berkachy"
                style={{ height: "36px", fontSize: "13px", fontWeight: 700 }}
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--mut)" }}>
                Tipo de Cliente
              </label>
              <SelectCustom
                value={novoClienteForm.tipo}
                onChange={(val) => setNovoClienteForm((prev) => ({ ...prev, tipo: val }))}
                options={[
                  { value: "Particular", label: "Particular" },
                  { value: "Corporativo", label: "Corporativo / Empresa" },
                ]}
                style={{ height: "36px", fontSize: "12px", background: "var(--bg)" }}
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--mut)" }}>
                Nome da Empresa
              </label>
              <input
                className="text-input"
                value={novoClienteForm.empresa}
                onChange={(e) => {
                  const emp = e.target.value;
                  setNovoClienteForm((prev) => ({
                    ...prev,
                    empresa: emp,
                    tipo: emp.trim() ? "Corporativo" : prev.tipo,
                  }));
                }}
                placeholder="Ex: Jadco, Sonangol, INZAG..."
                style={{ height: "36px", fontSize: "12px" }}
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--mut)" }}>
                Telefone / WhatsApp
              </label>
              <input
                className="text-input"
                value={novoClienteForm.telefone}
                onChange={(e) => setNovoClienteForm((prev) => ({ ...prev, telefone: e.target.value }))}
                placeholder="Ex: +244 900 000 000"
                style={{ height: "36px", fontSize: "12px" }}
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--mut)" }}>
                E-mail (Para Envio de Bilhetes)
              </label>
              <input
                type="email"
                className="text-input"
                value={novoClienteForm.email}
                onChange={(e) => setNovoClienteForm((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="demo@exemplo.ao"
                style={{ height: "36px", fontSize: "12px" }}
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--mut)" }}>
                Nº do Passaporte
              </label>
              <input
                className="text-input"
                value={novoClienteForm.passaporteNumero}
                onChange={(e) => setNovoClienteForm((prev) => ({ ...prev, passaporteNumero: e.target.value.toUpperCase() }))}
                placeholder="Ex: N1234567"
                style={{ height: "36px", fontSize: "12px", fontFamily: "var(--font-mono, monospace)", textTransform: "uppercase" }}
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--mut)" }}>
                Validade do Passaporte
              </label>
              <DatePickerCustom
                value={novoClienteForm.passaporteValidade}
                onChange={(val) => setNovoClienteForm((prev) => ({ ...prev, passaporteValidade: val }))}
                style={{ height: "36px", fontSize: "12px" }}
              />
            </div>
          </div>

          <div
            style={{
              padding: "14px 20px",
              borderTop: "1px solid var(--bd)",
              background: "var(--bg-subtle)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <button type="button" className="sec" onClick={() => setModalNovoClienteAberto(false)} disabled={aCriarCliente}>
              Cancelar
            </button>
            <button
              type="button"
              className="pri"
              onClick={submeterCriacaoClienteCompleto}
              disabled={aCriarCliente || !novoClienteForm.nome.trim()}
              style={{ minWidth: "160px", gap: "6px" }}
            >
              <Icons.Check />
              <span>{aCriarCliente ? "A registar..." : "Registar & Associar"}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MODO 1: COCKPIT FULL-SCREEN DE 2 COLUNAS (PEDIDO EXISTENTE)
  // =========================================================================
  if (isFullscreen) {
    return (
      <div
        className="ficha-cockpit-wrapper"
        onChangeCapture={() => setSujo(true)}
        style={{
          width: "100%",
          maxWidth: "1480px",
          margin: "0 auto",
          display: "flex",
          flexDirection: "column",
          gap: "18px",
          paddingTop: "4px",
          paddingBottom: "32px",
        }}
      >
        <style>{`
          .ficha-cockpit-grid {
            display: grid;
            grid-template-columns: minmax(0, 1.62fr) minmax(360px, 1fr);
            gap: 18px;
            align-items: start;
          }
          .ficha-grid-2 {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 14px;
          }
          .ficha-grid-3 {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 12px;
          }
          .ficha-grid-4 {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 12px;
          }
          @media (max-width: 1120px) {
            .ficha-cockpit-grid {
              grid-template-columns: 1fr;
            }
          }
          @media (max-width: 720px) {
            .ficha-grid-2,
            .ficha-grid-3,
            .ficha-grid-4 {
              grid-template-columns: 1fr 1fr;
            }
          }
          @media (max-width: 500px) {
            .ficha-grid-2,
            .ficha-grid-3,
            .ficha-grid-4 {
              grid-template-columns: 1fr;
            }
          }
        `}</style>

        {/* CABEÇALHO DO COCKPIT */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "16px",
            paddingBottom: "4px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
            <button
              type="button"
              onClick={tentarFechar}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "transparent",
                border: "none",
                padding: 0,
                color: "var(--mut)",
                fontSize: "12.5px",
                fontWeight: 600,
                cursor: "pointer",
                width: "fit-content",
              }}
            >
              <span>←</span>
              <span>Voltar aos Pedidos</span>
            </button>

            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <h1
                style={{
                  margin: 0,
                  fontSize: "24px", fontWeight: 700, fontFamily: "var(--font-display, var(--font-sans))", color: "var(--txt-heading)", letterSpacing: "-0.025em",
                  lineHeight: 1.2,
                }}
              >
                {pax}
              </h1>

              {pnrVoo && (
                <span
                  style={{
                    fontFamily: "var(--font-mono, monospace)",
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "var(--primary)",
                    background: "var(--primary-tint-bg)",
                    border: "1px solid var(--primary-tint-bd)",
                    padding: "3px 9px",
                    borderRadius: "6px",
                    letterSpacing: "0.4px",
                    lineHeight: 1.2,
                  }}
                >
                  {pnrVoo}
                </span>
              )}

              <span className={`badge-status ${isPagoReal ? "status-pago" : isParcial ? "status-parcial" : "status-pendente"}`}>
                <span className="status-dot" />
                <span>{stPgto}</span>
              </span>

              {isVooHoje && (
                <span
                  style={{
                    fontSize: "10.5px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                    padding: "3px 8px",
                    borderRadius: "6px",
                    background: "var(--status-pendente-bg)",
                    color: "var(--status-pendente-txt)",
                    border: "1px solid rgba(244, 63, 94, 0.3)",
                  }}
                >
                  VOO HOJE
                </span>
              )}

              {whatsAppEnviadoEm && (
                <span
                  title={whatsAppDestino ? `Entregue para +${whatsAppDestino}` : "Entregue ao passageiro"}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "3px 8px",
                    borderRadius: "6px",
                    background: "rgba(16, 185, 129, 0.12)",
                    color: "var(--status-pago-txt)",
                    border: "1px solid rgba(16, 185, 129, 0.3)",
                  }}
                >
                  <span>✓ WA ({formatarDataHoraPT(whatsAppEnviadoEm)})</span>
                </span>
              )}
            </div>
          </div>

          {/* AÇÕES NO TOPO DIREITO */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            {pedido?.id && (
              <button
                type="button"
                className="sec"
                onClick={criarFollowUpRapido}
                disabled={aCriarFollowUp || aGuardar}
                title="Criar tarefa urgente vinculada a este PNR e às notas NP"
                style={{
                  height: "38px",
                  padding: "0 14px",
                  fontSize: "12.5px",
                  fontWeight: 600,
                }}
              >
                {aCriarFollowUp ? "A criar..." : "+ Follow-up"}
              </button>
            )}

            <button
              type="button"
              className="sec"
              onClick={tentarFechar}
              disabled={aGuardar}
              style={{ height: "38px", padding: "0 16px", fontSize: "12.5px", fontWeight: 600 }}
            >
              Cancelar
            </button>

            <button
              type="button"
              className="pri"
              onClick={guardar}
              disabled={aGuardar || !campos.length}
              style={{ height: "38px", padding: "0 18px", fontSize: "13px", fontWeight: 700 }}
            >
              {aGuardar ? "A guardar..." : "Guardar Alterações"}
            </button>
          </div>
        </div>

        {erro && <div className="alert-banner">{erro}</div>}

        {/* GRELHA PRINCIPAL DE 2 COLUNAS */}
        <div className="ficha-cockpit-grid">
          {/* ==================== COLUNA ESQUERDA ==================== */}
          <div style={{ display: "flex", flexDirection: "column", gap: "18px", minWidth: 0 }}>
            {/* CARTÃO 1: RESERVA & VOO */}
            <section
              style={{
                background: "var(--card)",
                border: "1px solid var(--bd)",
                borderRadius: "14px",
                padding: "20px 22px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "var(--primary)", display: "flex" }}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="6" cy="19" r="3" /><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" /><circle cx="18" cy="5" r="3" /></svg></span>
                  <h2 style={{ margin: 0, fontSize: "15px", fontWeight: 700, fontFamily: "var(--font-display, var(--font-sans))", color: "var(--txt-heading)" }}>
                    Reserva & Voo
                  </h2>
                </div>
                <span style={{ fontFamily: "var(--font-mono, monospace)", fontSize: "12px", fontWeight: 700, color: "var(--mut)" }}>
                  {refInterna}
                </span>
              </div>

              <div className="ficha-grid-2">
                {renderCampo("Titulo do Pedido", 2, "Título do Pedido")}
                {renderCampo("Serviço", 1, "Serviço")}

                <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
                  <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--mut)" }}>
                    Franquia de Bagagem
                  </label>
                  <SelectCustom
                    value={franquiaBagagem}
                    onChange={(val) => {
                      setSujo(true);
                      setFranquiaBagagem(val);
                    }}
                    options={opcoesBagagemSelect}
                    style={{ height: "38px" }}
                  />
                </div>

                {renderCampo("PNR/Ref", 1, "PNR / Ref")}
                {renderCampo("Número do Bilhete", 1, "Número do Bilhete")}
                {renderCampo("Companhia Aérea", 1, "Companhia Aérea")}

                <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
                  <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--mut)" }}>
                    Rota / Trajeto IATA
                  </label>
                  <SeletorRota
                    valor={form["Rota"] || ""}
                    onChange={(novaRota) => set("Rota", novaRota)}
                  />
                </div>

                <div style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", gap: "6px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                    <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--mut)" }}>
                      NP · Notas Operacionais / Observações GDS
                    </label>
                    <span style={{ fontSize: "11px", color: "var(--mut)" }}>
                      Interno (não enviado ao cliente)
                    </span>
                  </div>
                  <textarea
                    rows={2}
                    value={notasPedido}
                    onChange={(e) => {
                      setSujo(true);
                      setNotasPedido(e.target.value);
                    }}
                    placeholder="Ex: NP. TTL emissão hoje até 16h00 · Crédito EMD 120.000 Kz · Aguardar comprovativo..."
                    style={{
                      background: "var(--bg)",
                      border: "1px solid var(--bd)",
                      borderRadius: "8px",
                      padding: "10px 12px",
                      color: "var(--txt-heading)",
                      fontSize: "13px",
                      lineHeight: 1.45,
                      resize: "vertical",
                      outline: "none",
                      fontFamily: "inherit",
                    }}
                  />
                </div>
              </div>
            </section>

            {/* CARTÃO 2: FINANCEIRO, DATAS & VOOS */}
            <section
              style={{
                background: "var(--card)",
                border: "1px solid var(--bd)",
                borderRadius: "14px",
                padding: "20px 22px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "var(--status-pago-txt)", display: "flex" }}><Icons.Wallet /></span>
                  <h2 style={{ margin: 0, fontSize: "15px", fontWeight: 700, fontFamily: "var(--font-display, var(--font-sans))", color: "var(--txt-heading)" }}>
                    Financeiro, Datas & Voos
                  </h2>
                </div>
                <span style={{ fontSize: "11.5px", fontWeight: 600, color: "var(--mut)" }}>
                  {form["Canal de Emissão"] || "IATA / BSP Direto"}
                </span>
              </div>

              {/* Canal de Emissão + Status de Pagamento */}
              <div className="ficha-grid-2">
                <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
                  <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--mut)" }}>
                    Canal de Emissão
                  </label>
                  <SelectCustom
                    value={form["Canal de Emissão"] || "IATA / BSP Direto"}
                    onChange={(val) => set("Canal de Emissão", val)}
                    options={[
                      { value: "IATA / BSP Direto", label: "IATA / BSP Direto" },
                      { value: "Consolidadora", label: "Consolidadora (Parceiro)" },
                      { value: "Portal B2B", label: "Portal B2B Companhia (NDC / Web)" },
                      { value: "Cartão da Agência", label: "Cartão da Agência / Compra Web" },
                    ]}
                    style={{ height: "38px" }}
                  />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
                  <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--mut)" }}>
                    Status de Pagamento
                  </label>
                  <SelectCustom
                    value={form["Status de Pagamento"] || "Não Pago"}
                    onChange={(val) => set("Status de Pagamento", val)}
                    options={[
                      { value: "Não Pago", label: "Não Pago" },
                      { value: "Pago", label: "Pago" },
                      { value: "Parcial", label: "Parcial" },
                    ]}
                    style={{ height: "38px" }}
                  />
                </div>

                {form["Canal de Emissão"] === "Cartão da Agência" && (
                  <div style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", color: "var(--primary)" }}>
                      Cartão Corporativo Utilizado *
                    </label>
                    <SelectCustom
                      value={form["Cartão Utilizado"] || "Visa BAI Corporativo"}
                      onChange={(val) => set("Cartão Utilizado", val)}
                      options={[
                        { value: "Visa BAI Corporativo", label: "Visa BAI Corporativo" },
                        { value: "Mastercard BFA", label: "Mastercard BFA" },
                        { value: "Cartão Pré-pago BAI", label: "Cartão Pré-pago BAI" },
                        { value: "Wise / Internacional", label: "Wise / Cartão Internacional" },
                        { value: "Outro Cartão", label: "Outro Cartão Corporativo" },
                      ]}
                      style={{ height: "38px" }}
                    />
                  </div>
                )}
              </div>

              {/* 3 Colunas Financeiras: Custo Sistema | Preço Venda | Valor Pago */}
              <div className={podeVerCustos ? "ficha-grid-3" : "ficha-grid-2"}>
                {podeVerCustos && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
                    <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--mut)" }}>
                      Custo Sistema (AOA)
                    </label>
                    <input
                      type="number"
                      className="text-input"
                      value={form["Custo do Fornecedor"] ?? pedido?.["Custo do Fornecedor"] ?? ""}
                      onChange={(e) => set("Custo do Fornecedor", e.target.value)}
                      placeholder="Ex: 2430732"
                      style={{ height: "38px", background: "var(--bg)", fontSize: "13px", fontWeight: 700 }}
                    />
                  </div>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
                  <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--mut)" }}>
                    Preço Venda (AOA) *
                  </label>
                  <input
                    type="number"
                    className="text-input"
                    value={form["Preço de Venda (AOA)"] ?? pedido?.["Preço de Venda (AOA)"] ?? ""}
                    onChange={(e) => set("Preço de Venda (AOA)", e.target.value)}
                    placeholder="0"
                    style={{ height: "38px", background: "var(--bg)", fontSize: "13.5px", fontWeight: 800, color: "var(--status-pago-txt)" }}
                  />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
                  <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--mut)" }}>
                    Valor Pago (AOA)
                  </label>
                  <input
                    type="number"
                    className="text-input"
                    value={form["Valor Pago (AOA)"] ?? pedido?.["Valor Pago (AOA)"] ?? ""}
                    onChange={(e) => set("Valor Pago (AOA)", e.target.value)}
                    placeholder="0"
                    style={{ height: "38px", background: "var(--bg)", fontSize: "13px", fontWeight: 700 }}
                  />
                </div>
              </div>

              {/* Atalhos de Taxa DU e Margem Líquida */}
              {podeVerCustos && custoFornecedorNum > 0 && (
                <div
                  style={{
                    background: "var(--bg)",
                    border: "1px solid var(--bd)",
                    borderRadius: "10px",
                    padding: "10px 12px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "8px",
                  }}
                >
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
                    <span style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", color: "var(--mut)", marginRight: "4px" }}>
                      Taxa DU:
                    </span>
                    {(isVooDomestico ? [5000, 10000, 15000] : [30000, 50000, 100000]).map((val) => (
                      <button
                        key={val}
                        type="button"
                        className="sec"
                        onClick={() => aplicarTaxaDU(val)}
                        style={{ height: "26px", padding: "0 8px", fontSize: "11px", fontWeight: 700 }}
                      >
                        +{(val / 1000).toFixed(0)}k Kz
                      </button>
                    ))}
                  </div>

                  {precoVendaNum > 0 && (
                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: 800,
                        color: lucroReal < 0 ? "var(--status-pendente-txt)" : "var(--status-pago-txt)",
                      }}
                    >
                      {lucroReal >= 0 ? `Margem: +${lucroReal.toLocaleString("pt-PT")} AOA` : `Prejuízo: ${lucroReal.toLocaleString("pt-PT")} AOA`} ({margemPercentual.toFixed(1)}%)
                    </span>
                  )}
                </div>
              )}

              {/* 4 Colunas de Datas */}
              <div className="ficha-grid-4" style={{ paddingTop: "4px", borderTop: "1px solid var(--bd)" }}>
                {renderCampo("Data de Solicitação", 1, "Solicitação")}
                {renderCampo("Data de Emissão", 1, "Emissão")}
                {renderCampo("Data de Ida", 1, "Data de Ida", isVooHoje)}
                {renderCampo("Data de Regresso", 1, "Regresso")}
              </div>

              {/* 4 Colunas de Voos & Horários */}
              <div className="ficha-grid-4">
                <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
                  <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--mut)" }}>
                    Voo Ida
                  </label>
                  <input
                    className="text-input"
                    value={form["Voo Ida"] || ""}
                    onChange={(e) => set("Voo Ida", e.target.value.toUpperCase())}
                    placeholder="Ex: ET 417"
                    style={{ height: "38px", background: "var(--bg)", fontSize: "12.5px", fontFamily: "var(--font-mono, monospace)", fontWeight: 700 }}
                  />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
                  <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--mut)" }}>
                    Hora Ida
                  </label>
                  <input
                    type="time"
                    className="text-input"
                    value={form["Hora Ida"] || ""}
                    onChange={(e) => set("Hora Ida", e.target.value)}
                    style={{ height: "38px", background: "var(--bg)", fontSize: "12.5px" }}
                  />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
                  <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--mut)" }}>
                    Voo Regresso
                  </label>
                  <input
                    className="text-input"
                    value={form["Voo Regresso"] || ""}
                    onChange={(e) => set("Voo Regresso", e.target.value.toUpperCase())}
                    placeholder="Ex: ET 850"
                    style={{ height: "38px", background: "var(--bg)", fontSize: "12.5px", fontFamily: "var(--font-mono, monospace)", fontWeight: 700 }}
                  />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
                  <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--mut)" }}>
                    Hora Regresso
                  </label>
                  <input
                    type="time"
                    className="text-input"
                    value={form["Hora Regresso"] || ""}
                    onChange={(e) => set("Hora Regresso", e.target.value)}
                    style={{ height: "38px", background: "var(--bg)", fontSize: "12.5px" }}
                  />
                </div>
              </div>

              {/* Barra integrada: Radar de Voo em Tempo Real */}
              <div
                style={{
                  padding: "10px 14px",
                  borderRadius: "10px",
                  background: "var(--bg)",
                  border: "1px solid var(--bd)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "12.5px", fontWeight: 700, color: "var(--txt-heading)" }}>
                    <span style={{ color: "var(--primary)", display: "flex" }}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 2a10 10 0 1 0 10 10" />
                        <path d="M12 12 19 5" />
                        <circle cx="12" cy="12" r="2" />
                        <path d="M12 6a6 6 0 0 0-6 6" />
                      </svg>
                    </span>
                    <span>Radar de Voo em Tempo Real</span>
                  </span>

                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="sec"
                      disabled={aConsultarVoo || !form["Voo Ida"]}
                      onClick={() => verificarEstadoVooLive("ida")}
                      style={{ height: "28px", fontSize: "11.5px", fontWeight: 700, padding: "0 12px" }}
                    >
                      {aConsultarVoo ? "A consultar..." : form["Voo Ida"] ? `Verificar Ida (${form["Voo Ida"]})` : "Sem Voo Ida"}
                    </button>

                    {form["Voo Regresso"] && (
                      <button
                        type="button"
                        className="sec"
                        disabled={aConsultarVoo}
                        onClick={() => verificarEstadoVooLive("regresso")}
                        style={{ height: "28px", fontSize: "11.5px", fontWeight: 700, padding: "0 12px" }}
                      >
                        {aConsultarVoo ? "A consultar..." : `Verificar Regresso (${form["Voo Regresso"]})`}
                      </button>
                    )}
                  </div>
                </div>

                {resultadoVooLive && (
                  <div
                    style={{
                      fontSize: "11.5px",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      background:
                        resultadoVooLive.erro || resultadoVooLive.status === "CANCELLED"
                          ? "rgba(239, 68, 68, 0.1)"
                          : resultadoVooLive.status === "DELAYED" || resultadoVooLive.status === "SCHEDULE_CHANGE"
                          ? "rgba(245, 158, 11, 0.12)"
                          : "rgba(16, 185, 129, 0.1)",
                      border: "1px solid var(--bd)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px",
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      {resultadoVooLive.erro ? (
                        <span style={{ color: "var(--status-pendente-txt)", fontWeight: 700 }}>{resultadoVooLive.erro}</span>
                      ) : !resultadoVooLive.encontrado ? (
                        <span style={{ color: "var(--mut)" }}>
                          Sem dados ao vivo disponíveis para <strong>{resultadoVooLive.voo}</strong> em {resultadoVooLive.data}.
                        </span>
                      ) : (
                        <span>
                          <strong>{resultadoVooLive.voo}</strong>: {resultadoVooLive.resumo}{" "}
                          {resultadoVooLive.provedor && <span style={{ fontSize: "10px", color: "var(--mut)" }}>(via {resultadoVooLive.provedor})</span>}
                        </span>
                      )}
                    </div>

                    {resultadoVooLive.encontrado &&
                      resultadoVooLive.horaEstimada &&
                      (resultadoVooLive.status === "DELAYED" || resultadoVooLive.status === "SCHEDULE_CHANGE") && (
                        <button
                          type="button"
                          className="pri"
                          onClick={() => {
                            const campoHora = resultadoVooLive.trecho === "ida" ? "Hora Ida" : "Hora Regresso";
                            set(campoHora, resultadoVooLive.horaEstimada);
                          }}
                          style={{ height: "26px", fontSize: "10.5px", padding: "0 8px" }}
                        >
                          Atualizar hora para {resultadoVooLive.horaEstimada}
                        </button>
                      )}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* ==================== COLUNA DIREITA ==================== */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px", minWidth: 0 }}>
            {/* 1. Passageiro & Controlo Consular */}
            {renderCardPassageiro()}

            {/* 2. Check-in & Janela da Companhia */}
            <div
              style={{
                background: "var(--card)",
                border: "1px solid var(--bd)",
                borderRadius: "12px",
                padding: "16px 18px",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
              }}
            >
              {renderToggle(
                "Check-in Feito ?",
                "Check-in Feito?",
                form["Check-in Fase"] === "Regresso" ? "Confirmar cartão de embarque (Regresso)" : "Confirmar cartão de embarque emitido"
              )}

              <div
                style={{
                  paddingTop: "12px",
                  borderTop: "1px solid var(--bd)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                  flexWrap: "wrap",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                  <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--txt-heading)" }}>
                    {regraCia.nome} ({regraCia.horasCheckin}h)
                  </span>
                  <span style={{ fontSize: "11.5px", color: "var(--mut)" }}>
                    {regraCia.instrucao}
                  </span>
                </div>

                <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="sec"
                    onClick={async () => {
                      const apelido = extrairApelidoCheckin(pax);
                      if (!apelido) {
                        mostrarToast("Não foi possível extrair o apelido.", "info");
                        return;
                      }
                      try {
                        await navigator.clipboard.writeText(apelido);
                        mostrarToast(`Apelido "${apelido}" copiado para o check-in!`, "sucesso");
                      } catch {
                        mostrarToast("Não foi possível copiar o apelido.", "erro");
                      }
                    }}
                    title={`Copiar apelido formatado: ${extrairApelidoCheckin(pax) || pax}`}
                    style={{
                      height: "30px",
                      padding: "0 10px",
                      fontSize: "11.5px",
                      fontWeight: 600,
                      gap: "5px",
                      display: "inline-flex",
                      alignItems: "center",
                    }}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                    </svg>
                    <span>Apelido</span>
                  </button>

                  {regraCia.urlCheckin && (
                    <button
                      type="button"
                      className="sec"
                      onClick={async () => {
                        const codigo = pnrVoo || (bilhete && bilhete !== "Pendente de emissão" ? bilhete : "");
                        const apelido = extrairApelidoCheckin(pax);
                        if (codigo) {
                          try { await navigator.clipboard.writeText(codigo); } catch {}
                        }
                        window.open(regraCia.urlCheckin, "_blank", "noopener,noreferrer");
                        mostrarToast(
                          codigo
                            ? `PNR ${codigo} copiado · Portal ${regraCia.nome} aberto${apelido ? ` (Apelido: ${apelido})` : ""}`
                            : `Portal de check-in ${regraCia.nome} aberto!`,
                          "sucesso"
                        );
                      }}
                      title={`Copiar PNR e abrir check-in online da ${regraCia.nome}`}
                      style={{
                        height: "30px",
                        padding: "0 12px",
                        fontSize: "11.5px",
                        fontWeight: 700,
                        gap: "5px",
                        display: "inline-flex",
                        alignItems: "center",
                        color: "var(--primary)",
                        borderColor: "rgba(59, 130, 246, 0.35)",
                        background: "rgba(59, 130, 246, 0.1)",
                      }}
                    >
                      <span>Abrir Check-in</span>
                      <Icons.External />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* 3. Bilhetes Emitidos (PDF) */}
            {pedido?.id && (
              <div
                style={{
                  background: "var(--card)",
                  border: "1px solid var(--bd)",
                  borderRadius: "12px",
                  padding: "16px 18px",
                }}
              >
                <Ficheiros
                  recurso="pedidos"
                  id={pedido.id}
                  prop="Bilhetes"
                  titulo="Bilhetes Emitidos (PDF)"
                  onAlterado={setFicheirosBilhetes}
                />
              </div>
            )}

            {/* 4. Comunicação ao Passageiro */}
            {pedido?.id && (
              <div
                style={{
                  background: "var(--card)",
                  border: "1px solid var(--bd)",
                  borderRadius: "12px",
                  padding: "16px 18px",
                }}
              >
                <PainelComunicacaoRapida
                  pedido={{
                    ...pedido,
                    ...form,
                    id: pedido.id,
                    "PNR/Ref": pnrVoo || refInterna,
                    Referência: refInterna,
                    "Número do Bilhete": bilhete,
                    Rota: rota,
                    "Companhia Aérea": ciaNome,
                    Bilhetes: ficheirosBilhetes,
                    Bagagem: franquiaBagagem,
                  }}
                  cliente={clienteSelecionado}
                  pdfUrl={urlBilhetePdf}
                  nomeFicheiroPdf={ficheirosBilhetes[0]?.name}
                  emailDestino={emailDestinoMake}
                  aEnviarEmail={aEnviarEmail}
                  onEnviarEmail={(altEmail) => dispararEmail(altEmail)}
                  onEnviado={(telDestino) => {
                    set("WhatsApp_Enviado_Em", new Date().toISOString());
                    set("WhatsApp_Destino", telDestino);
                  }}
                />
              </div>
            )}

            {/* 5. Faturas & Recibos */}
            {pedido?.id && (
              <div
                style={{
                  background: "var(--card)",
                  border: "1px solid var(--bd)",
                  borderRadius: "12px",
                  padding: "16px 18px",
                }}
              >
                <Ficheiros
                  recurso="pedidos"
                  id={pedido.id}
                  prop="Faturas"
                  titulo="Faturas & Recibos de Pagamento"
                />
              </div>
            )}
          </div>
        </div>

        {renderModalNovoCliente()}
      </div>
    );
  }

  // =========================================================================
  // MODO 2: DRAWER LATERAL DESLIZANTE (NOVO PEDIDO)
  // =========================================================================
  const drawerNovoPedido = (
    <div
      className="drawer-overlay lg-drawer-overlay"
      onClick={tentarFechar}
      style={{ zIndex: 2400 }}
    >
      <div
        className="ficha-pedido-drawer lg-drawer-panel"
        onClick={(e) => e.stopPropagation()}
        onChangeCapture={() => setSujo(true)}
        style={{
          width: "100%",
          maxWidth: "680px",
          height: "100%",
          backgroundColor: "var(--card)",
          borderLeft: "1px solid var(--bd)",
          boxShadow: "-12px 0 36px rgba(0, 0, 0, 0.65)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "20px 24px 16px 24px",
            flexShrink: 0,
            borderBottom: "1px solid var(--bd)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: "var(--card)",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <span style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--primary)" }}>
              Nova Reserva / Emissão
            </span>
            <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: "var(--txt-heading)" }}>
              {pax}
            </h2>
          </div>

          <button
            type="button"
            onClick={tentarFechar}
            className="sec"
            style={{ width: "32px", height: "32px", padding: 0, borderRadius: "8px", flexShrink: 0 }}
            aria-label="Fechar"
          >
            <Icons.Close />
          </button>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            padding: "0 24px",
            borderBottom: "1px solid var(--bd)",
            flexShrink: 0,
            background: "var(--bg-subtle)",
            gap: "8px",
          }}
        >
          {[
            { id: "voo", label: "Reserva & Voo", icon: <Icons.Plane /> },
            { id: "financas", label: "Financeiro & Datas", icon: <Icons.Wallet /> },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setAbaAtiva(tab.id as any)}
              style={{
                border: "none",
                background: "transparent",
                color: abaAtiva === tab.id ? "var(--primary)" : "var(--mut)",
                fontWeight: abaAtiva === tab.id ? 700 : 500,
                fontSize: "13px",
                padding: "12px 14px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                borderBottom: `2px solid ${abaAtiva === tab.id ? "var(--pri)" : "transparent"}`,
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div key={abaAtiva} className="lg-tab-panel" style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "20px 24px", display: "flex", flexDirection: "column", gap: "16px" }}>
          {erro && <div className="alert-banner">{erro}</div>}

          {abaAtiva === "voo" && (
            <>
              {renderCardPassageiro()}
              <div
                style={{
                  background: "var(--bg-subtle)",
                  border: "1px solid var(--bd)",
                  borderRadius: "12px",
                  padding: "16px",
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "14px",
                  flexShrink: 0,
                }}
              >
                {renderCampo("Titulo do Pedido", 2)}
                {renderCampo("Serviço", 1)}
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", color: "var(--mut)" }}>
                    Franquia de Bagagem
                  </label>
                  <SelectCustom value={franquiaBagagem} onChange={setFranquiaBagagem} options={opcoesBagagemSelect} style={{ height: "38px" }} />
                </div>
                {renderCampo("PNR/Ref", 1)}
                {renderCampo("Número do Bilhete", 1)}
                {renderCampo("Companhia Aérea", 1)}
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", color: "var(--mut)" }}>
                    Rota / Trajeto IATA
                  </label>
                  <SeletorRota valor={form["Rota"] || ""} onChange={(novaRota) => set("Rota", novaRota)} />
                </div>
                {renderCampo("Requerente", 2)}
                <div style={{ gridColumn: "span 2", display: "flex", flexDirection: "column", gap: "6px" }}>
                  <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", color: "var(--mut)" }}>
                    NP · Notas Operacionais / GDS
                  </label>
                  <textarea
                    rows={3}
                    value={notasPedido}
                    onChange={(e) => setNotasPedido(e.target.value)}
                    placeholder="Ex: NP. TTL emissão hoje até 16h00..."
                    style={{
                      background: "var(--bg)",
                      border: "1px solid var(--bd)",
                      borderRadius: "8px",
                      padding: "10px 12px",
                      color: "var(--txt-heading)",
                      fontSize: "13px",
                    }}
                  />
                </div>
              </div>
            </>
          )}

          {abaAtiva === "financas" && (
            <div
              style={{
                background: "var(--bg-subtle)",
                border: "1px solid var(--bd)",
                borderRadius: "12px",
                padding: "16px",
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "14px",
              }}
            >
              {podeVerCustos && (
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", color: "var(--mut)" }}>
                    Custo Sistema (AOA)
                  </label>
                  <input
                    type="number"
                    className="text-input"
                    value={form["Custo do Fornecedor"] ?? ""}
                    onChange={(e) => set("Custo do Fornecedor", e.target.value)}
                    style={{ height: "38px" }}
                  />
                </div>
              )}
              <div style={{ gridColumn: podeVerCustos ? "span 1" : "span 2", display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", color: "var(--mut)" }}>
                  Preço de Venda (AOA) *
                </label>
                <input
                  type="number"
                  className="text-input"
                  value={form["Preço de Venda (AOA)"] ?? ""}
                  onChange={(e) => set("Preço de Venda (AOA)", e.target.value)}
                  style={{ height: "38px", fontWeight: 800, color: "var(--status-pago-txt)" }}
                />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "10.5px", fontWeight: 700, textTransform: "uppercase", color: "var(--mut)" }}>
                  Valor Pago (AOA)
                </label>
                <input
                  type="number"
                  className="text-input"
                  value={form["Valor Pago (AOA)"] ?? ""}
                  onChange={(e) => set("Valor Pago (AOA)", e.target.value)}
                  style={{ height: "38px" }}
                />
              </div>
              {renderCampo("Status de Pagamento", 1)}
              {renderCampo("Data de Solicitação", 1)}
              {renderCampo("Data de Emissão", 1)}
              {renderCampo("Data de Ida", 1)}
              {renderCampo("Data de Regresso", 1)}
            </div>
          )}
        </div>

        <div
          style={{
            padding: "16px 24px",
            borderTop: "1px solid var(--bd)",
            backgroundColor: "var(--card)",
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: "10px",
          }}
        >
          <button type="button" className="sec" onClick={tentarFechar} disabled={aGuardar}>
            Cancelar
          </button>
          <button type="button" className="pri" onClick={guardar} disabled={aGuardar || !campos.length} style={{ minWidth: "150px" }}>
            {aGuardar ? "A criar..." : "Criar Pedido"}
          </button>
        </div>

        {renderModalNovoCliente()}
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(drawerNovoPedido, document.body) : drawerNovoPedido;
}

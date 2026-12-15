"use client";
import { validarNome, validarTelefone } from "../../lib/validacaoForm";
import GavetaPerfil360, { type AlvoPerfil360 } from "@/components/GavetaPerfil360";
import BarraSuperior from "@/components/BarraSuperior";
import SelectCustom from "@/components/SelectCustom";
import DatePickerCustom from "@/components/DatePickerCustom";
/* eslint-disable @typescript-eslint/no-explicit-any */
import EmptyState from "@/components/EmptyState";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import ExcelJS from "exceljs";
import MenuUtilizador from "@/components/MenuUtilizador";
import Notificacoes from "@/components/Notificacoes";
import { useToast } from "@/components/ToastProvider";
import VisualizadorDocumento, { DocumentoVisualizacao } from "@/components/VisualizadorDocumento";
import { fetchJsonResiliente, lerCacheInstantaneo, guardarCacheInstantaneo } from "@/lib/fetchResiliente";

const SEGURADORAS_SUGERIDAS = [
  "Sanlam Angola",
  "Fidelidade Angola",
  "ENSA",
  "Assist Card",
  "Allianz Travel",
  "AXA Assistance",
];

const kz = (n: number | null | undefined) =>
  !n ? "—" : new Intl.NumberFormat("pt-AO").format(n) + " AOA";

const fmtData = (d?: string | null) =>
  d ? String(d).slice(0, 10).split("-").reverse().join("/") : "—";

function toTitleCase(str?: string | null): string {
  if (!str) return "";
  return String(str)
    .toLowerCase()
    .replace(/(?:^|\s|-)\S/g, (a) => a.toUpperCase());
}


const TABELA_SANLAM_CLIENTE = [
  { maxDias: 7, aeCusto: 3250, aeVenda: 7000, rmCusto: 4225, rmVenda: 10000 },
  { maxDias: 10, aeCusto: 4810, aeVenda: 8000, rmCusto: 6253, rmVenda: 12000 },
  { maxDias: 15, aeCusto: 6500, aeVenda: 10000, rmCusto: 8450, rmVenda: 15000 },
  { maxDias: 21, aeCusto: 8580, aeVenda: 13000, rmCusto: 11154, rmVenda: 18000 },
  { maxDias: 30, aeCusto: 11050, aeVenda: 15000, rmCusto: 14365, rmVenda: 20000 },
  { maxDias: 45, aeCusto: 13000, aeVenda: 23000, rmCusto: 16900, rmVenda: 23000 },
  { maxDias: 60, aeCusto: 15600, aeVenda: 25000, rmCusto: 20280, rmVenda: 25000 },
  { maxDias: 91, aeCusto: 19500, aeVenda: 30000, rmCusto: 25350, rmVenda: 30000 },
  { maxDias: 180, aeCusto: 26000, aeVenda: 40000, rmCusto: 33800, rmVenda: 40000 },
  { maxDias: 365, aeCusto: 39000, aeVenda: 60000, rmCusto: 50700, rmVenda: 60000 },
];

function sugerirTabelaSanlam(dias: number, destino: string) {
  const esc = TABELA_SANLAM_CLIENTE.find((e) => dias <= e.maxDias) || TABELA_SANLAM_CLIENTE[TABELA_SANLAM_CLIENTE.length - 1];
  const isRm = /resto|world|eua|usa|estados unidos|brasil|dubai|emirados|asia|canada|australia|china|india/.test(String(destino || "").toLowerCase());
  return isRm ? { custo: esc.rmCusto, venda: esc.rmVenda } : { custo: esc.aeCusto, venda: esc.aeVenda };
}

function calcularDiasEntre(inicio?: string, fim?: string): number {
  if (!inicio || !fim) return 1;
  const d1 = new Date(inicio + "T00:00:00");
  const d2 = new Date(fim + "T00:00:00");
  if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return 1;
  const diff = Math.round((d2.getTime() - d1.getTime()) / 86400000) + 1;
  return Math.max(1, diff);
}


async function carregarPdfJs(): Promise<any> {
  if (typeof window === "undefined") return null;
  if ((window as any).pdfjsLib) return (window as any).pdfjsLib;
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    script.onload = () => {
      const lib = (window as any).pdfjsLib;
      lib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      resolve(lib);
    };
    script.onerror = () => reject(new Error("Falha ao carregar motor PDF.js."));
    document.head.appendChild(script);
  });
}

async function extrairTextoPdfCliente(file: File): Promise<string> {
  const pdfjs = await carregarPdfJs();
  const arrayBuffer = await file.arrayBuffer();
  const pdfDoc = await pdfjs.getDocument({ data: arrayBuffer }).promise;
  let textoTotal = "";
  for (let p = 1; p <= pdfDoc.numPages; p++) {
    const page = await pdfDoc.getPage(p);
    const tc = await page.getTextContent();
    textoTotal += "\n" + tc.items.map((it: any) => it.str).join(" ");
  }
  return textoTotal;
}

export default function SegurosPage() {
  const { mostrarToast, confirmar } = useToast();
  const [itens, setItens] = useState<any[]>([]);
  const [podeExportarModulo, setPodeExportarModulo] = useState<boolean>(true);
  const [aCarregar, setACarregar] = useState(true);
  const [temaEscuro, setTemaEscuro] = useState(true);
  const [usuario, setUsuario] = useState<{ nome: string; perfil: "supervisor" | "agente" }>({
    nome: "Utilizador",
    perfil: "agente",
  });
  const [podeVerCustos, setPodeVerCustos] = useState(false);

  const [seguradoraAtiva, setSeguradoraAtiva] = useState("TODOS");
  const [statusFiltro, setStatusFiltro] = useState("TODOS");
  const [pagamentoFiltro, setPagamentoFiltro] = useState("TODOS");
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(1);
  const porPagina = 15;

  const [modalAberto, setModalAberto] = useState(false);
  const [ativo, setAtivo] = useState<any | null>(null);
  const [aGuardar, setAGuardar] = useState(false);
  const [errosForm, setErrosForm] = useState<{ nomeCliente?: string; contacto?: string }>({});
  const [confirmarEliminar, setConfirmarEliminar] = useState(false);
  const [alvo360, setAlvo360] = useState<AlvoPerfil360 | null>(null);
  useEffect(() => {
    fetch("/api/auth/me", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).then((d) => { if (!d) return; const ehSup = (d?.perfil || d?.role) === "supervisor"; const perms = d?.permissoes || d?.utilizador?.permissoes; if (perms && typeof perms === "object") setPodeExportarModulo(ehSup || Boolean(perms.exportarDados)); }).catch(() => {});
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const qUrl = sp.get("q");
      if (qUrl) setBusca(qUrl);
      if (sp.get("novo") === "1") {
        setAtivo(null);
        setForm((prev) => ({
          ...prev,
          nomeCliente: sp.get("nome") || prev.nomeCliente,
          passaporte: sp.get("passaporte") || prev.passaporte,
          contacto: sp.get("contacto") || prev.contacto,
        }));
        setModalAberto(true);
        window.history.replaceState({}, "", window.location.pathname);
      }
    }
  }, []);
  const [docVisualizar, setDocVisualizar] = useState<DocumentoVisualizacao | null>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const [aLerPdf, setALerPdf] = useState(false);
  const [lotePdfExtraido, setLotePdfExtraido] = useState<any[]>([]);
  const [precoVendaLote, setPrecoVendaLote] = useState("");
  const [pagamentoLote, setPagamentoLote] = useState("Não Pago");

  const [form, setForm] = useState({
    seguradora: "Sanlam Angola",
    numeroApolice: "",
    plano: "Schengen / Internacional (30.000 EUR)",
    destino: "",
    nomeCliente: "",
    passaporte: "",
    contacto: "",
    dataInicio: "",
    dataFim: "",
    diasCobertura: "15",
    status: "Emitido",
    pagamentoStatus: "Não Pago",
    precoVenda: "",
    custoFornecedor: "",
    notas: "",
  });

  useEffect(() => {
    try {
      const cachePerfil = sessionStorage.getItem("lg_perfil_cache_v1");
      if (cachePerfil) {
        const parsed = JSON.parse(cachePerfil);
        if (parsed?.nome) {
          setUsuario((prev) => ({ nome: parsed.nome, perfil: parsed.perfil || prev.perfil }));
        }
      }
    } catch {}
    const salvo = localStorage.getItem("luandagate-theme");
    if (salvo === "light") {
      setTemaEscuro(false);
      document.body.classList.add("light");
    }
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.nome) setUsuario({ nome: d.nome, perfil: d.perfil || d.role || "agente" });
        const ehSup = (d?.perfil || d?.role) === "supervisor";
        const perms = d?.permissoes || d?.utilizador?.permissoes;
        setPodeVerCustos(ehSup || perms?.verValoresFinanceiros !== false);
      })
      .catch(() => {});
  }, []);

  const carregar = useCallback(async (silencioso?: boolean) => {
    const emCache = lerCacheInstantaneo<any[]>("seguros_lista");
    if (emCache && Array.isArray(emCache)) {
      setItens(emCache);
      setACarregar(false);
    } else if (!silencioso) {
      setACarregar(true);
    }
    try {
      const { data: d } = await fetchJsonResiliente<{ items?: any[] }>("/api/seguros", "seguros_lista");
      const lista = d.items || [];
      setItens(lista);
      guardarCacheInstantaneo("seguros_lista", lista);
    } catch {
      if (!emCache) mostrarToast("Erro ao carregar apólices de seguro.", "erro");
    } finally {
      setACarregar(false);
    }
  }, [mostrarToast]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  function alternarTema() {
    setTemaEscuro((prev) => {
      const novo = !prev;
      document.body.classList.toggle("light", !novo);
      localStorage.setItem("luandagate-theme", novo ? "dark" : "light");
      return novo;
    });
  }

  async function atualizacaoRapida(id: string, patch: Record<string, any>) {
    setItens((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    try {
      const r = await fetch(`/api/seguros/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(patch),
      });
      if (!r.ok) throw new Error();
      mostrarToast("Atualizado!", "sucesso");
    } catch {
      mostrarToast("Falha ao atualizar apólice.", "erro");
      carregar();
    }
  }

  async function exportarExcel() {
    if (!podeExportarModulo) { if (typeof mostrarToast === "function") mostrarToast("Sem permissão para exportar relatórios ou listas.", "erro"); return; }
    const linhas = filtrados.map((s) => ({
      Codigo: s.codigoInterno,
      Apolice: s.numeroApolice || "",
      Segurado: s.nomeCliente,
      Passaporte: s.passaporte || "",
      Seguradora: s.seguradora,
      Plano: s.plano,
      Destino: s.destino || "",
      Inicio: s.dataInicio ? String(s.dataInicio).slice(0, 10) : "",
      Fim: s.dataFim ? String(s.dataFim).slice(0, 10) : "",
      Dias: s.diasCobertura,
      Status: s.status,
      Pagamento: s.pagamentoStatus,
      Venda_AOA: s.precoVenda || 0,
      ...(podeVerCustos ? { Custo_AOA: s.custoFornecedor || 0 } : {}),
      Notas: s.notas || "",
    }));
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Seguros_Viagem");
    if (linhas.length > 0) {
      const headers = Object.keys(linhas[0]);
      ws.columns = headers.map((header) => ({ header, key: header, width: 18 }));
      linhas.forEach((row) => ws.addRow(row));
    }
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Seguros_Luandagate_${new Date().toISOString().slice(0, 10)}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function abrirModalNovo(baseFamiliar?: any) {
    setAtivo(null);
    setConfirmarEliminar(false);
    setForm({
      seguradora: baseFamiliar?.seguradora || (seguradoraAtiva !== "TODOS" ? seguradoraAtiva : "Sanlam Angola"),
      numeroApolice: "",
      plano: baseFamiliar?.plano || "Schengen / Internacional (30.000 EUR)",
      destino: baseFamiliar?.destino || "",
      nomeCliente: "",
      passaporte: "",
      contacto: baseFamiliar?.contacto || "",
      dataInicio: baseFamiliar?.dataInicio ? String(baseFamiliar.dataInicio).slice(0, 10) : "",
      dataFim: baseFamiliar?.dataFim ? String(baseFamiliar.dataFim).slice(0, 10) : "",
      diasCobertura: String(baseFamiliar?.diasCobertura || 15),
      status: "Emitido",
      pagamentoStatus: "Não Pago",
      precoVenda: baseFamiliar?.precoVenda ? String(baseFamiliar.precoVenda) : "",
      custoFornecedor: baseFamiliar?.custoFornecedor ? String(baseFamiliar.custoFornecedor) : "",
      notas: "",
    });
    setModalAberto(true);
  }

  function abrirModalEditar(s: any) {
    setAtivo(s);
    setConfirmarEliminar(false);
    setForm({
      seguradora: s.seguradora || "Sanlam Angola",
      numeroApolice: s.numeroApolice || "",
      plano: s.plano || "Schengen / Internacional (30.000 EUR)",
      destino: s.destino || "",
      nomeCliente: s.nomeCliente || "",
      passaporte: s.passaporte || "",
      contacto: s.contacto || "",
      dataInicio: s.dataInicio ? String(s.dataInicio).slice(0, 10) : "",
      dataFim: s.dataFim ? String(s.dataFim).slice(0, 10) : "",
      diasCobertura: String(s.diasCobertura || 15),
      status: s.status || "Emitido",
      pagamentoStatus: s.pagamentoStatus || "Não Pago",
      precoVenda: s.precoVenda ? String(s.precoVenda) : "",
      custoFornecedor: s.custoFornecedor ? String(s.custoFornecedor) : "",
      notas: s.notas || "",
    });
    setModalAberto(true);
  }

  function atualizarDatasCobertura(campo: "dataInicio" | "dataFim", valor: string) {
    setForm((prev) => {
      const proximo = { ...prev, [campo]: valor };
      if (proximo.dataInicio && proximo.dataFim) {
        const dias = calcularDiasEntre(proximo.dataInicio, proximo.dataFim);
        proximo.diasCobertura = String(dias);
        if (/sanlam/i.test(proximo.seguradora)) {
          const sug = sugerirTabelaSanlam(dias, proximo.destino);
          if (!proximo.custoFornecedor) proximo.custoFornecedor = String(sug.custo);
          if (!proximo.precoVenda) proximo.precoVenda = String(sug.venda);
        }
      }
      return proximo;
    });
  }


  async function handleLerPdfsSeguros(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setALerPdf(true);
    try {
      const todosExtraidos: any[] = [];
      const chavesVistas = new Set<string>();

      for (const file of files) {
        const texto = await extrairTextoPdfCliente(file);
        const res = await fetch("/api/seguros/extrair-ia", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ texto }),
        });
        const data = await res.json();
        if (data?.ok && Array.isArray(data.segurados)) {
          for (const s of data.segurados) {
            const chave = `${s.numeroApolice}|${s.passaporte || s.nomeCliente}`;
            if (chavesVistas.has(chave)) continue;
            chavesVistas.add(chave);
            todosExtraidos.push({ ...s, precoVenda: s.precoVendaSugerido ? String(s.precoVendaSugerido) : "", _file: file });
          }
        }
      }

      if (todosExtraidos.length === 0) {
        mostrarToast("Não foi possível extrair dados dos PDFs selecionados.", "erro");
        return;
      }

      setLotePdfExtraido(todosExtraidos);
      setPrecoVendaLote("");
      setPagamentoLote("Não Pago");
      mostrarToast(`${todosExtraidos.length} segurado(s) extraído(s) com sucesso!`, "sucesso");
    } catch (err: any) {
      mostrarToast(err?.message || "Erro ao ler apólice PDF.", "erro");
    } finally {
      setALerPdf(false);
      if (pdfInputRef.current) pdfInputRef.current.value = "";
    }
  }

  async function guardarLoteExtraido(e: React.FormEvent) {
    e.preventDefault();
    if (lotePdfExtraido.length === 0) return;
    setAGuardar(true);
    try {
      let criados = 0;
      let ignorados = 0;
      const existentes = new Set(
        itens.map((x) => `${(x.numeroApolice || "").toUpperCase()}|${(x.passaporte || x.nomeCliente || "").toUpperCase()}`)
      );

      for (const s of lotePdfExtraido) {
        const chave = `${(s.numeroApolice || "").toUpperCase()}|${(s.passaporte || s.nomeCliente || "").toUpperCase()}`;
        if (s.numeroApolice && existentes.has(chave)) {
          ignorados++;
          continue;
        }
        existentes.add(chave);

        const vendaFinal = s.precoVenda !== "" ? Number(s.precoVenda) : Number(precoVendaLote || 0);
        const { _file, ...dadosLimpos } = s;
        const r = await fetch("/api/seguros", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            ...dadosLimpos,
            status: "Emitido",
            pagamentoStatus: pagamentoLote,
            precoVenda: vendaFinal,
          }),
        });
        if (r.ok) {
          const criadoJson = await r.json().catch(() => null);
          const novoId = criadoJson?.item?.id;
          if (novoId && _file) {
            const fd = new FormData();
            fd.append("file", _file, _file.name || "apolice.pdf");
            const upRes = await fetch(`/api/seguros/${novoId}/pdf`, {
              method: "POST",
              credentials: "same-origin",
              body: fd,
            }).catch(() => null);
            if (!upRes || !upRes.ok) {
              const errUp = upRes ? await upRes.json().catch(() => ({})) : {};
              mostrarToast(`Apólice registada, mas o PDF não pôde ser anexado: ${errUp?.detalhe || errUp?.erro || "erro de storage"}`, "erro");
            }
          }
          criados++;
        }
      }

      mostrarToast(
        `${criados} apólice(s) registada(s)${ignorados > 0 ? ` (${ignorados} duplicada(s) ignorada(s))` : ""}!`,
        "sucesso"
      );
      setLotePdfExtraido([]);
      carregar();
    } catch {
      mostrarToast("Erro ao registar apólices extraídas.", "erro");
    } finally {
      setAGuardar(false);
    }
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    const novosErros: { nomeCliente?: string; contacto?: string } = {};
    const errCliente = validarNome(form.nomeCliente, "o nome completo do segurado");
    const errContacto = validarTelefone(form.contacto, false);
    if (errCliente) novosErros.nomeCliente = errCliente;
    if (errContacto) novosErros.contacto = errContacto;
    setErrosForm(novosErros);
    if (Object.keys(novosErros).length > 0) {
      mostrarToast(Object.values(novosErros).join(" "), "erro");
      return;
    }
    setAGuardar(true);
    try {
      const r = await fetch(ativo ? `/api/seguros/${ativo.id}` : "/api/seguros", {
        method: ativo ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(form),
      });
      if (!r.ok) throw new Error("Erro ao guardar seguro.");
      mostrarToast(ativo ? "Apólice atualizada!" : "Apólice registada!", "sucesso");
      setModalAberto(false);
      carregar();
    } catch (err: any) {
      mostrarToast(err?.message || "Falha ao guardar.", "erro");
    } finally {
      setAGuardar(false);
    }
  }

  async function eliminarSeguro() {
    if (!ativo) return;
    setAGuardar(true);
    try {
      const r = await fetch(`/api/seguros/${ativo.id}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      if (!r.ok) throw new Error();
      mostrarToast("Apólice eliminada.", "sucesso");
      setModalAberto(false);
      carregar();
    } catch {
      mostrarToast("Erro ao eliminar apólice.", "erro");
    } finally {
      setAGuardar(false);
    }
  }

  const { contadoresSeguradora, seguradorasOrdenadas, filtrados, totais } = useMemo(() => {
    const porSeg: Record<string, number> = {};
    let vendas = 0;
    let lucro = 0;
    let pendentesPag = 0;

    for (const i of itens) {
      const seg = (i.seguradora || "Outra").trim();
      porSeg[seg] = (porSeg[seg] || 0) + 1;
      if (i.status !== "Cancelado") {
        vendas += Number(i.precoVenda || 0);
        lucro += Number(i.precoVenda || 0) - Number(i.custoFornecedor || 0);
        if (i.pagamentoStatus !== "Pago") pendentesPag++;
      }
    }

    const t = busca.trim().toLowerCase();
    const lista = itens.filter((i) => {
      if (seguradoraAtiva !== "TODOS" && (i.seguradora || "").trim() !== seguradoraAtiva) return false;
      if (statusFiltro !== "TODOS" && i.status !== statusFiltro) return false;
      if (pagamentoFiltro !== "TODOS" && i.pagamentoStatus !== pagamentoFiltro) return false;
      if (!t) return true;
      return [i.codigoInterno, i.nomeCliente, i.numeroApolice, i.seguradora, i.destino, i.passaporte, i.contacto]
        .filter(Boolean)
        .some((x) => String(x).toLowerCase().includes(t));
    });

    const segs = Object.keys(porSeg).sort((a, b) => (porSeg[b] || 0) - (porSeg[a] || 0));

    return {
      contadoresSeguradora: porSeg,
      seguradorasOrdenadas: segs,
      filtrados: lista,
      totais: { total: itens.length, vendas, lucro, pendentesPag },
    };
  }, [itens, seguradoraAtiva, statusFiltro, pagamentoFiltro, busca]);

  useEffect(() => {
    setPagina(1);
  }, [seguradoraAtiva, statusFiltro, pagamentoFiltro, busca]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / porPagina));
  const paginados = filtrados.slice((pagina - 1) * porPagina, pagina * porPagina);

  const formSnapshotRef = useRef<string>("");

  useEffect(() => {
    if (modalAberto) {
      formSnapshotRef.current = JSON.stringify(form);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalAberto, ativo]);

  const fecharModalSeguro = useCallback(async () => {
    const alterado = JSON.stringify(form) !== formSnapshotRef.current;
    if (alterado) {
      const descartar = await confirmar({
        titulo: "Descartar alterações?",
        mensagem: "Existem alterações não guardadas neste formulário. Queres fechar sem guardar?",
        textoConfirmar: "Descartar",
        variante: "warning",
      });
      if (!descartar) return;
    }
    setModalAberto(false);
  }, [form, confirmar]);

  useEffect(() => {
    if (!modalAberto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        fecharModalSeguro();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalAberto, fecharModalSeguro]);

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", flexDirection: "column" }}>
      <BarraSuperior nome={usuario.nome} perfil={usuario.perfil} temaEscuro={temaEscuro} onAlternarTema={alternarTema} placeholderBusca="Pesquisar PNR, segurado..." />

      <main className="view-container" style={{ flex: 1, paddingBottom: "60px", display: "flex", flexDirection: "column", gap: "16px" }}>
        {/* Seletor Contextual de Unidade Operacional */}
        <div className="servicos-pills-mobile-only" style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "10px", flexWrap: "wrap" }}>
          <Link href="/vistos" style={{ textDecoration: "none", padding: "5px 12px", borderRadius: "999px", fontSize: "11.5px", fontWeight: 700, border: "1px solid var(--bd)", background: "var(--card)", color: "var(--mut)" }}>
            Vistos Consulares
          </Link>
          <Link href="/seguros" style={{ textDecoration: "none", padding: "5px 12px", borderRadius: "999px", fontSize: "11.5px", fontWeight: 700, border: "1px solid #4EDEA3", background: "rgba(52, 211, 153, 0.14)", color: "var(--status-pago-txt)" }}>
            Seguros de Viagem
          </Link>
          <Link href="/hoteis" style={{ textDecoration: "none", padding: "5px 12px", borderRadius: "999px", fontSize: "11.5px", fontWeight: 700, border: "1px solid var(--bd)", background: "var(--card)", color: "var(--mut)" }}>
            Reservas de Hotéis
          </Link>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "14px" }}>
          <div>
            <div style={{ fontSize: "11px", fontWeight: 800, color: "var(--status-pago-txt)", textTransform: "uppercase", letterSpacing: "0.8px" }}>
              Assistência em Viagem · Espaço Separado
            </div>
            <h1 style={{ margin: "2px 0 0", fontSize: "24px", fontWeight: 800, color: "var(--txt-heading)" }}>
              Seguros de Viagem &amp; Apólices
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: "13px", color: "var(--mut)" }}>
              Emissão e controlo de apólices Schengen e internacionais separadas da bilhética aérea.
            </p>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <input
              ref={pdfInputRef}
              type="file"
              accept=".pdf"
              multiple
              onChange={handleLerPdfsSeguros}
              style={{ display: "none" }}
            />
            <button
              type="button"
              className="sec"
              onClick={exportarExcel}
              disabled={filtrados.length === 0}
              style={{ height: "34px", borderRadius: "9px", fontSize: "12px", fontWeight: 700 }}
            ><span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg><span>Exportar Excel</span></span></button>
            <button
              type="button"
              className="sec"
              disabled={aLerPdf}
              onClick={() => pdfInputRef.current?.click()}
              style={{ height: "34px", borderRadius: "9px", fontSize: "12px", fontWeight: 700 }}
            >
              {aLerPdf ? "A ler PDF..." : "Ler Apólice PDF"}
            </button>
            <button
              type="button"
              className="pri"
              onClick={() => abrirModalNovo()}
              style={{ height: "34px", borderRadius: "9px", fontSize: "12px", fontWeight: 700 }}
            >
              + Nova Apólice de Seguro
            </button>
          </div>
        </div>

        {/* KPIs */}
        <section className="seguros-kpi-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "12px" }}>
          <div
            onClick={() => { setStatusFiltro("TODOS"); setPagamentoFiltro("TODOS"); setSeguradoraAtiva("TODOS"); }}
            style={{ cursor: "pointer", background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "15px 18px" }}
          >
            <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>Total Apólices</div>
            <div style={{ fontSize: "20px", letterSpacing: "-0.3px", fontWeight: 800, fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", color: "var(--txt-heading)", marginTop: "4px" }}>{totais.total}</div>
            <div className="crm-meta">{seguradorasOrdenadas.length} seguradora(s)</div>
          </div>
          <div style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "15px 18px" }}>
            <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--primary)", textTransform: "uppercase" }}>Faturação Seguros</div>
            <div style={{ fontSize: "20px", letterSpacing: "-0.3px", fontWeight: 800, fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", color: "var(--txt-heading)", marginTop: "4px" }}>{kz(totais.vendas)}</div>
            <div className="crm-meta">Apólices ativas / emitidas</div>
          </div>
          {podeVerCustos && (
            <div style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "15px 18px" }}>
              <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--status-pago-txt)", textTransform: "uppercase" }}>Margem Apurada</div>
              <div style={{ fontSize: "20px", letterSpacing: "-0.3px", fontWeight: 800, fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", color: "var(--status-pago-txt)", marginTop: "4px" }}>{kz(totais.lucro)}</div>
              <div className="crm-meta">Comissão líquida</div>
            </div>
          )}
          <div
            onClick={() => setPagamentoFiltro("Não Pago")}
            style={{ cursor: "pointer", background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "15px 18px" }}
          >
            <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--status-pendente-txt)", textTransform: "uppercase" }}>Por Liquidar</div>
            <div style={{ fontSize: "20px", letterSpacing: "-0.3px", fontWeight: 800, fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", color: "var(--status-pendente-txt)", marginTop: "4px" }}>{totais.pendentesPag}</div>
            <div className="crm-meta">Clique para filtrar não pagos</div>
          </div>
        </section>

        {/* Barra de Filtros */}
        <section
          style={{
            background: "var(--card)",
            border: "1px solid var(--bd)",
            borderRadius: "14px",
            padding: "12px 14px",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          {seguradorasOrdenadas.length > 0 && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                overflowX: "auto",
                paddingBottom: "10px",
                borderBottom: "1px solid var(--bd)",
                scrollbarWidth: "none",
              }}
            >
              <button
                type="button"
                onClick={() => setSeguradoraAtiva("TODOS")}
               className={`filter-pill-btn${seguradoraAtiva === "TODOS" ? " active" : ""}`}>
                <span>Todas</span>
                <span className="filter-pill-badge">
                  {itens.length}
                </span>
              </button>
              {seguradorasOrdenadas.map((seg) => {
                const ativa = seguradoraAtiva === seg;
                return (
                  <button
                    key={seg}
                    type="button"
                    onClick={() => setSeguradoraAtiva(seg)}
                   className={`filter-pill-btn${ativa ? " active" : ""}`}>
                    <span>{seg}</span>
                    <span className="filter-pill-badge">
                      {contadoresSeguradora[seg] || 0}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", width: "100%", alignItems: "center" }}>
            <div style={{ position: "relative", flex: "1 1 280px" }}>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ position: "absolute", left: "11px", top: "50%", transform: "translateY(-50%)", color: "var(--mut)", pointerEvents: "none" }}
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Pesquisar segurado, nº apólice, seguradora ou destino..."
                style={{
                  width: "100%",
                  height: "34px",
                  padding: "0 30px 0 32px",
                  background: "var(--bg-subtle)",
                  border: "1px solid var(--bd)",
                  borderRadius: "9px",
                  color: "var(--txt-heading)",
                  fontSize: "12px",
                }}
              />
              {busca && (
                <button
                  type="button"
                  onClick={() => setBusca("")}
                  style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", color: "var(--mut)", cursor: "pointer", fontSize: "12px" }}
                >
                  ✕
                </button>
              )}
            </div>
            <SelectCustom
              className=""
              value={statusFiltro}
              onChange={setStatusFiltro}
              options={[
                { value: "TODOS", label: "Status: Todos" },
                { value: "Cotação", label: "Cotação" },
                { value: "Emitido", label: "Emitido" },
                { value: "Cancelado", label: "Cancelado" },
              ]}
              style={{ width: "auto", height: "34px", minWidth: "165px", background: "var(--bg-subtle)", border: "1px solid var(--bd)", borderRadius: "9px", padding: "0 10px", color: "var(--txt-heading)", fontSize: "12px", fontWeight: 600 }}
            />
            <SelectCustom
              className=""
              value={pagamentoFiltro}
              onChange={setPagamentoFiltro}
              options={[
                { value: "TODOS", label: "Pagamento: Todos" },
                { value: "Não Pago", label: "Não Pago" },
                { value: "Parcial", label: "Parcial" },
                { value: "Pago", label: "Pago" },
              ]}
              style={{ width: "auto", height: "34px", minWidth: "165px", background: "var(--bg-subtle)", border: "1px solid var(--bd)", borderRadius: "9px", padding: "0 10px", color: "var(--txt-heading)", fontSize: "12px", fontWeight: 600 }}
            />
            {(seguradoraAtiva !== "TODOS" || statusFiltro !== "TODOS" || pagamentoFiltro !== "TODOS" || busca) && (
              <button
                type="button"
                className="sec"
                onClick={() => { setSeguradoraAtiva("TODOS"); setStatusFiltro("TODOS"); setPagamentoFiltro("TODOS"); setBusca(""); }}
                style={{ height: "34px", padding: "0 12px", fontSize: "11.5px", fontWeight: 700, color: "var(--status-pago-txt)" }}
              >
                Limpar filtros
              </button>
            )}
          </div>
        </section>

        {/* Tabela */}
        <div className="data-table-card" style={{ scrollMarginTop: "80px" }}>
          <div className="seguros-table-desktop" style={{ overflowX: "auto", maxHeight: "72vh", overflowY: "auto" }}>
            <table className="data-table" style={{ borderCollapse: "separate", borderSpacing: 0 }}>
              <thead>
                <tr>
                  <th style={{ position: "sticky", top: 0, zIndex: 3, background: "var(--card)", boxShadow: "inset 0 -1px 0 var(--bd)", minWidth: "118px", whiteSpace: "nowrap" }}>Código / Apólice</th>
                  <th style={{ position: "sticky", top: 0, zIndex: 3, background: "var(--card)", boxShadow: "inset 0 -1px 0 var(--bd)" }}>Segurado &amp; Passaporte</th>
                  <th style={{ position: "sticky", top: 0, zIndex: 3, background: "var(--card)", boxShadow: "inset 0 -1px 0 var(--bd)" }}>Seguradora &amp; Plano</th>
                  <th style={{ position: "sticky", top: 0, zIndex: 3, background: "var(--card)", boxShadow: "inset 0 -1px 0 var(--bd)" }}>Cobertura</th>
                  <th style={{ position: "sticky", top: 0, zIndex: 3, background: "var(--card)", boxShadow: "inset 0 -1px 0 var(--bd)" }}>Status (1-Clique)</th>
                  <th style={{ position: "sticky", top: 0, zIndex: 3, background: "var(--card)", boxShadow: "inset 0 -1px 0 var(--bd)" }}>Venda / Pagamento</th>
                  <th style={{ textAlign: "right", position: "sticky", top: 0, zIndex: 3, background: "var(--card)", boxShadow: "inset 0 -1px 0 var(--bd)" }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {aCarregar ? (
                  [1, 2, 3, 4].map((n) => (
                    <tr key={n} aria-busy="true">
                      <td><div className="skeleton" style={{ height: "14px", width: "70%", borderRadius: "6px" }} /></td>
                      <td><div className="skeleton" style={{ height: "14px", width: "80%", borderRadius: "6px" }} /></td>
                      <td><div className="skeleton" style={{ height: "14px", width: "80%", borderRadius: "6px" }} /></td>
                      <td><div className="skeleton" style={{ height: "14px", width: "80%", borderRadius: "6px" }} /></td>
                      <td><div className="skeleton" style={{ height: "14px", width: "80%", borderRadius: "6px" }} /></td>
                      <td><div className="skeleton" style={{ height: "14px", width: "80%", borderRadius: "6px" }} /></td>
                      <td><div className="skeleton" style={{ height: "14px", width: "60px", borderRadius: "6px" }} /></td>
                    </tr>
                  ))
                ) : paginados.length === 0 ? (
                  <tr><td colSpan={7} style={{ padding: 0 }}><EmptyState icone="inbox" titulo="Nenhuma apólice de seguro encontrada" descricao='Clique em "+ Nova Apólice de Seguro" para registar uma nova apólice.' /></td></tr>
                ) : (
                  paginados.map((s) => (
                    <tr key={s.id} onClick={() => abrirModalEditar(s)} style={{ cursor: "pointer" }}>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div className="crm-row-sm">
                          <span style={{ fontWeight: 800, color: "var(--txt-heading)", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>{s.codigoInterno}</span>
                          {s.pdfUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setDocVisualizar({
                                  url: `/api/seguros/${s.id}/pdf`,
                                  nome: s.pdfNome || `Apolice_${s.numeroApolice || s.codigoInterno}.pdf`,
                                })
                              }
                              title={s.pdfNome || "Visualizar PDF no CRM"}
                              style={{ fontSize: "9.5px", fontWeight: 800, padding: "1px 6px", borderRadius: "4px", border: "none", background: "rgba(56, 189, 248, 0.14)", color: "var(--primary)", cursor: "pointer" }}
                            >
                              PDF
                            </button>
                          )}
                        </div>
                        {s.numeroApolice ? (
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(s.numeroApolice);
                              mostrarToast(`Apólice ${s.numeroApolice} copiada!`, "sucesso");
                            }}
                            title="Clique para copiar número da apólice"
                            style={{ background: "transparent", border: "none", padding: 0, fontSize: "11px", fontWeight: 700, color: "var(--status-pago-txt)", cursor: "pointer" }}
                          >
                            {s.numeroApolice}
                          </button>
                        ) : (
                          <div className="crm-meta">S/ Nº Apólice</div>
                        )}
                      </td>
                      <td>
                        <div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setAlvo360({ nome: s.nomeCliente, passaporte: s.passaporte, contacto: s.contacto });
                            }}
                            title="Abrir Visão 360º do segurado"
                            style={{
                              background: "transparent",
                              border: "none",
                              padding: 0,
                              font: "inherit",
                              fontWeight: 700,
                              color: "var(--txt-heading)",
                              cursor: "pointer",
                              textAlign: "left",
                              textDecoration: "underline",
                              textDecorationColor: "rgba(59, 130, 246, 0.45)",
                              textUnderlineOffset: "3px",
                            }}
                          >
                            {toTitleCase(s.nomeCliente)}
                          </button>
                        </div>
                        <div className="crm-meta">
                          {s.passaporte ? `Passaporte: ${s.passaporte}` : s.contacto || "—"}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{s.seguradora}</div>
                        <div className="crm-meta">
                          {s.plano} {s.destino ? `· ${s.destino}` : ""}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: "12px" }}>{fmtData(s.dataInicio)} → {fmtData(s.dataFim)}</div>
                        <div className="crm-meta">{s.diasCobertura} dia(s)</div>
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <SelectCustom
                          className=""
                          value={s.status}
                          onChange={(val) => atualizacaoRapida(s.id, { status: val })}
                          options={["Cotação", "Emitido", "Cancelado"]}
                          style={{
                            width: "auto",
                            height: "27px",
                            minWidth: "125px",
                            borderRadius: "999px",
                            padding: "0 10px",
                            fontSize: "11px",
                            fontWeight: 700,
                            border: "1px solid var(--bd)",
                            background: s.status === "Emitido" ? "var(--status-pago-bg)" : s.status === "Cancelado" ? "var(--status-pendente-bg)" : "var(--input-bg)",
                            color: s.status === "Emitido" ? "var(--status-pago-txt)" : s.status === "Cancelado" ? "var(--status-pendente-txt)" : "var(--txt-heading)",
                          }}
                        />
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div style={{ fontWeight: 700, marginBottom: "2px" }}>{kz(s.precoVenda)}</div>
                        <button
                          type="button"
                          onClick={() =>
                            atualizacaoRapida(s.id, {
                              pagamentoStatus: s.pagamentoStatus === "Pago" ? "Não Pago" : "Pago",
                            })
                          }
                          className={`badge-status ${s.pagamentoStatus === "Pago" ? "status-pago" : "status-pendente"}`}
                          style={{ cursor: "pointer", border: "none" }}
                          title="Clique para alternar Pago / Não Pago"
                        >
                          <span className="status-dot" />
                          <span>{s.pagamentoStatus}</span>
                        </button>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button type="button" className="sec" onClick={(e) => { e.stopPropagation(); abrirModalEditar(s); }} style={{ height: "28px", padding: "0 10px", fontSize: "11px" }}>
                          Gerir
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <GavetaPerfil360 alvo={alvo360} onFechar={() => setAlvo360(null)} />
          </div>

          <div className="seguros-cards-mobile">
            {aCarregar ? (
              [1, 2, 3].map((n) => (
                <div
                  key={n}
                  style={{
                    background: "var(--bg)",
                    border: "1px solid var(--bd)",
                    borderRadius: "14px",
                    padding: "12px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                  }}
                >
                  <div className="skeleton" style={{ height: "14px", width: "65%", borderRadius: "6px" }} />
                  <div className="skeleton" style={{ height: "12px", width: "45%", borderRadius: "6px" }} />
                </div>
              ))
            ) : paginados.length === 0 ? (
              <EmptyState
                icone="inbox"
                titulo="Nenhuma apólice de seguro encontrada"
                descricao='Clique em "+ Nova Apólice de Seguro" para registar uma nova apólice.'
              />
            ) : (
              paginados.map((sItem) => (
                <div
                  key={sItem.id}
                  onClick={() => abrirModalEditar(sItem)}
                  style={{
                    background: "var(--bg)",
                    border: "1px solid var(--bd)",
                    borderRadius: "14px",
                    padding: "12px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 800, color: "var(--txt-heading)", fontSize: "13.5px" }}>
                        {toTitleCase(sItem.nomeCliente)}
                      </div>
                      <div style={{ fontSize: "11.5px", color: "var(--mut)", marginTop: "2px" }}>
                        {sItem.passaporte ? `Passaporte: ${sItem.passaporte}` : sItem.contacto || "—"}
                      </div>
                    </div>

                    <div style={{ textAlign: "right", flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                        <span style={{ fontWeight: 800, color: "var(--txt-heading)", fontSize: "12px" }}>
                          {sItem.codigoInterno}
                        </span>
                        {sItem.pdfUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setDocVisualizar({
                                url: `/api/seguros/${sItem.id}/pdf`,
                                nome: sItem.pdfNome || `Apolice_${sItem.numeroApolice || sItem.codigoInterno}.pdf`,
                              })
                            }
                            style={{ fontSize: "9.5px", fontWeight: 800, padding: "1px 6px", borderRadius: "4px", border: "none", background: "rgba(56, 189, 248, 0.14)", color: "var(--primary)", cursor: "pointer" }}
                          >
                            PDF
                          </button>
                        )}
                      </div>
                      <div style={{ marginTop: "2px" }}>
                        {sItem.numeroApolice ? (
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(sItem.numeroApolice);
                              mostrarToast(`Apólice ${sItem.numeroApolice} copiada!`, "sucesso");
                            }}
                            style={{ background: "transparent", border: "none", padding: 0, fontSize: "11px", fontWeight: 700, color: "var(--status-pago-txt)", cursor: "pointer" }}
                          >
                            {sItem.numeroApolice}
                          </button>
                        ) : (
                          <span style={{ fontSize: "11px", color: "var(--mut)" }}>S/ Nº Apólice</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                      gap: "8px",
                      padding: "8px 10px",
                      borderRadius: "10px",
                      background: "var(--card)",
                      border: "1px solid var(--bd)",
                      fontSize: "11.5px",
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                        Seguradora &amp; Plano
                      </div>
                      <div style={{ fontWeight: 700, color: "var(--txt-heading)", marginTop: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {sItem.seguradora}
                      </div>
                      <div style={{ fontSize: "11px", color: "var(--mut)", marginTop: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {sItem.plano} {sItem.destino ? `· ${sItem.destino}` : ""}
                      </div>
                    </div>

                    <div style={{ textAlign: "right", minWidth: 0 }}>
                      <div style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                        Cobertura
                      </div>
                      <div style={{ fontWeight: 600, color: "var(--txt)", marginTop: "2px" }}>
                        {fmtData(sItem.dataInicio)} → {fmtData(sItem.dataFim)}
                      </div>
                      <div style={{ fontSize: "11px", color: "var(--mut)", marginTop: "2px" }}>
                        {sItem.diasCobertura} dia(s)
                      </div>
                    </div>
                  </div>

                  <div
                    style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", paddingTop: "4px", borderTop: "1px solid var(--bd)" }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <SelectCustom
                      className=""
                      value={sItem.status}
                      onChange={(val) => atualizacaoRapida(sItem.id, { status: val })}
                      options={["Cotação", "Emitido", "Cancelado"]}
                      style={{
                        width: "auto",
                        height: "28px",
                        maxWidth: "140px",
                        flex: "1 1 115px",
                        borderRadius: "999px",
                        padding: "0 10px",
                        fontSize: "11px",
                        fontWeight: 700,
                        border: "1px solid var(--bd)",
                        background: sItem.status === "Emitido" ? "var(--status-pago-bg)" : sItem.status === "Cancelado" ? "var(--status-pendente-bg)" : "var(--input-bg)",
                        color: sItem.status === "Emitido" ? "var(--status-pago-txt)" : sItem.status === "Cancelado" ? "var(--status-pendente-txt)" : "var(--txt-heading)",
                      }}
                    />

                    <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                      <span style={{ fontWeight: 800, color: "var(--txt-heading)", fontSize: "12px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                        {kz(sItem.precoVenda)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          atualizacaoRapida(sItem.id, {
                            pagamentoStatus: sItem.pagamentoStatus === "Pago" ? "Não Pago" : "Pago",
                          })
                        }
                        className={`badge-status ${sItem.pagamentoStatus === "Pago" ? "status-pago" : "status-pendente"}`}
                        style={{ cursor: "pointer", border: "none", padding: "5px 10px", fontSize: "11px" }}
                      >
                        <span className="status-dot" />
                        <span>{sItem.pagamentoStatus}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="pagination-bar">
            <span>
              {filtrados.length === 0 ? "0 de 0" : `${(pagina - 1) * porPagina + 1}–${Math.min(pagina * porPagina, filtrados.length)} de ${filtrados.length}`}
            </span>
            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
              <button type="button" className="pagination-btn" disabled={pagina <= 1} onClick={() => setPagina((p) => Math.max(1, p - 1))}>←</button>
              <span style={{ fontWeight: 700 }}>{pagina} / {totalPaginas}</span>
              <button type="button" className="pagination-btn" disabled={pagina >= totalPaginas} onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}>→</button>
            </div>
          </div>
        </div>
      </main>

      {modalAberto && (
        <div
          onClick={fecharModalSeguro}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(2, 6, 23, 0.74)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 120,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "var(--card)",
              border: "1px solid var(--bd)",
              borderRadius: "16px",
              padding: "20px 22px",
              maxWidth: "660px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.55)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: "var(--txt-heading)" }}>
                  {ativo ? `Apólice ${ativo.codigoInterno}` : "Nova Apólice de Seguro"}
                </h2>
                {ativo && (
                  <button
                    type="button"
                    onClick={() => abrirModalNovo(ativo)}
                    style={{ marginTop: "4px", background: "transparent", border: "none", padding: 0, color: "var(--status-pago-txt)", fontSize: "11.5px", fontWeight: 700, cursor: "pointer" }}
                  >
                    + Duplicar cobertura para acompanhante
                  </button>
                )}
              </div>
              <button type="button" className="sec" onClick={fecharModalSeguro} style={{ height: "30px", padding: "0 10px" }}>✕</button>
            </div>

            <form onSubmit={guardar} noValidate style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {/* Secção 1: Segurado */}
              <div style={{ background: "var(--bg-subtle)", border: "1px solid var(--bd)", borderRadius: "10px", padding: "12px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div style={{ gridColumn: "1 / -1", fontSize: "10.5px", fontWeight: 800, color: "var(--status-pago-txt)", textTransform: "uppercase", letterSpacing: "0.6px" }}>
                  1. Dados do Segurado
                </div>
                <div style={{ gridColumn: "1 / -1" }}>
                  <label className="crm-meta-bold">Nome Completo do Segurado *</label>
                  <input
                    className="text-input"
                    value={form.nomeCliente}
                    onChange={(e) => {
                      setForm({ ...form, nomeCliente: e.target.value });
                      if (errosForm.nomeCliente) setErrosForm((p) => ({ ...p, nomeCliente: undefined }));
                    }}
                    style={{ borderColor: errosForm.nomeCliente ? "var(--err, #ef4444)" : undefined }}
                  />
                  {errosForm.nomeCliente && (
                    <div style={{ color: "var(--err, #ef4444)", fontSize: "11px", fontWeight: 600, marginTop: "4px" }}>
                      {errosForm.nomeCliente}
                    </div>
                  )}
                </div>
                <div>
                  <label className="crm-meta-bold">Passaporte</label>
                  <input className="text-input" value={form.passaporte} onChange={(e) => setForm({ ...form, passaporte: e.target.value })} />
                </div>
                <div>
                  <label className="crm-meta-bold">Telefone / WhatsApp</label>
                  <input
                    className="text-input"
                    placeholder="+244 900 000 000"
                    value={form.contacto}
                    onChange={(e) => {
                      setForm({ ...form, contacto: e.target.value });
                      if (errosForm.contacto) setErrosForm((p) => ({ ...p, contacto: undefined }));
                    }}
                    style={{ borderColor: errosForm.contacto ? "var(--err, #ef4444)" : undefined }}
                  />
                  {errosForm.contacto && (
                    <div style={{ color: "var(--err, #ef4444)", fontSize: "11px", fontWeight: 600, marginTop: "4px" }}>
                      {errosForm.contacto}
                    </div>
                  )}
                </div>
              </div>

              {/* Secção 2: Apólice & Cobertura */}
              <div style={{ background: "var(--bg-subtle)", border: "1px solid var(--bd)", borderRadius: "10px", padding: "12px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div style={{ gridColumn: "1 / -1", fontSize: "10.5px", fontWeight: 800, color: "var(--status-pago-txt)", textTransform: "uppercase", letterSpacing: "0.6px" }}>
                  2. Apólice &amp; Período de Cobertura
                </div>
                <div>
                  <label className="crm-meta-bold">Seguradora</label>
                  <SelectCustom
                    searchable
                    value={form.seguradora}
                    onChange={(val) => setForm({ ...form, seguradora: val })}
                    options={Array.from(new Set([...SEGURADORAS_SUGERIDAS, ...(form.seguradora ? [form.seguradora] : [])]))}
                  />
                </div>
                <div>
                  <label className="crm-meta-bold">Nº da Apólice</label>
                  <input className="text-input" value={form.numeroApolice} onChange={(e) => setForm({ ...form, numeroApolice: e.target.value })} />
                </div>
                <div>
                  <label className="crm-meta-bold">Plano / Cobertura</label>
                  <input className="text-input" value={form.plano} onChange={(e) => setForm({ ...form, plano: e.target.value })} />
                </div>
                <div>
                  <label className="crm-meta-bold">Destino</label>
                  <input className="text-input" placeholder="Ex: Espaço Schengen / Portugal" value={form.destino} onChange={(e) => setForm({ ...form, destino: e.target.value })} />
                </div>
                <div>
                  <label className="crm-meta-bold">Início Cobertura</label>
                  <DatePickerCustom value={form.dataInicio} onChange={(val) => atualizarDatasCobertura("dataInicio", val)} />
                </div>
                <div>
                  <label className="crm-meta-bold">Fim Cobertura ({form.diasCobertura} dia(s))</label>
                  <DatePickerCustom value={form.dataFim} onChange={(val) => atualizarDatasCobertura("dataFim", val)} />
                </div>
              </div>

              {/* Secção 3: Estado & Financeiro */}
              <div style={{ background: "var(--bg-subtle)", border: "1px solid var(--bd)", borderRadius: "10px", padding: "12px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div style={{ gridColumn: "1 / -1", fontSize: "10.5px", fontWeight: 800, color: "var(--status-pago-txt)", textTransform: "uppercase", letterSpacing: "0.6px" }}>
                  3. Estado, Financeiro &amp; Notas
                </div>
                <div>
                  <label className="crm-meta-bold">Status</label>
                  <SelectCustom value={form.status} onChange={(val) => setForm({ ...form, status: val })} options={["Cotação", "Emitido", "Cancelado"]} />
                </div>
                <div>
                  <label className="crm-meta-bold">Pagamento</label>
                  <SelectCustom value={form.pagamentoStatus} onChange={(val) => setForm({ ...form, pagamentoStatus: val })} options={["Não Pago", "Parcial", "Pago"]} />
                </div>
                <div>
                  <label className="crm-meta-bold">Valor Venda (AOA)</label>
                  <input type="number" className="text-input" value={form.precoVenda} onChange={(e) => setForm({ ...form, precoVenda: e.target.value })} />
                </div>
                {podeVerCustos && (
                  <div>
                    <label className="crm-meta-bold">Custo Seguradora (AOA)</label>
                    <input type="number" className="text-input" value={form.custoFornecedor} onChange={(e) => setForm({ ...form, custoFornecedor: e.target.value })} />
                  </div>
                )}
                {ativo && (
                  <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", padding: "8px 10px", borderRadius: "8px", border: "1px dashed var(--bd)", background: "var(--card)" }}>
                    <div style={{ fontSize: "12px" }}>
                      <strong style={{ color: "var(--txt-heading)" }}>Documento PDF da Apólice:</strong>{" "}
                      <span style={{ color: "var(--mut)" }}>{ativo.pdfNome || (ativo.pdfUrl ? "Apólice PDF guardada" : "Nenhum PDF anexado")}</span>
                    </div>
                    <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                      {ativo.pdfUrl && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setDocVisualizar({
                                url: `/api/seguros/${ativo.id}/pdf`,
                                nome: ativo.pdfNome || `Apolice_${ativo.numeroApolice || ativo.codigoInterno}.pdf`,
                              })
                            }
                            className="sec"
                            style={{ height: "28px", padding: "0 10px", fontSize: "11px", display: "inline-flex", alignItems: "center" }}
                          >
                            Ver PDF
                          </button>
                          <a href={`/api/seguros/${ativo.id}/pdf?modo=baixar`} className="sec" style={{ height: "28px", padding: "0 10px", fontSize: "11px", display: "inline-flex", alignItems: "center", textDecoration: "none" }}>
                            Baixar
                          </a>
                        </>
                      )}
                      <label className="sec" style={{ height: "28px", padding: "0 10px", fontSize: "11px", display: "inline-flex", alignItems: "center", cursor: "pointer", margin: 0 }}>
                        <span>{ativo.pdfUrl ? "Substituir PDF" : "Anexar PDF"}</span>
                        <input
                          type="file"
                          accept=".pdf"
                          style={{ display: "none" }}
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const fd = new FormData();
                            fd.append("file", f);
                            const r = await fetch(`/api/seguros/${ativo.id}/pdf`, { method: "POST", credentials: "same-origin", body: fd });
                            if (r.ok) {
                              const d = await r.json();
                              setAtivo(d.item);
                              mostrarToast("PDF da apólice guardado!", "sucesso");
                              carregar();
                            } else {
                              mostrarToast("Erro ao guardar PDF.", "erro");
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                )}

                <div style={{ gridColumn: "1 / -1" }}>
                  <label className="crm-meta-bold">Observações</label>
                  <textarea className="text-input" rows={2} value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} style={{ height: "auto", padding: "8px" }} />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginTop: "4px" }}>
                <div>
                  {ativo && !confirmarEliminar && (
                    <button type="button" className="sec" onClick={() => setConfirmarEliminar(true)} style={{ color: "var(--status-pendente-txt)", borderColor: "var(--status-pendente-txt)", fontSize: "12px" }}>
                      Eliminar
                    </button>
                  )}
                  {ativo && confirmarEliminar && (
                    <button type="button" onClick={eliminarSeguro} disabled={aGuardar} style={{ background: "#ef4444", color: "#fff", border: "none", borderRadius: "8px", padding: "7px 12px", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}>
                      Confirmar Eliminação
                    </button>
                  )}
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button type="button" className="sec" onClick={fecharModalSeguro}>Cancelar</button>
                  <button type="submit" className="pri" disabled={aGuardar}>{aGuardar ? "A guardar..." : "Guardar Apólice"}</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {lotePdfExtraido.length > 0 && (
        <div
          onClick={() => setLotePdfExtraido([])}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(2, 6, 23, 0.78)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 130,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "var(--card)",
              border: "1px solid var(--bd)",
              borderRadius: "16px",
              padding: "20px 22px",
              maxWidth: "740px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.6)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <div>
                <div style={{ fontSize: "10.5px", fontWeight: 800, color: "var(--status-pago-txt)", textTransform: "uppercase" }}>
                  Leitura Automática Concluída
                </div>
                <h2 style={{ margin: "2px 0 0", fontSize: "18px", fontWeight: 800, color: "var(--txt-heading)" }}>
                  {lotePdfExtraido.length} Segurado(s) Extraído(s) do PDF
                </h2>
              </div>
              <button type="button" className="sec" onClick={() => setLotePdfExtraido([])} style={{ height: "30px", padding: "0 10px" }}>✕</button>
            </div>

            <form onSubmit={guardarLoteExtraido} noValidate style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", background: "var(--bg-subtle)", padding: "12px", borderRadius: "10px", border: "1px solid var(--bd)" }}>
                <div>
                  <label className="crm-meta-bold">Valor Venda Padrão por Pessoa (AOA)</label>
                  <input
                    type="number"
                    className="text-input"
                    placeholder="Ex: 35000"
                    value={precoVendaLote}
                    onChange={(e) => setPrecoVendaLote(e.target.value)}
                  />
                </div>
                <div>
                  <label className="crm-meta-bold">Estado de Pagamento do Lote</label>
                  <SelectCustom value={pagamentoLote} onChange={setPagamentoLote} options={["Não Pago", "Pago", "Parcial"]} />
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {lotePdfExtraido.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: "var(--bg-subtle)",
                      border: "1px solid var(--bd)",
                      borderRadius: "10px",
                      padding: "10px 12px",
                      display: "grid",
                      gridTemplateColumns: "1.4fr 1fr 0.8fr",
                      gap: "10px",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, color: "var(--txt-heading)", fontSize: "13px" }}>{item.nomeCliente}</div>
                      <div className="crm-meta">
                        Passaporte: <strong style={{ color: "var(--txt)" }}>{item.passaporte || "—"}</strong> · Apólice: <strong style={{ color: "var(--status-pago-txt)" }}>{item.numeroApolice || "—"}</strong>
                      </div>
                    </div>
                    <div style={{ fontSize: "11.5px" }}>
                      <div style={{ fontWeight: 700 }}>{item.seguradora}</div>
                      <div style={{ color: "var(--mut)" }}>
                        {fmtData(item.dataInicio)} → {fmtData(item.dataFim)} ({item.diasCobertura}d)
                      </div>
                      {podeVerCustos && item.custoFornecedor > 0 && (
                        <div style={{ color: "var(--status-parcial-txt)", fontSize: "10.5px" }}>Custo: {kz(item.custoFornecedor)}</div>
                      )}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      <input
                        type="number"
                        className="text-input"
                        placeholder={precoVendaLote || "Venda AOA"}
                        value={item.precoVenda}
                        onChange={(e) => {
                          const val = e.target.value;
                          setLotePdfExtraido((prev) => prev.map((p, i) => (i === idx ? { ...p, precoVenda: val } : p)));
                        }}
                      />
                      {podeVerCustos && item.custoFornecedor > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setLotePdfExtraido((prev) =>
                              prev.map((p, i) => (i === idx ? { ...p, precoVenda: String(item.custoFornecedor) } : p))
                            )
                          }
                          title="Aplicar preço de sistema/fornecedor (autorizado pela chefia)"
                          style={{ background: "transparent", border: "none", padding: 0, color: "var(--primary)", fontSize: "10.5px", fontWeight: 700, cursor: "pointer", textAlign: "right" }}
                        >
                          Vender a custo ({kz(item.custoFornecedor)})
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "4px" }}>
                <button type="button" className="sec" onClick={() => setLotePdfExtraido([])}>Cancelar</button>
                <button type="submit" className="pri" disabled={aGuardar}>
                  {aGuardar ? "A registar..." : `Registar ${lotePdfExtraido.length} Apólice(s)`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <VisualizadorDocumento documento={docVisualizar} onFechar={() => setDocVisualizar(null)} />
    </div>
  );
}

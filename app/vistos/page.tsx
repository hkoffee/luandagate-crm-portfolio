"use client";
import { validarNome } from "../../lib/validacaoForm";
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
import { fetchJsonResiliente, lerCacheInstantaneo, guardarCacheInstantaneo } from "@/lib/fetchResiliente";

const PAISES_LABEL: Record<string, string> = {
  AO: "Angola SME",
  FR: "França",
  ES: "Espanha",
  US: "EUA",
  UK: "Reino Unido",
  PT: "Portugal",
  BR: "Brasil",
  AE: "Dubai",
  ZA: "África do Sul",
  BE: "Bélgica",
  HU: "Hungria",
  PVT: "PVT",
};

const kz = (n: number | null | undefined) =>
  !n ? "—" : new Intl.NumberFormat("pt-AO").format(n) + " AOA";

function toTitleCase(str?: string | null): string {
  if (!str) return "";
  return String(str)
    .toLowerCase()
    .replace(/(?:^|\s|-)\S/g, (a) => a.toUpperCase());
}

const fmtData = (d?: string | null) =>
  d ? String(d).slice(0, 10).split("-").reverse().join("/") : "—";

function normalizarDataExcel(val: any): string | null {
  if (val == null || val === "") return null;
  if (typeof val === "number" && val > 20000 && val < 80000) {
    const dt = new Date(Math.round((val - 25569) * 86400 * 1000));
    return isNaN(dt.getTime()) ? null : dt.toISOString().slice(0, 10);
  }
  const s = String(val).trim();
  if (!s || s === "NaT") return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})/);
  if (m) {
    const ano = m[3].length === 2 ? "20" + m[3] : m[3];
    return `${ano}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  }
  const parsed = new Date(s);
  return isNaN(parsed.getTime()) ? null : parsed.toISOString().slice(0, 10);
}

function normalizarStatusVisto(raw: any): string {
  const s = String(raw || "").trim().toLowerCase();
  if (s.includes("conclu")) return "Concluído";
  if (s.includes("recus")) return "Recusado";
  if (s.includes("process")) return "Em Processamento";
  if (s.includes("pagam")) return "Em Pagamento";
  return "Pendente";
}

function normalizarTipoVisto(raw: any): string {
  const s = String(raw || "").trim().toLowerCase();
  if (s.includes("trans")) return "Trânsito";
  if (s.includes("estud")) return "Estudante";
  if (s.includes("trab")) return "Trabalho";
  return "Turístico";
}

export default function VistosPage() {
  const { mostrarToast, confirmar } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [itens, setItens] = useState<any[]>([]);
  const [podeExportarModulo, setPodeExportarModulo] = useState<boolean>(true);
  const [aCarregar, setACarregar] = useState(true);
  const [aImportar, setAImportar] = useState(false);
  const [temaEscuro, setTemaEscuro] = useState(true);
  const [usuario, setUsuario] = useState<{ nome: string; perfil: "supervisor" | "agente" }>({
    nome: "Utilizador",
    perfil: "agente",
  });
  const [podeVerCustos, setPodeVerCustos] = useState(false);

  const [paisAtivo, setPaisAtivo] = useState("TODOS");
  const [statusFiltro, setStatusFiltro] = useState("TODOS");
  const [pagamentoFiltro, setPagamentoFiltro] = useState("TODOS");
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(1);
  const porPagina = 15;

  // Modal Criar / Editar
  const [modalAberto, setModalAberto] = useState(false);
  const [ativo, setAtivo] = useState<any | null>(null);
  const [aGuardar, setAGuardar] = useState(false);
  const [errosForm, setErrosForm] = useState<{ nomeCliente?: string }>({});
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
  const [form, setForm] = useState({
    paisDestino: "AO",
    tipoVisto: "Turístico",
    referencia: "",
    nomeCliente: "",
    passaporte: "",
    pessoaContacto: "",
    contacto: "",
    dataSolicitacao: new Date().toISOString().slice(0, 10),
    documentosRecebidos: false,
    dataEntrevista: "",
    dataViagem: "",
    senhaAcesso: "",
    status: "Pendente",
    pagamentoStatus: "Não Pago",
    precoVenda: "",
    custoFornecedor: "",
    feitoPor: "",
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
    const emCache = lerCacheInstantaneo<any[]>("vistos_lista");
    if (emCache && Array.isArray(emCache)) {
      setItens(emCache);
      setACarregar(false);
    } else if (!silencioso) {
      setACarregar(true);
    }
    try {
      const { data: d } = await fetchJsonResiliente<{ items?: any[] }>("/api/vistos", "vistos_lista");
      const lista = d.items || [];
      setItens(lista);
      guardarCacheInstantaneo("vistos_lista", lista);
    } catch {
      if (!emCache) mostrarToast("Erro ao carregar processos de vistos.", "erro");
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
      const r = await fetch(`/api/vistos/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(patch),
      });
      if (!r.ok) throw new Error();
      mostrarToast("Atualizado!", "sucesso");
    } catch {
      mostrarToast("Falha ao atualizar registo.", "erro");
      carregar();
    }
  }

  async function exportarExcelFiltrado() {
    if (!podeExportarModulo) { if (typeof mostrarToast === "function") mostrarToast("Sem permissão para exportar relatórios ou listas.", "erro"); return; }
    const linhas = filtrados.map((v) => ({
      Codigo: v.codigoInterno,
      Pais: v.paisDestino,
      Referencia: v.referencia || "",
      Requerente: v.nomeCliente,
      Passaporte: v.passaporte || "",
      Tipo: v.tipoVisto,
      Docs_Recebidos: v.documentosRecebidos ? "Sim" : "Não",
      Data_Solicitacao: v.dataSolicitacao ? String(v.dataSolicitacao).slice(0, 10) : "",
      Data_Entrevista: v.dataEntrevista ? String(v.dataEntrevista).slice(0, 10) : "",
      Data_Viagem: v.dataViagem ? String(v.dataViagem).slice(0, 10) : "",
      Pessoa_Contacto: v.pessoaContacto || "",
      Contacto: v.contacto || "",
      Status: v.status,
      Pagamento: v.pagamentoStatus,
      Venda_AOA: v.precoVenda || 0,
      Responsavel: v.feitoPor || "",
      Notas: v.notas || "",
    }));
    const wb = new ExcelJS.Workbook();
    const nomeFolha = paisAtivo === "TODOS" ? "Vistos_Geral" : `Vistos_${paisAtivo}`;
    const ws = wb.addWorksheet(nomeFolha);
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
    a.download = `Vistos_Luandagate_${paisAtivo}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportarExcel(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAImportar(true);
    try {
      const buf = await file.arrayBuffer();
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(buf);
      const registosExtraidos: any[] = [];

      for (const ws of wb.worksheets) {
        const sheetName = ws.name;
        if (sheetName.trim().toLowerCase() === "geral") continue;
        const rows: any[][] = [];
        ws.eachRow({ includeEmpty: false }, (row) => {
          const vals = Array.isArray(row.values) ? row.values.slice(1) : [];
          rows.push(vals.map((v) => (v && typeof v === "object" && "text" in v ? (v as any).text : v ?? "")));
        });
        if (rows.length < 2) continue;

        let headerIdx = 0;
        for (let i = 0; i < Math.min(5, rows.length); i++) {
          const linhaStr = rows[i].map((c) => String(c || "").toLowerCase()).join(" ");
          if (linhaStr.includes("nome completo") || linhaStr.includes("passaporte")) {
            headerIdx = i;
            break;
          }
        }

        const headers = rows[headerIdx].map((h) => String(h || "").trim().toLowerCase());
        const idxNome = headers.findIndex((h) => h.includes("nome"));
        if (idxNome === -1) continue;

        const idxRef = headers.findIndex((h) => h.includes("refer"));
        const idxPass = headers.findIndex((h) => h.includes("passaporte"));
        const idxPessoa = headers.findIndex((h) => h.includes("pessoa"));
        const idxContacto = headers.findIndex((h) => h === "contacto");
        const idxTipo = headers.findIndex((h) => h.includes("tipo"));
        const idxSol = headers.findIndex((h) => h.includes("solicita"));
        const idxDocs = headers.findIndex((h) => h.includes("documentos"));
        const idxEnt = headers.findIndex((h) => h.includes("entrevista"));
        const idxViag = headers.findIndex((h) => h.includes("viagem"));
        const idxsPag = headers.map((h, idx) => (h.startsWith("pagamento") ? idx : -1)).filter((i) => i >= 0);
        const idxStatus = headers.findIndex((h) => h.includes("status"));
        const idxFeito = headers.findIndex((h) => h.includes("feito"));
        const idxNotas = headers.findIndex((h) => h.includes("notas"));
        const idxSenha = headers.findIndex((h) => h.includes("senha"));

        for (let r = headerIdx + 1; r < rows.length; r++) {
          const row = rows[r];
          const nomeCliente = String(row[idxNome] || "").trim();
          if (!nomeCliente || nomeCliente.toLowerCase() === "p" || nomeCliente.toLowerCase() === "nome completo do cliente") {
            continue;
          }

          const pagRaw = idxsPag.map((i) => String(row[i] || "").trim().toLowerCase()).join(" ");
          const notasRaw = idxNotas >= 0 ? String(row[idxNotas] || "").trim() : "";
          const isPago =
            pagRaw.includes("sim") ||
            (notasRaw.toLowerCase().includes("pago") && !notasRaw.toLowerCase().includes("nao pago") && !notasRaw.toLowerCase().includes("não pago"));

          registosExtraidos.push({
            paisDestino: sheetName.trim().toUpperCase(),
            referencia: idxRef >= 0 ? String(row[idxRef] || "").trim() : "",
            nomeCliente,
            passaporte: idxPass >= 0 ? String(row[idxPass] || "").trim() : "",
            pessoaContacto: idxPessoa >= 0 ? String(row[idxPessoa] || "").trim() : "",
            contacto: idxContacto >= 0 ? String(row[idxContacto] || "").trim() : "",
            tipoVisto: idxTipo >= 0 ? normalizarTipoVisto(row[idxTipo]) : "Turístico",
            dataSolicitacao: idxSol >= 0 ? normalizarDataExcel(row[idxSol]) : null,
            documentosRecebidos: idxDocs >= 0 ? String(row[idxDocs] || "").trim().toLowerCase() === "sim" : false,
            dataEntrevista: idxEnt >= 0 ? normalizarDataExcel(row[idxEnt]) : null,
            dataViagem: idxViag >= 0 ? normalizarDataExcel(row[idxViag]) : null,
            senhaAcesso: idxSenha >= 0 ? String(row[idxSenha] || "").trim() : "",
            status: idxStatus >= 0 ? normalizarStatusVisto(row[idxStatus]) : "Pendente",
            pagamentoStatus: isPago ? "Pago" : "Não Pago",
            feitoPor: idxFeito >= 0 ? String(row[idxFeito] || "").trim() : "",
            notas: notasRaw,
          });
        }
      }

      if (registosExtraidos.length === 0) {
        mostrarToast("Nenhum registo válido encontrado no ficheiro Excel.", "erro");
        return;
      }

      const res = await fetch("/api/vistos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ importarLote: registosExtraidos }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.erro || "Falha na importação");

      mostrarToast(
        `Importação concluída: ${data.importados} vistos importados (${data.duplicadosIgnorados} duplicados ignorados).`,
        "sucesso"
      );
      carregar();
    } catch (err: any) {
      mostrarToast(err?.message || "Erro ao ler ficheiro Excel.", "erro");
    } finally {
      setAImportar(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function abrirModalNovo(baseFamiliar?: any) {
    setAtivo(null);
    setConfirmarEliminar(false);
    setForm({
      paisDestino: baseFamiliar?.paisDestino || (paisAtivo !== "TODOS" ? paisAtivo : "AO"),
      tipoVisto: baseFamiliar?.tipoVisto || "Turístico",
      referencia: "",
      nomeCliente: "",
      passaporte: "",
      pessoaContacto: baseFamiliar?.pessoaContacto || "",
      contacto: baseFamiliar?.contacto || "",
      dataSolicitacao: new Date().toISOString().slice(0, 10),
      documentosRecebidos: false,
      dataEntrevista: baseFamiliar?.dataEntrevista ? String(baseFamiliar.dataEntrevista).slice(0, 10) : "",
      dataViagem: baseFamiliar?.dataViagem ? String(baseFamiliar.dataViagem).slice(0, 10) : "",
      senhaAcesso: baseFamiliar?.senhaAcesso || "",
      status: "Pendente",
      pagamentoStatus: "Não Pago",
      precoVenda: baseFamiliar?.precoVenda ? String(baseFamiliar.precoVenda) : "",
      custoFornecedor: baseFamiliar?.custoFornecedor ? String(baseFamiliar.custoFornecedor) : "",
      feitoPor: usuario.nome,
      notas: "",
    });
    setModalAberto(true);
  }

  function abrirModalEditar(v: any) {
    setAtivo(v);
    setConfirmarEliminar(false);
    setForm({
      paisDestino: v.paisDestino || "AO",
      tipoVisto: v.tipoVisto || "Turístico",
      referencia: v.referencia || "",
      nomeCliente: v.nomeCliente || "",
      passaporte: v.passaporte || "",
      pessoaContacto: v.pessoaContacto || "",
      contacto: v.contacto || "",
      dataSolicitacao: v.dataSolicitacao ? String(v.dataSolicitacao).slice(0, 10) : "",
      documentosRecebidos: Boolean(v.documentosRecebidos),
      dataEntrevista: v.dataEntrevista ? String(v.dataEntrevista).slice(0, 10) : "",
      dataViagem: v.dataViagem ? String(v.dataViagem).slice(0, 10) : "",
      senhaAcesso: v.senhaAcesso || "",
      status: v.status || "Pendente",
      pagamentoStatus: v.pagamentoStatus || "Não Pago",
      precoVenda: v.precoVenda ? String(v.precoVenda) : "",
      custoFornecedor: v.custoFornecedor ? String(v.custoFornecedor) : "",
      feitoPor: v.feitoPor || "",
      notas: v.notas || "",
    });
    setModalAberto(true);
  }

  async function guardarVisto(e: React.FormEvent) {
    e.preventDefault();
    const novosErros: { nomeCliente?: string } = {};
    const errCliente = validarNome(form.nomeCliente, "o nome completo do requerente");
    if (errCliente) novosErros.nomeCliente = errCliente;
    setErrosForm(novosErros);
    if (Object.keys(novosErros).length > 0) {
      mostrarToast(Object.values(novosErros).join(" "), "erro");
      return;
    }
    setAGuardar(true);
    try {
      const url = ativo ? `/api/vistos/${ativo.id}` : "/api/vistos";
      const method = ativo ? "PATCH" : "POST";
      const r = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(form),
      });
      if (!r.ok) throw new Error("Erro ao guardar processo de visto.");
      mostrarToast(ativo ? "Processo atualizado!" : "Processo de visto registado!", "sucesso");
      setModalAberto(false);
      carregar();
    } catch (err: any) {
      mostrarToast(err?.message || "Falha ao guardar.", "erro");
    } finally {
      setAGuardar(false);
    }
  }

  async function eliminarVisto() {
    if (!ativo) return;
    setAGuardar(true);
    try {
      const r = await fetch(`/api/vistos/${ativo.id}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      if (!r.ok) throw new Error("Falha ao eliminar.");
      mostrarToast("Processo eliminado.", "sucesso");
      setModalAberto(false);
      carregar();
    } catch {
      mostrarToast("Erro ao eliminar processo.", "erro");
    } finally {
      setAGuardar(false);
    }
  }

  const { contadoresPais, metricas, filtrados } = useMemo(() => {
    const porPais: Record<string, number> = {};
    let emCurso = 0;
    let concluidos = 0;
    let naoPagos = 0;

    for (const v of itens) {
      const p = v.paisDestino || "OUT";
      porPais[p] = (porPais[p] || 0) + 1;
      if (v.status === "Concluído") concluidos++;
      else if (v.status !== "Recusado") emCurso++;
      if (v.pagamentoStatus !== "Pago") naoPagos++;
    }

    const termo = busca.trim().toLowerCase();
    const lista = itens.filter((v) => {
      if (paisAtivo !== "TODOS" && v.paisDestino !== paisAtivo) return false;
      if (statusFiltro !== "TODOS" && v.status !== statusFiltro) return false;
      if (pagamentoFiltro !== "TODOS" && v.pagamentoStatus !== pagamentoFiltro) return false;
      if (!termo) return true;
      return [
        v.codigoInterno,
        v.nomeCliente,
        v.passaporte,
        v.referencia,
        v.pessoaContacto,
        v.contacto,
        v.feitoPor,
      ]
        .filter(Boolean)
        .some((x) => String(x).toLowerCase().includes(termo));
    });

    return {
      contadoresPais: porPais,
      metricas: { total: itens.length, emCurso, concluidos, naoPagos },
      filtrados: lista,
    };
  }, [itens, paisAtivo, statusFiltro, pagamentoFiltro, busca]);

  useEffect(() => {
    setPagina(1);
  }, [paisAtivo, statusFiltro, pagamentoFiltro, busca]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / porPagina));
  const paginados = filtrados.slice((pagina - 1) * porPagina, pagina * porPagina);

  const paisesOrdenados = useMemo(() => {
    const chaves = Object.keys(contadoresPais);
    const base = chaves.length > 0 ? chaves : ["AO", "FR", "ES", "US", "UK", "PT", "BR", "AE"];
    return base.sort((a, b) => (contadoresPais[b] || 0) - (contadoresPais[a] || 0));
  }, [contadoresPais]);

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
      <BarraSuperior nome={usuario.nome} perfil={usuario.perfil} temaEscuro={temaEscuro} onAlternarTema={alternarTema} placeholderBusca="Pesquisar PNR, passaporte..." />

      <main className="view-container" style={{ flex: 1, paddingBottom: "60px", display: "flex", flexDirection: "column", gap: "16px" }}>
        {/* Seletor Contextual de Unidade Operacional */}
        <div className="servicos-pills-mobile-only" style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "10px", flexWrap: "wrap" }}>
          <Link href="/vistos" style={{ textDecoration: "none", padding: "5px 12px", borderRadius: "999px", fontSize: "11.5px", fontWeight: 700, border: "1px solid #38bdf8", background: "rgba(56, 189, 248, 0.14)", color: "var(--primary)" }}>
            Vistos Consulares
          </Link>
          <Link href="/seguros" style={{ textDecoration: "none", padding: "5px 12px", borderRadius: "999px", fontSize: "11.5px", fontWeight: 700, border: "1px solid var(--bd)", background: "var(--card)", color: "var(--mut)" }}>
            Seguros de Viagem
          </Link>
          <Link href="/hoteis" style={{ textDecoration: "none", padding: "5px 12px", borderRadius: "999px", fontSize: "11.5px", fontWeight: 700, border: "1px solid var(--bd)", background: "var(--card)", color: "var(--mut)" }}>
            Reservas de Hotéis
          </Link>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "14px" }}>
          <div>
            <div style={{ fontSize: "11px", fontWeight: 800, color: "var(--primary)", textTransform: "uppercase", letterSpacing: "0.8px" }}>
              Departamento Consular · Espaço Separado
            </div>
            <h1 style={{ margin: "2px 0 0", fontSize: "24px", fontWeight: 800, color: "var(--txt-heading)" }}>
              Gestão de Vistos Consulares
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: "13px", color: "var(--mut)" }}>
              Controlo de processos SME Angola, Schengen, EUA, Reino Unido e demais destinos.
            </p>
          </div>

          <div className="vistos-top-actions" style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleImportarExcel}
              style={{ display: "none" }}
            />
            <button
              type="button"
              className="sec"
              onClick={exportarExcelFiltrado}
              disabled={filtrados.length === 0}
              style={{ height: "34px", borderRadius: "9px", fontSize: "12px", fontWeight: 700 }}
            ><span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg><span>Exportar Excel</span></span></button>
            <button
              type="button"
              className="sec"
              disabled={aImportar}
              onClick={() => fileInputRef.current?.click()}
              style={{ height: "34px", borderRadius: "9px", fontSize: "12px", fontWeight: 700 }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg><span>{aImportar ? "A importar Excel..." : "Importar Excel"}</span></span>
            </button>
            <button
              type="button"
              className="pri"
              onClick={() => abrirModalNovo()}
              style={{ height: "34px", borderRadius: "9px", fontSize: "12px", fontWeight: 700 }}
            >
              + Novo Processo de Visto
            </button>
          </div>
        </div>

        {/* KPIs */}
        <section className="vistos-kpi-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "12px" }}>
          <div onClick={() => { setStatusFiltro("TODOS"); setPagamentoFiltro("TODOS"); }} style={{ cursor: "pointer", background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "15px 18px" }}>
            <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>Total de Processos</div>
            <div style={{ fontSize: "20px", letterSpacing: "-0.3px", fontWeight: 800, fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", color: "var(--txt-heading)", marginTop: "4px" }}>{metricas.total}</div>
            <div className="crm-meta">{paisesOrdenados.length} destinos registados</div>
          </div>
          <div onClick={() => setStatusFiltro("Pendente")} style={{ cursor: "pointer", background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "15px 18px" }}>
            <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--status-parcial-txt)", textTransform: "uppercase" }}>Em Curso / Pendentes</div>
            <div style={{ fontSize: "20px", letterSpacing: "-0.3px", fontWeight: 800, fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", color: "var(--status-parcial-txt)", marginTop: "4px" }}>{metricas.emCurso}</div>
            <div className="crm-meta">Aguardam entrevista, SME ou emissão</div>
          </div>
          <div onClick={() => setStatusFiltro("Concluído")} style={{ cursor: "pointer", background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "15px 18px" }}>
            <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--status-pago-txt)", textTransform: "uppercase" }}>Concluídos</div>
            <div style={{ fontSize: "20px", letterSpacing: "-0.3px", fontWeight: 800, fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", color: "var(--status-pago-txt)", marginTop: "4px" }}>{metricas.concluidos}</div>
            <div className="crm-meta">Processos finalizados</div>
          </div>
          <div onClick={() => setPagamentoFiltro("Não Pago")} style={{ cursor: "pointer", background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "15px 18px" }}>
            <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--status-pendente-txt)", textTransform: "uppercase" }}>Por Liquidar</div>
            <div style={{ fontSize: "20px", letterSpacing: "-0.3px", fontWeight: 800, fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", color: "var(--status-pendente-txt)", marginTop: "4px" }}>{metricas.naoPagos}</div>
            <div className="crm-meta">Clique para filtrar não pagos</div>
          </div>
        </section>

        {/* Abas por País + Pesquisa */}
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
          {/* Linha 1: Abas de Destino em 1 linha limpa */}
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
              onClick={() => setPaisAtivo("TODOS")}
             className={`filter-pill-btn${paisAtivo === "TODOS" ? " active" : ""}`}>
              <span>Todos</span>
              <span className="filter-pill-badge">
                {itens.length}
              </span>
            </button>

            {paisesOrdenados.map((p) => {
              const ativoTab = paisAtivo === p;
              const qtd = contadoresPais[p] || 0;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPaisAtivo(p)}
                 className={`filter-pill-btn${ativoTab ? " active" : ""}`}>
                  <span>{PAISES_LABEL[p] || p}</span>
                  <span className="filter-pill-badge">
                    {qtd}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Linha 2: Pesquisa com lupa + Filtros de Estado e Pagamento */}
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
                placeholder="Pesquisar requerente, passaporte, referência consular ou contacto..."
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
                { value: "Pendente", label: "Pendente" },
                { value: "Em Processamento", label: "Em Processamento" },
                { value: "Em Pagamento", label: "Em Pagamento" },
                { value: "Concluído", label: "Concluído" },
                { value: "Recusado", label: "Recusado" },
              ]}
              style={{ width: "auto", height: "34px", minWidth: "170px", background: "var(--bg-subtle)", border: "1px solid var(--bd)", borderRadius: "9px", padding: "0 10px", color: "var(--txt-heading)", fontSize: "12px", fontWeight: 600 }}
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

            {(paisAtivo !== "TODOS" || statusFiltro !== "TODOS" || pagamentoFiltro !== "TODOS" || busca) && (
              <button
                type="button"
                className="sec"
                onClick={() => {
                  setPaisAtivo("TODOS");
                  setStatusFiltro("TODOS");
                  setPagamentoFiltro("TODOS");
                  setBusca("");
                }}
                style={{ height: "34px", padding: "0 12px", fontSize: "11.5px", fontWeight: 700, color: "var(--primary)" }}
              >
                Limpar filtros
              </button>
            )}
          </div>
        </section>

        {/* Tabela */}
        <div className="data-table-card" style={{ scrollMarginTop: "80px" }}>
          <div className="vistos-table-desktop" style={{ overflowX: "auto", maxHeight: "72vh", overflowY: "auto" }}>
            <table className="data-table" style={{ borderCollapse: "separate", borderSpacing: 0 }}>
              <thead>
                <tr>
                  <th style={{ position: "sticky", top: 0, zIndex: 3, background: "var(--card)", boxShadow: "inset 0 -1px 0 var(--bd)", minWidth: "105px", whiteSpace: "nowrap" }}>Cód / País</th>
                  <th style={{ position: "sticky", top: 0, zIndex: 3, background: "var(--card)", boxShadow: "inset 0 -1px 0 var(--bd)" }}>Requerente &amp; Passaporte</th>
                  <th style={{ position: "sticky", top: 0, zIndex: 3, background: "var(--card)", boxShadow: "inset 0 -1px 0 var(--bd)" }}>Referência / Portal</th>
                  <th style={{ position: "sticky", top: 0, zIndex: 3, background: "var(--card)", boxShadow: "inset 0 -1px 0 var(--bd)" }}>Tipo / Datas</th>
                  <th style={{ position: "sticky", top: 0, zIndex: 3, background: "var(--card)", boxShadow: "inset 0 -1px 0 var(--bd)" }}>Contacto / Solicitante</th>
                  <th style={{ position: "sticky", top: 0, zIndex: 3, background: "var(--card)", boxShadow: "inset 0 -1px 0 var(--bd)" }}>Status (1-Clique)</th>
                  <th style={{ position: "sticky", top: 0, zIndex: 3, background: "var(--card)", boxShadow: "inset 0 -1px 0 var(--bd)" }}>Pagamento</th>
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
                      <td><div className="skeleton" style={{ height: "14px", width: "80%", borderRadius: "6px" }} /></td>
                      <td><div className="skeleton" style={{ height: "14px", width: "60px", borderRadius: "6px" }} /></td>
                    </tr>
                  ))
                ) : paginados.length === 0 ? (
                  <tr><td colSpan={8} style={{ padding: 0 }}><EmptyState icone="search" titulo="Nenhum processo de visto encontrado" descricao="Ajusta os filtros ou pesquisa para visualizar outros processos." /></td></tr>
                ) : (
                  paginados.map((v) => {
                    const isUrl = typeof v.referencia === "string" && v.referencia.startsWith("http");
                    return (
                      <tr key={v.id} onClick={() => abrirModalEditar(v)} style={{ cursor: "pointer" }}>
                        <td style={{ whiteSpace: "nowrap" }}>
                          <div style={{ fontWeight: 800, color: "var(--txt-heading)", fontSize: "12px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{v.codigoInterno}</div>
                          <span style={{ fontSize: "10.5px", fontWeight: 700, padding: "2px 6px", borderRadius: "4px", background: "var(--pri-light)", color: "var(--primary)" }}>
                            {v.paisDestino}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, color: "var(--txt-heading)", display: "flex", alignItems: "center", gap: "6px" }}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setAlvo360({ nome: v.nomeCliente, passaporte: v.passaporte, contacto: v.contacto });
                              }}
                              title="Abrir Visão 360º do cliente"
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
                              {toTitleCase(v.nomeCliente)}
                            </button>
                            {v.documentosRecebidos && (
                              <span title="Documentos Recebidos" style={{ fontSize: "10px", fontWeight: 800, padding: "1px 5px", borderRadius: "4px", background: "rgba(52, 211, 153, 0.14)", color: "var(--status-pago-txt)" }}>
                                DOCS OK
                              </span>
                            )}
                          </div>
                          <div className="crm-meta">
                            Passaporte: <strong style={{ color: "var(--txt)" }}>{v.passaporte || "—"}</strong>
                          </div>
                        </td>
                        <td style={{ maxWidth: "210px", fontSize: "12px" }} onClick={(e) => e.stopPropagation()}>
                          {isUrl ? (
                            <a
                              href={v.referencia}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: "var(--primary)", fontWeight: 700, textDecoration: "none", fontSize: "11.5px" }}
                            >
                              Abrir Portal Consular ↗
                            </a>
                          ) : (
                            <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {v.referencia || "—"}
                            </div>
                          )}
                          {v.senhaAcesso && (
                            <div style={{ fontSize: "10.5px", color: "var(--status-parcial-txt)", marginTop: "2px" }}>
                              Senha: <strong>{v.senhaAcesso}</strong>
                            </div>
                          )}
                        </td>
                        <td>
                          <div style={{ fontSize: "12px", fontWeight: 600 }}>{v.tipoVisto}</div>
                          <div className="crm-meta">
                            {v.dataEntrevista ? `Entrev.: ${fmtData(v.dataEntrevista)}` : v.dataViagem ? `Viagem: ${fmtData(v.dataViagem)}` : `Sol.: ${fmtData(v.dataSolicitacao)}`}
                          </div>
                        </td>
                        <td>
                          {v.pessoaContacto ? (
                            <>
                              <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--txt-heading)" }}>{toTitleCase(v.pessoaContacto)}</div>
                              <div className="crm-meta">{v.contacto || v.feitoPor || ""}</div>
                            </>
                          ) : (
                            <>
                              <div style={{ fontSize: "12px", color: "var(--txt)" }}>{v.contacto || v.feitoPor || "—"}</div>
                              {v.contacto && v.feitoPor && <div className="crm-meta">{v.feitoPor}</div>}
                            </>
                          )}
                        </td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <SelectCustom
                            className=""
                            value={v.status}
                            onChange={(val) => atualizacaoRapida(v.id, { status: val })}
                            options={["Pendente", "Em Processamento", "Em Pagamento", "Concluído", "Recusado"]}
                            style={{
                              width: "auto",
                              height: "27px",
                              minWidth: "148px",
                              borderRadius: "999px",
                              padding: "0 10px",
                              fontSize: "11px",
                              fontWeight: 700,
                              border: "1px solid var(--bd)",
                              background: v.status === "Concluído" ? "var(--status-pago-bg)" : v.status === "Recusado" ? "var(--status-pendente-bg)" : "var(--input-bg)",
                              color: v.status === "Concluído" ? "var(--status-pago-txt)" : v.status === "Recusado" ? "var(--status-pendente-txt)" : "var(--txt-heading)",
                            }}
                          />
                        </td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() =>
                              atualizacaoRapida(v.id, {
                                pagamentoStatus: v.pagamentoStatus === "Pago" ? "Não Pago" : "Pago",
                              })
                            }
                            className={`badge-status ${v.pagamentoStatus === "Pago" ? "status-pago" : "status-pendente"}`}
                            style={{ cursor: "pointer", border: "none" }}
                            title="Clique para alternar Pago / Não Pago"
                          >
                            <span className="status-dot" />
                            <span>{v.pagamentoStatus}</span>
                          </button>
                          {v.precoVenda > 0 && <div style={{ fontSize: "11px", color: "var(--mut)", marginTop: "2px" }}>{kz(v.precoVenda)}</div>}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <button type="button" className="sec" onClick={(e) => { e.stopPropagation(); abrirModalEditar(v); }} style={{ height: "28px", padding: "0 10px", fontSize: "11px" }}>
                            Gerir
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
            <GavetaPerfil360 alvo={alvo360} onFechar={() => setAlvo360(null)} />
          </div>

          <div className="vistos-cards-mobile">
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
                icone="search"
                titulo="Nenhum processo de visto encontrado"
                descricao="Ajusta os filtros ou pesquisa para visualizar outros processos."
              />
            ) : (
              paginados.map((vItem) => {
                const isUrl = typeof vItem.referencia === "string" && vItem.referencia.startsWith("http");
                const dataResumo = vItem.dataEntrevista
                  ? `Entrev.: ${fmtData(vItem.dataEntrevista)}`
                  : vItem.dataViagem
                  ? `Viagem: ${fmtData(vItem.dataViagem)}`
                  : `Sol.: ${fmtData(vItem.dataSolicitacao)}`;

                return (
                  <div
                    key={vItem.id}
                    onClick={() => abrirModalEditar(vItem)}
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
                        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px" }}>
                          <span style={{ fontWeight: 800, color: "var(--txt-heading)", fontSize: "13.5px" }}>
                            {toTitleCase(vItem.nomeCliente)}
                          </span>
                          {vItem.documentosRecebidos && (
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: 800,
                                padding: "1px 5px",
                                borderRadius: "4px",
                                background: "rgba(52, 211, 153, 0.14)",
                                color: "var(--status-pago-txt)",
                              }}
                            >
                              DOCS OK
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: "11.5px", color: "var(--mut)", marginTop: "3px" }}>
                          Passaporte: <strong style={{ color: "var(--txt)" }}>{vItem.passaporte || "—"}</strong>
                        </div>
                      </div>

                      <div style={{ textAlign: "right", flexShrink: 0 }}>
                        <div style={{ fontWeight: 800, color: "var(--txt-heading)", fontSize: "12px" }}>
                          {vItem.codigoInterno}
                        </div>
                        <span
                          style={{
                            display: "inline-block",
                            marginTop: "2px",
                            fontSize: "10.5px",
                            fontWeight: 700,
                            padding: "2px 6px",
                            borderRadius: "4px",
                            background: "var(--pri-light)",
                            color: "var(--primary)",
                          }}
                        >
                          {vItem.paisDestino}
                        </span>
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
                      <div style={{ minWidth: 0 }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                          Referência / Portal
                        </div>
                        {isUrl ? (
                          <a
                            href={vItem.referencia}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: "var(--primary)", fontWeight: 700, textDecoration: "none", display: "inline-block", marginTop: "2px" }}
                          >
                            Abrir Portal ↗
                          </a>
                        ) : (
                          <div style={{ fontWeight: 600, color: "var(--txt)", marginTop: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {vItem.referencia || "—"}
                          </div>
                        )}
                        {vItem.senhaAcesso && (
                          <div style={{ fontSize: "10.5px", color: "var(--status-parcial-txt)", marginTop: "2px" }}>
                            Senha: <strong>{vItem.senhaAcesso}</strong>
                          </div>
                        )}
                      </div>

                      <div style={{ textAlign: "right", minWidth: 0 }}>
                        <div style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                          Tipo / Data
                        </div>
                        <div style={{ fontWeight: 700, color: "var(--txt-heading)", marginTop: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {vItem.tipoVisto}
                        </div>
                        <div style={{ fontSize: "11px", color: "var(--mut)", marginTop: "2px" }}>
                          {dataResumo}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", fontSize: "11.5px" }}>
                      <div style={{ minWidth: 0, color: "var(--mut)" }}>
                        <span style={{ fontWeight: 600, color: "var(--txt)" }}>
                          {toTitleCase(vItem.pessoaContacto || vItem.contacto || vItem.feitoPor || "—")}
                        </span>
                        {vItem.pessoaContacto && (vItem.contacto || vItem.feitoPor) && (
                          <span> · {vItem.contacto || vItem.feitoPor}</span>
                        )}
                      </div>

                      <button
                        type="button"
                        className="sec"
                        onClick={(e) => {
                          e.stopPropagation();
                          abrirModalEditar(vItem);
                        }}
                        style={{ height: "26px", padding: "0 10px", fontSize: "11px", flexShrink: 0 }}
                      >
                        Gerir
                      </button>
                    </div>

                    <div
                      style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", paddingTop: "4px", borderTop: "1px solid var(--bd)" }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <SelectCustom
                        className=""
                        value={vItem.status}
                        onChange={(val) => atualizacaoRapida(vItem.id, { status: val })}
                        options={["Pendente", "Em Processamento", "Em Pagamento", "Concluído", "Recusado"]}
                        style={{
                          width: "auto",
                          height: "28px",
                          maxWidth: "165px",
                          flex: "1 1 130px",
                          borderRadius: "999px",
                          padding: "0 10px",
                          fontSize: "11px",
                          fontWeight: 700,
                          border: "1px solid var(--bd)",
                          background: vItem.status === "Concluído" ? "var(--status-pago-bg)" : vItem.status === "Recusado" ? "var(--status-pendente-bg)" : "var(--input-bg)",
                          color: vItem.status === "Concluído" ? "var(--status-pago-txt)" : vItem.status === "Recusado" ? "var(--status-pendente-txt)" : "var(--txt-heading)",
                        }}
                      />

                      <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                        {vItem.precoVenda > 0 && (
                          <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                            {kz(vItem.precoVenda)}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            atualizacaoRapida(vItem.id, {
                              pagamentoStatus: vItem.pagamentoStatus === "Pago" ? "Não Pago" : "Pago",
                            })
                          }
                          className={`badge-status ${vItem.pagamentoStatus === "Pago" ? "status-pago" : "status-pendente"}`}
                          style={{ cursor: "pointer", border: "none", padding: "5px 10px", fontSize: "11px" }}
                        >
                          <span className="status-dot" />
                          <span>{vItem.pagamentoStatus}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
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
              maxWidth: "680px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.55)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: "var(--txt-heading)" }}>
                  {ativo ? `Processo ${ativo.codigoInterno} · ${ativo.paisDestino}` : "Novo Processo de Visto"}
                </h2>
                {ativo && (
                  <button
                    type="button"
                    onClick={() => abrirModalNovo(ativo)}
                    style={{ marginTop: "4px", background: "transparent", border: "none", padding: 0, color: "var(--primary)", fontSize: "11.5px", fontWeight: 700, cursor: "pointer" }}
                  >
                    + Duplicar dados para familiar / acompanhante
                  </button>
                )}
              </div>
              <button type="button" className="sec" onClick={fecharModalSeguro} style={{ height: "30px", padding: "0 10px" }}>✕</button>
            </div>

            <form onSubmit={guardarVisto} noValidate style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {/* Secção 1: Requerente & Destino */}
              <div style={{ background: "var(--bg-subtle)", border: "1px solid var(--bd)", borderRadius: "10px", padding: "12px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div style={{ gridColumn: "1 / -1", fontSize: "10.5px", fontWeight: 800, color: "var(--primary)", textTransform: "uppercase", letterSpacing: "0.6px" }}>
                  1. Requerente &amp; Destino
                </div>
                <div>
                  <label className="crm-meta-bold">País de Destino *</label>
                  <SelectCustom
                    searchable
                    value={form.paisDestino}
                    onChange={(val) => setForm({ ...form, paisDestino: val })}
                    options={Object.entries(PAISES_LABEL).map(([sigla, nome]) => ({ value: sigla, label: `${sigla} — ${nome}` }))}
                  />
                </div>
                <div>
                  <label className="crm-meta-bold">Tipo de Visto</label>
                  <SelectCustom value={form.tipoVisto} onChange={(val) => setForm({ ...form, tipoVisto: val })} options={["Turístico", "Trânsito", "Estudante", "Trabalho"]} />
                </div>
                <div style={{ gridColumn: "1 / -1" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2px" }}>
                    <label className="crm-meta-bold" style={{ marginBottom: 0 }}>Nome Completo do Requerente *</label>
                    {form.nomeCliente.trim() && (
                      <button
                        type="button"
                        onClick={() => setAlvo360({ nome: form.nomeCliente, passaporte: form.passaporte, contacto: form.contacto })}
                        style={{ background: "transparent", border: "none", padding: 0, fontSize: "11px", fontWeight: 700, color: "var(--primary)", cursor: "pointer" }}
                      >
                        🌐 Visão 360º ↗
                      </button>
                    )}
                  </div>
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
                <div style={{ display: "flex", alignItems: "center", paddingTop: "18px" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", fontWeight: 700, color: "var(--txt-heading)", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={form.documentosRecebidos}
                      onChange={(e) => setForm({ ...form, documentosRecebidos: e.target.checked })}
                    />
                    <span>Documentação física/digital recebida</span>
                  </label>
                </div>
              </div>

              {/* Secção 2: Tramitação Consular & Datas */}
              <div style={{ background: "var(--bg-subtle)", border: "1px solid var(--bd)", borderRadius: "10px", padding: "12px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div style={{ gridColumn: "1 / -1", fontSize: "10.5px", fontWeight: 800, color: "var(--primary)", textTransform: "uppercase", letterSpacing: "0.6px" }}>
                  2. Tramitação Consular &amp; Datas
                </div>
                <div>
                  <label className="crm-meta-bold">Referência Consular / SME / Link</label>
                  <input className="text-input" value={form.referencia} onChange={(e) => setForm({ ...form, referencia: e.target.value })} />
                </div>
                <div>
                  <label className="crm-meta-bold">Senha / Código Portal (US/UK)</label>
                  <input className="text-input" value={form.senhaAcesso} onChange={(e) => setForm({ ...form, senhaAcesso: e.target.value })} />
                </div>
                <div>
                  <label className="crm-meta-bold">Pessoa de Contacto / Empresa</label>
                  <input className="text-input" value={form.pessoaContacto} onChange={(e) => setForm({ ...form, pessoaContacto: e.target.value })} />
                </div>
                <div>
                  <label className="crm-meta-bold">Telefone / WhatsApp</label>
                  <input className="text-input" value={form.contacto} onChange={(e) => setForm({ ...form, contacto: e.target.value })} />
                </div>
                <div>
                  <label className="crm-meta-bold">Data de Entrevista</label>
                  <DatePickerCustom value={form.dataEntrevista} onChange={(val) => setForm({ ...form, dataEntrevista: val })} />
                </div>
                <div>
                  <label className="crm-meta-bold">Data Prevista de Viagem</label>
                  <DatePickerCustom value={form.dataViagem} onChange={(val) => setForm({ ...form, dataViagem: val })} />
                </div>
              </div>

              {/* Secção 3: Estado & Financeiro */}
              <div style={{ background: "var(--bg-subtle)", border: "1px solid var(--bd)", borderRadius: "10px", padding: "12px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div style={{ gridColumn: "1 / -1", fontSize: "10.5px", fontWeight: 800, color: "var(--primary)", textTransform: "uppercase", letterSpacing: "0.6px" }}>
                  3. Estado, Financeiro &amp; Notas
                </div>
                <div>
                  <label className="crm-meta-bold">Status do Processo</label>
                  <SelectCustom value={form.status} onChange={(val) => setForm({ ...form, status: val })} options={["Pendente", "Em Processamento", "Em Pagamento", "Concluído", "Recusado"]} />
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
                    <label className="crm-meta-bold">Custo Consular / Fornecedor (AOA)</label>
                    <input type="number" className="text-input" value={form.custoFornecedor} onChange={(e) => setForm({ ...form, custoFornecedor: e.target.value })} />
                  </div>
                )}
                <div style={{ gridColumn: "1 / -1" }}>
                  <label className="crm-meta-bold">Responsável pelo Processo</label>
                  <input className="text-input" value={form.feitoPor} onChange={(e) => setForm({ ...form, feitoPor: e.target.value })} />
                </div>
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
                    <button type="button" onClick={eliminarVisto} disabled={aGuardar} style={{ background: "#ef4444", color: "#fff", border: "none", borderRadius: "8px", padding: "7px 12px", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}>
                      Confirmar Eliminação
                    </button>
                  )}
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button type="button" className="sec" onClick={fecharModalSeguro}>Cancelar</button>
                  <button type="submit" className="pri" disabled={aGuardar}>{aGuardar ? "A guardar..." : "Guardar Processo"}</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

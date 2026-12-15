"use client";
import { validarNome, validarTelefone } from "../../lib/validacaoForm";
import GavetaPerfil360, { type AlvoPerfil360 } from "@/components/GavetaPerfil360";
import BarraSuperior from "@/components/BarraSuperior";
import SelectCustom from "@/components/SelectCustom";
import DatePickerCustom from "@/components/DatePickerCustom";
import ExcelJS from "exceljs";
/* eslint-disable @typescript-eslint/no-explicit-any */
import EmptyState from "@/components/EmptyState";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import MenuUtilizador from "@/components/MenuUtilizador";
import Notificacoes from "@/components/Notificacoes";
import VisualizadorDocumento, { DocumentoVisualizacao } from "@/components/VisualizadorDocumento";
import { useToast } from "@/components/ToastProvider";
import { fetchJsonResiliente, lerCacheInstantaneo, guardarCacheInstantaneo } from "@/lib/fetchResiliente";

const kz = (n: number | null | undefined) =>
  !n ? "—" : new Intl.NumberFormat("pt-AO").format(n) + " AOA";
const fmtData = (d?: string | null) =>
  d ? String(d).slice(0, 10).split("-").reverse().join("/") : "—";

function calcularNoites(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 1;
  const d1 = new Date(`${checkIn}T00:00:00`);
  const d2 = new Date(`${checkOut}T00:00:00`);
  if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return 1;
  const diff = Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff);
}

function diasParaCheckIn(checkIn?: string | null): number | null {
  if (!checkIn) return null;
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const dt = new Date(`${String(checkIn).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return null;
  return Math.round((dt.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
}

async function extrairTextoPdf(file: File): Promise<string> {
  if (typeof window === "undefined") return "";
  if (!(window as any).pdfjsLib) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Falha ao carregar leitor PDF"));
      document.head.appendChild(script);
    });
  }
  const lib = (window as any).pdfjsLib;
  if (lib?.GlobalWorkerOptions) {
    lib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  }
  const buf = await file.arrayBuffer();
  const pdf = await lib.getDocument({ data: buf }).promise;
  let texto = "";
  const totalPaginas = Math.min(pdf.numPages, 4);
  for (let p = 1; p <= totalPaginas; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    texto += content.items.map((it: any) => it.str).join(" ") + "\n";
  }
  return texto;
}

function parseDataTexto(str: string): string {
  const meses: Record<string, string> = {
    jan: "01", janeiro: "01", january: "01",
    fev: "02", fevereiro: "02", feb: "02", february: "02",
    mar: "03", marco: "03", março: "03", march: "03",
    abr: "04", abril: "04", apr: "04", april: "04",
    mai: "05", maio: "05", may: "05",
    jun: "06", junho: "06", june: "06",
    jul: "07", julho: "07", july: "07",
    ago: "08", agosto: "08", aug: "08", august: "08",
    set: "09", setembro: "09", sep: "09", september: "09",
    out: "10", outubro: "10", oct: "10", october: "10",
    nov: "11", novembro: "11", november: "11",
    dez: "12", dezembro: "12", dec: "12", december: "12",
  };
  const mPt = str.match(/\b([0-3]?[0-9])\s+(?:de\s+)?([a-zç]+)\s+(?:de\s+)?(202[0-9])\b/i);
  if (mPt) {
    const mm = meses[mPt[2].toLowerCase()];
    if (mm) return `${mPt[3]}-${mm}-${mPt[1].padStart(2, "0")}`;
  }
  const mEn = str.match(/\b([a-z]+)\s+([0-3]?[0-9]),?\s+(202[0-9])\b/i);
  if (mEn) {
    const mm = meses[mEn[1].toLowerCase()];
    if (mm) return `${mEn[3]}-${mm}-${mEn[2].padStart(2, "0")}`;
  }
  return "";
}

function interpretarVoucherHotel(texto: string) {
  const limpo = texto.replace(/\s+/g, " ").trim();

  // Localizador Booking (ex: 4768.985.283 ou 4829104821)
  const mBookingNum = limpo.match(/(?:N[úu]mero\s+de\s+confirma[çc][ãa]o|Confirmation\s+number|Booking\s*(?:ID|number|ref))[:\s#.-]*([0-9][0-9.]{6,16})/i);
  const mAlfa = limpo.match(/(?:Localizador|Reserva\s*N[ºo.]?|Reference)[:\s#-]*([A-Z0-9-]{5,16})/i);
  let localizador = "";
  if (mBookingNum) {
    localizador = mBookingNum[1].replace(/\.$/g, "");
  } else if (mAlfa && !/^(CONFIRMATION|BOOKING|NUMBER|HOTEL|CHECK)$/i.test(mAlfa[1])) {
    localizador = mAlfa[1].toUpperCase();
  }

  // Datas ISO, DD/MM/YYYY ou por extenso (PT/EN) para qualquer ano 2020-2029
  const datasIso = Array.from(limpo.matchAll(/\b(202[0-9]-[0-1][0-9]-[0-3][0-9])\b/g)).map((m) => m[1]);
  const datasBr = Array.from(limpo.matchAll(/\b([0-3][0-9])[\/.-]([0-1][0-9])[\/.-](202[0-9])\b/g)).map(
    (m) => `${m[3]}-${m[2]}-${m[1]}`
  );
  const datasExtenso = Array.from(
    limpo.matchAll(/\b(?:[0-3]?[0-9]\s+(?:de\s+)?[a-zç]+\s+(?:de\s+)?202[0-9]|[a-z]+\s+[0-3]?[0-9],?\s+202[0-9])\b/gi)
  )
    .map((m) => parseDataTexto(m[0]))
    .filter(Boolean);

  const todasDatas = Array.from(new Set([...datasIso, ...datasBr, ...datasExtenso]));
  const checkIn = todasDatas[0] || "";
  const checkOut = todasDatas[1] || "";

  // Nome do Hotel (Booking coloca entre o PIN/Confirmação e "Endereço:" / "Address:")
  const mHotel =
    limpo.match(/(?:PIN[:\s]*[0-9]{4}\s+|Booking\.com\s+Confirmation\s+|Confirma[çc][ãa]o\s+de\s+reserva\s+)([A-ZÀ-Ú0-9][^:]{3,65}?)(?=\s+(?:Endere[çc]o|Address|Telefone|Phone|Check-in|Entrada))/i) ||
    limpo.match(/(?:Hotel|Alojamento|Property)[:\s]+([A-ZÀ-Ú0-9][^\n]{3,60}?)(?=\s+(?:Endere[çc]o|Address|Check-in))/i);

  // Cidade / País a partir do Endereço Booking (ex: "... 1050-050 Lisboa, Portugal Telefone:")
  const mCidade = limpo.match(/([A-ZÀ-Ú][a-zà-úA-ZÀ-Ú\s-]+,\s*(?:Portugal|Angola|Espanha|Spain|França|France|Reino Unido|United Kingdom|Brasil|Brazil|África do Sul|South Africa|Namíbia|Namibia|Emirados Árabes Unidos|United Arab Emirates|Estados Unidos|United States|Alemanha|Germany|Itália|Italy|Turquia|Turkey))/i);

  // Hóspede
  const mHospede = limpo.match(/(?:Guest\s*name|Nome\s*do\s*h[óo]spede|Primary\s*guest|H[óo]spede)[:\s]+([A-ZÀ-Ú][a-zà-úA-ZÀ-Ú]+(?:\s+[A-ZÀ-Ú][a-zà-úA-ZÀ-Ú]+){1,4})(?=\s+(?:N[úu]mero|Total|M[áa]ximo|Quarto|Room|Refei|Meal|Check|Entrada|$))/i);

  // Regime
  let regime = "";
  if (/pequeno[-\s]almo[çc]o|breakfast\s+included/i.test(limpo)) regime = "Pequeno-Almoço";
  else if (/tudo\s+inclu[íi]do|all[-\s]inclusive/i.test(limpo)) regime = "Tudo Incluído";
  else if (/meia\s+pens[ãa]o|half\s+board/i.test(limpo)) regime = "Meia Pensão";

  return {
    hotelNome: mHotel ? mHotel[1].trim() : "",
    cidadePais: mCidade ? mCidade[1].trim() : "",
    localizador,
    checkIn,
    checkOut,
    noites: checkIn && checkOut ? String(calcularNoites(checkIn, checkOut)) : "",
    nomeHospede: mHospede ? mHospede[1].trim() : "",
    regime,
  };
}

export default function HoteisPage() {
  const { mostrarToast, confirmar } = useToast();
  const [itens, setItens] = useState<any[]>([]);
  const [podeExportarModulo, setPodeExportarModulo] = useState<boolean>(true);
  const [aCarregar, setACarregar] = useState(true);
  const [temaEscuro, setTemaEscuro] = useState(true);
  const [usuario, setUsuario] = useState<{ nome: string; perfil: "supervisor" | "agente" }>({ nome: "Utilizador", perfil: "agente" });
  const [podeVerCustos, setPodeVerCustos] = useState(false);
  const [busca, setBusca] = useState("");
  const [statusFiltro, setStatusFiltro] = useState("TODOS");
  const [pagamentoFiltro, setPagamentoFiltro] = useState("TODOS");
  const [modalAberto, setModalAberto] = useState(false);
  const [ativo, setAtivo] = useState<any | null>(null);
  const [aGuardar, setAGuardar] = useState(false);
  const [errosForm, setErrosForm] = useState<{ nomeHospede?: string; hotelNome?: string; contacto?: string }>({});
  const [aLerPdf, setALerPdf] = useState(false);
  const [ficheiroVoucherNovo, setFicheiroVoucherNovo] = useState<File | null>(null);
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
          nomeHospede: sp.get("nome") || prev.nomeHospede,
          contacto: sp.get("contacto") || prev.contacto,
        }));
        setModalAberto(true);
        window.history.replaceState({}, "", window.location.pathname);
      }
    }
  }, []);
  const [docVisualizar, setDocVisualizar] = useState<DocumentoVisualizacao | null>(null);
  const inputVoucherRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    hotelNome: "",
    cidadePais: "",
    localizador: "",
    fornecedor: "Booking / Direto",
    regime: "Pequeno-Almoço",
    tipologiaQuarto: "Single / Duplo",
    nomeHospede: "",
    contacto: "",
    checkIn: "",
    checkOut: "",
    provincia: "",
    noites: "1",
    qtdHospedes: "1",
    status: "Confirmado",
    pagamentoStatus: "Não Pago",
    precoVenda: "",
    valorPago: "",
    metodoPagamento: "",
    numeroFactura: "",
    faturadoPara: "",
    faturaArquivada: false,
    custoFornecedor: "",
    notas: "",
  });

  useEffect(() => {
    try {
      const cachePerfil = sessionStorage.getItem("lg_perfil_cache_v1");
      if (cachePerfil) {
        const parsed = JSON.parse(cachePerfil);
        if (parsed?.nome) setUsuario((prev) => ({ nome: parsed.nome, perfil: parsed.perfil || prev.perfil }));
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
    const emCache = lerCacheInstantaneo<any[]>("hoteis_lista");
    if (emCache && Array.isArray(emCache)) {
      setItens(emCache);
      setACarregar(false);
    } else if (!silencioso) {
      setACarregar(true);
    }
    try {
      const { data: d } = await fetchJsonResiliente<{ items?: any[] }>("/api/hoteis", "hoteis_lista");
      const lista = d.items || [];
      setItens(lista);
      guardarCacheInstantaneo("hoteis_lista", lista);
    } catch {
      if (!emCache) mostrarToast("Erro ao carregar reservas de hotéis.", "erro");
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

  function atualizarDatas(campo: "checkIn" | "checkOut", valor: string) {
    setForm((prev) => {
      const proxIn = campo === "checkIn" ? valor : prev.checkIn;
      const proxOut = campo === "checkOut" ? valor : prev.checkOut;
      const n = proxIn && proxOut ? String(calcularNoites(proxIn, proxOut)) : prev.noites;
      return { ...prev, [campo]: valor, noites: n };
    });
  }

  function abrirModal(h?: any) {
    setAtivo(h || null);
    setFicheiroVoucherNovo(null);
    setConfirmarEliminar(false);
    setForm({
      hotelNome: h?.hotelNome || "",
      cidadePais: h?.cidadePais || "",
      provincia: h?.provincia || "",
      localizador: h?.localizador || "",
      fornecedor: h?.fornecedor || "Booking / Direto",
      regime: h?.regime || "Pequeno-Almoço",
      tipologiaQuarto: h?.tipologiaQuarto || "Single / Duplo",
      nomeHospede: h?.nomeHospede || "",
      contacto: h?.contacto || "",
      checkIn: h?.checkIn ? String(h.checkIn).slice(0, 10) : "",
      checkOut: h?.checkOut ? String(h.checkOut).slice(0, 10) : "",
      noites: String(h?.noites || 1),
      qtdHospedes: String(h?.qtdHospedes || 1),
      status: h?.status || "Confirmado",
      pagamentoStatus: h?.pagamentoStatus || "Não Pago",
      precoVenda: h?.precoVenda ? String(h.precoVenda) : "",
      valorPago: h?.valorPago ? String(h.valorPago) : "",
      metodoPagamento: h?.metodoPagamento || "",
      numeroFactura: h?.numeroFactura || "",
      faturadoPara: h?.faturadoPara || "",
      faturaArquivada: Boolean(h?.faturaArquivada),
      custoFornecedor: h?.custoFornecedor ? String(h.custoFornecedor) : "",
      notas: h?.notas || "",
    });
    setModalAberto(true);
  }

  function duplicarParaAcompanhante(base: any) {
    setAtivo(null);
    setFicheiroVoucherNovo(null);
    setConfirmarEliminar(false);
    setForm({
      hotelNome: base?.hotelNome || "",
      cidadePais: base?.cidadePais || "",
      provincia: base?.provincia || "",
      localizador: base?.localizador || "",
      fornecedor: base?.fornecedor || "Booking / Direto",
      regime: base?.regime || "Pequeno-Almoço",
      tipologiaQuarto: base?.tipologiaQuarto || "Single / Duplo",
      nomeHospede: "",
      contacto: base?.contacto || "",
      checkIn: base?.checkIn ? String(base.checkIn).slice(0, 10) : "",
      checkOut: base?.checkOut ? String(base.checkOut).slice(0, 10) : "",
      noites: String(base?.noites || 1),
      qtdHospedes: "1",
      status: base?.status || "Confirmado",
      pagamentoStatus: "Não Pago",
      precoVenda: base?.precoVenda ? String(base.precoVenda) : "",
      valorPago: "",
      metodoPagamento: base?.metodoPagamento || "",
      numeroFactura: "",
      faturadoPara: base?.faturadoPara || "",
      faturaArquivada: false,
      custoFornecedor: base?.custoFornecedor ? String(base.custoFornecedor) : "",
      notas: base?.notas || "",
    });
    setModalAberto(true);
  }

  async function processarPdfVoucher(file: File) {
    if (!file || file.type !== "application/pdf") {
      mostrarToast("Selecione um ficheiro PDF válido.", "erro");
      return;
    }
    setALerPdf(true);
    setFicheiroVoucherNovo(file);
    try {
      const texto = await extrairTextoPdf(file);
      const dados = interpretarVoucherHotel(texto);
      setForm((prev) => ({
        ...prev,
        hotelNome: dados.hotelNome || prev.hotelNome,
        cidadePais: dados.cidadePais || prev.cidadePais,
        localizador: dados.localizador || prev.localizador,
        checkIn: dados.checkIn || prev.checkIn,
        checkOut: dados.checkOut || prev.checkOut,
        noites: dados.noites || prev.noites,
        nomeHospede: dados.nomeHospede || prev.nomeHospede,
        regime: dados.regime || prev.regime,
      }));
      mostrarToast("Voucher PDF lido! Campos detetados preenchidos.", "sucesso");
    } catch {
      mostrarToast("Voucher PDF anexado. Preencha os campos manualmente.", "info");
    } finally {
      setALerPdf(false);
    }
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    const novosErros: { nomeHospede?: string; hotelNome?: string; contacto?: string } = {};
    const errHospede = validarNome(form.nomeHospede, "o nome do hóspede principal");
    const errHotel = validarNome(form.hotelNome, "o nome do hotel");
    const errContacto = validarTelefone(form.contacto, false);
    if (errHospede) novosErros.nomeHospede = errHospede;
    if (errHotel) novosErros.hotelNome = errHotel;
    if (errContacto) novosErros.contacto = errContacto;
    setErrosForm(novosErros);
    if (Object.keys(novosErros).length > 0) {
      mostrarToast(Object.values(novosErros).join(" "), "erro");
      return;
    }
    setAGuardar(true);
    try {
      const r = await fetch(ativo ? `/api/hoteis/${ativo.id}` : "/api/hoteis", {
        method: ativo ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(form),
      });
      if (!r.ok) throw new Error("Erro ao guardar reserva.");
      const salvo = await r.json();
      const targetId = ativo?.id || salvo?.id;

      if (ficheiroVoucherNovo && targetId) {
        const fd = new FormData();
        fd.append("file", ficheiroVoucherNovo);
        const up = await fetch(`/api/hoteis/${targetId}/pdf`, {
          method: "POST",
          credentials: "same-origin",
          body: fd,
        });
        if (!up.ok) {
          mostrarToast("Reserva guardada, mas houve falha ao anexar o PDF.", "info");
        }
      }

      mostrarToast(ativo ? "Reserva atualizada!" : "Reserva de hotel criada!", "sucesso");
      setModalAberto(false);
      carregar();
    } catch (err: any) {
      mostrarToast(err?.message || "Falha ao guardar.", "erro");
    } finally {
      setAGuardar(false);
    }
  }

  async function eliminarReserva() {
    if (!ativo?.id) return;
    setAGuardar(true);
    try {
      const r = await fetch(`/api/hoteis/${ativo.id}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      if (!r.ok) throw new Error("Não foi possível eliminar a reserva.");
      mostrarToast("Reserva de hotel eliminada.", "sucesso");
      setModalAberto(false);
      carregar();
    } catch (err: any) {
      mostrarToast(err?.message || "Erro ao eliminar.", "erro");
    } finally {
      setAGuardar(false);
    }
  }

  const filtrados = useMemo(() => {
    const t = busca.trim().toLowerCase();
    return itens.filter((i) => {
      if (statusFiltro !== "TODOS" && i.status !== statusFiltro) return false;
      if (pagamentoFiltro !== "TODOS" && i.pagamentoStatus !== pagamentoFiltro) return false;
      if (!t) return true;
      return [i.codigoInterno, i.nomeHospede, i.hotelNome, i.cidadePais, i.provincia, i.localizador, i.fornecedor, i.numeroFactura, i.faturadoPara, i.metodoPagamento]
        .filter(Boolean)
        .some((x) => String(x).toLowerCase().includes(t));
    });
  }, [itens, busca, statusFiltro, pagamentoFiltro]);

  const totais = useMemo(() => {
    const vendas = itens.reduce((acc, i) => acc + Math.max(0, Number(i.precoVenda || 0) - Number(i.valorPago || 0)), 0);
    const lucro = itens.reduce((acc, i) => acc + (Number(i.precoVenda || 0) - Number(i.custoFornecedor || 0)), 0);
    const noites = itens.reduce((acc, i) => acc + Number(i.noites || 0), 0);
    const pendentesCobrar = itens
      .filter((i) => i.pagamentoStatus !== "Pago" && i.status !== "Cancelado")
      .reduce((acc, i) => acc + Number(i.precoVenda || 0), 0);
    return { total: itens.length, vendas, lucro, noites, pendentesCobrar };
  }, [itens]);

  async function exportarExcel() {
    if (!podeExportarModulo) { if (typeof mostrarToast === "function") mostrarToast("Sem permissão para exportar relatórios ou listas.", "erro"); return; }
    if (filtrados.length === 0) return;
    const linhas = filtrados.map((h) => {
      const venda = Number(h.precoVenda || 0);
      const custo = Number(h.custoFornecedor || 0);
      const pago = Number(h.valorPago || 0);
      const porCobrar =
        h.status === "Cancelado" || h.pagamentoStatus === "Pago"
          ? 0
          : Math.max(0, venda - pago);
      return {
        "Código": h.codigoInterno || "",
        "Localizador": h.localizador || "",
        "Hóspede": h.nomeHospede || "",
        "Qtd. Hóspedes": Number(h.qtdHospedes || 1),
        "Contacto": h.contacto || "",
        "Hotel": h.hotelNome || "",
        "Cidade / País": h.cidadePais || "",
        "Província": h.provincia || "",
        "Fornecedor": h.fornecedor || "",
        "Regime": h.regime || "",
        "Tipologia": h.tipologiaQuarto || "",
        "Check-in": fmtData(h.checkIn),
        "Check-out": fmtData(h.checkOut),
        "Noites": Number(h.noites || 1),
        "Status Reserva": h.status || "",
        "Estado Pagamento": h.pagamentoStatus || "",
        "Método Pagamento": h.metodoPagamento || "",
        "Venda (AOA)": venda,
        ...(podeVerCustos ? { "Custo Fornecedor (AOA)": custo, "Margem (AOA)": venda - custo } : {}),
        "Valor Pago (AOA)": h.pagamentoStatus === "Pago" && !pago ? venda : pago,
        "Por Cobrar (AOA)": porCobrar,
        "Nº Fatura": h.numeroFactura || "",
        "Faturado Para": h.faturadoPara || "",
        "Fatura Arquivada": h.faturaArquivada ? "Sim" : "Não",
        "Registado Por": h.feitoPor || "",
        "Observações": h.notas || "",
      };
    });
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Reservas Hoteis");
    const cols = [12, 14, 26, 13, 16, 26, 20, 16, 18, 16, 18, 12, 12, 8, 14, 16, 20, 15, 18, 15, 15, 15, 16, 24, 15, 18, 30];
    if (linhas.length > 0) {
      const headers = Object.keys(linhas[0]);
      ws.columns = headers.map((header, idx) => ({ header, key: header, width: cols[idx] || 16 }));
      linhas.forEach((row) => ws.addRow(row));
    }
    const hoje = new Date().toISOString().slice(0, 10);
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Luandagate_Hoteis_${hoje}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
    mostrarToast("Relatório Excel de hotéis exportado!", "sucesso");
  }

  const margemModal = Number(form.precoVenda || 0) - Number(form.custoFornecedor || 0);

  const formSnapshotRef = useRef<string>("");

  useEffect(() => {
    if (modalAberto) {
      formSnapshotRef.current = JSON.stringify(form);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalAberto, ativo]);

  const fecharModalSeguro = useCallback(async () => {
    const alterado = JSON.stringify(form) !== formSnapshotRef.current || Boolean(ficheiroVoucherNovo);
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
  }, [form, ficheiroVoucherNovo, confirmar]);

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
      <BarraSuperior nome={usuario.nome} perfil={usuario.perfil} temaEscuro={temaEscuro} onAlternarTema={alternarTema} placeholderBusca="Pesquisar PNR, hóspede..." />

      <main className="view-container" style={{ flex: 1, paddingBottom: "90px", display: "flex", flexDirection: "column", gap: "18px" }}>
        {/* Seletor Contextual de Unidade Operacional */}
        <div className="servicos-pills-mobile-only" style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "10px", flexWrap: "wrap" }}>
          <Link href="/vistos" style={{ textDecoration: "none", padding: "5px 12px", borderRadius: "999px", fontSize: "11.5px", fontWeight: 700, border: "1px solid var(--bd)", background: "var(--card)", color: "var(--mut)" }}>
            Vistos Consulares
          </Link>
          <Link href="/seguros" style={{ textDecoration: "none", padding: "5px 12px", borderRadius: "999px", fontSize: "11.5px", fontWeight: 700, border: "1px solid var(--bd)", background: "var(--card)", color: "var(--mut)" }}>
            Seguros de Viagem
          </Link>
          <Link href="/hoteis" style={{ textDecoration: "none", padding: "5px 12px", borderRadius: "999px", fontSize: "11.5px", fontWeight: 700, border: "1px solid #f59e0b", background: "rgba(245, 158, 11, 0.14)", color: "var(--status-parcial-txt)" }}>
            Reservas de Hotéis
          </Link>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "14px" }}>
          <div>
            <div style={{ fontSize: "11px", fontWeight: 800, color: "var(--status-parcial-txt)", textTransform: "uppercase", letterSpacing: "0.8px" }}>
              Alojamento &amp; Vouchers · Espaço Separado
            </div>
            <h1 style={{ margin: "2px 0 0", fontSize: "24px", fontWeight: 800, color: "var(--txt-heading)" }}>
              Reservas de Hotéis &amp; Estadias
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: "13px", color: "var(--mut)" }}>
              Gestão de reservas hoteleiras, check-in/check-out, regimes, vouchers PDF e margens.
            </p>
          </div>
          <div className="hoteis-top-actions" style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="sec"
              onClick={exportarExcel}
              disabled={filtrados.length === 0}
              style={{ height: "34px", borderRadius: "9px", fontSize: "12px", fontWeight: 700 }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                <span>Exportar Excel</span>
              </span>
            </button>
            <button
              type="button"
              className="sec"
              onClick={() => {
                abrirModal();
                setTimeout(() => inputVoucherRef.current?.click(), 120);
              }}
              style={{ height: "34px", borderRadius: "9px", fontSize: "12px", fontWeight: 700 }}
            >
              Ler Voucher PDF
            </button>
            <button type="button" className="pri" onClick={() => abrirModal()} style={{ height: "34px", borderRadius: "9px", fontSize: "12px", fontWeight: 700 }}>
              + Nova Reserva de Hotel
            </button>
          </div>
        </div>

        <section className="hoteis-kpi-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: "12px" }}>
          <div style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "15px 18px" }}>
            <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>Total Reservas</div>
            <div style={{ fontSize: "20px", letterSpacing: "-0.3px", fontWeight: 800, fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", color: "var(--txt-heading)", marginTop: "4px" }}>{totais.total}</div>
            <div style={{ fontSize: "11px", color: "var(--status-parcial-txt)", marginTop: "2px", fontWeight: 700 }}>{totais.noites} noites acumuladas</div>
          </div>
          <div style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "15px 18px" }}>
            <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--primary)", textTransform: "uppercase" }}>Faturação Hotéis</div>
            <div style={{ fontSize: "20px", letterSpacing: "-0.3px", fontWeight: 800, fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", color: "var(--txt-heading)", marginTop: "4px" }}>{kz(totais.vendas)}</div>
          </div>
          {podeVerCustos && (
            <div style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "15px 18px" }}>
              <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--status-pago-txt)", textTransform: "uppercase" }}>Margem Apurada</div>
              <div style={{ fontSize: "20px", letterSpacing: "-0.3px", fontWeight: 800, fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", color: "var(--status-pago-txt)", marginTop: "4px" }}>{kz(totais.lucro)}</div>
            </div>
          )}
          <div style={{ background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "14px", padding: "15px 18px" }}>
            <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--status-pendente-txt)", textTransform: "uppercase" }}>Por Cobrar</div>
            <div style={{ fontSize: "20px", letterSpacing: "-0.3px", fontWeight: 800, fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", color: "var(--status-pendente-txt)", marginTop: "4px" }}>{kz(totais.pendentesCobrar)}</div>
          </div>
        </section>

        <section className="filter-bar-panel">
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", width: "100%" }}>
            <div style={{ position: "relative", flex: "1 1 240px" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "var(--mut)", pointerEvents: "none" }}>
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Pesquisar hóspede, hotel, província, nº fatura ou localizador..."
                style={{ width: "100%", height: "34px", padding: "0 12px 0 32px", background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "9px", color: "var(--txt-heading)", fontSize: "12px" }}
              />
              </div>
            <SelectCustom
              className=""
              value={statusFiltro}
              onChange={setStatusFiltro}
              options={[
                { value: "TODOS", label: "Status: Todos" },
                { value: "Pré-Reserva", label: "Pré-Reserva" },
                { value: "Confirmado", label: "Confirmado" },
                { value: "Cancelado", label: "Cancelado" },
              ]}
              style={{ width: "auto", height: "34px", minWidth: "155px", background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "9px", padding: "0 10px", color: "var(--txt-heading)", fontSize: "12px" }}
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
              style={{ width: "auto", height: "34px", minWidth: "165px", background: "var(--card)", border: "1px solid var(--bd)", borderRadius: "9px", padding: "0 10px", color: "var(--txt-heading)", fontSize: "12px" }}
            />
          </div>
        </section>

        <div className="data-table-card" style={{ scrollMarginTop: "80px" }}>
          <div className="hoteis-table-desktop" style={{ overflowX: "auto", maxHeight: "72vh", overflowY: "auto" }}>
            <table className="data-table" style={{ borderCollapse: "separate", borderSpacing: 0 }}>
              <thead>
                <tr>
                  <th style={{ position: "sticky", top: 0, zIndex: 3, background: "var(--card)", boxShadow: "inset 0 -1px 0 var(--bd)" }}>Cód / Localizador</th>
                  <th style={{ position: "sticky", top: 0, zIndex: 3, background: "var(--card)", boxShadow: "inset 0 -1px 0 var(--bd)" }}>Hóspede</th>
                  <th style={{ position: "sticky", top: 0, zIndex: 3, background: "var(--card)", boxShadow: "inset 0 -1px 0 var(--bd)" }}>Hotel &amp; Destino</th>
                  <th style={{ position: "sticky", top: 0, zIndex: 3, background: "var(--card)", boxShadow: "inset 0 -1px 0 var(--bd)" }}>Estadia / Regime</th>
                  <th style={{ position: "sticky", top: 0, zIndex: 3, background: "var(--card)", boxShadow: "inset 0 -1px 0 var(--bd)" }}>Status</th>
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
                ) : filtrados.length === 0 ? (
                  <tr><td colSpan={7} style={{ padding: 0 }}><EmptyState icone="building" titulo="Nenhuma reserva de hotel encontrada" descricao="Ajusta os filtros atuais ou cria uma nova reserva." /></td></tr>
                ) : (
                  filtrados.map((h) => {
                    const dias = diasParaCheckIn(h.checkIn);
                    const alertaHoje = dias !== null && dias >= 0 && dias <= 1 && h.status !== "Cancelado";
                    return (
                      <tr key={h.id} onClick={() => abrirModal(h)} style={{ cursor: "pointer" }}>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                            <span style={{ fontWeight: 800, color: "var(--txt-heading)", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>{h.codigoInterno}</span>
                            {h.voucherUrl && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDocVisualizar({
                                    url: `/api/hoteis/${h.id}/pdf`,
                                    nome: h.voucherNome || `Voucher_${h.localizador || h.codigoInterno}.pdf`,
                                  });
                                }}
                                style={{
                                  fontSize: "9.5px",
                                  fontWeight: 800,
                                  padding: "1px 6px",
                                  borderRadius: "4px",
                                  border: "none",
                                  background: "rgba(245, 158, 11, 0.16)",
                                  color: "var(--status-parcial-txt)",
                                  cursor: "pointer",
                                }}
                              >
                                VOUCHER
                              </button>
                            )}
                          </div>
                          <div style={{ fontSize: "11px", color: "var(--primary)", fontWeight: 700 }}>{h.localizador || "S/ Localizador"}</div>
                        </td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setAlvo360({ nome: h.nomeHospede, contacto: h.contacto });
                              }}
                              title="Abrir Visão 360º do hóspede"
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
                              {h.nomeHospede}
                            </button>
                            {Number(h.qtdHospedes || 1) > 1 && (
                              <span style={{ fontSize: "9.5px", fontWeight: 800, padding: "1px 5px", borderRadius: "4px", background: "var(--pri-light)", color: "var(--primary)" }}>
                                {h.qtdHospedes} pax
                              </span>
                            )}
                          </div>
                          <div className="crm-meta">{h.contacto || "—"}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, color: "var(--txt-heading)" }}>{h.hotelNome}</div>
                          <div className="crm-meta">{[h.provincia, h.cidadePais].filter(Boolean).join(", ") || "—"} · {h.fornecedor}</div>
                        </td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", fontSize: "12px" }}>
                            <span>{fmtData(h.checkIn)} → {fmtData(h.checkOut)} ({h.noites}n)</span>
                            {alertaHoje && (
                              <span style={{ fontSize: "9px", fontWeight: 800, padding: "1px 5px", borderRadius: "4px", background: "rgba(239, 68, 68, 0.16)", color: "var(--status-pendente-txt)" }}>
                                {dias === 0 ? "CHECK-IN HOJE" : "AMANHÃ"}
                              </span>
                            )}
                          </div>
                          <div className="crm-meta">{h.regime}{h.tipologiaQuarto ? ` · ${h.tipologiaQuarto}` : ""}</div>
                        </td>
                        <td>
                          <span className={`badge-status ${h.status === "Confirmado" ? "status-pago" : h.status === "Cancelado" ? "status-pendente" : "status-parcial"}`}>
                            <span className="status-dot" />
                            <span>{h.status}</span>
                          </span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, color: "var(--txt-heading)", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>{kz(h.precoVenda)}</div>
                          <div style={{ display: "flex", alignItems: "center", gap: "5px", flexWrap: "wrap", marginTop: "1px" }}>
                            <span style={{ fontSize: "11px", color: h.pagamentoStatus === "Pago" ? "var(--status-pago-txt)" : h.pagamentoStatus === "Parcial" ? "var(--status-parcial-txt)" : "var(--status-pendente-txt)", fontWeight: 700 }}>
                              {h.pagamentoStatus}{h.pagamentoStatus === "Parcial" && h.valorPago > 0 ? ` (${kz(h.valorPago)})` : ""}
                            </span>
                            {h.metodoPagamento && (
                              <span style={{ fontSize: "10px", color: "var(--mut)" }}>· {h.metodoPagamento}</span>
                            )}
                          </div>
                          {h.numeroFactura && (
                            <div style={{ display: "flex", alignItems: "center", gap: "4px", marginTop: "2px", flexWrap: "wrap" }}>
                              <span title={h.faturadoPara ? `Faturado a: ${h.faturadoPara}` : "Nº Fatura"} style={{ fontSize: "9.5px", fontWeight: 800, padding: "1px 5px", borderRadius: "4px", background: "rgba(56, 189, 248, 0.12)", color: "var(--primary)", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                                FAT {h.numeroFactura}
                              </span>
                              {h.faturaArquivada && (
                                <span title="Fatura Arquivada" style={{ fontSize: "9px", fontWeight: 800, padding: "1px 4px", borderRadius: "4px", background: "rgba(52, 211, 153, 0.14)", color: "var(--status-pago-txt)" }}>
                                  ARQ
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <button type="button" className="sec" onClick={(e) => { e.stopPropagation(); abrirModal(h); }} style={{ height: "28px", padding: "0 10px", fontSize: "11px" }}>
                            Editar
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

          <div className="hoteis-cards-mobile">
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
            ) : filtrados.length === 0 ? (
              <EmptyState
                icone="building"
                titulo="Nenhuma reserva de hotel encontrada"
                descricao="Ajusta os filtros atuais ou cria uma nova reserva."
              />
            ) : (
              filtrados.map((hItem) => {
                const dias = diasParaCheckIn(hItem.checkIn);
                const alertaHoje = dias !== null && dias >= 0 && dias <= 1 && hItem.status !== "Cancelado";
                return (
                  <div
                    key={hItem.id}
                    onClick={() => abrirModal(hItem)}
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
                          {hItem.nomeHospede}
                        </div>
                        <div style={{ fontSize: "11.5px", color: "var(--mut)", marginTop: "2px" }}>
                          {hItem.contacto || "—"}
                        </div>
                      </div>

                      <div style={{ textAlign: "right", flexShrink: 0 }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                          <span style={{ fontWeight: 800, color: "var(--txt-heading)", fontSize: "12px" }}>
                            {hItem.codigoInterno}
                          </span>
                          {hItem.voucherUrl && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDocVisualizar({
                                  url: `/api/hoteis/${hItem.id}/pdf`,
                                  nome: hItem.voucherNome || `Voucher_${hItem.localizador || hItem.codigoInterno}.pdf`,
                                });
                              }}
                              style={{
                                fontSize: "9.5px",
                                fontWeight: 800,
                                padding: "1px 6px",
                                borderRadius: "4px",
                                border: "none",
                                background: "rgba(245, 158, 11, 0.16)",
                                color: "var(--status-parcial-txt)",
                                cursor: "pointer",
                              }}
                            >
                              VOUCHER
                            </button>
                          )}
                        </div>
                        <div style={{ fontSize: "11px", color: "var(--primary)", fontWeight: 700, marginTop: "2px" }}>
                          {hItem.localizador || "S/ Localizador"}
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
                          Hotel &amp; Destino
                        </div>
                        <div style={{ fontWeight: 700, color: "var(--txt-heading)", marginTop: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {hItem.hotelNome}
                        </div>
                        <div style={{ fontSize: "11px", color: "var(--mut)", marginTop: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {[hItem.provincia, hItem.cidadePais].filter(Boolean).join(", ") || "—"} · {hItem.fornecedor}
                        </div>
                      </div>

                      <div style={{ textAlign: "right", minWidth: 0 }}>
                        <div style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                          Estadia / Regime
                        </div>
                        <div style={{ fontWeight: 600, color: "var(--txt)", marginTop: "2px" }}>
                          {fmtData(hItem.checkIn)} → {fmtData(hItem.checkOut)} ({hItem.noites}n)
                        </div>
                        <div style={{ fontSize: "11px", color: "var(--mut)", marginTop: "2px" }}>
                          {hItem.regime}{hItem.tipologiaQuarto ? ` · ${hItem.tipologiaQuarto}` : ""}
                        </div>
                        {alertaHoje && (
                          <span
                            style={{
                              display: "inline-block",
                              marginTop: "3px",
                              fontSize: "9px",
                              fontWeight: 800,
                              padding: "1px 5px",
                              borderRadius: "4px",
                              background: "rgba(239, 68, 68, 0.16)",
                              color: "var(--status-pendente-txt)",
                            }}
                          >
                            {dias === 0 ? "CHECK-IN HOJE" : "AMANHÃ"}
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", paddingTop: "4px", borderTop: "1px solid var(--bd)" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                        <span className={`badge-status ${hItem.status === "Confirmado" ? "status-pago" : hItem.status === "Cancelado" ? "status-pendente" : "status-parcial"}`}>
                          <span className="status-dot" />
                          <span>{hItem.status}</span>
                        </span>
                        <div>
                          <span style={{ fontWeight: 800, color: "var(--txt-heading)", fontSize: "12.5px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                            {kz(hItem.precoVenda)}
                          </span>
                          <span
                            style={{
                              marginLeft: "6px",
                              fontSize: "11px",
                              fontWeight: 700,
                              color: hItem.pagamentoStatus === "Pago" ? "var(--status-pago-txt)" : "var(--status-pendente-txt)",
                            }}
                          >
                            {hItem.pagamentoStatus}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="sec"
                        onClick={(e) => {
                          e.stopPropagation();
                          abrirModal(hItem);
                        }}
                        style={{ height: "26px", padding: "0 10px", fontSize: "11px", flexShrink: 0 }}
                      >
                        Editar
                      </button>
                    </div>
                  </div>
                );
              })
            )}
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
                  {ativo ? `Reserva ${ativo.codigoInterno}` : "Nova Reserva de Hotel"}
                </h2>
                {ativo && (
                  <button
                    type="button"
                    onClick={() => duplicarParaAcompanhante(ativo)}
                    style={{ marginTop: "4px", background: "transparent", border: "none", padding: 0, color: "var(--status-parcial-txt)", fontSize: "11.5px", fontWeight: 700, cursor: "pointer" }}
                  >
                    + Duplicar estadia para acompanhante / outro quarto
                  </button>
                )}
              </div>
              <button type="button" className="sec" onClick={fecharModalSeguro} style={{ height: "30px", padding: "0 10px" }}>✕</button>
            </div>

            <form onSubmit={guardar} noValidate style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {/* Secção 1: Hóspede & Ocupação */}
              <div style={{ background: "var(--bg-subtle)", border: "1px solid var(--bd)", borderRadius: "10px", padding: "12px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div style={{ gridColumn: "1 / -1", fontSize: "10.5px", fontWeight: 800, color: "var(--status-parcial-txt)", textTransform: "uppercase", letterSpacing: "0.6px" }}>
                  1. Dados do Hóspede &amp; Ocupação
                </div>
                <div style={{ gridColumn: "1 / -1" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2px" }}>
                    <label className="crm-meta-bold" style={{ marginBottom: 0 }}>Nome do Hóspede Principal *</label>
                    {form.nomeHospede.trim() && (
                      <button
                        type="button"
                        onClick={() => setAlvo360({ nome: form.nomeHospede, contacto: form.contacto })}
                        style={{ background: "transparent", border: "none", padding: 0, fontSize: "11px", fontWeight: 700, color: "var(--primary)", cursor: "pointer" }}
                      >
                        🌐 Visão 360º ↗
                      </button>
                    )}
                  </div>
                  <input
                    className="text-input"
                    value={form.nomeHospede}
                    onChange={(e) => {
                      setForm({ ...form, nomeHospede: e.target.value });
                      if (errosForm.nomeHospede) setErrosForm((p) => ({ ...p, nomeHospede: undefined }));
                    }}
                    style={{ borderColor: errosForm.nomeHospede ? "var(--err, #ef4444)" : undefined }}
                  />
                  {errosForm.nomeHospede && (
                    <div style={{ color: "var(--err, #ef4444)", fontSize: "11px", fontWeight: 600, marginTop: "4px" }}>
                      {errosForm.nomeHospede}
                    </div>
                  )}
                </div>
                <div>
                  <label className="crm-meta-bold">Contacto / WhatsApp</label>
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
                <div>
                  <label className="crm-meta-bold">Qtd. Hóspedes</label>
                  <input type="number" min={1} className="text-input" value={form.qtdHospedes} onChange={(e) => setForm({ ...form, qtdHospedes: e.target.value })} />
                </div>
              </div>

              {/* Secção 2: Hotel, Destino & Estadia */}
              <div style={{ background: "var(--bg-subtle)", border: "1px solid var(--bd)", borderRadius: "10px", padding: "12px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div style={{ gridColumn: "1 / -1", fontSize: "10.5px", fontWeight: 800, color: "var(--status-parcial-txt)", textTransform: "uppercase", letterSpacing: "0.6px" }}>
                  2. Hotel, Destino &amp; Período de Estadia
                </div>
                <div style={{ gridColumn: "1 / -1" }}>
                  <label className="crm-meta-bold">Nome do Hotel *</label>
                  <input
                    className="text-input"
                    placeholder="Ex: Epic Sana Luanda"
                    value={form.hotelNome}
                    onChange={(e) => {
                      setForm({ ...form, hotelNome: e.target.value });
                      if (errosForm.hotelNome) setErrosForm((p) => ({ ...p, hotelNome: undefined }));
                    }}
                    style={{ borderColor: errosForm.hotelNome ? "var(--err, #ef4444)" : undefined }}
                  />
                  {errosForm.hotelNome && (
                    <div style={{ color: "var(--err, #ef4444)", fontSize: "11px", fontWeight: 600, marginTop: "4px" }}>
                      {errosForm.hotelNome}
                    </div>
                  )}
                </div>
                <div>
                  <label className="crm-meta-bold">Cidade / País</label>
                  <input className="text-input" placeholder="Ex: Luanda, Angola" value={form.cidadePais} onChange={(e) => setForm({ ...form, cidadePais: e.target.value })} />
                </div>
                <div>
                  <label className="crm-meta-bold">Província / Região</label>
                  <input className="text-input" placeholder="Ex: Luanda, Benguela, Huíla..." value={form.provincia} onChange={(e) => setForm({ ...form, provincia: e.target.value })} />
                </div>
                <div>
                  <label className="crm-meta-bold">Localizador / Confirmação</label>
                  <input className="text-input" placeholder="Ex: 482910482" value={form.localizador} onChange={(e) => setForm({ ...form, localizador: e.target.value })} />
                </div>
                <div>
                  <label className="crm-meta-bold">Fornecedor / Canal</label>
                  <SelectCustom value={form.fornecedor} onChange={(v) => setForm({ ...form, fornecedor: v })} options={["Booking / Direto", "Hotelbeds", "Expedia TAAP", "RateHawk", "Direto Hotel"]} />
                </div>
                <div>
                  <label className="crm-meta-bold">Regime</label>
                  <SelectCustom value={form.regime} onChange={(v) => setForm({ ...form, regime: v })} options={["Só Alojamento", "Pequeno-Almoço", "Meia Pensão", "Tudo Incluído"]} />
                </div>
                <div>
                  <label className="crm-meta-bold">Tipologia de Quarto</label>
                  <input className="text-input" placeholder="Ex: 1x Duplo Standard" value={form.tipologiaQuarto} onChange={(e) => setForm({ ...form, tipologiaQuarto: e.target.value })} />
                </div>
                <div>
                  <label className="crm-meta-bold">Check-in</label>
                  <DatePickerCustom value={form.checkIn} onChange={(v) => atualizarDatas("checkIn", v)} />
                </div>
                <div>
                  <label className="crm-meta-bold">
                    Check-out <span style={{ color: "var(--status-parcial-txt)" }}>({form.noites} {Number(form.noites) === 1 ? "noite" : "noites"})</span>
                  </label>
                  <DatePickerCustom value={form.checkOut} onChange={(v) => atualizarDatas("checkOut", v)} />
                </div>
              </div>

              {/* Secção 3: Estado, Valores, Faturação & Voucher */}
              <div style={{ background: "var(--bg-subtle)", border: "1px solid var(--bd)", borderRadius: "10px", padding: "12px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                  <span style={{ fontSize: "10.5px", fontWeight: 800, color: "var(--status-parcial-txt)", textTransform: "uppercase", letterSpacing: "0.6px" }}>
                    3. Valores, Liquidação &amp; Faturação
                  </span>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "11.5px", fontWeight: 700, color: "var(--txt-heading)", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={form.faturaArquivada}
                      onChange={(e) => setForm({ ...form, faturaArquivada: e.target.checked })}
                    />
                    <span>Fatura Arquivada</span>
                  </label>
                </div>
                <div>
                  <label className="crm-meta-bold">Status da Reserva</label>
                  <SelectCustom value={form.status} onChange={(v) => setForm({ ...form, status: v })} options={["Pré-Reserva", "Confirmado", "Cancelado"]} />
                </div>
                <div>
                  <label className="crm-meta-bold">Estado do Pagamento</label>
                  <SelectCustom
                    value={form.pagamentoStatus}
                    onChange={(novoStatus) => {
                      setForm((prev) => ({
                        ...prev,
                        pagamentoStatus: novoStatus,
                        valorPago: novoStatus === "Pago" && !prev.valorPago && prev.precoVenda ? prev.precoVenda : novoStatus === "Não Pago" ? "0" : prev.valorPago,
                      }));
                    }}
                    options={["Não Pago", "Parcial", "Pago"]}
                  />
                </div>
                <div>
                  <label className="crm-meta-bold">Valor Venda (AOA)</label>
                  <input type="number" className="text-input" value={form.precoVenda} onChange={(e) => setForm({ ...form, precoVenda: e.target.value })} />
                </div>
                {podeVerCustos && (
                  <div>
                    <label className="crm-meta-bold">Custo Fornecedor (AOA)</label>
                    <input type="number" className="text-input" value={form.custoFornecedor} onChange={(e) => setForm({ ...form, custoFornecedor: e.target.value })} />
                  </div>
                )}
                <div>
                  <label className="crm-meta-bold">Valor Pago (AOA)</label>
                  <input type="number" className="text-input" placeholder="0" value={form.valorPago} onChange={(e) => setForm({ ...form, valorPago: e.target.value })} />
                </div>
                <div>
                  <label className="crm-meta-bold">Método de Pagamento</label>
                  <SelectCustom
                    value={form.metodoPagamento}
                    onChange={(v) => setForm({ ...form, metodoPagamento: v })}
                    placeholder="Selecionar método..."
                    options={[
                      { value: "", label: "Selecionar método..." },
                      { value: "Transferência Bancária", label: "Transferência Bancária" },
                      { value: "Multicaixa / TPA", label: "Multicaixa / TPA" },
                      { value: "Multicaixa Express", label: "Multicaixa Express" },
                      { value: "Numerário / Cash", label: "Numerário / Cash" },
                      { value: "Conta Corrente / Crédito", label: "Conta Corrente / Crédito" },
                      { value: "Cartão Internacional", label: "Cartão Internacional" },
                    ]}
                  />
                </div>
                <div>
                  <label className="crm-meta-bold">Nº da Fatura</label>
                  <input className="text-input" placeholder="Ex: FT 2026/0142" value={form.numeroFactura} onChange={(e) => setForm({ ...form, numeroFactura: e.target.value })} />
                </div>
                <div>
                  <label className="crm-meta-bold">Faturado Para (Entidade / Cliente)</label>
                  <input className="text-input" placeholder="Ex: Empresa / Nome fiscal" value={form.faturadoPara} onChange={(e) => setForm({ ...form, faturadoPara: e.target.value })} />
                </div>

                {podeVerCustos && (Number(form.precoVenda || 0) > 0 || Number(form.custoFornecedor || 0) > 0) && (
                  <div
                    style={{
                      gridColumn: "1 / -1",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      background: margemModal >= 0 ? "rgba(34, 197, 94, 0.08)" : "rgba(239, 68, 68, 0.08)",
                      border: `1px solid ${margemModal >= 0 ? "rgba(34, 197, 94, 0.25)" : "rgba(239, 68, 68, 0.25)"}`,
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "12px",
                    }}
                  >
                    <span style={{ color: "var(--mut)", fontWeight: 600 }}>Margem Líquida Estimada:</span>
                    <strong style={{ color: margemModal >= 0 ? "var(--status-pago-txt)" : "var(--status-pendente-txt)", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                      {kz(margemModal)}
                    </strong>
                  </div>
                )}

                <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", padding: "8px 10px", borderRadius: "8px", border: "1px dashed var(--bd)", background: "var(--card)", flexWrap: "wrap" }}>
                  <div style={{ fontSize: "12px" }}>
                    <strong style={{ color: "var(--txt-heading)" }}>Documento PDF do Voucher:</strong>{" "}
                    <span style={{ color: "var(--mut)" }}>
                      {aLerPdf
                        ? "A extrair dados do voucher..."
                        : ficheiroVoucherNovo
                        ? ficheiroVoucherNovo.name
                        : ativo?.voucherNome || (ativo?.voucherUrl ? "Voucher PDF guardado" : "Nenhum PDF anexado")}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                    {ativo?.voucherUrl && !ficheiroVoucherNovo && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setDocVisualizar({
                              url: `/api/hoteis/${ativo.id}/pdf`,
                              nome: ativo.voucherNome || `Voucher_${ativo.localizador || ativo.codigoInterno}.pdf`,
                            })
                          }
                          className="sec"
                          style={{ height: "28px", padding: "0 10px", fontSize: "11px", display: "inline-flex", alignItems: "center" }}
                        >
                          Ver PDF
                        </button>
                        <a href={`/api/hoteis/${ativo.id}/pdf?modo=baixar`} className="sec" style={{ height: "28px", padding: "0 10px", fontSize: "11px", display: "inline-flex", alignItems: "center", textDecoration: "none" }}>
                          Baixar
                        </a>
                      </>
                    )}
                    <button
                      type="button"
                      className="sec"
                      onClick={() => inputVoucherRef.current?.click()}
                      style={{ height: "28px", padding: "0 10px", fontSize: "11px", display: "inline-flex", alignItems: "center" }}
                    >
                      {ativo?.voucherUrl || ficheiroVoucherNovo ? "Substituir PDF" : "Anexar / Ler PDF"}
                    </button>
                    <input
                      ref={inputVoucherRef}
                      type="file"
                      accept="application/pdf"
                      style={{ display: "none" }}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) processarPdfVoucher(f);
                      }}
                    />
                  </div>
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label className="crm-meta-bold">Observações / Condições de Cancelamento</label>
                  <textarea
                    className="text-input"
                    rows={2}
                    style={{ height: "auto", padding: "8px" }}
                    placeholder="Ex: Cancelamento gratuito até 48h antes · Transfer incluído..."
                    value={form.notas}
                    onChange={(e) => setForm({ ...form, notas: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginTop: "4px", flexWrap: "wrap" }}>
                <div>
                  {ativo && (
                    confirmarEliminar ? (
                      <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                        <button type="button" onClick={eliminarReserva} style={{ height: "32px", padding: "0 10px", borderRadius: "8px", border: "none", background: "#ef4444", color: "#fff", fontSize: "11.5px", fontWeight: 700, cursor: "pointer" }}>
                          Confirmar Eliminação
                        </button>
                        <button type="button" className="sec" onClick={() => setConfirmarEliminar(false)} style={{ height: "32px", padding: "0 8px", fontSize: "11px" }}>
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button type="button" className="sec" onClick={() => setConfirmarEliminar(true)} style={{ color: "var(--status-pendente-txt)", borderColor: "var(--status-pendente-txt)", fontSize: "12px" }}>
                        Eliminar Reserva
                      </button>
                    )
                  )}
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button type="button" className="sec" onClick={fecharModalSeguro}>Cancelar</button>
                  <button type="submit" className="pri" disabled={aGuardar}>{aGuardar ? "A guardar..." : "Guardar Reserva"}</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      <VisualizadorDocumento documento={docVisualizar} onFechar={() => setDocVisualizar(null)} />
    </div>
  );
}

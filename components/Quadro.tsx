"use client";
import { extrairApelidoCheckin } from "@/lib/templatesOperacionais";
import SelectCustom from "@/components/SelectCustom";
import GavetaPerfil360, { type AlvoPerfil360, prefetchPerfil360, cancelarPrefetchPerfil360 } from "@/components/GavetaPerfil360";
import ModalLoteGds, { type DisponibilidadeInicialGds } from "@/components/clientes/ModalLoteGds";
import { type PassageiroLoteGds } from "@/lib/sabre-gds";
import { carregarClientes, extrairTexto } from "@/lib/clientes-helpers";
import BarraSuperior from "@/components/BarraSuperior";
import EmptyState from "@/components/EmptyState";
import CalendarioViagens from "./CalendarioViagens";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useDeferredValue, useEffect, useMemo, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import FichaPedido from "./FichaPedido";
import ModalImportarPedidos from "./ModalImportarPedidos";
import MenuUtilizador from "./MenuUtilizador";
import { useToast } from "@/components/ToastProvider";
import Notificacoes from "./Notificacoes";
import { verificarJanelaCheckin, obterRegraCompanhia } from "@/lib/companhias";
import ModalLeitorGDS from "./ModalLeitorGDS";

import {
  COLUNAS,
  dia,
  statusDe,
  extrairPax,
  extrairEmpresa,
  refDe,
  converterMoeda,
  obterPreco,
  statusPgto,
  obterDatasViagem,
  extrairTelefone,
} from "@/lib/pedidosHelpers";
import { PedidoIcons as Icons } from "./PedidoIcons";

import { foiHidratadoNoCliente } from "@/lib/query-client";
import {
  type ContadoresEscopoServidor,
  carregarEscopoPedidos,
  prefetchEscopoPedidos,
  cancelarPrefetchEscopoPedidos,
  invalidarCachePedidos,
  lerPedidosAtivosMemoria,
  lerPedidosEscopoMemoria,
  mesclarPedidosPorId,
} from "@/lib/pedidos-query";

export { invalidarCachePedidos };

export default function Quadro({ nome, perfil }: { nome: string; perfil: "supervisor" | "agente" }) {
  const router = useRouter();
  const { mostrarToast } = useToast();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [pedidos, setPedidos] = useState<any[]>(() =>
    foiHidratadoNoCliente() ? lerPedidosAtivosMemoria()?.items ?? [] : []
  );
  const [aCarregar, setACarregar] = useState<boolean>(() =>
    foiHidratadoNoCliente() ? !lerPedidosAtivosMemoria()?.items?.length : true
  );
  const [busca, setBusca] = useState("");
  const buscaDiferida = useDeferredValue(busca);
  const [vista, setVista] = useState<"lista" | "calendario">("lista");

  const [abaOperacional, setAbaOperacional] = useState<"ativos" | "checkin48h" | "radarVoos" | "historico" | "arquivados">("ativos");
  const abaOperacionalRef = useRef(abaOperacional);
  abaOperacionalRef.current = abaOperacional;
  const pedidosLenRef = useRef(0);
  pedidosLenRef.current = pedidos.length;
  const [contadoresServidor, setContadoresServidor] = useState<ContadoresEscopoServidor | null>(() =>
    foiHidratadoNoCliente() ? lerPedidosAtivosMemoria()?.contadores ?? null : null
  );
  const [escoposCarregados, setEscoposCarregados] = useState<{
    ativos: boolean;
    historico: boolean;
    arquivados: boolean;
  }>(() => ({
    ativos: foiHidratadoNoCliente() && Boolean(lerPedidosAtivosMemoria()?.items?.length),
    historico: false,
    arquivados: false,
  }));
  const escoposCarregadosRef = useRef(escoposCarregados);
  escoposCarregadosRef.current = escoposCarregados;
  const [itensRadarVoos, setItensRadarVoos] = useState<any[]>([]);
  const [aVarrerRadar, setAVarrerRadar] = useState(false);
  const [radarJaVarreuAuto, setRadarJaVarreuAuto] = useState(false);
  const [filtroRadarSoAlertas, setFiltroRadarSoAlertas] = useState(false);
  const [sincronizandoPedidoId, setSincronizandoPedidoId] = useState<string | null>(null);

  const [filtroAno, setFiltroAno] = useState<string>("todos");
  const [filtroCompanhia, setFiltroCompanhia] = useState<string>("todas");
  const [filtroPagamento, setFiltroPagamento] = useState<string>("todos");
  const [ordenacao, setOrdenacao] = useState<string>("padrao");

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [limitePorPagina, setLimitePorPagina] = useState(25);

  const [alvo, setAlvo] = useState("");
  const [aberto, setAberto] = useState<any | "novo" | null>(null);
  const [alvo360, setAlvo360] = useState<AlvoPerfil360 | null>(null);
  const [preenchimentoNovo, setPreenchimentoNovo] = useState<{
    clienteId?: string;
    nome?: string;
    contacto?: string;
    email?: string;
  } | null>(null);
  const [modalImportarAberto, setModalImportarAberto] = useState(false);
  const [modalGdsAberto, setModalGdsAberto] = useState(false);
  const [menuDadosAberto, setMenuDadosAberto] = useState(false);
  const [isLight, setIsLight] = useState(false);
  const [podeArquivar, setPodeArquivar] = useState(perfil === "supervisor");
  const [podeExportar, setPodeExportar] = useState(perfil === "supervisor");

  useEffect(() => {
    let ativo = true;
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!ativo || !d) return;
        const ehSup = (d.perfil || d.role) === "supervisor";
        const perms = d.permissoes || d.utilizador?.permissoes;
        if (perms && typeof perms === "object") {
          setPodeArquivar(ehSup || Boolean(perms.arquivarPedidos));
          setPodeExportar(ehSup || Boolean(perms.exportarDados));
        } else {
          setPodeArquivar(ehSup);
          setPodeExportar(ehSup);
        }
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [perfil]);

  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());
  const [aProcessarLote, setAProcessarLote] = useState(false);
  const [modalLoteGdsAberto, setModalLoteGdsAberto] = useState(false);
  const [passageirosLoteGds, setPassageirosLoteGds] = useState<PassageiroLoteGds[]>([]);
  const [ciaLoteGds, setCiaLoteGds] = useState<string | undefined>(undefined);
  const [docLoteGds, setDocLoteGds] = useState<"Passaporte" | "BI" | undefined>(undefined);
  const [dispLoteGds, setDispLoteGds] = useState<DisponibilidadeInicialGds | undefined>(undefined);
  const [aPrepararGdsLote, setAPrepararGdsLote] = useState(false);
  const [pedidoParaAcao, setPedidoParaAcao] = useState<{ pedido: any; tipo: "arquivar" | "eliminar" } | null>(null);
  const [aProcessarAcao, setAProcessarAcao] = useState(false);

  useEffect(() => {
    const salvo = localStorage.getItem("luandagate-theme");
    if (salvo === "light") {
      setIsLight(true);
      document.body.classList.add("light");
    } else {
      setIsLight(false);
      document.body.classList.remove("light");
    }

    const handleClickFora = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuDadosAberto(false);
      }
    };
    document.addEventListener("mousedown", handleClickFora);
    return () => document.removeEventListener("mousedown", handleClickFora);
  }, []);

  function alternarTema() {
    setIsLight((prev) => {
      const novo = !prev;
      if (novo) {
        document.body.classList.add("light");
        localStorage.setItem("luandagate-theme", "light");
      } else {
        document.body.classList.remove("light");
        localStorage.setItem("luandagate-theme", "dark");
      }
      return novo;
    });
  }

  const carregar = useCallback(async (forcar = false) => {
    if (pedidosLenRef.current === 0) setACarregar(true);
    try {
      const abaAtual = abaOperacionalRef.current;
      const precisaHist = abaAtual === "historico";
      const precisaArq = abaAtual === "arquivados";

      const [resAtivos, resHist, resArq] = await Promise.all([
        carregarEscopoPedidos("ativos", { forcar, incluirContadores: true }),
        precisaHist ? carregarEscopoPedidos("historico", { forcar }) : Promise.resolve(null),
        precisaArq ? carregarEscopoPedidos("arquivados", { forcar }) : Promise.resolve(null),
      ]);

      let listaCombinada = resAtivos.items;
      if (resHist) listaCombinada = mesclarPedidosPorId(listaCombinada, resHist.items);
      if (resArq) listaCombinada = mesclarPedidosPorId(listaCombinada, resArq.items);

      setPedidos(listaCombinada);
      if (resAtivos.contadores) setContadoresServidor(resAtivos.contadores);
      setEscoposCarregados({
        ativos: true,
        historico: Boolean(resHist),
        arquivados: Boolean(resArq),
      });
    } catch (e) {
      if ((e as Error).message === "sessao") router.push("/login");
      else mostrarToast("Não foi possível carregar os pedidos.", "erro");
    } finally {
      setACarregar(false);
    }
  }, [router, mostrarToast]);

  const garantirEscopo = useCallback(
    async (escopo: "historico" | "arquivados", silencioso = false) => {
      const emMemoria = lerPedidosEscopoMemoria(escopo);
      if (!silencioso && !emMemoria) {
        setACarregar(true);
      }
      try {
        const res = await carregarEscopoPedidos(escopo);
        setPedidos((prev) => mesclarPedidosPorId(prev, res.items));
        setEscoposCarregados((prev) => (prev[escopo] ? prev : { ...prev, [escopo]: true }));
      } catch (e) {
        if ((e as Error).message === "sessao") router.push("/login");
        else if (!silencioso) mostrarToast("Não foi possível carregar o histórico.", "erro");
      } finally {
        if (!silencioso) setACarregar(false);
      }
    },
    [router, mostrarToast]
  );

  useEffect(() => {
    if (abaOperacional === "historico" && !escoposCarregados.historico) {
      garantirEscopo("historico", false);
    } else if (abaOperacional === "arquivados" && !escoposCarregados.arquivados) {
      garantirEscopo("arquivados", false);
    }
  }, [abaOperacional, escoposCarregados.historico, escoposCarregados.arquivados, garantirEscopo]);

  useEffect(() => {
    const termoPesquisa = buscaDiferida.trim();
    const anoPassado = filtroAno !== "todos" && filtroAno < new Date().toISOString().slice(0, 4);
    if (termoPesquisa.length >= 2 || anoPassado) {
      if (!escoposCarregados.historico) garantirEscopo("historico", true);
      if (termoPesquisa.length >= 2 && !escoposCarregados.arquivados) garantirEscopo("arquivados", true);
    }
  }, [buscaDiferida, filtroAno, escoposCarregados.historico, escoposCarregados.arquivados, garantirEscopo]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  useEffect(() => {
    const onAtualizado = (ev: Event) => {
      const det = (ev as CustomEvent)?.detail;
      if (det?.contadores) {
        setContadoresServidor(det.contadores);
      }
      const ativosMem = lerPedidosEscopoMemoria("ativos") ?? [];
      let combinada = ativosMem;
      if (escoposCarregadosRef.current.historico) {
        combinada = mesclarPedidosPorId(combinada, lerPedidosEscopoMemoria("historico") ?? []);
      }
      if (escoposCarregadosRef.current.arquivados) {
        combinada = mesclarPedidosPorId(combinada, lerPedidosEscopoMemoria("arquivados") ?? []);
      }
      if (combinada.length > 0) {
        setPedidos(combinada);
      }
    };
    window.addEventListener("lg:pedidos-atualizados", onAtualizado);
    return () => window.removeEventListener("lg:pedidos-atualizados", onAtualizado);
  }, []);

  useEffect(() => {
    (window as any).__abrirModalGds = () => setModalGdsAberto(true);
    return () => {
      delete (window as any).__abrirModalGds;
    };
  }, []);

  useEffect(() => {
    (window as any).__abrirPedidoModal = (item: any) => {
      if (item === "novo") setAberto("novo");
      else if (item) setAberto(item);
    };

    const handler = (e: any) => {
      if (e.detail) setAberto(e.detail);
    };
    window.addEventListener("luandagate:abrir-pedido", handler);

    const normalizarId = (idStr?: string | null) => (idStr ? idStr.replace(/-/g, "").toLowerCase() : "");

    const idGuardado = typeof window !== "undefined" ? sessionStorage.getItem("luandagate:abrir-pedido-id") : null;
    const urlParams = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const idAlvo = idGuardado || urlParams?.get("id") || urlParams?.get("pedido");
    const qParam = urlParams?.get("q");

    if (qParam) {
      setBusca(qParam);
    }

    if (urlParams?.get("novo") === "1") {
      setPreenchimentoNovo({
        clienteId: urlParams.get("clienteId") || undefined,
        nome: urlParams.get("nome") || undefined,
        contacto: urlParams.get("contacto") || undefined,
        email: urlParams.get("email") || undefined,
      });
      setAberto("novo");
      window.history.replaceState({}, "", window.location.pathname);
    }

    if (idAlvo) {
      if (idAlvo === "novo") {
        setAberto("novo");
        sessionStorage.removeItem("luandagate:abrir-pedido-id");
        sessionStorage.removeItem("luandagate:abrir-pedido-obj");
      } else {
        try {
          const objStr = sessionStorage.getItem("luandagate:abrir-pedido-obj");
          if (objStr) {
            const obj = JSON.parse(objStr);
            if (obj && normalizarId(obj.id) === normalizarId(idAlvo)) {
              setAberto(obj);
              sessionStorage.removeItem("luandagate:abrir-pedido-id");
              sessionStorage.removeItem("luandagate:abrir-pedido-obj");
              return;
            }
          }
        } catch {}

        const achado = pedidos.find((p) => normalizarId(p.id) === normalizarId(idAlvo));
        if (achado) {
          setAberto(achado);
          sessionStorage.removeItem("luandagate:abrir-pedido-id");
          sessionStorage.removeItem("luandagate:abrir-pedido-obj");
        } else {
          fetch(`/api/pedidos/${idAlvo}`)
            .then((r) => r.json())
            .then((d) => {
              if (d?.id) setAberto(d);
              sessionStorage.removeItem("luandagate:abrir-pedido-id");
              sessionStorage.removeItem("luandagate:abrir-pedido-obj");
            })
            .catch(() => {});
        }
      }
    }

    return () => {
      delete (window as any).__abrirPedidoModal;
      window.removeEventListener("luandagate:abrir-pedido", handler);
    };
  }, [pedidos]);

  function copiarPNR(pnr: string, e: React.MouseEvent) {
    e.stopPropagation();
    if (!pnr || pnr === "S/Ref") return;
    navigator.clipboard.writeText(pnr);
    mostrarToast(`PNR ${pnr} copiado!`, "sucesso");
  }

  function dispararWhatsApp(p: any, e: React.MouseEvent) {
    e.stopPropagation();
    const pax = extrairPax(p);
    const pnr = refDe(p);
    const rota = p["Rota"] || "—";
    const cia = p["Companhia Aérea"] || "—";
    const bilhete = p["Número do Bilhete"] || "Pendente de emissão";
    const { dataIda, dataVolta } = obterDatasViagem(p);
    const ida = dia(dataIda);
    const volta = dia(dataVolta);
    const regraCia = obterRegraCompanhia(cia);

    const texto =
      `*LUANDAGATE - RESUMO DE ITINERÁRIO*\n\n` +
      `Estimado(a) passageiro(a) ${pax},\n` +
      `Seguem os dados da sua viagem reservada através da Luandagate:\n\n` +
      `• Localizador (PNR): ${pnr}\n` +
      `• Rota: ${rota}\n` +
      `• Companhia: ${cia}\n` +
      `• Bilhete Eletrónico: ${bilhete}\n` +
      `• Partida (Ida): ${ida}\n` +
      (volta !== "—" ? `• Regresso: ${volta}\n` : "") +
      `• Franquia de Bagagem: ${regraCia.franquiaPadrao}\n` +
      `• Check-in Online: Abre ${regraCia.horasCheckin}h antes da partida (${regraCia.nome}).\n` +
      (regraCia.urlCheckin ? `• Link direto para Check-in: ${regraCia.urlCheckin}\n` : "") +
      `\nRecomendamos chegada ao aeroporto com 3h a 4h de antecedência para voos internacionais.\n\n` +
      `Luandagate Agência de Viagens e Turismo\n` +
      `Av. Comandante Gika, Edifício Solar de Alvalade, Loja 16, Luanda`;

    const tel = extrairTelefone(p);
    const url = tel
      ? `https://wa.me/${tel}?text=${encodeURIComponent(texto)}`
      : `https://wa.me/?text=${encodeURIComponent(texto)}`;
    window.open(url, "_blank");
  }

  const { contadores, companhiasDisponiveis } = useMemo(() => {
    const hoje = new Date().toISOString().substring(0, 10);

    let ativosCount = 0;
    let checkinCount = 0;
    let historicoCount = 0;
    let arquivadosCount = 0;

    const anos = new Set<string>();
    const cias = new Set<string>();

    pedidos.forEach((p) => {
      const { dataIda, dataVolta, dataTermino } = obterDatasViagem(p);
      const stPed = statusDe(p);
      const checkinFeito = !!(p["Check-in Feito ?"] || p["Check-in Feito"] || p["Check-in"]);
      const cia = p["Companhia Aérea"];

      if (dataIda) {
        const ano = dataIda.substring(0, 4);
        if (/^\d{4}$/.test(ano)) anos.add(ano);
      }

      if (cia && typeof cia === "string" && cia.trim()) cias.add(cia.trim());

      if (stPed === "Arquivado") {
        arquivadosCount++;
        return;
      }

      const statusCheckin = verificarJanelaCheckin(dataIda, dataVolta, cia, checkinFeito);
      if (statusCheckin.aberto) {
        checkinCount++;
      }

      if (dataTermino && dataTermino < hoje) {
        historicoCount++;
      } else {
        ativosCount++;
      }
    });

    return {
      contadores: {
        ativos: ativosCount,
        checkin48h: checkinCount,
        historico: escoposCarregados.historico
          ? historicoCount
          : (contadoresServidor?.historico ?? historicoCount),
        arquivados: escoposCarregados.arquivados
          ? arquivadosCount
          : (contadoresServidor?.arquivados ?? 0) + arquivadosCount,
      },
      anosDisponiveis: Array.from(anos).sort().reverse(),
      companhiasDisponiveis: Array.from(cias).sort(),
    };
  }, [pedidos, escoposCarregados.historico, escoposCarregados.arquivados, contadoresServidor]);

  const varrerVoosAtivos = useCallback(async (listaPedidos: any[], silencioso = false) => {
    if (!silencioso) setAVarrerRadar(true);
    try {
      const hoje = new Date().toISOString().substring(0, 10);
      const trechos: any[] = [];
      for (const p of listaPedidos) {
        if (statusDe(p) === "Arquivado") continue;
        const ref = refDe(p);
        const pax = extrairPax(p);
        const rota = p["Rota"] || "—";
        const { dataIda, dataVolta } = obterDatasViagem(p);
        const vooIda = String(p["Voo Ida"] || p["Voo"] || "").trim();
        const horaIda = String(p["Hora Ida"] || p["Hora"] || "").trim();
        const vooReg = String(p["Voo Regresso"] || "").trim();
        const horaReg = String(p["Hora Regresso"] || "").trim();

        if (vooIda && dataIda && dataIda >= hoje) {
          trechos.push({
            pedidoId: p.id,
            ref,
            pax,
            rota,
            trecho: "Ida",
            voo: vooIda,
            dataIso: dataIda,
            horaPrevista: horaIda,
          });
        }
        if (vooReg && dataVolta && dataVolta >= hoje) {
          trechos.push({
            pedidoId: p.id,
            ref,
            pax,
            rota,
            trecho: "Regresso",
            voo: vooReg,
            dataIso: dataVolta,
            horaPrevista: horaReg,
          });
        }
      }

      if (trechos.length === 0) {
        setItensRadarVoos([]);
        return;
      }

      const res = await fetch("/api/voos/varrer-ativos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trechos }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.resultados)) {
        setItensRadarVoos(data.resultados);
      }
    } catch {
      // Silencioso em varrimento automático
    } finally {
      if (!silencioso) setAVarrerRadar(false);
    }
  }, []);

  useEffect(() => {
    if (!aCarregar && pedidos.length > 0 && !radarJaVarreuAuto) {
      setRadarJaVarreuAuto(true);
      varrerVoosAtivos(pedidos, true);
    }
  }, [aCarregar, pedidos, radarJaVarreuAuto, varrerVoosAtivos]);

  async function sincronizarHoraVooPedido(item: any) {
    if (!item?.pedidoId || !item?.horaCompanhia || item.horaCompanhia === "—") return;
    setSincronizandoPedidoId(`${item.pedidoId}-${item.trecho}`);
    try {
      const campoHora = item.trecho === "Regresso" ? "Hora Regresso" : "Hora Ida";
      const res = await fetch(`/api/pedidos/${item.pedidoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [campoHora]: item.horaCompanhia }),
      });
      if (!res.ok) throw new Error("Falha ao atualizar horário.");
      mostrarToast(`Horário de ${item.voo} atualizado para ${item.horaCompanhia}.`, "sucesso");
      setItensRadarVoos((prev) =>
        prev.map((x) =>
          x.pedidoId === item.pedidoId && x.trecho === item.trecho
            ? { ...x, horaCrm: item.horaCompanhia, status: "ON_TIME", temAlerta: false }
            : x
        )
      );
      await carregar(true);
    } catch (e: any) {
      mostrarToast(e?.message || "Erro ao sincronizar horário.", "erro");
    } finally {
      setSincronizandoPedidoId(null);
    }
  }

  const totalAlertasRadar = useMemo(
    () => itensRadarVoos.filter((i) => i.temAlerta).length,
    [itensRadarVoos]
  );

  const filtrados = useMemo(() => {
    const hoje = new Date().toISOString().substring(0, 10);
    let lista = pedidos;

    if (abaOperacional === "arquivados") {
      lista = lista.filter((p) => statusDe(p) === "Arquivado");
    } else if (abaOperacional === "checkin48h") {
      lista = lista.filter((p) => {
        if (statusDe(p) === "Arquivado") return false;
        const { dataIda, dataVolta } = obterDatasViagem(p);
        const checkinFeito = !!(p["Check-in Feito ?"] || p["Check-in Feito"] || p["Check-in"]);
        const cia = p["Companhia Aérea"];
        const statusCheckin = verificarJanelaCheckin(dataIda, dataVolta, cia, checkinFeito);
        return statusCheckin.aberto;
      });
    } else if (abaOperacional === "historico") {
      lista = lista.filter((p) => {
        if (statusDe(p) === "Arquivado") return false;
        const { dataTermino } = obterDatasViagem(p);
        return dataTermino && dataTermino < hoje;
      });
    } else {
      lista = lista.filter((p) => {
        if (statusDe(p) === "Arquivado") return false;
        const { dataTermino } = obterDatasViagem(p);
        return !dataTermino || dataTermino >= hoje;
      });
    }

    if (filtroAno !== "todos") {
      lista = lista.filter((p) => {
        const { dataIda } = obterDatasViagem(p);
        return dataIda && dataIda.startsWith(filtroAno);
      });
    }

    if (filtroCompanhia !== "todas") {
      lista = lista.filter((p) => p["Companhia Aérea"] === filtroCompanhia);
    }

    if (filtroPagamento !== "todos") {
      lista = lista.filter((p) => {
        const st = statusPgto(p);
        if (filtroPagamento === "Pago") return st === "Pago";
        if (filtroPagamento === "Não Pago") return st === "Não Pago";
        return true;
      });
    }

    const q = buscaDiferida.trim().toLowerCase();
    if (q) {
      lista = lista.filter((p) => {
        const ref = refDe(p);
        const pax = extrairPax(p);
        const emp = extrairEmpresa(p);
        const clis = (p["Cliente"] ?? []).map((c: any) => c.nome || c).join(" ");
        const rota = p["Rota"] || "";
        const cia = p["Companhia Aérea"] || "";
        const bilhete = String(p["Número do Bilhete"] || "");

        return [ref, pax, emp, clis, rota, cia, bilhete].join(" ").toLowerCase().includes(q);
      });
    }

    if (ordenacao !== "padrao") {
      const getCriacao = (x: any) => {
        const raw = x.criadoEm || x["Data de Criação"] || x["Data de Criacao"] || x.created_time || x.createdAt || "";
        const ts = raw ? new Date(raw).getTime() : 0;
        return Number.isFinite(ts) ? ts : 0;
      };
      const getValor = (x: any) =>
        Number(x["Preço de Venda"] ?? x["Preco de Venda"] ?? x["Valor"] ?? x.precoVenda ?? 0) || 0;

      return [...lista].sort((a, b) => {
        if (ordenacao === "nome_asc" || ordenacao === "nome_desc") {
          const cmp = extrairPax(a).localeCompare(extrairPax(b), "pt", { sensitivity: "base" });
          return ordenacao === "nome_asc" ? cmp : -cmp;
        }
        if (ordenacao === "ida_asc" || ordenacao === "ida_desc") {
          const da = obterDatasViagem(a).dataIda || "";
          const db = obterDatasViagem(b).dataIda || "";
          if (!da && !db) return 0;
          if (!da) return 1;
          if (!db) return -1;
          return ordenacao === "ida_asc" ? da.localeCompare(db) : db.localeCompare(da);
        }
        if (ordenacao === "criacao_desc" || ordenacao === "criacao_asc") {
          const diff = getCriacao(a) - getCriacao(b);
          if (diff !== 0) return ordenacao === "criacao_asc" ? diff : -diff;
          const refA = String(a["Código"] || a.codigoInterno || a.id || "");
          const refB = String(b["Código"] || b.codigoInterno || b.id || "");
          return ordenacao === "criacao_asc" ? refA.localeCompare(refB) : refB.localeCompare(refA);
        }
        if (ordenacao === "valor_desc" || ordenacao === "valor_asc") {
          const diff = getValor(a) - getValor(b);
          return ordenacao === "valor_asc" ? diff : -diff;
        }
        return 0;
      });
    }

    // Prioriza embarques críticos (< 48h com check-in pendente) no topo quando na vista "Voos Ativos"
    if (abaOperacional === "ativos") {
      return [...lista].sort((a, b) => {
        const da = obterDatasViagem(a);
        const db = obterDatasViagem(b);
        const cka = !!(a["Check-in Feito ?"] || a["Check-in Feito"] || a["Check-in"]);
        const ckb = !!(b["Check-in Feito ?"] || b["Check-in Feito"] || b["Check-in"]);
        const ja = verificarJanelaCheckin(da.dataIda, da.dataVolta, a["Companhia Aérea"], cka);
        const jb = verificarJanelaCheckin(db.dataIda, db.dataVolta, b["Companhia Aérea"], ckb);

        const critA = ja.aberto && !cka ? 1 : 0;
        const critB = jb.aberto && !ckb ? 1 : 0;
        if (critA !== critB) return critB - critA;
        return 0;
      });
    }

    return lista;
  }, [pedidos, abaOperacional, filtroAno, filtroCompanhia, filtroPagamento, buscaDiferida, ordenacao]);

  useEffect(() => {
    setPaginaAtual(1);
    setSelecionados(new Set());
  }, [buscaDiferida, abaOperacional, filtroAno, filtroCompanhia, filtroPagamento, limitePorPagina]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / limitePorPagina));
  const indiceInicio = (paginaAtual - 1) * limitePorPagina;
  const pedidosPaginados = filtrados.slice(indiceInicio, indiceInicio + limitePorPagina);

  const todosDaPaginaSelecionados = useMemo(() => {
    if (pedidosPaginados.length === 0) return false;
    return pedidosPaginados.every((p) => selecionados.has(p.id));
  }, [pedidosPaginados, selecionados]);

  function alternarSelecao(id: string, e: React.MouseEvent | React.ChangeEvent) {
    e.stopPropagation();
    setSelecionados((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function alternarTodosDaPagina() {
    setSelecionados((prev) => {
      const next = new Set(prev);
      if (todosDaPaginaSelecionados) {
        pedidosPaginados.forEach((p) => next.delete(p.id));
      } else {
        pedidosPaginados.forEach((p) => next.add(p.id));
      }
      return next;
    });
  }

  function limparSelecao() {
    setSelecionados(new Set());
  }

  async function abrirLoteGdsSelecionados() {
    if (selecionados.size === 0) return;
    setAPrepararGdsLote(true);
    try {
      const pedidosSel = pedidos.filter((p) => selecionados.has(p.id));
      if (pedidosSel.length === 0) return;

      const clientesBase = await carregarClientes().catch(() => []);
      const porId = new Map<string, any>();
      clientesBase.forEach((c: any) => {
        if (c?.id) porId.set(c.id, c);
      });

      const norm = (v?: string | null) =>
        String(v || "")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-zA-Z0-9\s]/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .toLowerCase();

      const extrairDataIso = (raw: any) => {
        const sVal = raw && typeof raw === "object" && raw.inicio ? String(raw.inicio) : typeof raw === "string" ? raw : "";
        return sVal ? sVal.substring(0, 10) : "";
      };

      const resolverCodigoCia = (nomeCia: string): string => {
        const u = nomeCia.toUpperCase();
        if (u.includes("TAAG") || u === "DT") return "DT";
        if (u.includes("AIR FRANCE") || u === "AF") return "AF";
        if (u.includes("ETHIOPIAN") || u === "ET") return "ET";
        if (u.includes("TAP") || u === "TP") return "TP";
        if (u.includes("MAROC") || u === "AT") return "AT";
        if (u.includes("EMIRATES") || u === "EK") return "EK";
        if (u.includes("LUFTHANSA") || u === "LH") return "LH";
        if (u.includes("QATAR") || u === "QR") return "QR";
        if (u.includes("TURKISH") || u === "TK") return "TK";
        if (u.includes("SOUTH AFRICAN") || u === "SA") return "SA";
        if (u.includes("KENYA") || u === "KQ") return "KQ";
        if (u.includes("BRUSSELS") || u === "SN") return "SN";
        if (u.includes("FLY ANGOLA") || u === "EQ") return "EQ";
        if (u.includes("AIRLINK") || u === "4Z") return "4Z";
        if (u.includes("ASKY") || u === "KP") return "KP";
        return "";
      };

      const AEROPORTOS_AO = new Set([
        "LAD", "NBJ", "CAB", "VHC", "SDD", "NOV", "BUG", "CBT",
        "SZA", "SPP", "MSZ", "LUO", "GXG", "UGO", "MEG", "NDD", "SVP", "VPE", "KNP",
      ]);

      let todasRotasDomesticas = true;
      let temRotaValida = false;
      const contagemCias = new Map<string, number>();

      const listaPax: PassageiroLoteGds[] = [];
      const vistosChave = new Set<string>();

      for (const ped of pedidosSel as any[]) {
        const ciaCod = resolverCodigoCia(String(ped["Companhia Aérea"] || ""));
        if (ciaCod) contagemCias.set(ciaCod, (contagemCias.get(ciaCod) || 0) + 1);

        const rotaRaw = String(ped["Rota"] || "").toUpperCase();
        const codigosIata = rotaRaw.match(/\b[A-Z]{3}\b/g) || [];
        if (codigosIata.length >= 2) {
          temRotaValida = true;
          if (codigosIata.some((cod) => !AEROPORTOS_AO.has(cod))) {
            todasRotasDomesticas = false;
          }
        }

        const relCli = Array.isArray(ped.Cliente) ? ped.Cliente[0] : ped.Cliente;
        const cliId = typeof relCli === "string" ? relCli : relCli?.id || ped.clienteId || "";
        const nomePed = String(ped["Titulo do Pedido"] || ped.Requerente || "")
          .replace(/\s*\([A-Z0-9]+\)$/i, "")
          .trim();

        let cli = cliId ? porId.get(cliId) : null;
        if (!cli && nomePed) {
          const alvoNorm = norm(nomePed);
          const tokens = alvoNorm.split(" ").filter((t) => t.length >= 2);
          cli =
            clientesBase.find((c: any) => norm(extrairTexto(c["Nome do Cliente"])) === alvoNorm) ||
            (tokens.length >= 2
              ? clientesBase.find((c: any) => {
                  const cn = norm(extrairTexto(c["Nome do Cliente"]));
                  return cn.includes(tokens[0]) && cn.includes(tokens[tokens.length - 1]);
                })
              : null);
        }

        const chaveDedup = cli?.id || norm(nomePed) || ped.id;
        if (vistosChave.has(chaveDedup)) continue;
        vistosChave.add(chaveDedup);

        if (cli) {
          listaPax.push({
            id: cli.id,
            nomeCompleto: extrairTexto(cli["Nome do Cliente"]) || nomePed,
            apelido: extrairTexto(cli.Apelido),
            nomesProprios: extrairTexto(cli["Nomes Próprios"]),
            nacionalidade: extrairTexto(cli.Nacionalidade),
            numeroPassaporte: extrairTexto(cli["Nº do Passaporte"]),
            validadePassaporte: extrairDataIso(cli["Validade do Passaporte"]),
            numeroBi: extrairTexto(cli["Nº do BI"]),
            validadeBi: extrairDataIso(cli["Validade do BI"]),
            dataNascimento: extrairDataIso(cli["Data de Nascimento"]),
            genero: extrairTexto(cli["Género"]),
            telefone: extrairTexto(cli.Telefone) || String(ped.Telefone || ped.whatsappDestino || ""),
            email: extrairTexto(cli.Email) || String(ped.Email || ""),
          });
        } else {
          listaPax.push({
            id: ped.id,
            nomeCompleto: nomePed || "Passageiro",
            telefone: String(ped.Telefone || ped.whatsappDestino || ""),
            email: String(ped.Email || ""),
          });
        }
      }

      let ciaDominante: string | undefined = undefined;
      let maxCia = 0;
      for (const [cod, qtd] of contagemCias.entries()) {
        if (qtd > maxCia) {
          maxCia = qtd;
          ciaDominante = cod;
        }
      }

      const algumComBi = listaPax.some((x) => Boolean(x.numeroBi));
      const algumComPassaporte = listaPax.some((x) => Boolean(x.numeroPassaporte));
      const docSugerido: "Passaporte" | "BI" =
        (temRotaValida && todasRotasDomesticas && algumComBi) || (!algumComPassaporte && algumComBi)
          ? "BI"
          : "Passaporte";

      const pedRef = pedidosSel.find((x: any) => x?.rota || x?.Rota || x?.dataIda || x?.["Data de Ida"]) || pedidosSel[0];
      const rotaRaw = String(pedRef?.rota || pedRef?.Rota || "").toUpperCase();
      const codigosIata = rotaRaw.match(/\b[A-Z]{3}\b/g) || [];
      const extrairIsoPedido = (val: any): string => {
        if (!val) return "";
        if (typeof val === "string") return val.slice(0, 10);
        if (typeof val === "object" && typeof val.inicio === "string") return val.inicio.slice(0, 10);
        if (typeof val === "object" && typeof val.start === "string") return val.start.slice(0, 10);
        return "";
      };
      const dataIdaRef = extrairIsoPedido(pedRef?.dataIda ?? pedRef?.["Data de Ida"]);
      const dataRegRef = extrairIsoPedido(pedRef?.dataRegresso ?? pedRef?.["Data de Regresso"] ?? pedRef?.["Regresso"] ?? pedRef?.regresso);

      setDispLoteGds({
        origem: codigosIata[0] || "",
        destino: codigosIata[1] || "",
        dataIda: dataIdaRef,
        dataRegresso: dataRegRef,
      });
      setPassageirosLoteGds(listaPax);
      setCiaLoteGds(ciaDominante || "DT");
      setDocLoteGds(docSugerido);
      setModalLoteGdsAberto(true);
    } finally {
      setAPrepararGdsLote(false);
    }
  }

  async function marcarCheckinEmLote() {
    if (selecionados.size === 0) return;
    setAProcessarLote(true);
    const ids = Array.from(selecionados);

    setPedidos((prev) =>
      prev.map((item) =>
        selecionados.has(item.id)
          ? { ...item, "Check-in Feito ?": true, "Check-in Feito": true }
          : item
      )
    );

    try {
      await Promise.all(
        ids.map((id) =>
          fetch(`/api/pedidos/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ "Check-in Feito ?": true }),
          })
        )
      );
      invalidarCachePedidos();
      mostrarToast(`Check-in confirmado para ${ids.length} pedido(s)!`, "sucesso");
      limparSelecao();
    } catch {
      mostrarToast("Erro ao processar check-in em lote.", "erro");
      carregar(true);
    } finally {
      setAProcessarLote(false);
    }
  }

  async function marcarPagoEmLote() {
    if (selecionados.size === 0) return;
    setAProcessarLote(true);
    const ids = Array.from(selecionados);

    setPedidos((prev) =>
      prev.map((item) =>
        selecionados.has(item.id)
          ? { ...item, "Status de Pagamento": "Pago", "Status Pagamento": "Pago" }
          : item
      )
    );

    try {
      await Promise.all(
        ids.map((id) =>
          fetch(`/api/pedidos/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ "Status de Pagamento": "Pago" }),
          })
        )
      );
      invalidarCachePedidos();
      mostrarToast(`${ids.length} pedido(s) marcado(s) como Pago!`, "sucesso");
      limparSelecao();
    } catch {
      mostrarToast("Erro ao atualizar pagamentos em lote.", "erro");
      carregar(true);
    } finally {
      setAProcessarLote(false);
    }
  }

  async function arquivarEmLote() {
    if (selecionados.size === 0) return;
    if (perfil !== "supervisor") {
      mostrarToast("Apenas supervisores podem arquivar em lote.", "erro");
      return;
    }
    setAProcessarLote(true);
    const ids = Array.from(selecionados);

    setPedidos((prev) =>
      prev.map((item) =>
        selecionados.has(item.id)
          ? { ...item, "Status do Pedido": "Arquivado" }
          : item
      )
    );

    try {
      await Promise.all(
        ids.map((id) =>
          fetch(`/api/pedidos/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ "Status do Pedido": "Arquivado" }),
          })
        )
      );
      invalidarCachePedidos();
      mostrarToast(`${ids.length} pedido(s) arquivado(s)!`, "sucesso");
      limparSelecao();
    } catch {
      mostrarToast("Erro ao arquivar pedidos em lote.", "erro");
      carregar(true);
    } finally {
      setAProcessarLote(false);
    }
  }

  async function abrirPortalCheckinQuadro(p: any, urlCheckin: string, ciaNome: string, e: React.MouseEvent) {
    e.stopPropagation();
    const pnr = refDe(p);
    const bilhete = String(p["Número do Bilhete"] || "").trim();
    const codigo = pnr && pnr !== "—" ? pnr : bilhete;
    const apelido = extrairApelidoCheckin(extrairPax(p));
    if (codigo) {
      try { await navigator.clipboard.writeText(codigo); } catch {}
    }
    if (urlCheckin) {
      window.open(urlCheckin, "_blank", "noopener,noreferrer");
    }
    mostrarToast(
      codigo
        ? `PNR ${codigo} copiado · Portal ${ciaNome || "companhia"} aberto${apelido ? ` (Apelido: ${apelido})` : ""}`
        : `Portal de check-in ${ciaNome || ""} aberto!`,
      "sucesso"
    );
  }

  async function copiarApelidoQuadro(p: any, e: React.MouseEvent) {
    e.stopPropagation();
    const apelido = extrairApelidoCheckin(extrairPax(p));
    if (!apelido) {
      mostrarToast("Não foi possível extrair o apelido deste passageiro.", "info");
      return;
    }
    try {
      await navigator.clipboard.writeText(apelido);
      mostrarToast(`Apelido "${apelido}" copiado para o check-in!`, "sucesso");
    } catch {
      mostrarToast("Não foi possível copiar o apelido.", "erro");
    }
  }

  async function alternarCheckinRapido(p: any, e: React.MouseEvent) {
    e.stopPropagation();
    const pnr = refDe(p);
    const checkinAtual = !!(p["Check-in Feito ?"] || p["Check-in Feito"] || p["Check-in"]);
    const novoValor = !checkinAtual;

    setPedidos((prev) =>
      prev.map((item) =>
        item.id === p.id
          ? { ...item, "Check-in Feito ?": novoValor, "Check-in Feito": novoValor }
          : item
      )
    );

    try {
      const r = await fetch(`/api/pedidos/${p.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ "Check-in Feito ?": novoValor }),
      });
      if (!r.ok) throw new Error("falha");
      invalidarCachePedidos();
      mostrarToast(
        novoValor
          ? `Check-in confirmado para ${extrairPax(p)} (${pnr})!`
          : `Check-in revertido para pendente (${pnr}).`,
        "sucesso"
      );
    } catch {
      setPedidos((prev) =>
        prev.map((item) =>
          item.id === p.id
            ? { ...item, "Check-in Feito ?": checkinAtual, "Check-in Feito": checkinAtual }
            : item
        )
      );
      mostrarToast("Erro ao atualizar o check-in.", "erro");
    }
  }

  async function alternarPagamentoRapido(p: any, e: React.MouseEvent) {
    e.stopPropagation();
    const atual = statusPgto(p);
    const novoStatus = atual === "Pago" ? "Não Pago" : "Pago";

    setPedidos((prev) =>
      prev.map((item) =>
        item.id === p.id
          ? { ...item, "Status de Pagamento": novoStatus, "Status Pagamento": novoStatus }
          : item
      )
    );

    try {
      const r = await fetch(`/api/pedidos/${p.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ "Status de Pagamento": novoStatus }),
      });
      if (!r.ok) throw new Error("falha");
      invalidarCachePedidos();
      mostrarToast(`Pedido marcado como ${novoStatus}.`, "info");
    } catch {
      setPedidos((prev) => prev.map((item) => (item.id === p.id ? p : item)));
      mostrarToast("Não foi possível atualizar o pagamento.", "erro");
    }
  }

  async function mover(id: string, status: string) {
    if (status === "Arquivado" && perfil !== "supervisor") {
      mostrarToast("Apenas supervisores podem arquivar pedidos.", "erro");
      return;
    }
    const antigo = pedidos.find((p) => p.id === id);
    if (!antigo || statusDe(antigo) === status) return;

    setPedidos((ps) => ps.map((p) => (p.id === id ? { ...p, "Status do Pedido": status } : p)));
    try {
      const r = await fetch(`/api/pedidos/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ "Status do Pedido": status }),
      });
      if (r.status === 401) return router.push("/login");
      const d = await r.json();
      if (!r.ok) throw new Error(d.erro ?? "Falha ao atualizar");
      invalidarCachePedidos();
      setPedidos((ps) => ps.map((p) => (p.id === id ? d : p)));
      mostrarToast("Estado atualizado.", "sucesso");
    } catch (e) {
      setPedidos((ps) =>
        ps.map((p) => (p.id === id ? { ...p, "Status do Pedido": antigo["Status do Pedido"] } : p))
      );
      mostrarToast(`Erro ao atualizar: ${(e as Error).message}`, "erro");
    }
  }

  async function confirmarAcaoModal() {
    if (!pedidoParaAcao) return;
    const { pedido, tipo } = pedidoParaAcao;
    const pnr = refDe(pedido);
    setAProcessarAcao(true);

    try {
      if (tipo === "arquivar") {
        await mover(pedido.id, "Arquivado");
        mostrarToast(`Pedido ${pnr} movido para os Arquivados.`, "info");
      } else if (tipo === "eliminar") {
        await fetch(`/api/pedidos/${pedido.id}`, { method: "DELETE" });
        invalidarCachePedidos();
        setPedidos((ps) => ps.filter((item) => item.id !== pedido.id));
        mostrarToast(`Pedido ${pnr} eliminado permanentemente.`, "sucesso");
      }
      setPedidoParaAcao(null);
    } catch {
      mostrarToast("Erro ao processar a operação.", "erro");
    } finally {
      setAProcessarAcao(false);
    }
  }

  async function restaurarPedido(p: any) {
    const pnr = refDe(p);
    await mover(p.id, "Concluído");
    mostrarToast(`Pedido ${pnr} restaurado.`, "sucesso");
  }

  function exportarCSV() {
    if (!podeExportar) {
      mostrarToast("Sem permissão para exportar relatórios ou listas.", "erro");
      return;
    }
    if (filtrados.length === 0) {
      mostrarToast("Nenhum pedido para exportar nesta vista.", "info");
      return;
    }

    const cabecalho = ["PNR / Ref", "Passageiro / Requerente", "Empresa", "Companhia Aérea", "Rota", "Nº do Bilhete", "Data de Ida", "Data de Volta", "Preço (AOA)", "Pagamento", "Check-in", "Estado Operacional"];
    const linhas = filtrados.map((p) => {
      const { dataIda, dataVolta } = obterDatasViagem(p);
      const checkinFeito = !!(p["Check-in Feito ?"] || p["Check-in Feito"] || p["Check-in"]);
      return [
        `"${refDe(p)}"`,
        `"${extrairPax(p).replace(/"/g, '""')}"`,
        `"${extrairEmpresa(p).replace(/"/g, '""')}"`,
        `"${p["Companhia Aérea"] || ""}"`,
        `"${(p["Rota"] || "").replace(/"/g, '""')}"`,
        `"${p["Número do Bilhete"] || ""}"`,
        `"${dia(dataIda)}"`,
        `"${dia(dataVolta)}"`,
        `"${obterPreco(p)}"`,
        `"${statusPgto(p)}"`,
        `"${checkinFeito ? "Sim" : "Não"}"`,
        `"${statusDe(p)}"`,
      ];
    });

    const csvContent = "\uFEFF" + [cabecalho.join(";"), ...linhas.map((l) => l.join(";"))].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `pedidos_${abaOperacional}_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    mostrarToast(`${filtrados.length} pedido(s) exportado(s).`, "sucesso");
  }

  const kpis = useMemo(() => {
    let receita = 0;
    let valorPorReceber = 0;
    let pagos = 0;
    let pendentes = 0;
    let comValor = 0;
    let criticosCheckin = 0;

    filtrados.forEach((p) => {
      const valor = obterPreco(p);
      const st = statusPgto(p);

      if (valor > 0) {
        receita += valor;
        comValor++;
        if (st !== "Pago") {
          valorPorReceber += valor;
        }
      }

      if (st === "Pago") pagos++;
      else if (valor > 0) pendentes++;

      const { dataIda, dataVolta } = obterDatasViagem(p);
      const checkinFeito = !!(p["Check-in Feito ?"] || p["Check-in Feito"] || p["Check-in"]);
      const janela = verificarJanelaCheckin(dataIda, dataVolta, p["Companhia Aérea"], checkinFeito);
      if (janela.aberto && !checkinFeito) {
        criticosCheckin++;
      }
    });

    return {
      total: filtrados.length,
      receita,
      valorPorReceber,
      pagos,
      pendentes,
      comValor,
      semValor: filtrados.length - comValor,
      criticosCheckin,
    };
  }, [filtrados]);


  function obterIdentificadorBreadcrumb(item: any): string {
    if (!item || item === "novo") return "";
    const pnr = String(item["PNR/Ref"] || item.PNR || "").trim().toUpperCase();
    const refLg = String(item["Referência"] || item.Ref || "").trim();
    const idCurto = pnr || refLg || (item.id ? String(item.id).slice(0, 8).toUpperCase() : "PEDIDO");
    const nomePax = String(extrairPax(item) || "").replace(/\s*\([A-Z0-9]{4,8}\)\s*$/i, "").trim();
    return nomePax ? `${idCurto} · ${nomePax}` : idCurto;
  }


  useEffect(() => {
    if (typeof document === "undefined") return;
    if (aberto && aberto !== "novo") {
      document.title = `${obterIdentificadorBreadcrumb(aberto)} — Luandagate CRM`;
    } else {
      document.title = "Pedidos & Bilhética — Luandagate CRM";
    }
  }, [aberto]);

  const hojeIso = new Date().toISOString().substring(0, 10);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", backgroundColor: "var(--bg)" }}>
      {/* 1. Header Global com Gatilho Spotlight Oficial */}
      <BarraSuperior nome={nome} perfil={perfil} temaEscuro={!isLight} onAlternarTema={alternarTema} buscaAtiva={busca} onLimparBusca={() => {
          setBusca("");
          const url = new URL(window.location.href);
          url.searchParams.delete("q");
          window.history.replaceState({}, "", url.pathname + (url.search || ""));
        }} placeholderBusca="Pesquisar PNR, cliente..." subtituloCustom={aberto && aberto !== "novo" ? obterIdentificadorBreadcrumb(aberto) : undefined} />

      {/* 2. Conteúdo Principal */}
      <main className="view-container" style={{ flex: 1, paddingBottom: "70px", display: "flex", flexDirection: "column", gap: "20px" }}>
        <GavetaPerfil360 alvo={alvo360} onFechar={() => setAlvo360(null)} />
        <ModalLoteGds
          aberto={modalLoteGdsAberto}
          passageiros={passageirosLoteGds}
          ciaInicial={ciaLoteGds}
          docInicial={docLoteGds}
          disponibilidadeInicial={dispLoteGds}
          onFechar={() => setModalLoteGdsAberto(false)}
        />
        {aberto && aberto !== "novo" ? (
          <FichaPedido
          pedido={aberto}
          perfil={perfil}
          onFechar={() => {
            setAberto(null);
            if (typeof window !== "undefined") {
              sessionStorage.removeItem("luandagate:abrir-pedido-id");
              sessionStorage.removeItem("luandagate:abrir-pedido-obj");
              const url = new URL(window.location.href);
              url.searchParams.delete("id");
              url.searchParams.delete("pedido");
              window.history.replaceState({}, "", url.pathname + (url.search || ""));
            }
          }}
          onGuardado={() => {
            invalidarCachePedidos();
            carregar(true);
          }}
          onArquivado={(id) => {
            invalidarCachePedidos();
            setPedidos((ps) => ps.filter((p) => p.id !== id));
          }}
        />
        ) : (
          <>

        
        {/* Cabeçalho da Página com Ações de Contexto */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "16px", marginTop: "10px" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 800, color: "var(--txt-heading)", letterSpacing: "-0.5px" }}>
              Gestão de Pedidos
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: "13px", color: "var(--mut)" }}>
              Controlo operacional de reservas, bilhetes e monitorização de voos.
            </p>
          </div>

          <div className="filter-selects-grid">
            <div style={{ display: "inline-flex", alignItems: "center", height: "34px", background: "var(--input-bg)", padding: "2px", borderRadius: "9px", border: "1px solid var(--bd)" }}>
              <button
                type="button"
                onClick={() => setVista("lista")}
                style={{
                  border: vista === "lista" ? "1px solid var(--primary-tint-bd)" : "1px solid transparent",
                  background: vista === "lista" ? "var(--primary-tint-bg)" : "transparent",
                  color: vista === "lista" ? "var(--primary)" : "var(--mut)",
                  fontWeight: vista === "lista" ? 700 : 500,
                  boxShadow: vista === "lista" ? "var(--shadow-sm)" : "none",
                  borderRadius: "6px",
                  padding: "5px 10px",
                  fontSize: "12px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                }}
              >
                <Icons.List />
                <span>Lista</span>
              </button>
              <button
                type="button"
                onClick={() => setVista("calendario")}
                style={{
                  border: vista === "calendario" ? "1px solid var(--primary-tint-bd)" : "1px solid transparent",
                  background: vista === "calendario" ? "var(--primary-tint-bg)" : "transparent",
                  color: vista === "calendario" ? "var(--primary)" : "var(--mut)",
                  fontWeight: vista === "calendario" ? 700 : 500,
                  boxShadow: vista === "calendario" ? "var(--shadow-sm)" : "none",
                  borderRadius: "6px",
                  padding: "5px 10px",
                  fontSize: "12px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                }}
              >
                <Icons.Kanban />
                <span>Calendário</span>
              </button>
            </div>

            <div style={{ position: "relative" }} ref={dropdownRef}>
              <button type="button"
                className="sec"
                onClick={() => setMenuDadosAberto(!menuDadosAberto)}
                style={{ gap: "6px", height: "34px", borderRadius: "9px" }}
              >
                <Icons.Database />
                <span className="btn-text">Dados</span>
                <Icons.ChevronDown />
              </button>

              {menuDadosAberto && (
                <div
                  style={{
                    position: "absolute",
                    top: "100%",
                    right: 0,
                    marginTop: "6px",
                    background: "var(--card)",
                    border: "1px solid var(--bd)",
                    borderRadius: "10px",
                    boxShadow: "var(--shadow-hover)",
                    padding: "4px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "2px",
                    zIndex: 100,
                    minWidth: "160px",
                  }}
                >
                  <button
                    type="button"
                    className="sec"
                    onClick={() => {
                      setModalImportarAberto(true);
                      setMenuDadosAberto(false);
                    }}
                    style={{ width: "100%", justifyContent: "flex-start", border: "none" }}
                  >
                    <Icons.UploadCloud /> Importar CSV
                  </button>
                  <button
                    type="button"
                    className="sec"
                    onClick={() => {
                      exportarCSV();
                      setMenuDadosAberto(false);
                    }}
                    style={{ width: "100%", justifyContent: "flex-start", border: "none" }}
                  >
                    <Icons.Download /> Exportar Tabela
                  </button>
                </div>
              )}
            </div>

            <button type="button"
              className="sec"
              onClick={() => {
                carregar(true);
                mostrarToast("Pedidos sincronizados.", "info");
              }}
              disabled={aCarregar}
              title="Atualizar Pedidos"
              style={{ padding: "0 10px", height: "34px", borderRadius: "9px" }}
            >
              <Icons.Refresh spinning={aCarregar} />
              <span className="refresh-btn-mobile">Atualizar</span>
            </button>

            <button
              type="button"
              className="sec"
              onClick={() => setModalGdsAberto(true)}
              style={{
                height: "34px",
                borderRadius: "9px",
                gap: "6px",
                color: "var(--txt-heading)",
                borderColor: "var(--bd)",
                fontWeight: 600,
              }}
              title="Colar tela do Sabre / Travelport / Amadeus e importar em 1 clique"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              <span className="gds-btn-desktop">Colar do GDS</span>
              <span className="gds-btn-mobile">Ler Bilhete PDF</span>
            </button>

            <button type="button" className="pri" onClick={() => setAberto("novo")} style={{ height: "34px", borderRadius: "9px" }}>
              + Novo Pedido
            </button>
          </div>
        </div>

        {/* Estilos responsivos refinados de UX/UI para Mobile */}
        <style>{`
          @media (min-width: 769px) {
            .pedidos-kpi-radar-info {
              display: contents !important;
            }
            .pedidos-kpi-radar-title {
              order: 1;
            }
            .pedidos-kpi-radar .pedidos-kpi-value {
              order: 2;
            }
            .pedidos-kpi-radar-sub {
              order: 3;
            }
          }
          @media (max-width: 768px) {
            .pedidos-kpi-grid {
              grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
              gap: 8px !important;
            }
            .pedidos-kpi-card {
              padding: 10px 12px !important;
              border-radius: 10px !important;
              gap: 2px !important;
            }
            .pedidos-kpi-grid > .pedidos-kpi-card:nth-child(3) {
              grid-column: 1 / -1 !important;
              flex-direction: row !important;
              align-items: center !important;
              justify-content: space-between !important;
            }
            .pedidos-kpi-value {
              font-size: 16px !important;
            }
            .pedidos-kpi-sub {
              display: none !important;
            }
            .pedidos-kpi-radar {
              grid-column: 1 / -1 !important;
              order: -1 !important;
              flex-direction: row !important;
              align-items: center !important;
              justify-content: space-between !important;
              padding: 10px 14px !important;
            }
            .pedidos-kpi-radar .pedidos-kpi-radar-sub {
              display: block !important;
              font-size: 10.5px !important;
            }
            .filter-pills-scroll {
              mask-image: linear-gradient(to right, #000 88%, transparent 100%);
              -webkit-mask-image: linear-gradient(to right, #000 88%, transparent 100%);
              padding-right: 24px !important;
            }
          }
        `}</style>

        {/* Faixa Executiva de KPIs (Oculta para agentes; visível apenas para Admin/Supervisor) */}
        {perfil !== "agente" && vista !== "calendario" && (
          <section
            className="pedidos-kpi-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: "10px",
              marginTop: 0,
            }}
          >
            <div
              className="pedidos-kpi-card"
              style={{
                background: "var(--card)",
                border: "1px solid var(--bd)",
                borderRadius: "14px",
                padding: "14px 16px",
                display: "flex",
                flexDirection: "column",
                gap: "2px",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              <span style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Volume na Vista
              </span>
              <div className="pedidos-kpi-value" style={{ fontSize: "18px", fontWeight: 800, color: "var(--txt-heading)", fontFamily: "\"Source Code Pro\", monospace", fontVariantNumeric: "tabular-nums", letterSpacing: "-0.3px", marginTop: "2px" }}>
                {kpis.total} bilhetes
              </div>
            </div>

            <div
              className="pedidos-kpi-card"
              style={{
                background: "var(--card)",
                border: "1px solid var(--bd)",
                borderRadius: "14px",
                padding: "14px 16px",
                display: "flex",
                flexDirection: "column",
                gap: "2px",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              <span style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Faturação Registada
              </span>
              <div className="pedidos-kpi-value" style={{ fontSize: "18px", fontWeight: 800, color: kpis.receita > 0 ? "var(--status-pago-txt)" : "var(--txt-heading)", letterSpacing: "-0.4px" }}>
                {kpis.receita > 0 ? `${kpis.receita.toLocaleString("pt-PT")} AOA` : "0 AOA"}
              </div>
            </div>

            <div
              className="pedidos-kpi-card"
              style={{
                background: "var(--card)",
                border: "1px solid var(--bd)",
                borderRadius: "14px",
                padding: "14px 16px",
                display: "flex",
                flexDirection: "column",
                gap: "2px",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              <span style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Liquidação
              </span>
              <div className="pedidos-kpi-value" style={{ fontSize: "18px", fontWeight: 800, color: "var(--txt-heading)", letterSpacing: "-0.4px" }}>
                <span style={{ color: "var(--status-pago-txt)" }}>{kpis.pagos} Pagos</span>
                <span style={{ color: "var(--bd)", margin: "0 5px" }}>/</span>
                <span style={{ color: "var(--status-pendente-txt)" }}>{kpis.pendentes} Pend.</span>
              </div>
            </div>

            <div
              className="pedidos-kpi-card pedidos-kpi-radar"
              onClick={() => contadores.checkin48h > 0 && setAbaOperacional("checkin48h")}
              style={{
                background: contadores.checkin48h > 0 ? "rgba(239, 68, 68, 0.06)" : "var(--card)",
                border: `1px solid ${contadores.checkin48h > 0 ? "rgba(239, 68, 68, 0.4)" : "var(--bd)"}`,
                borderRadius: "14px",
                padding: "14px 16px",
                display: "flex",
                flexDirection: "column",
                gap: "2px",
                boxShadow: "var(--shadow-sm)",
                cursor: contadores.checkin48h > 0 ? "pointer" : "default",
              }}
              title={contadores.checkin48h > 0 ? "Clique para filtrar os embarques urgentes (< 48h)" : "Nenhum embarque crítico pendente"}
            >
              <span className="pedidos-kpi-radar-title" style={{ fontSize: "10px", fontWeight: 700, color: contadores.checkin48h > 0 ? "var(--status-pendente-txt)" : "var(--mut)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Radar Embarques (&lt; 48h)
              </span>
              <div className="pedidos-kpi-value" style={{ fontSize: "18px", fontWeight: 800, color: contadores.checkin48h > 0 ? "var(--status-pendente-txt)" : "var(--status-pago-txt)", fontFamily: "\"Source Code Pro\", monospace", fontVariantNumeric: "tabular-nums", letterSpacing: "-0.3px", whiteSpace: "nowrap", marginTop: "2px" }}>
                {contadores.checkin48h > 0 ? `${contadores.checkin48h} Pendentes` : "Tudo em dia"}
              </div>
            </div>
          </section>
        )}

        {/* Abas Operacionais */}
        <section className="filter-bar-panel">
          <div className="filter-pills-scroll">
            <button
              type="button"
              onClick={() => setAbaOperacional("ativos")}
              className={`quadro-scope-pill ${abaOperacional === "ativos" ? "is-active" : ""}`}
            >
              <span className="quadro-scope-icon" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
                </svg>
              </span>
              <span>Voos Ativos</span>
              <span className="quadro-scope-count">{contadores.ativos}</span>
            </button>

            <button
              type="button"
              onClick={() => setAbaOperacional("checkin48h")}
              className={`quadro-scope-pill ${contadores.checkin48h > 0 ? "has-danger" : ""} ${abaOperacional === "checkin48h" ? "is-active" : ""}`}
            >
              <span className="quadro-scope-icon" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9" />
                  <polyline points="12 7 12 12 15.5 14" />
                </svg>
              </span>
              <span>Radar Check-in</span>
              <span className="quadro-scope-count">{contadores.checkin48h}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAbaOperacional("radarVoos");
                if (itensRadarVoos.length === 0) varrerVoosAtivos(pedidos, false);
              }}
              className={`quadro-scope-pill ${totalAlertasRadar > 0 ? "has-warning" : ""} ${abaOperacional === "radarVoos" ? "is-active" : ""}`}
            >
              <span className="quadro-scope-icon" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6.99 11L3 15l3.99 4v-3H14v-2H6.99v-3zM21 9l-3.99-4v3H10v2h7.01v3L21 9z" />
                </svg>
              </span>
              <span>Alterações</span>
              <span className="quadro-scope-count">{totalAlertasRadar}</span>
            </button>

            <button
              type="button"
              onMouseEnter={() => prefetchEscopoPedidos("historico")}
              onMouseLeave={() => cancelarPrefetchEscopoPedidos("historico")}
              onClick={() => setAbaOperacional("historico")}
              className={`quadro-scope-pill ${abaOperacional === "historico" ? "is-active" : ""}`}
            >
              <span>Histórico</span>
              <span className="quadro-scope-count">{contadores.historico}</span>
            </button>

            <button
              type="button"
              onMouseEnter={() => prefetchEscopoPedidos("arquivados")}
              onMouseLeave={() => cancelarPrefetchEscopoPedidos("arquivados")}
              onClick={() => setAbaOperacional("arquivados")}
              className={`quadro-scope-pill ${abaOperacional === "arquivados" ? "is-active" : ""}`}
            >
              <span>Arquivados</span>
              <span className="quadro-scope-count">{contadores.arquivados}</span>
            </button>
          </div>

          <div className="quadro-filter-selects">
            <SelectCustom
              className=""
              searchable
              value={filtroCompanhia}
              onChange={setFiltroCompanhia}
              options={[
                { value: "todas", label: "Companhia: Todas" },
                ...companhiasDisponiveis.map((c: string) => ({ value: c, label: c })),
              ]}
              style={{
                width: "auto",
                height: "34px",
                minWidth: "118px",
                background: "var(--card)",
                color: "var(--txt-heading)",
                border: "1px solid var(--bd)",
                borderRadius: "9px",
                padding: "0 8px",
                fontSize: "12px",
              }}
            />

            {vista !== "calendario" && (
            <SelectCustom
              className=""
              value={filtroPagamento}
              onChange={setFiltroPagamento}
              options={[{"value":"todos","label":"Pagamento: Todos"},{"value":"Pago","label":"Pagos"},{"value":"Não Pago","label":"Pendentes"}]}
              style={{
                width: "auto",
                height: "34px",
                minWidth: "118px",
                background: "var(--card)",
                color: "var(--txt-heading)",
                border: "1px solid var(--bd)",
                borderRadius: "9px",
                padding: "0 8px",
                fontSize: "12px",
              }}
            />
            )}

            {vista !== "calendario" && (
            <SelectCustom
              className=""
              value={ordenacao}
              onChange={(val) => {
                setOrdenacao(val);
                setPaginaAtual(1);
              }}
              options={[{"value":"padrao","label":"Ordenar: Padrão"},{"value":"ida_asc","label":"Data de Ida (Mais próxima)"},{"value":"ida_desc","label":"Data de Ida (Mais distante)"},{"value":"criacao_desc","label":"Criação (Mais recentes)"},{"value":"criacao_asc","label":"Criação (Mais antigos)"},{"value":"nome_asc","label":"Passageiro (A – Z)"},{"value":"nome_desc","label":"Passageiro (Z – A)"},{"value":"valor_desc","label":"Valor (Maior → Menor)"},{"value":"valor_asc","label":"Valor (Menor → Maior)"}]}
              style={{
                width: "auto",
                height: "34px",
                minWidth: "118px",
                background: "var(--card)",
                color: "var(--txt-heading)",
                border: "1px solid var(--bd)",
                borderRadius: "9px",
                padding: "0 8px",
                fontSize: "12px",
              }}
            />
            )}
          </div>
        </section>

        {/* VISTA DEDICADA: RADAR DE ALTERAÇÕES DE VOO */}
        {abaOperacional === "radarVoos" ? (
          <div className="data-table-card" style={{ padding: "18px", display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
              <div>
                <h2 style={{ fontSize: "15px", fontWeight: 800, color: "var(--txt-heading)", display: "flex", alignItems: "center", gap: "8px", margin: 0 }}>
                  <Icons.Radar />
                  <span>Monitor Global de Alterações de Horário &amp; Estado de Voos</span>
                </h2>
                <p style={{ fontSize: "12px", color: "var(--mut)", marginTop: "4px" }}>
                  Comparação automática entre o horário registado no CRM e o horário publicado na companhia aérea (AeroDataBox / Aviationstack), antes mesmo de cair na Queue do GDS.
                </p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="sec"
                  onClick={() => setFiltroRadarSoAlertas((v) => !v)}
                  style={{
                    height: "34px",
                    fontSize: "12px",
                    fontWeight: 700,
                    padding: "0 12px",
                    borderColor: filtroRadarSoAlertas ? "#d97706" : "var(--bd)",
                    color: filtroRadarSoAlertas ? "var(--status-parcial-txt)" : "var(--txt)",
                  }}
                >
                  {filtroRadarSoAlertas ? "A mostrar: Só Alterações" : "Mostrar: Todos os Voos"}
                </button>
                <button
                  type="button"
                  className="sec"
                  disabled={aVarrerRadar}
                  onClick={() => varrerVoosAtivos(pedidos, false)}
                  style={{ height: "34px", fontSize: "12px", fontWeight: 700, padding: "0 14px", display: "inline-flex", alignItems: "center", gap: "6px" }}
                >
                  <Icons.Refresh spinning={aVarrerRadar} />
                  <span>{aVarrerRadar ? "A consultar companhias..." : "Varrer Todos os Voos"}</span>
                </button>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "10px" }}>
              <div style={{ padding: "14px 16px", borderRadius: "14px", background: "var(--surf)", border: "1px solid var(--bd)" }}>
                <div style={{ fontSize: "11px", color: "var(--mut)", fontWeight: 700, textTransform: "uppercase" }}>Trechos Monitorizados</div>
                <div style={{ fontSize: "20px", fontWeight: 800, fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", color: "var(--txt-heading)", marginTop: "2px" }}>{itensRadarVoos.length}</div>
              </div>
              <div style={{ padding: "14px 16px", borderRadius: "14px", background: totalAlertasRadar > 0 ? "rgba(245, 158, 11, 0.1)" : "var(--surf)", border: `1px solid ${totalAlertasRadar > 0 ? "#d97706" : "var(--bd)"}` }}>
                <div style={{ fontSize: "11px", color: totalAlertasRadar > 0 ? "var(--status-parcial-txt)" : "var(--mut)", fontWeight: 700, textTransform: "uppercase" }}>Alterações / Atrasos</div>
                <div style={{ fontSize: "20px", fontWeight: 800, fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", color: totalAlertasRadar > 0 ? "var(--status-parcial-txt)" : "var(--txt-heading)", marginTop: "2px" }}>{totalAlertasRadar}</div>
              </div>
              <div style={{ padding: "14px 16px", borderRadius: "14px", background: "var(--surf)", border: "1px solid var(--bd)" }}>
                <div style={{ fontSize: "11px", color: "var(--mut)", fontWeight: 700, textTransform: "uppercase" }}>Confirmados no Horário</div>
                <div style={{ fontSize: "20px", fontWeight: 800, fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", color: "var(--status-pago-txt)", marginTop: "2px" }}>
                  {itensRadarVoos.filter((i) => i.status === "ON_TIME").length}
                </div>
              </div>
            </div>

            {aVarrerRadar && itensRadarVoos.length === 0 ? (
              <div style={{ padding: "32px", textAlign: "center", color: "var(--mut)", fontSize: "13px" }}>
                A consultar horários publicados nas companhias aéreas...
              </div>
            ) : (
              <div className="radar-table-wrap">
                <table className="data-table radar-voos-table">
                  <thead>
                    <tr>
                      <th>Pedido / Passageiro</th>
                      <th>Trecho &amp; Rota</th>
                      <th>Voo &amp; Data</th>
                      <th>Hora CRM</th>
                      <th>Hora Companhia</th>
                      <th>Diagnóstico</th>
                      <th style={{ textAlign: "right" }}>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(filtroRadarSoAlertas ? itensRadarVoos.filter((i) => i.temAlerta) : itensRadarVoos).map((item, idx) => (
                      <tr key={`${item.pedidoId}-${item.trecho}-${idx}`} style={{ scrollMarginTop: "110px" }}>
                        <td>
                          <div style={{ fontWeight: 800, fontSize: "12px", color: "var(--primary)" }}>{item.ref}</div>
                          <div style={{ fontSize: "12.5px", fontWeight: 700, color: "var(--txt-heading)" }}>{item.pax}</div>
                        </td>
                        <td>
                          <span style={{ fontSize: "11px", fontWeight: 700, padding: "2px 7px", borderRadius: "4px", background: "var(--surf)", border: "1px solid var(--bd)" }}>
                            {item.trecho}
                          </span>
                          <div style={{ fontSize: "12px", color: "var(--mut)", marginTop: "3px" }}>{item.rota}</div>
                        </td>
                        <td>
                          <div style={{ fontFamily: '"Source Code Pro", monospace', fontWeight: 800, fontSize: "13px", color: "var(--txt-heading)" }}>{item.voo}</div>
                          <div style={{ fontSize: "11.5px", color: "var(--mut)" }}>{dia(item.dataIso)}</div>
                        </td>
                        <td style={{ fontFamily: '"Source Code Pro", monospace', fontWeight: 700, fontSize: "13px" }}>
                          {item.horaCrm || "—"}
                        </td>
                        <td style={{ fontFamily: '"Source Code Pro", monospace', fontWeight: 800, fontSize: "13px", color: item.temAlerta ? "var(--status-parcial-txt)" : "var(--status-pago-txt)" }}>
                          {item.horaCompanhia}
                        </td>
                        <td>
                          <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "5px",
                                width: "fit-content",
                                padding: "2px 8px",
                                borderRadius: "999px",
                                fontSize: "11px",
                                fontWeight: 700,
                                background:
                                  item.status === "CANCELLED"
                                    ? "rgba(239, 68, 68, 0.14)"
                                    : item.temAlerta
                                    ? "rgba(245, 158, 11, 0.16)"
                                    : item.encontrado
                                    ? "rgba(16, 185, 129, 0.12)"
                                    : "var(--surf)",
                                color:
                                  item.status === "CANCELLED"
                                    ? "var(--status-pendente-txt)"
                                    : item.temAlerta
                                    ? "var(--status-parcial-txt)"
                                    : item.encontrado
                                    ? "var(--status-pago-txt)"
                                    : "var(--mut)",
                              }}
                            >
                              {item.status === "CANCELLED"
                                ? "Cancelado"
                                : item.status === "SCHEDULE_CHANGE"
                                ? "Alteração de Horário"
                                : item.status === "DELAYED"
                                ? "Atraso Previsto"
                                : item.encontrado
                                ? "No Horário"
                                : "Aguardar Janela"}
                            </span>
                            <span style={{ fontSize: "11.5px", color: "var(--mut)" }}>{item.resumo}</span>
                          </div>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <div style={{ display: "inline-flex", gap: "6px", flexWrap: "wrap", justifyContent: "flex-end" }}>
                            {item.temAlerta && item.horaCompanhia && item.horaCompanhia !== "—" && item.horaCompanhia !== item.horaCrm && (
                              <button
                                type="button"
                                className="pri"
                                disabled={sincronizandoPedidoId === `${item.pedidoId}-${item.trecho}`}
                                onClick={() => sincronizarHoraVooPedido(item)}
                                style={{ height: "28px", fontSize: "11px", fontWeight: 700, padding: "0 10px" }}
                              >
                                {sincronizandoPedidoId === `${item.pedidoId}-${item.trecho}`
                                  ? "A guardar..."
                                  : `Sincronizar (${item.horaCompanhia})`}
                              </button>
                            )}
                            <button
                              type="button"
                              className="sec"
                              onClick={() => {
                                const alvoPedido = pedidos.find((x) => x.id === item.pedidoId);
                                if (alvoPedido) setAberto(alvoPedido);
                              }}
                              style={{ height: "28px", fontSize: "11px", fontWeight: 700, padding: "0 10px" }}
                            >
                              Abrir Ficha
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {(filtroRadarSoAlertas ? itensRadarVoos.filter((i) => i.temAlerta) : itensRadarVoos).length === 0 && (
                      <tr>
                        <td colSpan={7} style={{ textAlign: "center", padding: "24px", color: "var(--mut)", fontSize: "12.5px" }}>
                          Nenhuma alteração de horário detetada nos voos futuros monitorizados.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
        <>
        {/* VISTA 1: TABELA DE LISTA */}
        {vista === "lista" && (
          <div className="data-table-card">
            <div className="desktop-only-table">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="th-checkbox-cell">
                      <input
                        type="checkbox"
                        className="lg-table-checkbox"
                        aria-label="Selecionar todos os pedidos da página"
                        checked={todosDaPaginaSelecionados}
                        onChange={alternarTodosDaPagina}
                      />
                    </th>
                    <th style={{ minWidth: "115px" }}>PNR / Ref</th>
                    <th style={{ minWidth: "220px" }}>Passageiro</th>
                    <th style={{ minWidth: "140px" }}>Rota &amp; Cia</th>
                    <th style={{ minWidth: "130px" }}>Ida / Volta</th>
                    <th style={{ minWidth: "125px", textAlign: "right" }}>Valor</th>
                    <th style={{ minWidth: "130px" }}>Check-in</th>
                    <th style={{ minWidth: "100px" }}>Pagamento</th>
                    <th style={{ minWidth: "115px", textAlign: "right" }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {aCarregar && pedidos.length === 0 ? (
                    Array.from({ length: 6 }).map((_, idx) => (
                      <tr key={idx}>
                        <td colSpan={9} style={{ padding: "16px" }}>
                          <div className="skeleton skeleton-line" style={{ width: "100%", height: "20px" }} />
                        </td>
                      </tr>
                    ))
                  ) : filtrados.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ padding: 0 }}>
                        <EmptyState
                          icone={abaOperacional === "checkin48h" ? "inbox" : "search"}
                          titulo={
                            abaOperacional === "checkin48h"
                              ? "Tudo em dia nos check-ins"
                              : abaOperacional === "historico"
                              ? "Nenhum voo no histórico"
                              : "Nenhum pedido encontrado"
                          }
                          descricao={
                            abaOperacional === "checkin48h"
                              ? "Não existem voos com janela de check-in ativa nas próximas 48 horas."
                              : abaOperacional === "historico"
                              ? "Não foram encontrados voos anteriores para os filtros selecionados."
                              : "Ajusta os filtros, pesquisa ou separador operacional para visualizar outros pedidos."
                          }
                        />
                      </td>
                    </tr>
                  ) : (
                    pedidosPaginados.map((p) => {
                      const pnr = refDe(p);
                      const pax = extrairPax(p);
                      const empresa = extrairEmpresa(p);
                      const rota = p["Rota"] || "—";
                      const cia = p["Companhia Aérea"] || "—";
                      const { dataIda, dataVolta } = obterDatasViagem(p);
                      const preco = obterPreco(p);
                      const stPgto = statusPgto(p);
                      const isPago = stPgto === "Pago";
                      const checkinFeito = !!(p["Check-in Feito ?"] || p["Check-in Feito"] || p["Check-in"]);
                      const bilhete = p["Número do Bilhete"];
                      const estaSelecionado = selecionados.has(p.id);
                      const waEnviado = !!(p["WhatsApp_Enviado_Em"] || p["WhatsApp Enviado"]);

                      const janela = verificarJanelaCheckin(dataIda, dataVolta, cia, checkinFeito);
                      const isCriticoCheckin = janela.aberto && !checkinFeito && abaOperacional !== "historico" && abaOperacional !== "arquivados";
                      const isVooHoje = dataIda === hojeIso && abaOperacional !== "historico" && abaOperacional !== "arquivados";

                      return (
                        <tr
                          key={p.id}
                          onClick={() => setAberto(p)}
                          className={`${estaSelecionado ? "is-row-selected" : ""} ${isCriticoCheckin ? "is-row-urgent" : ""}`.trim()}
                          style={{ cursor: "pointer" }}
                        >
                          <td
                            className="td-checkbox-cell"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              className="lg-table-checkbox"
                              aria-label={`Selecionar pedido ${pnr}`}
                              checked={estaSelecionado}
                              onChange={(e) => alternarSelecao(p.id, e)}
                              onClick={(e) => e.stopPropagation()}
                            />
                          </td>

                          {/* PNR */}
                          <td style={{ whiteSpace: "nowrap" }}>
                            <button
                              type="button"
                              onClick={(e) => copiarPNR(pnr, e)}
                              title="Clique para copiar o PNR"
                              className="lg-pnr-chip"
                            >
                              <span>{pnr}</span>
                              <Icons.Copy />
                            </button>
                          </td>

                          {/* Passageiro + Empresa + Alertas */}
                          <td>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                              <span
                                style={{
                                  fontWeight: 600,
                                  color: "var(--txt-heading)",
                                  cursor: "pointer",
                                  fontSize: "13.5px",
                                  lineHeight: "1.3",
                                }}
                                onClick={() => setAberto(p)}
                                title={pax}
                              >
                                {pax}
                              </span>
                              {pax && pax !== "—" && (
                                <button
                                  type="button"
                                  onMouseEnter={() => {
                                    const pedAny = p as any;
                                    const relCli = Array.isArray(pedAny?.Cliente) ? pedAny.Cliente[0] : pedAny?.Cliente;
                                    const rawId = typeof relCli === "string" ? relCli : relCli?.id || pedAny?.clienteId || "";
                                    prefetchPerfil360({
                                      clienteId: typeof rawId === "string" && rawId.length >= 10 ? rawId : undefined,
                                      nome: String(pax || ""),
                                    });
                                  }}
                                  onMouseLeave={() => {
                                    const pedAny = p as any;
                                    const relCli = Array.isArray(pedAny?.Cliente) ? pedAny.Cliente[0] : pedAny?.Cliente;
                                    const rawId = typeof relCli === "string" ? relCli : relCli?.id || pedAny?.clienteId || "";
                                    cancelarPrefetchPerfil360({
                                      clienteId: typeof rawId === "string" && rawId.length >= 10 ? rawId : undefined,
                                      nome: String(pax || ""),
                                    });
                                  }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const pedAny = p as any;
                                    const relCli = Array.isArray(pedAny?.Cliente) ? pedAny.Cliente[0] : pedAny?.Cliente;
                                    const rawId = typeof relCli === "string" ? relCli : relCli?.id || pedAny?.clienteId || "";
                                    setAlvo360({
                                      clienteId: typeof rawId === "string" && rawId.length >= 10 ? rawId : undefined,
                                      nome: String(pax || ""),
                                      contacto: pedAny?.Telefone || pedAny?.whatsappDestino || undefined,
                                    });
                                  }}
                                  title="Abrir Visão 360º do passageiro"
                                  style={{
                                    height: "18px",
                                    padding: "0 6px",
                                    borderRadius: "999px",
                                    border: "1px solid rgba(59, 130, 246, 0.35)",
                                    background: "rgba(59, 130, 246, 0.12)",
                                    color: "var(--primary)",
                                    fontSize: "10px",
                                    fontWeight: 800,
                                    cursor: "pointer",
                                    flexShrink: 0,
                                    lineHeight: 1,
                                  }}
                                >
                                  360º
                                </button>
                              )}

                              {isVooHoje && <span className="lg-badge-urgent">VOO HOJE</span>}
                            </div>

                            <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", marginTop: "3px" }}>
                              {bilhete && <span className="lg-tk-code">TK: {bilhete}</span>}

                              {empresa && (
                                <span className="lg-corp-tag">
                                  <Icons.Building />
                                  <span>{empresa}</span>
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Rota & Companhia */}
                          <td style={{ whiteSpace: "nowrap" }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                              <span className="lg-route-code">{rota}</span>
                              <span style={{ fontSize: "12px", color: "var(--mut)", lineHeight: "1.25" }}>{cia}</span>
                            </div>
                          </td>

                          {/* Ida / Volta */}
                          <td style={{ whiteSpace: "nowrap" }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: "2px", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums" }}>
                              <span
                                style={{
                                  fontSize: "13px",
                                  fontWeight: isVooHoje ? 700 : 500,
                                  color: isVooHoje ? "var(--status-pendente-txt)" : "var(--txt-heading)",
                                  lineHeight: "1.3",
                                }}
                              >
                                {dia(dataIda)}
                              </span>
                              <span
                                style={{
                                  fontSize: "11.5px",
                                  color:
                                    dataVolta && dataVolta === hojeIso && abaOperacional !== "historico" && abaOperacional !== "arquivados"
                                      ? "var(--status-pendente-txt)"
                                      : "var(--mut)",
                                  lineHeight: "1.25",
                                }}
                              >
                                {dataVolta ? `Volta: ${dia(dataVolta)}` : "Só ida"}
                              </span>
                            </div>
                          </td>

                          {/* Valor (AOA) */}
                          <td style={{ textAlign: "right" }}>
                            {preco > 0 ? (
                              <span style={{ fontWeight: 800, color: "var(--txt-heading)", fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", fontSize: "13px" }}>
                                {preco.toLocaleString("pt-PT")} AOA
                              </span>
                            ) : (
                              <span
                                style={{
                                  fontSize: "11px",
                                  fontWeight: 600,
                                  color: "var(--mut)",
                                  background: "var(--input-bg)",
                                  padding: "2px 6px",
                                  borderRadius: "4px",
                                }}
                                title="Registo sem cotação/valor lançado"
                              >
                                S/ valor
                              </span>
                            )}
                          </td>

                          {/* Check-in Dinâmico */}
                          <td>
                            {checkinFeito ? (
                              <button
                                type="button"
                                onClick={(e) => alternarCheckinRapido(p, e)}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  color: "var(--status-pago-txt)",
                                  background: "var(--status-pago-bg)",
                                  border: "none",
                                  padding: "3px 8px",
                                  borderRadius: "6px",
                                  cursor: "pointer",
                                }}
                                title="Check-in concluído. Clique para reverter."
                              >
                                <Icons.CheckCircle /> Feito
                              </button>
                            ) : janela.aberto ? (
                              <div style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                                <button
                                  type="button"
                                  onClick={(e) => alternarCheckinRapido(p, e)}
                                  style={{
                                      fontSize: "11px",
                                      fontWeight: 700,
                                      fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums",
                                      color: janela.urgente ? "var(--status-pendente-txt)" : "var(--status-parcial-txt)",
                                      background: janela.urgente ? "rgba(239, 68, 68, 0.09)" : "rgba(245, 158, 11, 0.09)",
                                      border: "1px solid transparent",
                                      borderRadius: "6px",
                                      padding: "3px 7px",
                                      cursor: "pointer",
                                      whiteSpace: "nowrap",
                                    }}
                                  title={`Janela de check-in aberta (${janela.rotulo}). Clique para marcar como Feito.`}
                                >
                                  Check-in ({janela.horasRegra}h)
                                </button>

                                {janela.urlCheckin && (
                                  <button
                                    type="button"
                                    onClick={(e) => abrirPortalCheckinQuadro(p, janela.urlCheckin, cia, e)}
                                    style={{
                                      color: "var(--primary)",
                                      background: "transparent",
                                      border: "none",
                                      display: "inline-flex",
                                      alignItems: "center",
                                      padding: "3px",
                                      borderRadius: "4px",
                                      cursor: "pointer",
                                    }}
                                    title={`Copiar PNR e abrir portal oficial de check-in da ${cia}`}
                                  >
                                    <Icons.External />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => copiarApelidoQuadro(p, e)}
                                  style={{
                                    color: "var(--mut)",
                                    background: "transparent",
                                    border: "none",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    padding: "3px",
                                    borderRadius: "4px",
                                    cursor: "pointer",
                                  }}
                                  title={`Copiar apelido: ${extrairApelidoCheckin(extrairPax(p)) || extrairPax(p)}`}
                                >
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                                    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                                  </svg>
                                </button>
                              </div>
                            ) : (
                              <span
                                style={{
                                  fontSize: "11px",
                                  fontWeight: 600,
                                  color: "var(--mut)",
                                  background: "var(--input-bg)",
                                  padding: "2px 7px",
                                  borderRadius: "5px",
                                }}
                                title={`Check-in abre ${janela.horasRegra}h antes da partida`}
                              >
                                {janela.rotulo}
                              </span>
                            )}
                          </td>

                          {/* Pagamento */}
                          <td>
                            {preco <= 0 ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setAberto(p);
                                }}
                                title="Sem tarifa lançada • Clique para editar o valor na ficha"
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "5px",
                                  background: "var(--input-bg)",
                                  color: "var(--mut)",
                                  border: "1px solid var(--bd)",
                                  borderRadius: "999px",
                                  fontSize: "11px",
                                  fontWeight: 600,
                                  padding: "4px 9px",
                                  cursor: "pointer",
                                }}
                              >
                                <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--mut)", opacity: 0.65 }} />
                                <span>S/ Tarifa</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => alternarPagamentoRapido(p, e)}
                                className={`badge-status ${isPago ? "status-pago" : "status-pendente"}`}
                                style={{ border: "none", cursor: "pointer", padding: "4px 8px" }}
                              >
                                <span className="status-dot" />
                                <span>{isPago ? "Pago" : "Não Pago"}</span>
                              </button>
                            )}
                          </td>

                          {/* Ações */}
                          <td style={{ textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "6px" }}>
                              <button
                                type="button"
                                onClick={(e) => dispararWhatsApp(p, e)}
                                className="sec"
                                style={{
                                  height: "28px",
                                  padding: "0 8px",
                                  fontSize: "11px",
                                  fontWeight: waEnviado ? 700 : 600,
                                  color: "var(--status-pago-txt)",
                                  borderColor: waEnviado ? "rgba(16, 185, 129, 0.45)" : "var(--bd)",
                                  background: waEnviado ? "rgba(16, 185, 129, 0.14)" : "transparent",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                }}
                                title={waEnviado ? "Itinerário já enviado via WhatsApp • Clique para reabrir" : "Disparar itinerário no WhatsApp"}
                              >
                                <Icons.WhatsApp />
                                <span>{waEnviado ? "✓ WhatsApp" : "WhatsApp"}</span>
                              </button>


                              {abaOperacional === "arquivados" ? (
                                <button
                                  type="button"
                                  className="sec"
                                  onClick={() => restaurarPedido(p)}
                                  style={{ height: "28px", padding: "0 6px", fontSize: "11px", color: "var(--primary)" }}
                                  title="Restaurar"
                                >
                                  <Icons.RotateCcw />
                                </button>
                              ) : podeArquivar ? (
                                <button
                                  type="button"
                                  className="sec"
                                  onClick={() => setPedidoParaAcao({ pedido: p, tipo: "arquivar" })}
                                  style={{ height: "28px", padding: "0 6px", fontSize: "11px", color: "var(--mut)" }}
                                  title="Arquivar"
                                >
                                  <Icons.Trash />
                                </button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Vista Cartões Mobile (Pedidos) */}
            <div className="mobile-only-cards">
              {aCarregar && pedidos.length === 0 ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="skeleton-card">
                    <div className="skeleton skeleton-line" style={{ width: "45%" }} />
                    <div className="skeleton skeleton-line" style={{ width: "80%" }} />
                    <div className="skeleton skeleton-line" style={{ width: "60%" }} />
                  </div>
                ))
              ) : filtrados.length === 0 ? (
                <EmptyState
                  icone={abaOperacional === "checkin48h" ? "inbox" : "search"}
                  titulo={
                    abaOperacional === "checkin48h"
                      ? "Tudo em dia nos check-ins"
                      : abaOperacional === "historico"
                      ? "Nenhum voo no histórico"
                      : "Nenhum pedido encontrado"
                  }
                  descricao={
                    abaOperacional === "checkin48h"
                      ? "Não existem voos com janela de check-in ativa neste momento."
                      : "Ajusta os filtros ou pesquisa para visualizar outros pedidos."
                  }
                />
              ) : (
                pedidosPaginados.map((p) => {
                  const pnr = refDe(p);
                  const pax = extrairPax(p);
                  const empresa = extrairEmpresa(p);
                  const rota = p["Rota"] || "—";
                  const cia = p["Companhia Aérea"] || "—";
                  const { dataIda, dataVolta } = obterDatasViagem(p);
                  const preco = obterPreco(p);
                  const stPgto = statusPgto(p);
                  const isPago = stPgto === "Pago";
                  const checkinFeito = !!(p["Check-in Feito ?"] || p["Check-in Feito"] || p["Check-in"]);
                  const bilhete = p["Número do Bilhete"];
                  const waEnviado = !!(p["WhatsApp_Enviado_Em"] || p["WhatsApp Enviado"]);
                  const janela = verificarJanelaCheckin(dataIda, dataVolta, cia, checkinFeito);
                  const isCriticoCheckin = janela.aberto && !checkinFeito && abaOperacional !== "historico" && abaOperacional !== "arquivados";
                  const isVooHoje = dataIda === hojeIso && abaOperacional !== "historico" && abaOperacional !== "arquivados";

                  return (
                    <div
                      key={p.id}
                      onClick={() => setAberto(p)}
                      style={{
                        background: "var(--bg-subtle)",
                        border: isCriticoCheckin ? "1px solid rgba(239, 68, 68, 0.45)" : "1px solid var(--bd)",
                        borderRadius: "14px",
                        padding: "12px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                        cursor: "pointer",
                      }}
                    >
                      {/* Linha 1: PNR + Badges + Pagamento */}
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                          <button
                            type="button"
                            onClick={(e) => copiarPNR(pnr, e)}
                            style={{
                              fontFamily: '"Source Code Pro", monospace',
                              fontSize: "12px",
                              fontWeight: 800,
                              color: "var(--primary)",
                              background: "var(--pri-light)",
                              border: "1px solid rgba(59, 130, 246, 0.35)",
                              borderRadius: "6px",
                              padding: "3px 8px",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <span>{pnr}</span>
                            <Icons.Copy />
                          </button>
                          {isVooHoje && (
                            <span style={{ fontSize: "9px", fontWeight: 900, padding: "2px 6px", borderRadius: "4px", background: "#ef4444", color: "#fff" }}>
                              HOJE
                            </span>
                          )}
                          {empresa && (
                            <span style={{ fontSize: "10px", fontWeight: 700, color: "var(--primary)", background: "var(--pri-light)", padding: "2px 6px", borderRadius: "4px" }}>
                              {empresa}
                            </span>
                          )}
                        </div>

                        {preco <= 0 ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setAberto(p);
                            }}
                            title="Sem tarifa lançada • Clique para editar o valor na ficha"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "5px",
                              background: "var(--input-bg)",
                              color: "var(--mut)",
                              border: "1px solid var(--bd)",
                              borderRadius: "999px",
                              fontSize: "11px",
                              fontWeight: 600,
                              padding: "4px 9px",
                              cursor: "pointer",
                              whiteSpace: "nowrap",
                              flexShrink: 0,
                            }}
                          >
                            <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--mut)", opacity: 0.65 }} />
                            <span>S/ Tarifa</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => alternarPagamentoRapido(p, e)}
                            className={`badge-status ${isPago ? "status-pago" : "status-pendente"}`}
                            style={{ border: "none", cursor: "pointer", padding: "4px 8px" }}
                          >
                            <span className="status-dot" />
                            <span>{isPago ? "Pago" : "Não Pago"}</span>
                          </button>
                        )}
                      </div>

                      {/* Linha 2: Passageiro e Bilhete */}
                      <div>
                        <div style={{ fontSize: "14px", fontWeight: 800, color: "var(--txt-heading)", lineHeight: 1.3 }}>
                          {pax}
                        </div>
                        {bilhete && (
                          <div style={{ fontSize: "11px", color: "var(--mut)", fontFamily: '"Source Code Pro", monospace', marginTop: "2px" }}>
                            TK: {bilhete}
                          </div>
                        )}
                      </div>

                      {/* Linha 3: Rota, Cia, Datas e Valor */}
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "6px", fontSize: "12px", color: "var(--txt)" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                          <strong>{rota}</strong>
                          <span style={{ color: "var(--mut)" }}>· {cia}</span>
                          <span style={{ color: isVooHoje ? "var(--status-pendente-txt)" : "var(--mut)", fontWeight: isVooHoje ? 700 : 400 }}>
                            · {dia(dataIda)}{dataVolta ? ` → ${dia(dataVolta)}` : ""}
                          </span>
                        </div>
                        {preco > 0 && (
                          <span style={{ fontWeight: 800, fontFamily: '"Source Code Pro", monospace', fontVariantNumeric: "tabular-nums", fontSize: "12px", color: "var(--txt-heading)" }}>
                            {preco.toLocaleString("pt-PT")} AOA
                          </span>
                        )}
                      </div>

                      {/* Linha 4: Ações Rápidas táteis */}
                      <div
                        onClick={(e) => e.stopPropagation()}
                        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px", paddingTop: "8px", borderTop: "1px solid var(--bd)" }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                          {checkinFeito ? (
                            <button
                              type="button"
                              onClick={(e) => alternarCheckinRapido(p, e)}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                fontSize: "11px",
                                fontWeight: 700,
                                color: "var(--status-pago-txt)",
                                background: "var(--status-pago-bg)",
                                border: "none",
                                padding: "5px 9px",
                                borderRadius: "6px",
                              }}
                            >
                              <Icons.CheckCircle /> Feito
                            </button>
                          ) : janela.aberto ? (
                            <>
                              <button
                                type="button"
                                onClick={(e) => alternarCheckinRapido(p, e)}
                                style={{
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  color: janela.urgente ? "var(--status-pendente-txt)" : "var(--status-parcial-txt)",
                                  background: janela.urgente ? "rgba(239, 68, 68, 0.14)" : "rgba(245, 158, 11, 0.14)",
                                  border: `1px solid ${janela.urgente ? "rgba(239, 68, 68, 0.4)" : "rgba(245, 158, 11, 0.4)"}`,
                                  borderRadius: "6px",
                                  padding: "5px 9px",
                                }}
                              >
                                Check-in ({janela.horasRegra}h)
                              </button>
                              {janela.urlCheckin && (
                                <button
                                  type="button"
                                  onClick={(e) => abrirPortalCheckinQuadro(p, janela.urlCheckin, cia, e)}
                                  style={{ color: "var(--primary)", background: "transparent", border: "none", display: "inline-flex", padding: "5px", cursor: "pointer" }}
                                  title="Copiar PNR e abrir portal de check-in"
                                >
                                  <Icons.External />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={(e) => copiarApelidoQuadro(p, e)}
                                style={{ color: "var(--mut)", background: "transparent", border: "none", display: "inline-flex", padding: "5px", cursor: "pointer" }}
                                title="Copiar apelido para check-in"
                              >
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                                  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                                </svg>
                              </button>
                            </>
                          ) : (
                            <span style={{ fontSize: "11px", fontWeight: 600, color: "var(--mut)", background: "var(--card)", padding: "4px 8px", borderRadius: "6px" }}>
                              {janela.rotulo}
                            </span>
                          )}
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <button
                            type="button"
                            onClick={(e) => dispararWhatsApp(p, e)}
                            className="sec"
                            style={{
                              height: "34px",
                              padding: "0 12px",
                              fontSize: "12px",
                              fontWeight: 700,
                              color: "var(--status-pago-txt)",
                              borderColor: "rgba(16, 185, 129, 0.35)",
                              background: waEnviado ? "rgba(16, 185, 129, 0.16)" : "rgba(16, 185, 129, 0.06)",
                            }}
                          >
                            <Icons.WhatsApp />
                            <span>{waEnviado ? "✓ WA" : "WhatsApp"}</span>
                          </button>

                          <button
                            type="button"
                            className="sec"
                            onClick={() => setAberto(p)}
                            style={{ height: "34px", padding: "0 14px", fontSize: "12px", fontWeight: 600 }}
                          >
                            Ficha
                          </button>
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
                  >
                    <Icons.ChevronRight />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {vista === "calendario" && (
          <CalendarioViagens
            pedidos={filtrados}
            aoAbrirPedido={(pedido: any) => setAberto(pedido)}
            aoCopiarPNR={copiarPNR}
            aoDispararWhatsApp={dispararWhatsApp}
            aoAlternarPagamento={alternarPagamentoRapido}
          />
        )}
        </>
        )}
      
          </>
        )}
      </main>

      {/* 3. BARRA FLUTUANTE DE AÇÕES EM LOTE */}
      {selecionados.size > 0 && (!aberto || aberto === "novo") && (
        <div className="quadro-bulk-bar" role="region" aria-label="Ações em lote">
          <div className="quadro-bulk-summary">
            <span className="quadro-bulk-count">{selecionados.size}</span>
            <span className="quadro-bulk-label">
              {selecionados.size === 1 ? "pedido selecionado" : "pedidos selecionados"}
            </span>
          </div>

          <div className="quadro-bulk-divider" aria-hidden="true" />

          <div className="quadro-bulk-actions">
            <button
              type="button"
              className="quadro-bulk-btn"
              onClick={abrirLoteGdsSelecionados}
              disabled={aProcessarLote || aPrepararGdsLote}
              style={{
                background: "rgba(59, 130, 246, 0.16)",
                borderColor: "rgba(59, 130, 246, 0.4)",
                color: "#60a5fa",
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="4 17 10 11 4 5" />
                <line x1="12" x2="20" y1="19" y2="19" />
              </svg>
              <span>{aPrepararGdsLote ? "A carregar..." : "Lote GDS"}</span>
            </button>

            <button
              type="button"
              className="quadro-bulk-btn is-checkin"
              onClick={marcarCheckinEmLote}
              disabled={aProcessarLote}
            >
              <Icons.CheckCircle />
              <span>{aProcessarLote ? "A processar..." : "Marcar Check-in"}</span>
            </button>

            <button
              type="button"
              className="quadro-bulk-btn is-pago"
              onClick={marcarPagoEmLote}
              disabled={aProcessarLote}
            >
              <Icons.Wallet />
              <span>{aProcessarLote ? "A processar..." : "Marcar como Pago"}</span>
            </button>

            {podeArquivar && (
              <button
                type="button"
                className="quadro-bulk-btn is-archive"
                onClick={arquivarEmLote}
                disabled={aProcessarLote}
              >
                <span className="quadro-bulk-archive-icon" aria-hidden="true">
                  <Icons.Trash />
                </span>
                <span>{aProcessarLote ? "A processar..." : "Arquivar"}</span>
              </button>
            )}
          </div>

          <div className="quadro-bulk-divider" aria-hidden="true" />

          <button
            type="button"
            className="quadro-bulk-close"
            onClick={limparSelecao}
            title="Desmarcar todos"
          >
            <Icons.Close />
            <span>Cancelar</span>
          </button>
        </div>
      )}

      {/* Modal de Confirmação Executivo */}
      {pedidoParaAcao && (
        <div
          className="modal-overlay"
          onClick={() => !aProcessarAcao && setPedidoParaAcao(null)}
          style={{ zIndex: 2000 }}
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "460px", padding: "24px", display: "flex", flexDirection: "column", gap: "18px" }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: "14px" }}>
              <div
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "12px",
                  background: "var(--status-pendente-bg)",
                  color: "var(--status-pendente-txt)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Icons.AlertTriangle />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "var(--txt-heading)" }}>
                  {pedidoParaAcao.tipo === "eliminar" ? "Eliminar Definitivamente" : "Mover para Arquivo"}
                </h3>
                <p style={{ margin: 0, fontSize: "13px", color: "var(--mut)", lineHeight: 1.45 }}>
                  Tem a certeza de que deseja mover o pedido de{" "}
                  <strong style={{ color: "var(--txt-heading)" }}>{extrairPax(pedidoParaAcao.pedido)}</strong> para os arquivados?
                </p>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button type="button" className="sec" onClick={() => setPedidoParaAcao(null)} disabled={aProcessarAcao}>
                Cancelar
              </button>
              <button
                type="button"
                className="pri"
                onClick={confirmarAcaoModal}
                disabled={aProcessarAcao}
                style={{ backgroundColor: "var(--status-pendente-dot)", color: "#ffffff" }}
              >
                {aProcessarAcao ? "A processar..." : "Confirmar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal FichaPedido */}
      {aberto === "novo" && (
        <FichaPedido
          pedido={aberto === "novo" ? null : aberto}
          perfil={perfil}
          preenchimentoInicial={preenchimentoNovo}
          onFechar={() => {
            setAberto(null);
            setPreenchimentoNovo(null);
            if (typeof window !== "undefined") {
              sessionStorage.removeItem("luandagate:abrir-pedido-id");
              sessionStorage.removeItem("luandagate:abrir-pedido-obj");
              const url = new URL(window.location.href);
              url.searchParams.delete("id");
              url.searchParams.delete("pedido");
              window.history.replaceState({}, "", url.pathname + (url.search || ""));
            }
          }}
          onGuardado={() => {
            invalidarCachePedidos();
            carregar(true);
          }}
          onArquivado={(id) => {
            invalidarCachePedidos();
            setPedidos((ps) => ps.filter((p) => p.id !== id));
          }}
        />
      )}

      {/* Modal Importar Pedidos */}
      {modalImportarAberto && (
        <ModalImportarPedidos
          pedidosExistentes={pedidos}
          onFechar={() => setModalImportarAberto(false)}
          onConcluido={() => {
            invalidarCachePedidos();
            carregar(true);
          }}
        />
      )}

      {/* Modal Leitor Inteligente GDS */}
      <ModalLeitorGDS
        aberto={modalGdsAberto}
        onFechar={() => setModalGdsAberto(false)}
        onPedidoCriado={(novoPedido) => {
          invalidarCachePedidos();
          carregar(true);
          setAberto(novoPedido);
        }}
      />
    </div>
  );
}
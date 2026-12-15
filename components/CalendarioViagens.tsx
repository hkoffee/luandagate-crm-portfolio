"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  construirGrelhaMensal,
  construirGrelhaSemanal,
  extrairCodigosIATA,
  formatarISO,
  gerarEventosCalendario,
  resumirTrechoPilula,
} from "@/lib/calendarioHelpers";
import PainelAgendaDia from "./PainelAgendaDia";

interface PropsCalendario {
  pedidos: any[];
  aoAbrirPedido: (pedido: any) => void;
  aoCopiarPNR: (pnr: string, e: React.MouseEvent) => void;
  aoDispararWhatsApp: (pedido: any, e: React.MouseEvent) => void;
  aoAlternarPagamento: (pedido: any, e: React.MouseEvent) => void;
}

const IconChevronLeft = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m15 18-6-6 6-6" />
  </svg>
);

const IconChevronRight = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m9 18 6-6-6-6" />
  </svg>
);

const IconSearch = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </svg>
);

function formatarIntervaloSemana(inicioISO: string, fimISO: string) {
  const parse = (iso: string) => {
    const [a, m, d] = iso.split("-").map(Number);
    return new Date(a, m - 1, d);
  };
  const ini = parse(inicioISO);
  const fim = parse(fimISO);
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const mIni = cap(ini.toLocaleDateString("pt-PT", { month: "short" }).replace(".", ""));
  const mFim = cap(fim.toLocaleDateString("pt-PT", { month: "short" }).replace(".", ""));
  if (ini.getMonth() === fim.getMonth()) {
    return `${String(ini.getDate()).padStart(2, "0")} – ${String(fim.getDate()).padStart(2, "0")} ${mFim} ${fim.getFullYear()}`;
  }
  return `${String(ini.getDate()).padStart(2, "0")} ${mIni} – ${String(fim.getDate()).padStart(2, "0")} ${mFim} ${fim.getFullYear()}`;
}

export default function CalendarioViagens({
  pedidos,
  aoAbrirPedido,
  aoCopiarPNR,
  aoDispararWhatsApp,
  aoAlternarPagamento,
}: PropsCalendario) {
  const hojeISO = formatarISO(new Date());
  const [dataRef, setDataRef] = useState(() => new Date());
  const [diaSelecionado, setDiaSelecionado] = useState<string>(hojeISO);
  const [modoVista, setModoVista] = useState<"mes" | "semana">("mes");
  const [filtroSentido, setFiltroSentido] = useState<"todos" | "ida" | "volta">("todos");
  const [filtroPagamento, setFiltroPagamento] = useState<"todos" | "pago" | "pendente">("todos");
  const [filtroDestino, setFiltroDestino] = useState<string>("");
  const [agendaAberta, setAgendaAberta] = useState<boolean>(true);

  const ano = dataRef.getFullYear();
  const mes = dataRef.getMonth();

  const navegarPeriodo = useCallback(
    (delta: number) => {
      if (modoVista === "semana") {
        setDiaSelecionado((prevISO) => {
          const [a, m, d] = prevISO.split("-").map(Number);
          const nova = new Date(a, m - 1, d + delta * 7);
          setDataRef(new Date(nova.getFullYear(), nova.getMonth(), 1));
          return formatarISO(nova);
        });
      } else {
        setDataRef((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
      }
    },
    [modoVista]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        (target && (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable))
      ) {
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        navegarPeriodo(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        navegarPeriodo(1);
      } else if (e.key.toLowerCase() === "t") {
        setDataRef(new Date());
        setDiaSelecionado(hojeISO);
      } else if (e.key.toLowerCase() === "m") {
        setModoVista("mes");
      } else if (e.key.toLowerCase() === "w") {
        setModoVista("semana");
      } else if (e.key.toLowerCase() === "a") {
        setAgendaAberta((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navegarPeriodo, hojeISO]);

  const eventosBase = useMemo(() => gerarEventosCalendario(pedidos), [pedidos]);

  const topDestinos = useMemo(() => {
    const contagem = new Map<string, number>();
    for (const ev of eventosBase) {
      for (const cod of new Set(extrairCodigosIATA(ev.rota))) {
        contagem.set(cod, (contagem.get(cod) || 0) + 1);
      }
    }
    return [...contagem.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([cod]) => cod);
  }, [eventosBase]);

  const eventosFiltrados = useMemo(() => {
    const q = filtroDestino.trim().toUpperCase();
    return eventosBase.filter((ev) => {
      if (filtroSentido !== "todos" && ev.sentido !== filtroSentido) return false;
      if (filtroPagamento === "pago" && !ev.isPago) return false;
      if (filtroPagamento === "pendente" && (ev.isPago || ev.valor <= 0)) return false;
      if (q && !ev.rota.toUpperCase().includes(q)) return false;
      return true;
    });
  }, [eventosBase, filtroSentido, filtroPagamento, filtroDestino]);

  const eventosPorDia = useMemo(() => {
    const mapa = new Map<string, typeof eventosFiltrados>();
    for (const ev of eventosFiltrados) {
      const lista = mapa.get(ev.dataISO) || [];
      lista.push(ev);
      mapa.set(ev.dataISO, lista);
    }
    return mapa;
  }, [eventosFiltrados]);

  const proximoDiaComVoos = useMemo(() => {
    const datas = [...eventosPorDia.keys()].sort();
    const alvo = datas.find((d) => d > diaSelecionado) || datas.find((d) => d !== diaSelecionado);
    return alvo ? { dataISO: alvo, total: (eventosPorDia.get(alvo) || []).length } : null;
  }, [eventosPorDia, diaSelecionado]);

  const selecionarDia = (dataISO: string) => {
    setDiaSelecionado(dataISO);
    const [a, m] = dataISO.split("-").map(Number);
    if (a && m) setDataRef(new Date(a, m - 1, 1));
  };

  const celulas = useMemo(
    () => (modoVista === "semana" ? construirGrelhaSemanal(diaSelecionado) : construirGrelhaMensal(ano, mes)),
    [modoVista, diaSelecionado, ano, mes]
  );

  const eventosDiaSelecionado = eventosPorDia.get(diaSelecionado) || [];
  const tituloBruto = dataRef.toLocaleDateString("pt-PT", { month: "long", year: "numeric" });
  const tituloPeriodo =
    modoVista === "semana" && celulas.length === 7
      ? formatarIntervaloSemana(celulas[0].dataISO, celulas[6].dataISO)
      : tituloBruto.charAt(0).toUpperCase() + tituloBruto.slice(1);

  const limitePilulas = modoVista === "semana" ? 8 : 3;

  return (
    <section className="cal-wrapper">
      <div className="cal-toolbar">
        <div className="cal-toolbar-top">
          <div className="cal-month-nav">
            <div className="cal-nav-arrows">
              <button
                type="button"
                className="cal-nav-btn"
                onClick={() => navegarPeriodo(-1)}
                title={modoVista === "semana" ? "Semana anterior (←)" : "Mês anterior (←)"}
                aria-label={modoVista === "semana" ? "Semana anterior" : "Mês anterior"}
              >
                <IconChevronLeft />
              </button>
              <button
                type="button"
                className="cal-nav-btn"
                onClick={() => navegarPeriodo(1)}
                title={modoVista === "semana" ? "Próxima semana (→)" : "Próximo mês (→)"}
                aria-label={modoVista === "semana" ? "Próxima semana" : "Próximo mês"}
              >
                <IconChevronRight />
              </button>
            </div>
            <h2 className="cal-month-title">{tituloPeriodo}</h2>
            <button
              type="button"
              className="cal-today-btn"
              title="Ir para hoje (T)"
              onClick={() => {
                setDataRef(new Date());
                setDiaSelecionado(hojeISO);
              }}
            >
              Hoje
            </button>
          </div>

          <div className="cal-toolbar-right">
            <div className="cal-dir-group" aria-label="Modo de visualização">
              {(["mes", "semana"] as const).map((modo) => (
                <button
                  key={modo}
                  type="button"
                  title={modo === "mes" ? "Vista mensal (M)" : "Vista semanal (W)"}
                  onClick={() => setModoVista(modo)}
                  className={`cal-seg-btn is-neutral ${modoVista === modo ? "is-active" : ""}`}
                >
                  {modo === "mes" ? "Mês" : "Semana"}
                </button>
              ))}
            </div>

            <button
              type="button"
              className={`cal-toggle-agenda-btn ${agendaAberta ? "is-open" : ""}`}
              title="Alternar painel lateral da agenda (A)"
              onClick={() => setAgendaAberta((prev) => !prev)}
            >
              {agendaAberta ? "Ocultar agenda" : `Agenda (${eventosDiaSelecionado.length})`}
            </button>
          </div>
        </div>

        <div className="cal-toolbar-bottom">
          <div className="cal-filters">
            <div className="cal-dir-group" aria-label="Filtrar por sentido">
              {(["todos", "ida", "volta"] as const).map((modo) => (
                <button
                  key={modo}
                  type="button"
                  onClick={() => setFiltroSentido(modo)}
                  className={`cal-seg-btn ${
                    modo === "todos" ? "is-neutral" : modo === "ida" ? "is-ida" : "is-volta"
                  } ${filtroSentido === modo ? "is-active" : ""}`}
                >
                  {modo === "todos" ? "Todos" : modo === "ida" ? "Idas" : "Voltas"}
                </button>
              ))}
            </div>

            <div className="cal-dir-group" aria-label="Filtrar por pagamento">
              {(["todos", "pago", "pendente"] as const).map((pgto) => (
                <button
                  key={pgto}
                  type="button"
                  onClick={() => setFiltroPagamento(pgto)}
                  className={`cal-seg-btn ${
                    pgto === "todos" ? "is-neutral" : pgto === "pago" ? "is-pago" : "is-pendente"
                  } ${filtroPagamento === pgto ? "is-active" : ""}`}
                >
                  {pgto === "todos" ? "Pgto: Todos" : pgto === "pago" ? "Pagos" : "Pendentes"}
                </button>
              ))}
            </div>

            <div className="cal-search-wrap">
              <IconSearch />
              <input
                type="text"
                value={filtroDestino}
                onChange={(e) => setFiltroDestino(e.target.value)}
                placeholder="Destino ou IATA (ex: LIS)"
                className="cal-dest-input"
              />
            </div>

            {topDestinos.length > 0 && (
              <div className="cal-iata-chips">
                {topDestinos.map((cod) => (
                  <button
                    key={cod}
                    type="button"
                    onClick={() => setFiltroDestino((prev) => (prev.toUpperCase() === cod ? "" : cod))}
                    className={`cal-chip ${filtroDestino.toUpperCase() === cod ? "is-active" : ""}`}
                  >
                    {cod}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className={`cal-layout ${agendaAberta ? "" : "is-agenda-hidden"}`}>
        <div className="cal-grid-box">
          <div className="cal-weekdays">
            {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((d) => (
              <div key={d} className="cal-weekday">{d}</div>
            ))}
          </div>

          <div className={`cal-days-grid ${modoVista === "semana" ? "is-week" : ""}`}>
            {celulas.map((cel) => {
              const lista = eventosPorDia.get(cel.dataISO) || [];
              const visiveis = lista.slice(0, limitePilulas);
              const extras = lista.length - visiveis.length;
              const isHoje = cel.dataISO === hojeISO;
              const isSelecionado = cel.dataISO === diaSelecionado;
              const isPico = lista.length >= 5;

              return (
                <div
                  key={cel.dataISO}
                  onClick={() => setDiaSelecionado(cel.dataISO)}
                  className={[
                    "cal-day-cell",
                    !cel.mesAtual ? "is-muted" : "",
                    isHoje ? "is-today" : "",
                    isSelecionado ? "is-selected" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <div className="cal-day-top">
                    <span className="cal-day-num">{cel.diaNumero}</span>
                    {lista.length > 0 && (
                      <span className={`cal-day-count ${isPico ? "is-peak" : ""}`}>
                        {lista.length}
                      </span>
                    )}
                  </div>

                  <div className="cal-pills">
                    {visiveis.map((ev) => {
                      const trecho = resumirTrechoPilula(ev.rota, ev.sentido);
                      const primeiroNome = (ev.passageiro || "").trim().split(/\s+/)[0] || "";
                      return (
                        <div
                          key={ev.chave}
                          onClick={(e) => {
                            e.stopPropagation();
                            setDiaSelecionado(cel.dataISO);
                            aoAbrirPedido(ev.pedidoOriginal);
                          }}
                          className={`cal-pill ${ev.sentido === "ida" ? "is-ida" : "is-volta"}`}
                          title={`${ev.sentido === "ida" ? "IDA" : "VOLTA"} · ${ev.rota} · ${ev.passageiro}${!ev.isPago && ev.valor > 0 ? " · Por pagar" : ""}`}
                        >
                          <span className="cal-pill-code">{trecho}</span>
                          {primeiroNome && <span className="cal-pill-name">{primeiroNome}</span>}
                          {!ev.isPago && ev.valor > 0 && <span className="cal-pill-unpaid" aria-label="Por pagar" />}
                        </div>
                      );
                    })}
                    {extras > 0 && <div className="cal-more">+{extras} mais</div>}
                  </div>
                </div>
              );
            })}
          </div>
        
          <div className="cal-footer-bar">
            <div className="cal-legend">
              <span className="cal-legend-item"><i className="cal-leg-bar is-ida" />Ida</span>
              <span className="cal-legend-item"><i className="cal-leg-bar is-volta" />Volta</span>
              <span className="cal-legend-item"><i className="cal-leg-dot" />Por pagar</span>
              <span className="cal-legend-item"><strong style={{ fontFamily: "monospace", color: "#C3C6D7" }}>→XXX</strong> Destino</span>
              <span className="cal-legend-item"><strong style={{ fontFamily: "monospace", color: "#C3C6D7" }}>XXX→</strong> Origem</span>
            </div>
            <div className="cal-shortcuts">
              <span><kbd>←</kbd><kbd>→</kbd> Navegar</span>
              <span><kbd>T</kbd> Hoje</span>
              <span><kbd>M</kbd>/<kbd>W</kbd> Vista</span>
              <span><kbd>A</kbd> Agenda</span>
            </div>
          </div>
        </div>

        {agendaAberta && (
        <PainelAgendaDia
          dataSelecionada={diaSelecionado}
          eventosDia={eventosDiaSelecionado}
          proximoDiaComVoos={proximoDiaComVoos}
          aoSelecionarDia={selecionarDia}
          aoAbrirPedido={aoAbrirPedido}
          aoCopiarPNR={aoCopiarPNR}
          aoDispararWhatsApp={aoDispararWhatsApp}
          aoAlternarPagamento={aoAlternarPagamento}
        />
        )}
      </div>
    </section>
  );
}

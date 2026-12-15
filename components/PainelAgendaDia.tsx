"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { EventoViagem } from "@/lib/calendarioHelpers";
import { PedidoIcons as Icons } from "./PedidoIcons";

interface PropsPainel {
  dataSelecionada: string;
  eventosDia: EventoViagem[];
  proximoDiaComVoos?: { dataISO: string; total: number } | null;
  aoSelecionarDia?: (dataISO: string) => void;
  aoAbrirPedido: (pedido: any) => void;
  aoCopiarPNR: (pnr: string, e: React.MouseEvent) => void;
  aoDispararWhatsApp: (pedido: any, e: React.MouseEvent) => void;
  aoAlternarPagamento: (pedido: any, e: React.MouseEvent) => void;
}

function formatarDataHumana(iso: string) {
  const [ano, mes, dia] = iso.split("-").map(Number);
  if (!ano || !mes || !dia) return iso;
  const d = new Date(ano, mes - 1, dia);
  const semana = d.toLocaleDateString("pt-PT", { weekday: "long" });
  const mesCurto = d.toLocaleDateString("pt-PT", { month: "short" }).replace(".", "");
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  return `${cap(semana)}, ${String(dia).padStart(2, "0")} ${cap(mesCurto)}`;
}

function formatarCurto(iso: string) {
  const [ano, mes, dia] = iso.split("-").map(Number);
  if (!ano || !mes || !dia) return iso;
  const d = new Date(ano, mes - 1, dia);
  const mesCurto = d.toLocaleDateString("pt-PT", { month: "short" }).replace(".", "");
  return `${String(dia).padStart(2, "0")} ${mesCurto.charAt(0).toUpperCase() + mesCurto.slice(1)}`;
}

export default function PainelAgendaDia({
  dataSelecionada,
  eventosDia,
  proximoDiaComVoos,
  aoSelecionarDia,
  aoAbrirPedido,
  aoCopiarPNR,
  aoDispararWhatsApp,
  aoAlternarPagamento,
}: PropsPainel) {
  const dataFormatada = formatarDataHumana(dataSelecionada);

  return (
    <aside className="cal-agenda-panel">
      <div className="cal-agenda-header">
        <div>
          <span className="cal-agenda-kicker">AGENDA DO DIA</span>
          <h3 className="cal-agenda-title">{dataFormatada}</h3>
        </div>
        <span className="cal-agenda-badge">
          {eventosDia.length} {eventosDia.length === 1 ? "voo" : "voos"}
        </span>
      </div>

      <div className="cal-agenda-list">
        {eventosDia.length === 0 ? (
          <div className="cal-empty-day">
            <div className="cal-empty-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect width="18" height="18" x="3" y="4" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
              </svg>
            </div>
            <p className="cal-empty-txt">Sem embarques ou regressos para este dia nos filtros atuais.</p>
            {proximoDiaComVoos && aoSelecionarDia && (
              <button
                type="button"
                className="cal-empty-cta"
                onClick={() => aoSelecionarDia(proximoDiaComVoos.dataISO)}
              >
                Ir para {formatarCurto(proximoDiaComVoos.dataISO)} ({proximoDiaComVoos.total}{" "}
                {proximoDiaComVoos.total === 1 ? "voo" : "voos"})
              </button>
            )}
          </div>
        ) : (
          eventosDia.map((ev) => (
            <article
              key={ev.chave}
              className="cal-event-card"
              onClick={() => aoAbrirPedido(ev.pedidoOriginal)}
            >
              <div className="crm-between" style={{ gap: "8px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span className={`cal-tag-dir ${ev.sentido === "ida" ? "is-ida" : "is-volta"}`}>
                    {ev.sentido === "ida" ? "IDA" : "VOLTA"}
                  </span>
                  <button
                    type="button"
                    className="cartao-pnr"
                    onClick={(e) => aoCopiarPNR(ev.pnr, e)}
                    title="Copiar PNR"
                  >
                    <span>{ev.pnr}</span>
                    <Icons.Copy />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={(e) => aoDispararWhatsApp(ev.pedidoOriginal, e)}
                  className="cal-wa-btn"
                  title="Enviar itinerário por WhatsApp"
                >
                  <Icons.WhatsApp />
                </button>
              </div>

              <div className="cal-pax-name">{ev.passageiro}</div>

              {ev.empresa && <div className="cal-b2b-name">{ev.empresa}</div>}

              <div className="cal-route-row">
                <Icons.Plane />
                <span>{ev.rota}</span>
                {ev.companhia && <span className="cal-cia">· {ev.companhia}</span>}
              </div>

              <div className="cal-card-footer">
                <button
                  type="button"
                  onClick={(e) => aoAlternarPagamento(ev.pedidoOriginal, e)}
                  className={`badge-status ${ev.isPago ? "status-pago" : "status-pendente"}`}
                  style={{ border: "none", cursor: "pointer", padding: "2px 7px" }}
                >
                  <span className="status-dot" />
                  {ev.isPago ? "Pago" : "Não Pago"}
                </button>

                <span className="cal-price">
                  {ev.valor > 0 ? `${ev.valor.toLocaleString("pt-PT")} AOA` : "S/ valor"}
                </span>
              </div>
            </article>
          ))
        )}
      </div>
    </aside>
  );
}

"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */import { useState, useRef, useEffect } from "react";
import {
  pesquisarAeroportos,
  obterAeroportoPorIata,
  formatarCodigoRota,
  descreverRota,
  type Aeroporto,
} from "@/lib/aeroportos";

// Top 8 Origens Reais da Luandagate (do relatório de vendas)
const ORIGENS_FREQUENTES = ["NBJ", "LAD", "VHC", "HAV", "LIS", "CAB", "OPO", "CBT"];

// Top 16 Destinos Mais Frequentes da Luandagate (do relatório de vendas)
const DESTINOS_FREQUENTES = [
  "HAV", "LIS", "OPO", "VHC", "DXB", "MAD", "BEY", "CBT",
  "SDD", "CPT", "GRU", "WDH", "MIA", "JNB", "CAB", "AYT"
];

const Icons = {
  Swap: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="m16 3 4 4-4 4" />
      <path d="M20 7H4" />
      <path d="m8 21-4-4 4-4" />
      <path d="M4 17h16" />
    </svg>
  ),
  Plane: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l6 5.5-3.5 3.5-3.5-1L1 17l4 4 1-1 1-3.5 3.5-3.5 5.5 6l1.2-.7c.4-.2.7-.6.6-1.1Z" />
    </svg>
  ),
};

export default function SeletorRota({
  valor,
  onChange,
}: {
  valor: string;
  onChange: (novaRota: string) => void;
}) {
  const [painelAberto, setPainelAberto] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const { partesRota, idaEVoltaInicial } = parseRota(valor);

  const [origem, setOrigem] = useState(partesRota.origem || "NBJ");
  const [destino, setDestino] = useState(partesRota.destino || "");
  const [idaEVolta, setIdaEVolta] = useState(idaEVoltaInicial);

  // Estados de busca individual para Origem e Destino
  const [buscaOrigem, setBuscaOrigem] = useState("");
  const [resultadosOrigem, setResultadosOrigem] = useState<Aeroporto[]>([]);

  const [buscaDestino, setBuscaDestino] = useState("");
  const [resultadosDestino, setResultadosDestino] = useState<Aeroporto[]>([]);

  // Sincroniza se o valor externo mudar
  useEffect(() => {
    const p = parseRota(valor);
    setOrigem(p.partesRota.origem || "NBJ");
    setDestino(p.partesRota.destino || "");
    setIdaEVolta(p.idaEVoltaInicial);
  }, [valor]);

  useEffect(() => {
    function handleClickFora(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setPainelAberto(false);
      }
    }
    document.addEventListener("mousedown", handleClickFora);
    return () => document.removeEventListener("mousedown", handleClickFora);
  }, []);

  function handleBuscarOrigem(texto: string) {
    setBuscaOrigem(texto);
    if (texto.trim().length >= 1) {
      setResultadosOrigem(pesquisarAeroportos(texto, 6));
    } else {
      setResultadosOrigem([]);
    }
  }

  function selecionarOrigem(a: Aeroporto) {
    setOrigem(a.iata);
    setBuscaOrigem("");
    setResultadosOrigem([]);

    const codigoFinal = formatarCodigoRota(a.iata, destino, idaEVolta);
    onChange(codigoFinal);
  }

  function handleBuscarDestino(texto: string) {
    setBuscaDestino(texto);
    if (texto.trim().length >= 1) {
      setResultadosDestino(pesquisarAeroportos(texto, 6));
    } else {
      setResultadosDestino([]);
    }
  }

  function selecionarDestino(a: Aeroporto) {
    setDestino(a.iata);
    setBuscaDestino("");
    setResultadosDestino([]);

    const codigoFinal = formatarCodigoRota(origem, a.iata, idaEVolta);
    onChange(codigoFinal);
  }

  // BOTÃO INVERTER / REVERTER TRAJETO (Origem ⇄ Destino)
  function inverterTrajeto() {
    const novaOrigem = destino || "NBJ";
    const novoDestino = origem || "LIS";

    setOrigem(novaOrigem);
    setDestino(novoDestino);

    const codigoFinal = formatarCodigoRota(novaOrigem, novoDestino, idaEVolta);
    onChange(codigoFinal);
  }

  function alternarTipoViagem(novoIdaEVolta: boolean) {
    setIdaEVolta(novoIdaEVolta);
    if (destino) {
      const codigoFinal = formatarCodigoRota(origem, destino, novoIdaEVolta);
      onChange(codigoFinal);
    }
  }

  function selecionarRotaRapida(codigoDestino: string) {
    setDestino(codigoDestino);
    const codigoFinal = formatarCodigoRota(origem, codigoDestino, idaEVolta);
    onChange(codigoFinal);
  }

  const aeroOrigem = obterAeroportoPorIata(origem);
  const aeroDestino = obterAeroportoPorIata(destino);
  const infoLegivel = descreverRota(valor);

  return (
    <div style={{ position: "relative", width: "100%" }} ref={containerRef}>
      {/* Campo de Exibição Principal no Formulário */}
      <div
        onClick={() => setPainelAberto(!painelAberto)}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: "40px",
          background: "var(--bg)",
          border: `1px solid ${painelAberto ? "var(--bd-focus)" : "var(--bd)"}`,
          borderRadius: "8px",
          padding: "0 12px",
          cursor: "pointer",
          transition: "all 0.15s ease",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", overflow: "hidden" }}>
          <span
            style={{
                fontFamily: "var(--font-mono, monospace)",
                fontSize: "11.5px",
                fontWeight: 600,
                color: valor ? "var(--primary)" : "var(--mut)",
                background: valor ? "var(--primary-tint-bg)" : "transparent",
                border: valor ? "1px solid var(--primary-tint-bd)" : "1px solid var(--bd)",
                padding: "2px 8px",
                borderRadius: "6px",
                letterSpacing: "0.4px",
              }}
          >
            {valor || "NBJ/LIS/NBJ"}
          </span>

          <span style={{ fontSize: "12px", color: "var(--txt-heading)", fontWeight: 600, whiteSpace: "nowrap" }}>
            {infoLegivel.descricao !== "—" ? `(${infoLegivel.descricao})` : "Definir rota"}
          </span>
        </div>

        <span style={{ fontSize: "11.5px", color: "var(--primary)", fontWeight: 600 }}>
          {painelAberto ? "Fechar" : "Alterar"}
        </span>
      </div>

      {/* Popover Inteligente de Configuração de Rota */}
      {painelAberto && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 6px)",
            left: 0,
            right: 0,
            background: "var(--card)",
            border: "1px solid var(--bd-focus)",
            borderRadius: "14px",
            boxShadow: "0 16px 40px rgba(0, 0, 0, 0.55)",
            padding: "16px 18px",
            zIndex: 14000,
            display: "flex",
            flexDirection: "column",
            gap: "14px",
          }}
        >
          {/* 1. Toggle Ida e Volta / Só Ida */}
          <div className="crm-between">
            <span style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--mut)" }}>
              Tipo de Trajeto
            </span>

            <div style={{ display: "flex", background: "var(--input-bg)", padding: "2px", borderRadius: "8px", border: "1px solid var(--bd)" }}>
              <button
                type="button"
                onClick={() => alternarTipoViagem(true)}
                style={{
                  border: "none",
                  background: idaEVolta ? "var(--pri)" : "transparent",
                  color: idaEVolta ? "#ffffff" : "var(--mut)",
                  fontWeight: 700,
                  fontSize: "11px",
                  padding: "5px 12px",
                  borderRadius: "6px",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                Ida e Volta (⇄)
              </button>
              <button
                type="button"
                onClick={() => alternarTipoViagem(false)}
                style={{
                  border: "none",
                  background: !idaEVolta ? "var(--pri)" : "transparent",
                  color: !idaEVolta ? "#ffffff" : "var(--mut)",
                  fontWeight: 700,
                  fontSize: "11px",
                  padding: "5px 12px",
                  borderRadius: "6px",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                Só Ida (→)
              </button>
            </div>
          </div>

          {/* 2. Campo Origem Editável */}
          <div style={{ display: "flex", flexDirection: "column", gap: "6px", position: "relative" }}>
            <div className="crm-between">
              <label style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                Origem da Partida
              </label>
              {aeroOrigem && (
                <span style={{ fontSize: "11px", color: "var(--primary)", fontWeight: 700 }}>
                  {aeroOrigem.cidade} ({aeroOrigem.iata})
                </span>
              )}
            </div>

            <input
              className="text-input"
              value={buscaOrigem || origem}
              onFocus={() => setBuscaOrigem("")}
              onChange={(e) => handleBuscarOrigem(e.target.value)}
              placeholder="Pesquisar cidade ou código de origem (ex: NBJ, LAD, VHC, HAV, LIS)..."
              style={{ height: "38px" }}
            />

            {/* Dropdown de Origem */}
            {resultadosOrigem.length > 0 && (
              <div
                style={{
                  position: "absolute",
                  top: "100%",
                  left: 0,
                  right: 0,
                  background: "var(--card)",
                  border: "1px solid var(--bd-focus)",
                  borderRadius: "10px",
                  boxShadow: "var(--shadow-hover)",
                  maxHeight: "200px",
                  overflowY: "auto",
                  zIndex: 14010,
                  marginTop: "4px",
                }}
              >
                {resultadosOrigem.map((a) => (
                  <button
                    key={a.iata}
                    type="button"
                    onClick={() => selecionarOrigem(a)}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      textAlign: "left",
                      border: "none",
                      borderBottom: "1px solid var(--bd)",
                      background: "transparent",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--input-bg)")}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                  >
                    <div>
                      <div style={{ fontSize: "12px", fontWeight: 700, color: "var(--txt-heading)" }}>
                        {a.cidade}, {a.pais}
                      </div>
                      <div style={{ fontSize: "10px", color: "var(--mut)" }}>{a.nome}</div>
                    </div>
                    <span style={{ fontFamily: "monospace", fontSize: "11px", fontWeight: 800, color: "var(--primary)", background: "var(--pri-light)", padding: "2px 6px", borderRadius: "4px" }}>
                      {a.iata}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Atalhos Rápidos de Origem */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", marginTop: "2px" }}>
              {ORIGENS_FREQUENTES.map((code) => {
                const ativo = origem === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      const a = obterAeroportoPorIata(code);
                      if (a) selecionarOrigem(a);
                    }}
                    style={{
                      border: `1px solid ${ativo ? "var(--pri)" : "var(--bd)"}`,
                      background: ativo ? "var(--pri)" : "var(--input-bg)",
                      color: ativo ? "#ffffff" : "var(--txt)",
                      fontSize: "10px",
                      fontWeight: 700,
                      padding: "2px 7px",
                      borderRadius: "5px",
                      cursor: "pointer",
                    }}
                  >
                    {code}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. BOTÃO DE INVERTER / REVERTER TRAJETO (Com Destaque Central) */}
          <div style={{ display: "flex", justifyContent: "center", margin: "2px 0" }}>
            <button
              type="button"
              onClick={inverterTrajeto}
              className="sec"
              style={{
                height: "30px",
                padding: "0 14px",
                fontSize: "11px",
                fontWeight: 800,
                color: "var(--primary)",
                borderColor: "var(--bd-focus)",
                background: "var(--pri-light)",
                borderRadius: "999px",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                cursor: "pointer",
              }}
              title="Trocar origem por destino com 1 clique"
            >
              <Icons.Swap />
              <span>Inverter Trajeto (Origem ⇄ Destino)</span>
            </button>
          </div>

          {/* 4. Campo Destino Editável */}
          <div style={{ display: "flex", flexDirection: "column", gap: "6px", position: "relative" }}>
            <div className="crm-between">
              <label style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                Destino do Voo
              </label>
              {aeroDestino && (
                <span style={{ fontSize: "11px", color: "var(--primary)", fontWeight: 700 }}>
                  {aeroDestino.cidade} ({aeroDestino.iata})
                </span>
              )}
            </div>

            <input
              className="text-input"
              value={buscaDestino || destino}
              onFocus={() => setBuscaDestino("")}
              onChange={(e) => handleBuscarDestino(e.target.value)}
              placeholder="Pesquisar cidade, código ou país (ex: HAV, LIS, AYT, Dubai, Paris)..."
              style={{ height: "38px" }}
            />

            {/* Dropdown de Destino */}
            {resultadosDestino.length > 0 && (
              <div
                style={{
                  position: "absolute",
                  top: "100%",
                  left: 0,
                  right: 0,
                  background: "var(--card)",
                  border: "1px solid var(--bd-focus)",
                  borderRadius: "10px",
                  boxShadow: "var(--shadow-hover)",
                  maxHeight: "200px",
                  overflowY: "auto",
                  zIndex: 14010,
                  marginTop: "4px",
                }}
              >
                {resultadosDestino.map((a) => (
                  <button
                    key={a.iata}
                    type="button"
                    onClick={() => selecionarDestino(a)}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      textAlign: "left",
                      border: "none",
                      borderBottom: "1px solid var(--bd)",
                      background: "transparent",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--input-bg)")}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                  >
                    <div>
                      <div style={{ fontSize: "12px", fontWeight: 700, color: "var(--txt-heading)" }}>
                        {a.cidade}, {a.pais}
                      </div>
                      <div style={{ fontSize: "10px", color: "var(--mut)" }}>{a.nome}</div>
                    </div>
                    <span style={{ fontFamily: "monospace", fontSize: "11px", fontWeight: 800, color: "var(--primary)", background: "var(--pri-light)", padding: "2px 6px", borderRadius: "4px" }}>
                      {a.iata}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 5. Destinos Mais Frequentes da Luandagate */}
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <span style={{ fontSize: "10px", fontWeight: 700, textTransform: "uppercase", color: "var(--mut)" }}>
              Destinos Mais Frequentes (Vendas Luandagate):
            </span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
              {DESTINOS_FREQUENTES.map((code) => {
                const aero = obterAeroportoPorIata(code);
                const ativo = destino === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => selecionarRotaRapida(code)}
                    style={{
                      border: `1px solid ${ativo ? "var(--pri)" : "var(--bd)"}`,
                      background: ativo ? "var(--pri)" : "var(--input-bg)",
                      color: ativo ? "#ffffff" : "var(--txt-heading)",
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "3px 8px",
                      borderRadius: "6px",
                      cursor: "pointer",
                    }}
                    title={aero ? `${aero.cidade} (${aero.pais})` : code}
                  >
                    {code}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6. Botão de Confirmação */}
          <button
            type="button"
            className="pri"
            onClick={() => setPainelAberto(false)}
            style={{ height: "34px", width: "100%", justifyContent: "center" }}
          >
            Confirmar Rota
          </button>
        </div>
      )}
    </div>
  );
}

function parseRota(rotaStr?: string) {
  if (!rotaStr) return { partesRota: { origem: "NBJ", destino: "" }, idaEVoltaInicial: true };

  const partes = rotaStr
    .replace(/[–—\s\-]/g, "/")
    .split("/")
    .map((p) => p.trim().toUpperCase())
    .filter(Boolean);

  if (partes.length >= 3 && partes[0] === partes[2]) {
    return { partesRota: { origem: partes[0], destino: partes[1] }, idaEVoltaInicial: true };
  }

  if (partes.length >= 2) {
    return { partesRota: { origem: partes[0], destino: partes[1] }, idaEVoltaInicial: false };
  }

  return { partesRota: { origem: partes[0] || "NBJ", destino: "" }, idaEVoltaInicial: true };
}
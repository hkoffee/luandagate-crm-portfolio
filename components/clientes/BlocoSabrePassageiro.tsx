"use client";
import { useEffect, useMemo, useState } from "react";
import {
  type DadosPassageiroSabre,
  type TipoGds,
  type TipoPaxGds,
  type TituloGds,
  inferirTipoPaxPorNascimento,
  inferirTituloSabre,
  resolverDivisaoNomePassageiro,
  gerarComandosSabre,
} from "@/lib/sabre-gds";

export default function BlocoSabrePassageiro({
  dados,
  numeroBi,
  validadeBi,
  incluirFoidInicial = false,
  onAlterarDivisao,
  compacto = false,
}: {
  dados: DadosPassageiroSabre;
  numeroBi?: string | null;
  validadeBi?: string | null;
  incluirFoidInicial?: boolean;
  onAlterarDivisao?: (div: { apelido: string; nomesProprios: string; indiceInicioApelido: number }) => void;
  compacto?: boolean;
}) {
  const [gds, setGds] = useState<TipoGds>("sabre");
  const [ciaGalileo, setCiaGalileo] = useState("DT");
  const [indiceManual, setIndiceManual] = useState<number | null>(null);
  const [separador, setSeparador] = useState<"sl" | "enter">("sl");
  const [paxNum, setPaxNum] = useState<number>(1);
  const [tipoPax, setTipoPax] = useState<TipoPaxGds>(() => inferirTipoPaxPorNascimento(dados.dataNascimento));
  const [tituloManual, setTituloManual] = useState<TituloGds | null>(null);
  const [copiadoTipo, setCopiadoTipo] = useState<"nome" | "apis" | null>(null);

  const temPassaporte = Boolean(dados.numeroDocumento && String(dados.numeroDocumento).trim());
  const temBi = Boolean(numeroBi && String(numeroBi).trim());

  const [docAtivo, setDocAtivo] = useState<"Passaporte" | "BI">(
    !temPassaporte && temBi ? "BI" : "Passaporte"
  );
  const [incluirFoid, setIncluirFoid] = useState<boolean>(incluirFoidInicial);

  useEffect(() => {
    try {
      const salvo = localStorage.getItem("crm_gds_preferido");
      if (salvo === "sabre" || salvo === "galileo") setGds(salvo);
    } catch {}
  }, []);

  useEffect(() => {
    if (!temPassaporte && temBi) setDocAtivo("BI");
    else if (temPassaporte && !temBi) setDocAtivo("Passaporte");
  }, [temPassaporte, temBi]);

  useEffect(() => {
    if (incluirFoidInicial) setIncluirFoid(true);
  }, [incluirFoidInicial]);

  useEffect(() => {
    setTipoPax(inferirTipoPaxPorNascimento(dados.dataNascimento));
    setTituloManual(null);
  }, [dados.dataNascimento]);

  function mudarGds(novo: TipoGds) {
    setGds(novo);
    try {
      localStorage.setItem("crm_gds_preferido", novo);
    } catch {}
  }

  const divisao = useMemo(
    () =>
      resolverDivisaoNomePassageiro({
        nomeCompleto: dados.nomeCompleto,
        nacionalidade: dados.nacionalidade,
        apelidoGuardado: dados.apelido,
        nomesPropriosGuardados: dados.nomesProprios,
        indiceManual,
      }),
    [dados.nomeCompleto, dados.nacionalidade, dados.apelido, dados.nomesProprios, indiceManual]
  );

  const paxIndex = `${paxNum}.1`;
  const tituloEfetivo = inferirTituloSabre(dados.genero, dados.nomeCompleto, tipoPax, tituloManual);

  const dadosEfetivos = useMemo<DadosPassageiroSabre>(
    () => ({
      ...dados,
      gds,
      ciaGalileo,
      tipoPax,
      tituloManual,
      tipoDocumento: docAtivo,
      numeroDocumento: docAtivo === "BI" ? numeroBi || dados.numeroDocumento : dados.numeroDocumento,
      validadeDocumento: docAtivo === "BI" ? validadeBi || dados.validadeDocumento : dados.validadeDocumento,
      incluirFoid,
      paxIndex,
    }),
    [dados, gds, ciaGalileo, tipoPax, tituloManual, docAtivo, numeroBi, validadeBi, incluirFoid, paxIndex]
  );

  const pacote = useMemo(() => gerarComandosSabre(dadosEfetivos, divisao), [dadosEfetivos, divisao]);

  if (!dados.nomeCompleto || divisao.palavras.length === 0) return null;

  const sepSimbolo = gds === "galileo" ? "+" : "§";
  const linhasApis = [pacote.linhaSsrIdade, pacote.linhaDocs, pacote.linhaFoid, pacote.linhaCtcm, pacote.linhaCtce].filter(Boolean);
  const textoApis = separador === "sl" ? linhasApis.join(sepSimbolo) : linhasApis.join("\n");

  async function copiarTexto(texto: string, tipo: "nome" | "apis") {
    if (!texto) return;
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = texto;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiadoTipo(tipo);
    setTimeout(() => setCopiadoTipo((prev) => (prev === tipo ? null : prev)), 1800);
  }

  function selecionarInicioApelido(idx: number) {
    setIndiceManual(idx);
    if (onAlterarDivisao) {
      const palavras = divisao.palavras;
      onAlterarDivisao({
        nomesProprios: palavras.slice(0, idx).join(" "),
        apelido: palavras.slice(idx).join(" "),
        indiceInicioApelido: idx,
      });
    }
  }

  function alternarTitulo() {
    if (tipoPax === "ADT") {
      setTituloManual(tituloEfetivo === "MRS" ? "MR" : "MRS");
    } else {
      setTituloManual(tituloEfetivo === "MISS" ? "MSTR" : "MISS");
    }
  }

  return (
    <div
      style={{
        background: "var(--surface-lowest)",
        border: "1px solid var(--bd)",
        borderRadius: "10px",
        padding: compacto ? "10px 12px" : "12px 14px",
        display: "flex",
        flexDirection: "column",
        gap: "10px",
      }}
    >
      {/* Linha 1: GDS (Sabre / Galileo) + Documento + FOID */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px", flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "5px", flexWrap: "wrap" }}>
          <div style={{ display: "inline-flex", gap: "3px" }}>
            <button
              type="button"
              onClick={() => mudarGds("sabre")}
              style={{
                height: "22px",
                padding: "0 7px",
                borderRadius: "5px",
                fontSize: "10px",
                fontWeight: 800,
                cursor: "pointer",
                border: gds === "sabre" ? "1px solid var(--primary-tint-bd)" : "1px solid var(--bd)",
                background: gds === "sabre" ? "var(--primary-tint-bg)" : "var(--input-bg)",
                color: gds === "sabre" ? "var(--primary)" : "var(--mut)",
              }}
            >
              Sabre
            </button>
            <button
              type="button"
              onClick={() => mudarGds("galileo")}
              style={{
                height: "22px",
                padding: "0 7px",
                borderRadius: "5px",
                fontSize: "10px",
                fontWeight: 800,
                cursor: "pointer",
                border: gds === "galileo" ? "1px solid var(--primary-tint-bd)" : "1px solid var(--bd)",
                background: gds === "galileo" ? "var(--primary-tint-bg)" : "var(--input-bg)",
                color: gds === "galileo" ? "var(--primary)" : "var(--mut)",
              }}
            >
              Galileo (1G)
            </button>
          </div>

          {gds === "galileo" && (
            <input
              value={ciaGalileo}
              onChange={(e) => setCiaGalileo(e.target.value.toUpperCase().slice(0, 2))}
              maxLength={2}
              title="Código IATA da companhia (ex: DT, TP, AF)"
              style={{
                width: "34px",
                height: "22px",
                textAlign: "center",
                borderRadius: "5px",
                border: "1px solid var(--bd)",
                background: "var(--input-bg)",
                color: "var(--txt-heading)",
                fontFamily: "var(--font-mono, monospace)",
                fontSize: "10.5px",
                fontWeight: 700,
              }}
            />
          )}

          <button
            type="button"
            onClick={() => setDocAtivo("Passaporte")}
            style={{
              height: "22px",
              padding: "0 7px",
              borderRadius: "5px",
              fontSize: "10px",
              fontWeight: 700,
              cursor: "pointer",
              border: docAtivo === "Passaporte" ? "1px solid var(--primary-tint-bd)" : "1px solid var(--bd)",
              background: docAtivo === "Passaporte" ? "var(--primary-tint-bg)" : "var(--input-bg)",
              color: docAtivo === "Passaporte" ? "var(--primary)" : "var(--mut)",
            }}
          >
            Pass (P)
          </button>
          <button
            type="button"
            onClick={() => setDocAtivo("BI")}
            style={{
              height: "22px",
              padding: "0 7px",
              borderRadius: "5px",
              fontSize: "10px",
              fontWeight: 700,
              cursor: "pointer",
              border: docAtivo === "BI" ? "1px solid var(--primary-tint-bd)" : "1px solid var(--bd)",
              background: docAtivo === "BI" ? "var(--primary-tint-bg)" : "var(--input-bg)",
              color: docAtivo === "BI" ? "var(--primary)" : "var(--mut)",
            }}
          >
            BI (I)
          </button>
          <button
            type="button"
            onClick={() => setIncluirFoid((v) => !v)}
            title="Incluir comando FOID obrigatório na TAAG"
            style={{
              height: "22px",
              padding: "0 7px",
              borderRadius: "5px",
              fontSize: "10px",
              fontWeight: 700,
              cursor: "pointer",
              border: incluirFoid ? "1px solid rgba(16, 185, 129, 0.45)" : "1px solid var(--bd)",
              background: incluirFoid ? "var(--status-pago-bg)" : "var(--input-bg)",
              color: incluirFoid ? "var(--status-pago-txt)" : "var(--mut)",
            }}
          >
            {incluirFoid ? "✓ FOID" : "+ FOID"}
          </button>
        </div>

        {/* Tipo (ADT/CHD/INF) + Título (MR/MRS/MSTR/MISS) + Pax 1.1 */}
        <div style={{ display: "inline-flex", alignItems: "center", gap: "4px", flexWrap: "wrap" }}>
          {(["ADT", "CHD", "INF"] as TipoPaxGds[]).map((tp) => (
            <button
              key={tp}
              type="button"
              onClick={() => {
                setTipoPax(tp);
                setTituloManual(null);
              }}
              style={{
                height: "22px",
                padding: "0 6px",
                borderRadius: "5px",
                fontSize: "10px",
                fontWeight: 700,
                cursor: "pointer",
                border: tipoPax === tp ? "1px solid var(--primary-tint-bd)" : "1px solid var(--bd)",
                background: tipoPax === tp ? "var(--primary-tint-bg)" : "var(--input-bg)",
                color: tipoPax === tp ? "var(--primary)" : "var(--mut)",
              }}
            >
              {tp}
            </button>
          ))}

          <button
            type="button"
            onClick={alternarTitulo}
            title="Alternar título (MR/MRS ou MSTR/MISS)"
            style={{
              height: "22px",
              padding: "0 7px",
              borderRadius: "5px",
              border: "1px solid var(--bd)",
              background: "var(--input-bg)",
              color: "var(--txt-heading)",
              fontSize: "10px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {tituloEfetivo}
          </button>

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              height: "22px",
              borderRadius: "5px",
              border: "1px solid var(--bd)",
              background: "var(--input-bg)",
              overflow: "hidden",
            }}
          >
            <button
              type="button"
              onClick={() => setPaxNum((n) => Math.max(1, n - 1))}
              disabled={paxNum <= 1}
              style={{ width: "18px", height: "100%", border: "none", background: "transparent", color: "var(--txt-heading)", fontWeight: 700, cursor: "pointer" }}
            >
              −
            </button>
            <span style={{ padding: "0 4px", fontSize: "10px", fontWeight: 700, fontFamily: "var(--font-mono, monospace)", color: "var(--primary)" }}>
              {gds === "galileo" ? `P${paxNum}` : paxIndex}
            </span>
            <button
              type="button"
              onClick={() => setPaxNum((n) => Math.min(9, n + 1))}
              disabled={paxNum >= 9}
              style={{ width: "18px", height: "100%", border: "none", background: "transparent", color: "var(--txt-heading)", fontWeight: 700, cursor: "pointer" }}
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Corte visual em 1 clique */}
      {divisao.palavras.length > 1 && (
        <div style={{ display: "flex", alignItems: "center", gap: "5px", flexWrap: "wrap" }}>
          <span style={{ fontSize: "10px", color: "var(--mut)" }}>Apelido:</span>
          {divisao.palavras.map((palavra, idx) => {
            const ehApelido = idx >= divisao.indiceInicioApelido;
            const ehInicioCorte = idx === divisao.indiceInicioApelido && idx > 0;
            return (
              <button
                key={`${palavra}-${idx}`}
                type="button"
                onClick={() => selecionarInicioApelido(idx)}
                style={{
                  padding: "2px 7px",
                  borderRadius: "5px",
                  fontSize: "11px",
                  fontWeight: ehApelido ? 700 : 500,
                  cursor: "pointer",
                  border: ehInicioCorte
                    ? "1.5px solid var(--primary)"
                    : ehApelido
                    ? "1px solid var(--primary-tint-bd)"
                    : "1px solid var(--bd)",
                  background: ehApelido ? "var(--primary-tint-bg)" : "var(--input-bg)",
                  color: ehApelido ? "var(--primary)" : "var(--txt)",
                }}
              >
                {ehInicioCorte ? `| ${palavra}` : palavra}
              </button>
            );
          })}
        </div>
      )}

      {/* Passo 1: Nome */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          padding: "7px 10px",
          borderRadius: "8px",
          background: "var(--input-bg)",
          border: "1px solid var(--bd)",
        }}
      >
        <code style={{ fontFamily: "var(--font-mono, monospace)", fontSize: "11px", color: "var(--txt-heading)", wordBreak: "break-all" }}>
          {pacote.linhaNome || "—"}
        </code>
        <button
          type="button"
          onClick={() => copiarTexto(pacote.linhaNome, "nome")}
          disabled={!pacote.linhaNome}
          style={{
            height: "24px",
            padding: "0 9px",
            borderRadius: "6px",
            border: "1px solid var(--primary-tint-bd)",
            background: copiadoTipo === "nome" ? "var(--status-pago-bg)" : "var(--primary-tint-bg)",
            color: copiadoTipo === "nome" ? "var(--status-pago-txt)" : "var(--primary)",
            fontSize: "10.5px",
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          {copiadoTipo === "nome" ? "✓ Copiado" : "1. Copiar Nome"}
        </button>
      </div>

      {/* Passo 2: APIS + FOID + Contactos */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "6px",
          padding: "8px 10px",
          borderRadius: "8px",
          background: "var(--input-bg)",
          border: "1px solid var(--bd)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px", flexWrap: "wrap" }}>
          <span style={{ fontSize: "10px", color: "var(--mut)" }}>
            Colar <strong>após itinerário + nome</strong>:
          </span>
          <div style={{ display: "inline-flex", gap: "5px" }}>
            <button
              type="button"
              onClick={() => setSeparador((s) => (s === "sl" ? "enter" : "sl"))}
              style={{
                height: "24px",
                padding: "0 7px",
                borderRadius: "6px",
                border: "1px solid var(--bd)",
                background: "var(--surface-lowest)",
                color: "var(--txt)",
                fontSize: "10px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {separador === "sl" ? `Sep: ${sepSimbolo}` : "Sep: Enter"}
            </button>
            <button
              type="button"
              onClick={() => copiarTexto(textoApis, "apis")}
              disabled={!textoApis}
              style={{
                height: "24px",
                padding: "0 9px",
                borderRadius: "6px",
                border: "1px solid var(--primary-tint-bd)",
                background: copiadoTipo === "apis" ? "var(--status-pago-bg)" : "var(--primary-tint-bg)",
                color: copiadoTipo === "apis" ? "var(--status-pago-txt)" : "var(--primary)",
                fontSize: "10.5px",
                fontWeight: 700,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {copiadoTipo === "apis" ? "✓ Copiado" : `2. Copiar APIS (${separador === "sl" ? sepSimbolo : "Enter"})`}
            </button>
          </div>
        </div>

        <pre
          style={{
            margin: 0,
            fontFamily: "var(--font-mono, monospace)",
            fontSize: "11px",
            lineHeight: 1.5,
            color: "var(--txt-heading)",
            whiteSpace: "pre-wrap",
            wordBreak: "break-all",
          }}
        >
          {textoApis || "Preencha documento/contactos para gerar APIS."}
        </pre>
      </div>
    </div>
  );
}

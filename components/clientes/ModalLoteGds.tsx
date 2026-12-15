"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  type PassageiroLoteGds,
  type TipoGds,
  type TipoPaxGds,
  type TituloGds,
  inferirTipoPaxPorNascimento,
  inferirTituloSabre,
  gerarLoteGds,
} from "@/lib/sabre-gds";

const MESES_GDS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function formatarDataGds(iso?: string): string {
  if (!iso) return "";
  const m = String(iso).match(/(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return "";
  const mesIdx = Number(m[2]) - 1;
  if (mesIdx < 0 || mesIdx > 11) return "";
  return `${m[3]}${MESES_GDS[mesIdx]}`;
}

export interface DisponibilidadeInicialGds {
  origem?: string;
  destino?: string;
  dataIda?: string;
  dataRegresso?: string;
}

function maisFrequente(valores: string[]): { valor: string; contagem: number } | null {
  const mapa = new Map<string, number>();
  for (const v of valores) {
    const limpo = v.trim();
    if (!limpo) continue;
    mapa.set(limpo, (mapa.get(limpo) || 0) + 1);
  }
  let melhor: { valor: string; contagem: number } | null = null;
  for (const [valor, contagem] of mapa.entries()) {
    if (!melhor || contagem > melhor.contagem) {
      melhor = { valor, contagem };
    }
  }
  return melhor;
}

export default function ModalLoteGds({
  aberto,
  passageiros,
  onFechar,
  ciaInicial,
  docInicial,
  disponibilidadeInicial,
}: {
  aberto: boolean;
  passageiros: PassageiroLoteGds[];
  onFechar: () => void;
  ciaInicial?: string;
  docInicial?: "Passaporte" | "BI";
  disponibilidadeInicial?: DisponibilidadeInicialGds;
}) {
  const [itens, setItens] = useState<PassageiroLoteGds[]>([]);
  const [gds, setGds] = useState<TipoGds>("sabre");
  const [ciaGalileo, setCiaGalileo] = useState("DT");
  const [docPreferido, setDocPreferido] = useState<"Passaporte" | "BI">("Passaporte");
  const [origemDisp, setOrigemDisp] = useState("");
  const [destinoDisp, setDestinoDisp] = useState("");
  const [dataIdaDisp, setDataIdaDisp] = useState("");
  const [dataRegressoDisp, setDataRegressoDisp] = useState("");

  useEffect(() => {
    if (!aberto) return;
    if (ciaInicial) setCiaGalileo(ciaInicial);
    if (docInicial) setDocPreferido(docInicial);
    setOrigemDisp((disponibilidadeInicial?.origem || "").toUpperCase().slice(0, 3));
    setDestinoDisp((disponibilidadeInicial?.destino || "").toUpperCase().slice(0, 3));
    setDataIdaDisp(disponibilidadeInicial?.dataIda ? String(disponibilidadeInicial.dataIda).slice(0, 10) : "");
    setDataRegressoDisp(disponibilidadeInicial?.dataRegresso ? String(disponibilidadeInicial.dataRegresso).slice(0, 10) : "");
  }, [aberto, ciaInicial, docInicial, disponibilidadeInicial]);
  const [incluirFoid, setIncluirFoid] = useState(true);
  const [usarEnter, setUsarEnter] = useState(false);
  const [contactoUnico, setContactoUnico] = useState(true);
  const [telefoneUnico, setTelefoneUnico] = useState("");
  const [emailUnico, setEmailUnico] = useState("");
  const [copiadoId, setCopiadoId] = useState<string | null>(null);
  const estavaAbertoRef = useRef(false);

  useEffect(() => {
    try {
      const salvo = localStorage.getItem("crm_gds_preferido");
      if (salvo === "sabre" || salvo === "galileo") setGds(salvo);
    } catch {}
  }, []);

  // Inicializar apenas na abertura do modal (não resetar edições manuais em re-renders)
  useEffect(() => {
    if (!aberto) {
      estavaAbertoRef.current = false;
      return;
    }
    if (estavaAbertoRef.current) return;
    estavaAbertoRef.current = true;

    const base = passageiros.slice(0, 9).map((p) => {
      const tipoPax = inferirTipoPaxPorNascimento(p.dataNascimento);
      const titulo = inferirTituloSabre(p.genero, p.nomeCompleto, tipoPax);
      return { ...p, tipoPax, tituloManual: titulo };
    });
    setItens(base);

    const empresas = new Set(base.map((p) => (p.empresa || "").trim().toLowerCase()).filter(Boolean));
    const telTop = maisFrequente(base.map((p) => p.telefone || ""));
    const emailTop = maisFrequente(base.map((p) => p.email || ""));

    const todosMesmoTel = Boolean(telTop && telTop.contagem === base.length && base.length > 0);
    const todosMesmoEmail = Boolean(emailTop && emailTop.contagem === base.length && base.length > 0);
    const mesmaEmpresa = empresas.size === 1 && base.every((p) => Boolean((p.empresa || "").trim()));

    setContactoUnico(mesmaEmpresa || todosMesmoTel || todosMesmoEmail);
    setTelefoneUnico(telTop?.valor || "");
    setEmailUnico(emailTop?.valor || "");

    const temAlgumPassaporte = base.some((p) => Boolean(p.numeroPassaporte));
    const temAlgumBi = base.some((p) => Boolean(p.numeroBi));
    if (!temAlgumPassaporte && temAlgumBi) setDocPreferido("BI");
    else setDocPreferido("Passaporte");
  }, [aberto, passageiros]);

  const comandoDisponibilidade = useMemo(() => {
    const orig = origemDisp.trim().toUpperCase();
    const dest = destinoDisp.trim().toUpperCase();
    const dIda = formatarDataGds(dataIdaDisp);
    const dReg = formatarDataGds(dataRegressoDisp);
    const cia = ciaGalileo.trim().toUpperCase();
    if (orig.length !== 3 || dest.length !== 3 || !dIda) return "";
    if (gds === "galileo") {
      const ida = `A${dIda}${orig}${dest}${cia ? `*${cia}` : ""}`;
      return dReg ? `${ida}+${dReg}${cia ? `*${cia}` : ""}` : ida;
    }
    const idaSabre = `1${dIda}${orig}${dest}${cia ? `¥${cia}` : ""}`;
    return dReg ? `${idaSabre}  |  Regresso: 1R${dReg}${cia ? `¥${cia}` : ""}` : idaSabre;
  }, [origemDisp, destinoDisp, dataIdaDisp, dataRegressoDisp, ciaGalileo, gds]);

  function mudarGds(novo: TipoGds) {
    setGds(novo);
    try {
      localStorage.setItem("crm_gds_preferido", novo);
    } catch {}
  }

  function moverPax(idx: number, dir: -1 | 1) {
    const alvo = idx + dir;
    if (alvo < 0 || alvo >= itens.length) return;
    const copia = [...itens];
    [copia[idx], copia[alvo]] = [copia[alvo], copia[idx]];
    setItens(copia);
  }

  function mudarTipoPax(idx: number, novoTipo: TipoPaxGds) {
    setItens((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const novoTitulo = inferirTituloSabre(item.genero, item.nomeCompleto, novoTipo);
        return { ...item, tipoPax: novoTipo, tituloManual: novoTitulo };
      })
    );
  }

  function alternarTitulo(idx: number) {
    setItens((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const tp = item.tipoPax || "ADT";
        const atual = inferirTituloSabre(item.genero, item.nomeCompleto, tp, item.tituloManual);
        let proximo: TituloGds = "MR";
        if (tp === "ADT") proximo = atual === "MRS" ? "MR" : "MRS";
        else proximo = atual === "MISS" ? "MSTR" : "MISS";
        return { ...item, tituloManual: proximo };
      })
    );
  }

  const resultado = useMemo(
    () =>
      gerarLoteGds({
        passageiros: itens,
        gds,
        docPreferido,
        incluirFoid,
        ciaGalileo,
        contactoUnico,
        telefoneUnico,
        emailUnico,
        usarEnter,
      }),
    [itens, gds, docPreferido, incluirFoid, ciaGalileo, contactoUnico, telefoneUnico, emailUnico, usarEnter]
  );

  if (!aberto) return null;

  const sepSimbolo = gds === "galileo" ? "+" : "§";

  async function copiar(texto: string, id: string) {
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
    setCopiadoId(id);
    setTimeout(() => setCopiadoId((prev) => (prev === id ? null : prev)), 1800);
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(0, 0, 0, 0.65)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
      onClick={onFechar}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "820px",
          maxHeight: "90vh",
          overflowY: "auto",
          background: "var(--surface)",
          border: "1px solid var(--bd)",
          borderRadius: "14px",
          padding: "20px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          boxShadow: "0 20px 50px rgba(0, 0, 0, 0.45)",
        }}
      >
        {/* Cabeçalho */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "var(--txt-heading)" }}>
              Lote GDS · {itens.length} Passageiro{itens.length > 1 ? "s" : ""}
            </h3>
            <span style={{ fontSize: "11.5px", color: "var(--mut)" }}>
              Ajuste ordem, ADT/CHD/INF e MR/MRS antes de copiar para o terminal.
            </span>
          </div>

          <button
            type="button"
            onClick={onFechar}
            style={{
              height: "30px",
              padding: "0 10px",
              borderRadius: "8px",
              border: "1px solid var(--bd)",
              background: "var(--input-bg)",
              color: "var(--txt)",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Fechar ✕
          </button>
        </div>

        {/* Barra de opções GDS */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            flexWrap: "wrap",
            padding: "10px 12px",
            borderRadius: "10px",
            background: "var(--surface-lowest)",
            border: "1px solid var(--bd)",
          }}
        >
          <button
            type="button"
            onClick={() => mudarGds("sabre")}
            style={{
              height: "28px",
              padding: "0 10px",
              borderRadius: "6px",
              fontSize: "11.5px",
              fontWeight: 700,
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
              height: "28px",
              padding: "0 10px",
              borderRadius: "6px",
              fontSize: "11.5px",
              fontWeight: 700,
              cursor: "pointer",
              border: gds === "galileo" ? "1px solid var(--primary-tint-bd)" : "1px solid var(--bd)",
              background: gds === "galileo" ? "var(--primary-tint-bg)" : "var(--input-bg)",
              color: gds === "galileo" ? "var(--primary)" : "var(--mut)",
            }}
          >
            Galileo (1G)
          </button>

          {gds === "galileo" && (
            <div style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
              <span style={{ fontSize: "11px", color: "var(--mut)" }}>Cia:</span>
              <input
                value={ciaGalileo}
                onChange={(e) => setCiaGalileo(e.target.value.toUpperCase().slice(0, 2))}
                maxLength={2}
                style={{
                  width: "40px",
                  height: "28px",
                  textAlign: "center",
                  borderRadius: "6px",
                  border: "1px solid var(--bd)",
                  background: "var(--input-bg)",
                  color: "var(--txt-heading)",
                  fontFamily: "var(--font-mono, monospace)",
                  fontSize: "12px",
                  fontWeight: 700,
                }}
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => setDocPreferido("Passaporte")}
            style={{
              height: "28px",
              padding: "0 9px",
              borderRadius: "6px",
              fontSize: "11px",
              fontWeight: 700,
              cursor: "pointer",
              border: docPreferido === "Passaporte" ? "1px solid var(--primary-tint-bd)" : "1px solid var(--bd)",
              background: docPreferido === "Passaporte" ? "var(--primary-tint-bg)" : "var(--input-bg)",
              color: docPreferido === "Passaporte" ? "var(--primary)" : "var(--mut)",
            }}
          >
            Passaporte (P)
          </button>
          <button
            type="button"
            onClick={() => setDocPreferido("BI")}
            style={{
              height: "28px",
              padding: "0 9px",
              borderRadius: "6px",
              fontSize: "11px",
              fontWeight: 700,
              cursor: "pointer",
              border: docPreferido === "BI" ? "1px solid var(--primary-tint-bd)" : "1px solid var(--bd)",
              background: docPreferido === "BI" ? "var(--primary-tint-bg)" : "var(--input-bg)",
              color: docPreferido === "BI" ? "var(--primary)" : "var(--mut)",
            }}
          >
            BI (I)
          </button>

          <button
            type="button"
            onClick={() => setIncluirFoid((v) => !v)}
            style={{
              height: "28px",
              padding: "0 9px",
              borderRadius: "6px",
              fontSize: "11px",
              fontWeight: 700,
              cursor: "pointer",
              border: incluirFoid ? "1px solid rgba(16, 185, 129, 0.45)" : "1px solid var(--bd)",
              background: incluirFoid ? "var(--status-pago-bg)" : "var(--input-bg)",
              color: incluirFoid ? "var(--status-pago-txt)" : "var(--mut)",
            }}
          >
            {incluirFoid ? "✓ FOID (TAAG)" : "+ FOID (TAAG)"}
          </button>

          <button
            type="button"
            onClick={() => setUsarEnter((v) => !v)}
            style={{
              height: "28px",
              padding: "0 9px",
              borderRadius: "6px",
              fontSize: "11px",
              fontWeight: 600,
              cursor: "pointer",
              border: "1px solid var(--bd)",
              background: "var(--input-bg)",
              color: "var(--txt)",
              marginLeft: "auto",
            }}
          >
            {usarEnter ? "Sep: Enter" : `Sep: ${sepSimbolo}`}
          </button>
        </div>


        {/* Gerador Automático de Disponibilidade (Galileo 1G / Sabre 1S) */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            padding: "10px 12px",
            borderRadius: "10px",
            background: "var(--surface-lowest)",
            border: "1px solid var(--bd)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
            <span style={{ fontSize: "11px", fontWeight: 800, color: "var(--primary)", textTransform: "uppercase", letterSpacing: "0.4px" }}>
              Disponibilidade {gds === "galileo" ? "Galileo (1G)" : "Sabre (1S)"}
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
              <input
                value={origemDisp}
                onChange={(e) => setOrigemDisp(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3))}
                placeholder="ORIG"
                maxLength={3}
                title="Aeroporto de Origem (ex: NBJ)"
                style={{ width: "52px", height: "26px", textAlign: "center", borderRadius: "6px", border: "1px solid var(--bd)", background: "var(--input-bg)", color: "var(--txt-heading)", fontFamily: "var(--font-mono, monospace)", fontSize: "11.5px", fontWeight: 700 }}
              />
              <span style={{ fontSize: "11px", color: "var(--mut)" }}>→</span>
              <input
                value={destinoDisp}
                onChange={(e) => setDestinoDisp(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3))}
                placeholder="DEST"
                maxLength={3}
                title="Aeroporto de Destino (ex: LIS)"
                style={{ width: "52px", height: "26px", textAlign: "center", borderRadius: "6px", border: "1px solid var(--bd)", background: "var(--input-bg)", color: "var(--txt-heading)", fontFamily: "var(--font-mono, monospace)", fontSize: "11.5px", fontWeight: 700 }}
              />
              <input
                type="date"
                value={dataIdaDisp}
                onChange={(e) => setDataIdaDisp(e.target.value)}
                title="Data de Ida"
                style={{ height: "26px", padding: "0 6px", borderRadius: "6px", border: "1px solid var(--bd)", background: "var(--input-bg)", color: "var(--txt-heading)", fontSize: "11px" }}
              />
              <input
                type="date"
                value={dataRegressoDisp}
                onChange={(e) => setDataRegressoDisp(e.target.value)}
                title="Data de Regresso (opcional)"
                style={{ height: "26px", padding: "0 6px", borderRadius: "6px", border: "1px solid var(--bd)", background: "var(--input-bg)", color: "var(--txt-heading)", fontSize: "11px" }}
              />
            </div>
          </div>

          {comandoDisponibilidade ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap", padding: "6px 10px", borderRadius: "7px", background: "var(--card, var(--surface))", border: "1px solid var(--bd)" }}>
              <code style={{ fontFamily: "var(--font-mono, monospace)", fontSize: "12px", fontWeight: 700, color: "var(--txt-heading)", wordBreak: "break-all" }}>
                {comandoDisponibilidade}
              </code>
              <button
                type="button"
                onClick={() => {
                  const textoCopiar = gds === "galileo" ? comandoDisponibilidade : comandoDisponibilidade.split("  |  ")[0];
                  navigator.clipboard?.writeText(textoCopiar);
                  setCopiadoId("disp-cmd");
                  setTimeout(() => setCopiadoId((prev) => (prev === "disp-cmd" ? null : prev)), 1500);
                }}
                style={{
                  height: "24px",
                  padding: "0 10px",
                  borderRadius: "6px",
                  border: "1px solid var(--primary-tint-bd, var(--bd))",
                  background: "var(--primary-tint-bg, var(--input-bg))",
                  color: "var(--primary)",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {copiadoId === "disp-cmd" ? "✓ Copiado" : "Copiar Disponibilidade"}
              </button>
            </div>
          ) : (
            <div style={{ fontSize: "11px", color: "var(--mut)" }}>
              Preenche Origem (3 letras), Destino e Data de Ida para gerar o comando automático.
            </div>
          )}
        </div>
        {/* Lista compacta de passageiros */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "5px",
            padding: "8px 10px",
            borderRadius: "10px",
            background: "var(--surface-lowest)",
            border: "1px solid var(--bd)",
          }}
        >
          {itens.map((p, idx) => {
            const st = resultado.statusPorPax[idx];
            const tp = p.tipoPax || "ADT";
            const tituloExibido = inferirTituloSabre(p.genero, p.nomeCompleto, tp, p.tituloManual);
            return (
              <div
                key={p.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                  flexWrap: "wrap",
                  padding: "4px 6px",
                  borderRadius: "7px",
                  background: "var(--input-bg)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "6px", minWidth: 0 }}>
                  <div style={{ display: "inline-flex", gap: "2px" }}>
                    <button
                      type="button"
                      onClick={() => moverPax(idx, -1)}
                      disabled={idx === 0}
                      style={{ width: "20px", height: "20px", borderRadius: "4px", border: "1px solid var(--bd)", background: "transparent", color: idx === 0 ? "var(--mut-light)" : "var(--txt)", cursor: "pointer", fontSize: "10px" }}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => moverPax(idx, 1)}
                      disabled={idx === itens.length - 1}
                      style={{ width: "20px", height: "20px", borderRadius: "4px", border: "1px solid var(--bd)", background: "transparent", color: idx === itens.length - 1 ? "var(--mut-light)" : "var(--txt)", cursor: "pointer", fontSize: "10px" }}
                    >
                      ↓
                    </button>
                  </div>
                  <span style={{ fontFamily: "var(--font-mono, monospace)", fontSize: "11px", fontWeight: 700, color: "var(--primary)" }}>
                    {st?.paxLabel || `${idx + 1}.1`}
                  </span>
                  <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--txt-heading)" }}>
                    {p.nomeCompleto}
                  </span>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "5px", flexWrap: "wrap" }}>
                  {(["ADT", "CHD", "INF"] as TipoPaxGds[]).map((op) => (
                    <button
                      key={op}
                      type="button"
                      onClick={() => mudarTipoPax(idx, op)}
                      style={{
                        height: "20px",
                        padding: "0 5px",
                        borderRadius: "4px",
                        fontSize: "9.5px",
                        fontWeight: 700,
                        cursor: "pointer",
                        border: tp === op ? "1px solid var(--primary-tint-bd)" : "1px solid var(--bd)",
                        background: tp === op ? "var(--primary-tint-bg)" : "transparent",
                        color: tp === op ? "var(--primary)" : "var(--mut)",
                      }}
                    >
                      {op}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => alternarTitulo(idx)}
                    style={{
                      height: "20px",
                      padding: "0 6px",
                      borderRadius: "4px",
                      border: "1px solid var(--bd)",
                      background: "var(--surface-lowest)",
                      color: "var(--txt-heading)",
                      fontSize: "10px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {tituloExibido}
                  </button>

                  {st?.alertas.length === 0 ? (
                    <span style={{ fontSize: "10px", fontWeight: 700, color: "var(--status-pago-txt)", padding: "1px 6px", borderRadius: "4px", background: "var(--status-pago-bg)" }}>
                      ✓ Pronto
                    </span>
                  ) : (
                    st?.alertas.map((a) => {
                      const isExpirado = a === "Doc Expirado";
                      return (
                        <span
                          key={a}
                          style={{
                            fontSize: "10px",
                            fontWeight: 700,
                            color: isExpirado ? "#f87171" : "var(--tertiary)",
                            padding: "1px 6px",
                            borderRadius: "4px",
                            background: isExpirado ? "rgba(239, 68, 68, 0.16)" : "rgba(245, 158, 11, 0.14)",
                          }}
                        >
                          {a}
                        </span>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Contacto Único */}
        <div
          style={{
            padding: "10px 12px",
            borderRadius: "10px",
            background: "var(--surface-lowest)",
            border: "1px solid var(--bd)",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          <label style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "12px", fontWeight: 700, color: "var(--txt-heading)", cursor: "pointer" }}>
            <input type="checkbox" checked={contactoUnico} onChange={(e) => setContactoUnico(e.target.checked)} />
            <span>Contacto Único para todo o PNR (Empresa / Gestor de Viagens)</span>
          </label>

          {contactoUnico && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <input className="text-input" value={telefoneUnico} onChange={(e) => setTelefoneUnico(e.target.value)} placeholder="Telefone único (ex: +244 900 000 000)" />
              <input className="text-input" value={emailUnico} onChange={(e) => setEmailUnico(e.target.value)} placeholder="E-mail único (ex: demo@exemplo.ao)" />
            </div>
          )}
        </div>

        {/* Passo 1: Todos os Nomes */}
        <div style={{ padding: "10px 12px", borderRadius: "10px", background: "var(--input-bg)", border: "1px solid var(--bd)", display: "flex", flexDirection: "column", gap: "6px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
            <span style={{ fontSize: "11.5px", fontWeight: 700, color: "var(--txt-heading)" }}>
              1. Todos os Nomes ({itens.length} pax)
            </span>
            <button
              type="button"
              onClick={() => copiar(resultado.linhaNomes, "nomes")}
              style={{
                height: "26px",
                padding: "0 10px",
                borderRadius: "6px",
                border: "1px solid var(--primary-tint-bd)",
                background: copiadoId === "nomes" ? "var(--status-pago-bg)" : "var(--primary-tint-bg)",
                color: copiadoId === "nomes" ? "var(--status-pago-txt)" : "var(--primary)",
                fontSize: "11px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {copiadoId === "nomes" ? "✓ Copiado" : "Copiar Nomes"}
            </button>
          </div>
          <pre style={{ margin: 0, fontFamily: "var(--font-mono, monospace)", fontSize: "11px", lineHeight: 1.5, color: "var(--txt-heading)", whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
            {resultado.linhaNomes || "—"}
          </pre>
        </div>

        {/* Passo 2: APIS + FOID + CHLD/INFT */}
        {resultado.blocosApisFoid.map((bloco, i) => (
          <div key={bloco.titulo} style={{ padding: "10px 12px", borderRadius: "10px", background: "var(--input-bg)", border: "1px solid var(--bd)", display: "flex", flexDirection: "column", gap: "6px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "11.5px", fontWeight: 700, color: "var(--txt-heading)" }}>
                2.{i + 1} APIS, FOID &amp; SSR · {bloco.titulo} (colar após itinerário + nomes)
              </span>
              <button
                type="button"
                onClick={() => copiar(bloco.texto, `bloco-${i}`)}
                style={{
                  height: "26px",
                  padding: "0 10px",
                  borderRadius: "6px",
                  border: "1px solid var(--primary-tint-bd)",
                  background: copiadoId === `bloco-${i}` ? "var(--status-pago-bg)" : "var(--primary-tint-bg)",
                  color: copiadoId === `bloco-${i}` ? "var(--status-pago-txt)" : "var(--primary)",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {copiadoId === `bloco-${i}` ? "✓ Copiado" : `Copiar ${bloco.titulo}`}
              </button>
            </div>
            <pre style={{ margin: 0, fontFamily: "var(--font-mono, monospace)", fontSize: "11px", lineHeight: 1.5, color: "var(--txt-heading)", whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
              {bloco.texto}
            </pre>
          </div>
        ))}

        {/* Passo 3: Contactos */}
        {resultado.textoContactos && (
          <div style={{ padding: "10px 12px", borderRadius: "10px", background: "var(--input-bg)", border: "1px solid var(--bd)", display: "flex", flexDirection: "column", gap: "6px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "11.5px", fontWeight: 700, color: "var(--txt-heading)" }}>
                3. Contactos ({contactoUnico ? "Único para todo o PNR" : "Por passageiro"})
              </span>
              <button
                type="button"
                onClick={() => copiar(resultado.textoContactos, "contactos")}
                style={{
                  height: "26px",
                  padding: "0 10px",
                  borderRadius: "6px",
                  border: "1px solid var(--primary-tint-bd)",
                  background: copiadoId === "contactos" ? "var(--status-pago-bg)" : "var(--primary-tint-bg)",
                  color: copiadoId === "contactos" ? "var(--status-pago-txt)" : "var(--primary)",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {copiadoId === "contactos" ? "✓ Copiado" : "Copiar Contactos"}
              </button>
            </div>
            <pre style={{ margin: 0, fontFamily: "var(--font-mono, monospace)", fontSize: "11px", lineHeight: 1.5, color: "var(--txt-heading)", whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
              {resultado.textoContactos}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}

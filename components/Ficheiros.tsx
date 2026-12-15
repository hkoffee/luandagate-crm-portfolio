"use client";
/* eslint-disable @next/next/no-img-element, @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import VisualizadorDocumento from "@/components/VisualizadorDocumento";
import { useToast } from "@/components/ToastProvider";

type F = { nome: string; url: string | null; externo?: boolean };
const EXT = ["pdf", "jpg", "jpeg", "png", "webp", "docx", "xlsx"];
const IMG = ["jpg", "jpeg", "png", "webp"];
const MAX = 20 * 1024 * 1024;
const extDe = (nome: string) => nome.split(".").pop()?.toLowerCase() ?? "";

const Icons = {
  FileText: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
    </svg>
  ),
  UploadCloud: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
      <path d="M12 12v9" />
      <path d="m16 16-4-4-4 4" />
    </svg>
  ),
  Sparkles: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
    </svg>
  ),
  Download: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" x2="12" y1="15" y2="3" />
    </svg>
  ),
  Eye: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  Trash: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    </svg>
  ),
  Close: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
};

export default function Ficheiros({
  recurso,
  id,
  prop,
  titulo,
  onAlterado,
  onSincronizarIa,
}: {
  recurso: string;
  id: string;
  prop: string;
  titulo: string;
  onAlterado?: (ficheiros: F[]) => void;
  onSincronizarIa?: (dados: any, nomeFicheiro: string) => void;
}) {
  const { confirmar } = useToast();
  const [files, setFiles] = useState<F[] | null>(null);
  const [supervisor, setSupervisor] = useState(false);
  const [erro, setErro] = useState("");
  const [aTrabalhar, setATrabalhar] = useState("");
  const [aExtrairIdx, setAExtrairIdx] = useState<number | null>(null);
  const [sobre, setSobre] = useState(false);
  const [ver, setVer] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const base = `/api/${recurso}/${id}/ficheiros`;
  const q = (i?: number, modo?: string) =>
    `?prop=${encodeURIComponent(prop)}` + (i === undefined ? "" : `&i=${i}`) + (modo ? `&modo=${modo}` : "");

  useEffect(() => {
    let vivo = true;
    fetch(`/api/${recurso}/${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (vivo) {
          const lista = Array.isArray(d[prop]) ? d[prop] : [];
          setFiles(lista);
          onAlterado?.(lista);
        }
      })
      .catch(() => {
        if (vivo) setFiles([]);
      });
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (vivo) setSupervisor(d.perfil === "supervisor");
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [recurso, id, prop]);

  useEffect(() => {
    if (ver === null) return;
    const fechar = (e: KeyboardEvent) => {
      if (e.key === "Escape") setVer(null);
    };
    window.addEventListener("keydown", fechar);
    return () => window.removeEventListener("keydown", fechar);
  }, [ver]);

  async function sincronizarComIa(i: number, nomeFicheiro: string) {
    if (!onSincronizarIa || aExtrairIdx !== null) return;
    setErro("");
    setAExtrairIdx(i);
    try {
      const respDoc = await fetch(base + q(i, "ver"));
      if (!respDoc.ok) {
        setErro("Não foi possível obter o ficheiro para leitura por IA.");
        return;
      }
      const blob = await respDoc.blob();
      const arquivo = new File([blob], nomeFicheiro || "documento.pdf", {
        type: blob.type || "application/pdf",
      });

      const fd = new FormData();
      fd.append("file", arquivo);

      const respIa = await fetch("/api/passaportes/extrair-ia", {
        method: "POST",
        body: fd,
      });
      const d = await respIa.json();
      if (!respIa.ok) {
        setErro(d?.erro || "Falha ao extrair dados do documento com IA.");
        return;
      }

      const lista =
        d?.documentos ||
        d?.itens ||
        d?.passageiros ||
        d?.resultados ||
        (Array.isArray(d) ? d : [d]);
      const primeiro = Array.isArray(lista) ? lista[0] : lista;

      if (!primeiro || typeof primeiro !== "object") {
        setErro("A IA não identificou dados legíveis neste documento.");
        return;
      }

      onSincronizarIa(primeiro, nomeFicheiro);
    } catch {
      setErro("Erro de ligação ao sincronizar o documento com a IA.");
    } finally {
      setAExtrairIdx(null);
    }
  }

  async function enviarVarios(lista: File[]) {
    setErro("");
    const falhas: string[] = [];
    for (let n = 0; n < lista.length; n++) {
      const file = lista[n];
      setATrabalhar(`A enviar ${n + 1}/${lista.length}...`);
      if (!EXT.includes(extDe(file.name))) {
        falhas.push(`${file.name}: tipo não permitido`);
        continue;
      }
      if (file.size > MAX) {
        falhas.push(`${file.name}: mais de 20 MB`);
        continue;
      }
      try {
        const f = new FormData();
        f.append("prop", prop);
        f.append("file", file);
        const r = await fetch(base, { method: "POST", body: f });
        const d = await r.json();
        if (!r.ok) {
          falhas.push(`${file.name}: ${[d.erro, d.detalhe].filter(Boolean).join(" — ")}`);
          continue;
        }
        const atualizados = d.ficheiros ?? [];
        setFiles(atualizados);
        onAlterado?.(atualizados);
      } catch {
        falhas.push(`${file.name}: sem ligação ao servidor`);
      }
    }
    setATrabalhar("");
    if (input.current) input.current.value = "";
    if (falhas.length) setErro(falhas.join("\n"));
  }

  async function remover(i: number, nome: string) {
    if (
      !(await confirmar({
        titulo: "Remover anexo",
        mensagem: `Pretende remover o ficheiro "${nome}" deste registo?`,
        textoConfirmar: "Remover",
        variante: "danger",
      }))
    )
      return;
    setErro("");
    setATrabalhar("A remover...");
    try {
      const r = await fetch(base + q(i), { method: "DELETE" });
      const d = await r.json();
      if (!r.ok) return setErro(d.erro ?? "Não foi possível remover");
      const atualizados = d.ficheiros ?? [];
      setFiles(atualizados);
      onAlterado?.(atualizados);
    } catch {
      setErro("Sem ligação ao servidor");
    } finally {
      setATrabalhar("");
    }
  }

  const atual = ver !== null && files ? files[ver] : null;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "10px",
        padding: sobre ? "8px" : "0px",
        borderRadius: "8px",
        background: "transparent",
        border: sobre ? "1.5px dashed var(--pri)" : "none",
        transition: "all 0.15s ease",
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setSobre(true);
      }}
      onDragLeave={() => setSobre(false)}
      onDrop={(e) => {
        e.preventDefault();
        setSobre(false);
        if (aTrabalhar) return;
        const lista = Array.from(e.dataTransfer.files);
        if (lista.length) enviarVarios(lista);
      }}
    >
      <div className="crm-between">
        <span style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--mut)" }}>
          {titulo}
        </span>
        <button
          type="button"
          className="sec"
          onClick={() => input.current?.click()}
          disabled={!!aTrabalhar || files === null}
          style={{ height: "28px", padding: "0 10px", fontSize: "11px" }}
        >
          <Icons.UploadCloud />
          <span>{aTrabalhar || "Adicionar"}</span>
        </button>
      </div>

      {files === null && (
        <span style={{ fontSize: "12px", color: "var(--mut)" }}>A carregar documentos...</span>
      )}

      {files?.length === 0 && (
        <span style={{ fontSize: "12px", color: "var(--mut)", fontStyle: "italic" }}>
          Nenhum ficheiro anexado. Arraste para aqui ou utilize o botão.
        </span>
      )}

      {files && files.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          {files.map((f, i) => {
            const podeVer = IMG.concat("pdf").includes(extDe(f.nome));
            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "8px 12px",
                  background: "var(--card)",
                  border: "1px solid var(--bd)",
                  borderRadius: "8px",
                  gap: "8px",
                  flexWrap: "wrap",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px", overflow: "hidden", minWidth: 0, flex: "1 1 200px" }}>
                  <span style={{ color: "var(--primary)", display: "flex", flexShrink: 0 }}>
                    <Icons.FileText />
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      /\.(docx?|xlsx?|csv|zip)$/i.test(f.nome || "")
                        ? window.open(base + q(i, "baixar"), "_self")
                        : setVer(i)
                    }
                    style={{
                      fontSize: "13px",
                      fontWeight: 600,
                      color: "var(--txt-heading)",
                      textDecoration: "none",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      background: "transparent",
                      border: "none",
                      padding: 0,
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    {f.nome || "Documento"}
                    {f.externo ? " (externo)" : ""}
                  </button>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "4px", flexShrink: 0 }}>
                  {onSincronizarIa && podeVer && (
                    <button
                      type="button"
                      className="sec"
                      onClick={() => sincronizarComIa(i, f.nome)}
                      disabled={aExtrairIdx !== null}
                      title="Re-extrair dados deste documento com IA para atualizar a ficha"
                      style={{
                        height: "26px",
                        padding: "0 8px",
                        fontSize: "11px",
                        fontWeight: 700,
                        color: "var(--primary)",
                        borderColor: "var(--primary-tint-bd)",
                        background: "var(--primary-tint-bg)",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <Icons.Sparkles />
                      <span>{aExtrairIdx === i ? "A ler IA..." : "Sincronizar IA"}</span>
                    </button>
                  )}
                  {podeVer && (
                    <button type="button" className="sec" onClick={() => setVer(i)} style={{ height: "26px", padding: "0 8px", fontSize: "11px" }}>
                      <Icons.Eye /> Ver
                    </button>
                  )}
                  {!f.externo && (
                    <a href={base + q(i, "baixar")}>
                      <button className="sec" type="button" style={{ height: "26px", padding: "0 8px", fontSize: "11px" }} aria-label="Descarregar">
                        <Icons.Download />
                      </button>
                    </a>
                  )}
                  {supervisor && (
                    <button
                      type="button"
                      className="sec"
                      onClick={() => remover(i, f.nome)}
                      disabled={!!aTrabalhar}
                      style={{ height: "26px", padding: "0 8px", fontSize: "11px", color: "var(--status-pendente-txt)" }}
                    >
                      <Icons.Trash />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <input
        ref={input}
        type="file"
        multiple
        accept=".pdf,.jpg,.jpeg,.png,.webp,.docx,.xlsx"
        style={{ display: "none" }}
        onChange={(e) => {
          const lista = Array.from(e.target.files ?? []);
          if (lista.length) enviarVarios(lista);
        }}
      />

      {erro && (
        <div className="alert-banner" style={{ margin: 0, fontSize: "12px", whiteSpace: "pre-line" }}>
          {erro}
        </div>
      )}

      <VisualizadorDocumento
        documento={
          atual && ver !== null
            ? {
                url: base + q(ver, "ver"),
                urlDownload: base + q(ver, "baixar"),
                nome: atual.nome || "Documento",
              }
            : null
        }
        onFechar={() => setVer(null)}
      />
    </div>
  );
}

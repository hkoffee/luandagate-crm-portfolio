"use client";
import { useEffect, useRef, useState } from "react";

export interface DocumentoVisualizacao {
  url: string;
  nome: string;
  urlDownload?: string;
}

export default function VisualizadorDocumento({
  documento,
  onFechar,
}: {
  documento: DocumentoVisualizacao | null;
  onFechar: () => void;
}) {
  const [blobUrl, setBlobUrl] = useState<string>("");
  const [blobData, setBlobData] = useState<Blob | null>(null);
  const [mimeType, setMimeType] = useState<string>("");
  const [aCarregar, setACarregar] = useState<boolean>(false);
  const [erro, setErro] = useState<string>("");
  const [numPaginas, setNumPaginas] = useState<number>(0);
  const [escala, setEscala] = useState<number>(1.25);
  const paginasContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!documento) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [documento, onFechar]);

  useEffect(() => {
    if (!documento) {
      setBlobUrl("");
      setBlobData(null);
      setMimeType("");
      setErro("");
      setNumPaginas(0);
      return;
    }

    let cancelado = false;
    let urlGerada = "";
    setACarregar(true);
    setErro("");
    setNumPaginas(0);

    const construirUrlModo = (baseUrl: string, modoValor: string) => {
      try {
        const u = new URL(baseUrl, window.location.origin);
        u.searchParams.set("modo", modoValor);
        return u.pathname + u.search;
      } catch {
        const semModo = baseUrl
          .replace(/([?&])modo=[^&]*(&|$)/g, (_, sep, end) => (sep === "?" && end === "&" ? "?" : end === "&" ? sep : ""))
          .replace(/[?&]$/, "");
        return semModo.includes("?") ? `${semModo}&modo=${modoValor}` : `${semModo}?modo=${modoValor}`;
      }
    };

    const urlInline = construirUrlModo(documento.url, "inline");

    fetch(urlInline, { credentials: "same-origin" })
      .then(async (res) => {
        if (!res.ok) throw new Error(`Erro ao carregar documento (${res.status})`);
        const rawBlob = await res.blob();
        const headerMime = (res.headers.get("content-type") || "").split(";")[0].trim();
        const ehPdf =
          headerMime === "application/pdf" ||
          rawBlob.type === "application/pdf" ||
          /\.pdf(\?|$)/i.test(documento.nome);
        const tipoFinal = ehPdf ? "application/pdf" : headerMime || rawBlob.type || "";
        const blob =
          tipoFinal && rawBlob.type !== tipoFinal
            ? new Blob([rawBlob], { type: tipoFinal })
            : rawBlob;
        if (cancelado) return;
        urlGerada = URL.createObjectURL(blob);
        setBlobData(blob);
        setMimeType(tipoFinal);
        setBlobUrl(urlGerada);
      })
      .catch((err) => {
        if (!cancelado) setErro(err?.message || "Não foi possível abrir o documento.");
      })
      .finally(() => {
        if (!cancelado) setACarregar(false);
      });

    return () => {
      cancelado = true;
      if (urlGerada) URL.revokeObjectURL(urlGerada);
    };
  }, [documento]);

  const isImagem = documento
    ? mimeType.startsWith("image/") ||
      /\.(jpe?g|png|webp|gif)(\?|$)/i.test(documento.nome) ||
      /\.(jpe?g|png|webp|gif)(\?|$)/i.test(documento.url)
    : false;

  const isPdf =
    !!documento &&
    !isImagem &&
    (mimeType === "application/pdf" || /\.pdf(\?|$)/i.test(documento.nome));

  useEffect(() => {
    let cancelado = false;
    async function renderizarPdf() {
      if (!isPdf || !blobData || !paginasContainerRef.current) return;
      const container = paginasContainerRef.current;
      container.innerHTML = "";

      try {
        const pdfjsLib = await import("pdfjs-dist");
        if (pdfjsLib.GlobalWorkerOptions && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
        }
        const buffer = await blobData.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
        if (cancelado) return;
        setNumPaginas(pdf.numPages);

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          if (cancelado) return;
          const page = await pdf.getPage(pageNum);
          const viewport = page.getViewport({ scale: escala });
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");
          if (!ctx) continue;
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.style.maxWidth = "100%";
          canvas.style.height = "auto";
          canvas.style.background = "#ffffff";
          canvas.style.borderRadius = "6px";
          canvas.style.boxShadow = "0 10px 30px rgba(0, 0, 0, 0.45)";
          container.appendChild(canvas);
          await page.render({ canvasContext: ctx, viewport, canvas }).promise;
        }
      } catch (err: any) {
        if (!cancelado) {
          setErro(err?.message || "Não foi possível renderizar o PDF.");
        }
      }
    }

    renderizarPdf();
    return () => {
      cancelado = true;
    };
  }, [isPdf, blobData, escala]);

  if (!documento) return null;

  const urlBaixar =
    documento.urlDownload ||
    (documento.url.includes("?") ? `${documento.url}&modo=baixar` : `${documento.url}?modo=baixar`);

  return (
    <div
      onClick={onFechar}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(2, 6, 23, 0.84)",
        backdropFilter: "blur(5px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "14px",
        zIndex: 9999,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--card)",
          border: "1px solid var(--bd)",
          borderRadius: "16px",
          width: "min(980px, 96vw)",
          height: "min(88vh, 840px)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          boxShadow: "0 25px 70px rgba(0, 0, 0, 0.7)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            padding: "12px 16px",
            borderBottom: "1px solid var(--bd)",
            background: "var(--bg-subtle)",
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontSize: "10px",
                fontWeight: 800,
                color: "#38bdf8",
                textTransform: "uppercase",
                letterSpacing: "0.6px",
              }}
            >
              Visualizador Interno de Documentos
              {isPdf && numPaginas > 0 ? ` · ${numPaginas} pág.` : ""}
            </div>
            <div
              style={{
                fontSize: "13.5px",
                fontWeight: 700,
                color: "var(--txt-heading)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
              title={documento.nome}
            >
              {documento.nome}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
            {isPdf && (
              <>
                <button
                  type="button"
                  onClick={() => setEscala((z) => Math.max(0.75, Number((z - 0.2).toFixed(2))))}
                  style={{
                    height: "32px",
                    padding: "0 10px",
                    borderRadius: "8px",
                    border: "1px solid var(--bd)",
                    background: "var(--card)",
                    color: "var(--txt-heading)",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                  title="Reduzir zoom"
                >
                  −
                </button>
                <span style={{ fontSize: "11.5px", fontWeight: 700, color: "var(--mut)" }}>
                  {Math.round(escala * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setEscala((z) => Math.min(2.2, Number((z + 0.2).toFixed(2))))}
                  style={{
                    height: "32px",
                    padding: "0 10px",
                    borderRadius: "8px",
                    border: "1px solid var(--bd)",
                    background: "var(--card)",
                    color: "var(--txt-heading)",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                  title="Ampliar zoom"
                >
                  +
                </button>
              </>
            )}
            <a
              href={urlBaixar}
              download={documento.nome}
              className="sec"
              style={{
                height: "32px",
                padding: "0 12px",
                fontSize: "11.5px",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                textDecoration: "none",
              }}
            >
              Descarregar
            </a>
            <button
              type="button"
              onClick={onFechar}
              style={{
                height: "32px",
                padding: "0 12px",
                borderRadius: "8px",
                border: "1px solid var(--bd)",
                background: "var(--card)",
                color: "var(--txt-heading)",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Fechar ✕
            </button>
          </div>
        </div>

        <div
          style={{
            flex: 1,
            background: "#0b1120",
            display: "flex",
            alignItems: isPdf ? "flex-start" : "center",
            justifyContent: "center",
            overflow: "auto",
            position: "relative",
            padding: isPdf ? "16px" : "0",
          }}
        >
          {aCarregar ? (
            <div style={{ color: "#8D90A0", fontSize: "13px", fontWeight: 600, margin: "auto" }}>
              A carregar documento...
            </div>
          ) : erro ? (
            <div style={{ textAlign: "center", padding: "24px", color: "#f87171", fontSize: "13px", margin: "auto" }}>
              <div style={{ marginBottom: "12px" }}>{erro}</div>
              <a
                href={urlBaixar}
                className="pri"
                style={{ padding: "8px 16px", textDecoration: "none", borderRadius: "8px" }}
              >
                Descarregar Ficheiro
              </a>
            </div>
          ) : isImagem && blobUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={blobUrl}
              alt={documento.nome}
              style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
            />
          ) : isPdf ? (
            <div
              ref={paginasContainerRef}
              style={{
                width: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "14px",
              }}
            />
          ) : blobUrl ? (
            <a
              href={blobUrl}
              target="_blank"
              rel="noreferrer"
              className="pri"
              style={{ padding: "8px 16px", textDecoration: "none", borderRadius: "8px", margin: "auto" }}
            >
              Abrir documento
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}

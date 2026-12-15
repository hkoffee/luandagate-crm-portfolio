import { PDFDocument } from "pdf-lib";

export type ItemDocumentoLido = {
  uid: string;
  file: File;
  status: "na_fila" | "a_ler" | "concluido" | "erro";
  motivoErro?: string;
  tipoDocumento: "Passaporte" | "BI";
  nome: string;
  numeroDocumento: string;
  validadeDocumento: string;
  nacionalidade?: string;
  dataNascimento?: string;
  telefone: string;
  email: string;
  clienteExistenteId?: string;
  clienteExistenteNome?: string;
  acaoDuplicado: "atualizar" | "ignorar";
  origemMultiPdf?: string;
  pedidosAssociados?: string[];
};

export function normalizarTokens(s?: string): string[] {
  if (!s) return [];
  const stop = new Set(["de", "da", "do", "dos", "das", "e"]);
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !stop.has(w));
}

export function similaridadeNome(a: string, b: string): number {
  const ta = normalizarTokens(a);
  const tb = normalizarTokens(b);
  if (!ta.length || !tb.length) return 0;
  if (ta.join(" ") === tb.join(" ")) return 1;
  const setB = new Set(tb);
  const inter = ta.filter((x) => setB.has(x));
  if (ta[0] === tb[0] && ta[ta.length - 1] === tb[tb.length - 1] && ta.length >= 2) return 0.95;
  if (inter.length >= 2) return 0.7 + 0.25 * (inter.length / Math.max(ta.length, tb.length));
  return 0;
}

export function estadoValidadeDocumento(
  iso: string,
  agoraMs: number = Date.now()
): "expirado" | "risco" | "valido" | "sem" {
  if (!iso || iso.length < 10) return "sem";
  const dt = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  if (isNaN(dt.getTime())) return "sem";
  const dias = Math.ceil((dt.getTime() - agoraMs) / (1000 * 60 * 60 * 24));
  if (dias < 0) return "expirado";
  if (dias < 180) return "risco";
  return "valido";
}

export async function extrairPaginasPdf(
  file: File,
  paginas?: number[],
  nomeTitular?: string
): Promise<File> {
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf || !Array.isArray(paginas) || paginas.length === 0) {
    return file;
  }
  try {
    const bytes = await file.arrayBuffer();
    const srcDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const totalPaginas = srcDoc.getPageCount();
    const indicesValidos = Array.from(
      new Set(paginas.filter((p) => Number.isInteger(p) && p >= 1 && p <= totalPaginas))
    ).map((p) => p - 1);

    if (indicesValidos.length === 0 || indicesValidos.length === totalPaginas) {
      return file;
    }

    const novoDoc = await PDFDocument.create();
    const paginasCopiadas = await novoDoc.copyPages(srcDoc, indicesValidos);
    for (const pg of paginasCopiadas) {
      novoDoc.addPage(pg);
    }
    const novoBytes = await novoDoc.save();
    const baseNome = (nomeTitular || file.name.replace(/\.pdf$/i, ""))
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 48);
    const pagSuffix = indicesValidos.map((i) => i + 1).join("-");
    const nomeFinal = `${baseNome || "Documento"}_pag${pagSuffix}.pdf`;

    return new File([new Uint8Array(novoBytes)], nomeFinal, { type: "application/pdf" });
  } catch {
    return file;
  }
}

export async function otimizarFicheiroParaEnvio(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size <= 1.2 * 1024 * 1024) {
    return file;
  }
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1600;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(file);
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) return resolve(file);
          const nomeJpg = file.name.replace(/\.[^.]+$/, "") + ".jpg";
          resolve(new File([blob], nomeJpg, { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.84
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

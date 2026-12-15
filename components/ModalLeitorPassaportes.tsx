"use client";
import SelectCustom from "@/components/SelectCustom";
import { useEscapeModal } from "@/lib/useEscapeModal";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import {
  type ItemDocumentoLido,
  similaridadeNome,
  extrairPaginasPdf,
  otimizarFicheiroParaEnvio,
} from "@/lib/pdf-documentos";
import CartaoDocumentoLido from "@/components/clientes/CartaoDocumentoLido";
import { resolverGrupoCorporativo } from "@/lib/gruposCorporativos";
import { useToast } from "@/components/ToastProvider";
import {
  construirEtiquetaDocumento,
  nomeFicheiroComEtiqueta,
  mesclarNumerosDocumentos,
  escolherMelhorValidade,
} from "@/lib/documentosCliente";

const Icons = {
  Documento: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="2" />
      <path d="M15 8h2" />
      <path d="M15 12h2" />
      <path d="M7 16h10" />
    </svg>
  ),
  Upload: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
      <path d="M12 12v9" />
      <path d="m16 16-4-4-4 4" />
    </svg>
  ),
  File: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  ),
  Loader: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "spin 0.8s linear infinite" }}>
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  ),
  Check: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Alert: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  Refresh: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 21h5v-5" />
    </svg>
  ),
  Skip: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
    </svg>
  ),
};



export default function ModalLeitorPassaportes({
  aberto,
  onFechar,
  clientesExistentes = [],
  empresasSugeridas = [],
  empresaPreSelecionada = "",
  onConcluido,
}: {
  aberto: boolean;
  onFechar: () => void;
  clientesExistentes: any[];
  empresasSugeridas: string[];
  empresaPreSelecionada?: string;
  onConcluido: () => void;
}) {
  const { mostrarToast, confirmar } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const loteCancelIdRef = useRef(0);

  const [itens, setItens] = useState<ItemDocumentoLido[]>([]);
  const [arrastando, setArrastando] = useState(false);
  const [tipoCliente, setTipoCliente] = useState<"Particular" | "Empresa">(
    empresaPreSelecionada ? "Empresa" : "Particular"
  );
  const [empresaNome, setEmpresaNome] = useState(empresaPreSelecionada || "");
  const [telefoneGrupo, setTelefoneGrupo] = useState(() => {
    if (!empresaPreSelecionada) return "";
    return resolverGrupoCorporativo(empresaPreSelecionada)?.jid || "";
  });
  const [emailGrupo, setEmailGrupo] = useState("");
  const [aGuardar, setAGuardar] = useState(false);
  useEscapeModal(tentarFecharModal, aGuardar);
  const [progresso, setProgresso] = useState({ atual: 0, total: 0 });
  const [substituirAnexoExistente, setSubstituirAnexoExistente] = useState(true);
  const [pedidosExistentes, setPedidosExistentes] = useState<any[]>([]);

  function obterContactosPadraoEmpresa(nomeEmp: string): { telefone: string; email: string } {
    const alvo = nomeEmp.trim().toLowerCase();
    if (!alvo) return { telefone: "", email: "" };

    const freqTel = new Map<string, number>();
    const freqEmail = new Map<string, number>();

    for (const c of clientesExistentes) {
      const emp = String(c.Empresa || "").trim().toLowerCase();
      const nomeCli = String(c["Nome do Cliente"] || c.Nome || "").trim().toLowerCase();
      const tipo = String(c["Tipo de Cliente"] || c.Tipo || "").trim().toLowerCase();
      const pertence = emp === alvo || (tipo.includes("empresa") && nomeCli === alvo);
      if (!pertence) continue;

      const tel = String(c.Telefone || "").trim();
      const mail = String(c.Email || "").trim();
      if (tel) freqTel.set(tel, (freqTel.get(tel) || 0) + 1);
      if (mail) freqEmail.set(mail, (freqEmail.get(mail) || 0) + 1);
    }

    const maisFrequente = (mapa: Map<string, number>) => {
      let melhor = "";
      let max = 0;
      for (const [val, count] of mapa.entries()) {
        if (count > max) {
          max = count;
          melhor = val;
        }
      }
      return melhor;
    };

    const telEncontrado = maisFrequente(freqTel) || resolverGrupoCorporativo(nomeEmp)?.jid || "";
    const emailEncontrado = maisFrequente(freqEmail);
    return { telefone: telEncontrado, email: emailEncontrado };
  }

  function selecionarEmpresa(v: string) {
    setEmpresaNome(v);
    const { telefone, email } = obterContactosPadraoEmpresa(v);
    const empresaConhecida = empresasSugeridas.some(
      (emp) => emp.trim().toLowerCase() === v.trim().toLowerCase()
    );
    if (empresaConhecida || telefone || email) {
      setTelefoneGrupo(telefone);
      setEmailGrupo(email);
    }
  }

  useEffect(() => {
    if (!aberto) return;
    fetch("/api/pedidos?limit=600", { credentials: "same-origin" })
      .then((r) => r.json())
      .then((d) => {
        const lista = d?.items || (Array.isArray(d) ? d : []);
        setPedidosExistentes(lista);
      })
      .catch(() => {});
    if (empresaPreSelecionada) {
      setTipoCliente("Empresa");
      setEmpresaNome(empresaPreSelecionada);
      const { telefone, email } = obterContactosPadraoEmpresa(empresaPreSelecionada);
      setTelefoneGrupo(telefone);
      setEmailGrupo(email);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, empresaPreSelecionada]);

  function procurarPedidosExistentes(nome: string): string[] {
    if (nome.trim().length < 4 || pedidosExistentes.length === 0) return [];
    const encontrados: string[] = [];
    for (const ped of pedidosExistentes) {
      const paxPed = String(ped["Titulo do Pedido"] || ped.Requerente || ped.ClienteNome || "").trim();
      if (!paxPed) continue;
      if (similaridadeNome(nome, paxPed) >= 0.88) {
        const pnr = String(ped["PNR/Ref"] || ped["Referência"] || "").trim();
        encontrados.push(pnr ? `${pnr} (${paxPed})` : paxPed);
      }
    }
    return Array.from(new Set(encontrados)).slice(0, 4);
  }

  function procurarClienteExistente(nome: string, numDoc: string) {
    const docLimpo = numDoc.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (docLimpo.length >= 5) {
      const porDoc = clientesExistentes.find((c) => {
        const campo = String(c["Nº do Passaporte"] || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
        return campo === docLimpo || campo.includes(docLimpo);
      });
      if (porDoc) return { id: porDoc.id, nome: porDoc["Nome do Cliente"] || porDoc.Nome };
    }
    if (nome.trim().length >= 4) {
      let melhor: any = null;
      let bestScore = 0;
      for (const c of clientesExistentes) {
        const sc = similaridadeNome(nome, c["Nome do Cliente"] || c.Nome || "");
        if (sc >= 0.88 && sc > bestScore) {
          bestScore = sc;
          melhor = c;
        }
      }
      if (melhor) return { id: melhor.id, nome: melhor["Nome do Cliente"] || melhor.Nome };
    }
    return null;
  }

  async function tentarFecharModal() {
    if (aGuardar) return;
    const emCurso = itens.some((i) => i.status === "a_ler" || i.status === "na_fila");
    if (emCurso) {
      const ok = await confirmar({
        titulo: "Leitura IA em curso",
        mensagem: "Existem documentos a ser processados pela IA neste momento. Pretende interromper a leitura e fechar?",
        textoConfirmar: "Interromper e Fechar",
        variante: "warning",
      });
      if (!ok) return;
    }
    pararLeituraAtual();
    onFechar();
  }

  function pararLeituraAtual() {
    loteCancelIdRef.current += 1;
    setItens((prev) =>
      prev.map((x) =>
        x.status === "na_fila" || x.status === "a_ler"
          ? { ...x, status: "erro", motivoErro: "Leitura interrompida pelo utilizador" }
          : x
      )
    );
  }

  async function lerUmItem(item: ItemDocumentoLido, runId: number) {
    if (runId !== loteCancelIdRef.current) return;

    setItens((prev) => prev.map((x) => (x.uid === item.uid ? { ...x, status: "a_ler" } : x)));

    try {
      const fileOtimizado = await otimizarFicheiroParaEnvio(item.file);
      if (runId !== loteCancelIdRef.current) return;

      if (fileOtimizado.size > 4.4 * 1024 * 1024) {
        setItens((prev) =>
          prev.map((x) =>
            x.uid === item.uid
              ? { ...x, status: "erro", motivoErro: "Ficheiro > 4,4 MB (limite servidor)" }
              : x
          )
        );
        return;
      }

      const fd = new FormData();
      fd.append("file", fileOtimizado);

      const ctrl = new AbortController();
      const timeoutId = setTimeout(() => ctrl.abort(), 55000);

      let res: Response;
      try {
        res = await fetch("/api/passaportes/extrair-ia", {
          method: "POST",
          credentials: "same-origin",
          body: fd,
          signal: ctrl.signal,
        });
      } finally {
        clearTimeout(timeoutId);
      }

      if (runId !== loteCancelIdRef.current) return;

      if (res.status === 413) {
        setItens((prev) =>
          prev.map((x) =>
            x.uid === item.uid ? { ...x, status: "erro", motivoErro: "Ficheiro muito pesado (> 4,5 MB)" } : x
          )
        );
        return;
      }

      const d = await res.json().catch(() => ({}));
      const docsExtraidos: any[] =
        Array.isArray(d?.documentos) && d.documentos.length > 0
          ? d.documentos
          : d?.dados
          ? [d.dados]
          : [];

      if (!res.ok || !d?.ok || docsExtraidos.length === 0) {
        setItens((prev) =>
          prev.map((x) =>
            x.uid === item.uid
              ? { ...x, status: "erro", motivoErro: String(d?.motivo || "Não lido. Preencha manualmente").slice(0, 120) }
              : x
          )
        );
        return;
      }

      if (docsExtraidos.length === 1) {
        const p = docsExtraidos[0];
        const numExtraido = p.numeroDocumento || p.numeroPassaporte || "";
        const valExtraida = p.validadeDocumento || p.validadePassaporte || "";
        const match = procurarClienteExistente(p.nome || "", numExtraido);
        const pedsMatch = procurarPedidosExistentes(p.nome || "");
        const fileIndividual = await extrairPaginasPdf(fileOtimizado, p.paginas, p.nome);

        setItens((prev) =>
          prev.map((x) =>
            x.uid === item.uid
              ? {
                  ...x,
                  file: fileIndividual,
                  status: "concluido",
                  tipoDocumento: p.tipoDocumento === "BI" ? "BI" : "Passaporte",
                  nome: p.nome || "",
                  numeroDocumento: numExtraido,
                  validadeDocumento: valExtraida,
                  nacionalidade: p.nacionalidade || "",
                  dataNascimento: p.dataNascimento || "",
                  clienteExistenteId: match?.id,
                  clienteExistenteNome: match?.nome,
                  acaoDuplicado: "atualizar",
                  pedidosAssociados: pedsMatch,
                }
              : x
          )
        );
        return;
      }

      const itensExpandidos: ItemDocumentoLido[] = await Promise.all(
        docsExtraidos.map(async (p, idx) => {
          const numExtraido = p.numeroDocumento || p.numeroPassaporte || "";
          const valExtraida = p.validadeDocumento || p.validadePassaporte || "";
          const match = procurarClienteExistente(p.nome || "", numExtraido);
          const pedsMatch = procurarPedidosExistentes(p.nome || "");
          const fileIndividual = await extrairPaginasPdf(fileOtimizado, p.paginas, p.nome);
          const pagLabel = Array.isArray(p.paginas) && p.paginas.length > 0 ? p.paginas.join(",") : String(idx + 1);

          return {
            uid: `${item.uid}-p${idx}-${Math.random().toString(36).slice(2, 5)}`,
            file: fileIndividual,
            status: "concluido",
            tipoDocumento: p.tipoDocumento === "BI" ? "BI" : "Passaporte",
            nome: p.nome || "",
            numeroDocumento: numExtraido,
            validadeDocumento: valExtraida,
            nacionalidade: p.nacionalidade || "",
            dataNascimento: p.dataNascimento || "",
            telefone: item.telefone,
            email: item.email,
            clienteExistenteId: match?.id,
            clienteExistenteNome: match?.nome,
            acaoDuplicado: "atualizar",
            origemMultiPdf: `${item.file.name} (Pág. ${pagLabel})`,
            pedidosAssociados: pedsMatch,
          };
        })
      );

      setItens((prev) =>
        prev.flatMap((x) => (x.uid === item.uid ? itensExpandidos : [x]))
      );
      mostrarToast(
        `PDF "${item.file.name}" separado automaticamente em ${itensExpandidos.length} documentos!`,
        "info"
      );
    } catch (e: any) {
      if (runId !== loteCancelIdRef.current) return;
      const msg = e?.name === "AbortError" ? "Tempo esgotado (55s)" : "Falha de ligação";
      setItens((prev) =>
        prev.map((x) => (x.uid === item.uid ? { ...x, status: "erro", motivoErro: msg } : x))
      );
    }
  }

  async function processarFicheiros(files: FileList | File[]) {
    const lista = Array.from(files).filter((f) => f.size > 0);
    if (!lista.length) return;

    const runId = ++loteCancelIdRef.current;

    const novos: ItemDocumentoLido[] = lista.map((file, idx) => ({
      uid: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      status: "na_fila",
      tipoDocumento: file.name.toLowerCase().includes("bi") ? "BI" : "Passaporte",
      nome: "",
      numeroDocumento: "",
      validadeDocumento: "",
      telefone: "",
      email: "",
      acaoDuplicado: "atualizar",
    }));

    setItens((prev) => [...prev, ...novos]);

    let cursor = 0;
    const totalWorkers = Math.min(2, novos.length);
    const workers = Array.from({ length: totalWorkers }, async () => {
      while (cursor < novos.length && runId === loteCancelIdRef.current) {
        const atual = novos[cursor++];
        await lerUmItem(atual, runId);
      }
    });

    await Promise.all(workers);
  }

  function atualizarItem(uid: string, patch: Partial<ItemDocumentoLido>) {
    setItens((prev) =>
      prev.map((x) => {
        if (x.uid !== uid) return x;
        const atualizado = { ...x, ...patch };
        if ("nome" in patch || "numeroDocumento" in patch) {
          const match = procurarClienteExistente(atualizado.nome, atualizado.numeroDocumento);
          atualizado.clienteExistenteId = match?.id;
          atualizado.clienteExistenteNome = match?.nome;
          atualizado.pedidosAssociados = procurarPedidosExistentes(atualizado.nome);
        }
        return atualizado;
      })
    );
  }

  function definirAcaoTodosDuplicados(acao: "atualizar" | "ignorar") {
    setItens((prev) =>
      prev.map((x) => (x.clienteExistenteId ? { ...x, acaoDuplicado: acao } : x))
    );
  }

  function removerItem(uid: string) {
    setItens((prev) => prev.filter((x) => x.uid !== uid));
  }

  async function anexarDocumento(
    clienteId: string,
    it: ItemDocumentoLido,
    substituir = false
  ): Promise<{ ok: boolean; motivo?: string }> {
    if (it.file.size > 4.4 * 1024 * 1024) {
      return { ok: false, motivo: "ficheiro acima de 4,4 MB" };
    }
    const docTag = construirEtiquetaDocumento(it.tipoDocumento, it.nacionalidade);
    const nomeEtiquetado = nomeFicheiroComEtiqueta(it.file.name, it.tipoDocumento, it.nacionalidade);
    const ficheiroFinal = new File([it.file], nomeEtiquetado, { type: it.file.type });

    for (let tentativa = 0; tentativa < 2; tentativa++) {
      try {
        const fd = new FormData();
        fd.append("prop", "Documentos");
        fd.append("docTag", docTag);
        if (substituir) fd.append("substituir", "true");
        fd.append("file", ficheiroFinal);

        const r = await fetch(`/api/clientes/${clienteId}/ficheiros`, {
          method: "POST",
          credentials: "same-origin",
          body: fd,
        });
        if (r.ok) return { ok: true };
        const err = await r.json().catch(() => ({}));
        if (tentativa === 1) {
          return { ok: false, motivo: err?.detalhe || err?.erro || `HTTP ${r.status}` };
        }
      } catch {
        if (tentativa === 1) return { ok: false, motivo: "falha de rede" };
      }
      await new Promise((res) => setTimeout(res, 600));
    }
    return { ok: false };
  }

  async function guardarTodos() {
    const ignorados = itens.filter((i) => i.clienteExistenteId && i.acaoDuplicado === "ignorar");
    const validos = itens.filter(
      (i) => i.nome.trim().length >= 2 && !(i.clienteExistenteId && i.acaoDuplicado === "ignorar")
    );

    if (validos.length === 0 && ignorados.length > 0) {
      mostrarToast(`${ignorados.length} documento(s) existente(s) ignorado(s).`, "info");
      setItens([]);
      onFechar();
      return;
    }

    if (!validos.length) {
      mostrarToast("Aguarde a leitura ou preencha o nome de pelo menos um passageiro.", "erro");
      return;
    }

    // Agrupar itens do mesmo passageiro no mesmo lote (ex: BI + Passaporte ou 2 Passaportes da mesma pessoa)
    type GrupoPassageiro = {
      clienteExistenteId?: string;
      itensGrupo: ItemDocumentoLido[];
    };
    const grupos: GrupoPassageiro[] = [];

    for (const it of validos) {
      const grupoExistente = grupos.find((g) => {
        if (it.clienteExistenteId && g.clienteExistenteId === it.clienteExistenteId) return true;
        return g.itensGrupo.some((outro) => similaridadeNome(outro.nome, it.nome) >= 0.9);
      });

      if (grupoExistente) {
        if (!grupoExistente.clienteExistenteId && it.clienteExistenteId) {
          grupoExistente.clienteExistenteId = it.clienteExistenteId;
        }
        grupoExistente.itensGrupo.push(it);
      } else {
        grupos.push({
          clienteExistenteId: it.clienteExistenteId,
          itensGrupo: [it],
        });
      }
    }

    setAGuardar(true);
    setProgresso({ atual: 0, total: validos.length });
    let gravados = 0;
    let concluidos = 0;

    const processarGrupo = async (grupo: GrupoPassageiro) => {
      const primeiro = grupo.itensGrupo[0];
      const clienteAtual = grupo.clienteExistenteId
        ? clientesExistentes.find((c) => c.id === grupo.clienteExistenteId)
        : null;

      let numeroCombinado = String(clienteAtual?.["Nº do Passaporte"] || "").trim();
      let validadeCombinada: any = clienteAtual?.["Validade do Passaporte"] || "";

      for (const doc of grupo.itensGrupo) {
        const infoDoc = {
          tipoDocumento: doc.tipoDocumento,
          numeroDocumento: doc.numeroDocumento,
          validadeDocumento: doc.validadeDocumento,
          nacionalidade: doc.nacionalidade,
        };
        validadeCombinada = escolherMelhorValidade(validadeCombinada, numeroCombinado, infoDoc);
        numeroCombinado = mesclarNumerosDocumentos(numeroCombinado, infoDoc);
      }

      const telItem = grupo.itensGrupo.find((x) => x.telefone.trim())?.telefone.trim();
      const emailItem = grupo.itensGrupo.find((x) => x.email.trim())?.email.trim();
      const telFinal = telItem || telefoneGrupo.trim() || null;
      const emailFinal = emailItem || emailGrupo.trim() || null;

      const payload: Record<string, any> = {
        "Nome do Cliente": primeiro.nome.trim(),
        Tipo: tipoCliente === "Empresa" ? "Corporativo" : "Particular",
      };
      if (tipoCliente === "Empresa" && empresaNome.trim()) {
        payload["Empresa"] = empresaNome.trim();
      }
      if (telFinal) payload["Telefone"] = telFinal;
      if (emailFinal) payload["Email"] = emailFinal;
      const isSoBi = grupo.itensGrupo.every((it) => it.tipoDocumento === "BI");
      if (isSoBi) {
        const biNum = primeiro.numeroDocumento?.replace(/^(?:BI|B\.I\.?)\s*[:\-]?\s*/i, "").trim().toUpperCase();
        if (biNum) payload["Nº do BI"] = biNum;
        if (primeiro.validadeDocumento) payload["Validade do BI"] = String(primeiro.validadeDocumento).slice(0, 10);
      } else if (numeroCombinado) {
        payload["Nº do Passaporte"] = numeroCombinado;
      }
      if (validadeCombinada) {
        payload["Validade do Passaporte"] =
          typeof validadeCombinada === "object" && validadeCombinada?.inicio
            ? String(validadeCombinada.inicio).slice(0, 10)
            : String(validadeCombinada).slice(0, 10);
      }
      if ((primeiro as any).apelido) payload["Apelido"] = (primeiro as any).apelido;
      if ((primeiro as any).nomesProprios) payload["Nomes Próprios"] = (primeiro as any).nomesProprios;
      if (primeiro.nacionalidade) payload["Nacionalidade"] = primeiro.nacionalidade;
      if (primeiro.dataNascimento) payload["Data de Nascimento"] = primeiro.dataNascimento;
      if ((primeiro as any).genero) payload["Género"] = (primeiro as any).genero;

      try {
        const url = grupo.clienteExistenteId ? `/api/clientes/${grupo.clienteExistenteId}` : "/api/clientes";
        const method = grupo.clienteExistenteId ? "PATCH" : "POST";

        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(payload),
        });
        const d = await res.json();

        if (res.ok && d?.id) {
          for (const doc of grupo.itensGrupo) {
            const resAnexo = await anexarDocumento(
              d.id,
              doc,
              Boolean(grupo.clienteExistenteId && substituirAnexoExistente)
            );
            if (!resAnexo.ok) {
              mostrarToast(
                `Cliente "${doc.nome}" gravado, mas falhou o anexo de ${doc.file.name}${resAnexo.motivo ? ` (${resAnexo.motivo})` : ""}.`,
                "info"
              );
            }
            gravados++;
            concluidos++;
            setProgresso({ atual: concluidos, total: validos.length });
          }
          return;
        }
      } catch {}

      concluidos += grupo.itensGrupo.length;
      setProgresso({ atual: concluidos, total: validos.length });
    };

    for (let idx = 0; idx < grupos.length; idx += 2) {
      await Promise.all(grupos.slice(idx, idx + 2).map(processarGrupo));
    }

    setAGuardar(false);
    if (gravados > 0) {
      const sufixoIgnorados = ignorados.length > 0 ? ` (${ignorados.length} ignorado(s))` : "";
      mostrarToast(`${gravados} documento(s) registado(s) com sucesso${sufixoIgnorados}!`, "sucesso");
      setItens((prev) => prev.filter((i) => i.status === "a_ler" || i.status === "na_fila"));
      onConcluido();
      if (!itens.some((i) => i.status === "a_ler" || i.status === "na_fila")) {
        onFechar();
      }
    } else {
      mostrarToast("Não foi possível gravar os documentos.", "erro");
    }
  }

  if (!aberto) return null;

  const totalEmProcessamento = itens.filter((i) => i.status === "a_ler" || i.status === "na_fila").length;
  const totalComErro = itens.filter((i) => i.status === "erro").length;
  const totalConcluidos = itens.filter((i) => i.status === "concluido").length;
  const totalDuplicados = itens.filter((i) => !!i.clienteExistenteId).length;
  const totalIgnorados = itens.filter((i) => i.clienteExistenteId && i.acaoDuplicado === "ignorar").length;
  const totalProntosAGravar = itens.filter(
    (i) => i.nome.trim().length >= 2 && !(i.clienteExistenteId && i.acaoDuplicado === "ignorar")
  ).length;

  return (
    <div
      className="modal-overlay"
      style={{ zIndex: 12000 }}
    >
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: "880px",
          width: "96%",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          padding: 0,
          overflow: "hidden",
        }}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,.pdf,application/pdf"
          style={{ display: "none" }}
          onChange={(e) => {
            if (e.target.files?.length) processarFicheiros(e.target.files);
            e.target.value = "";
          }}
        />

        {/* Cabeçalho */}
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid var(--bd)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "var(--card)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ color: "var(--primary)", display: "flex", padding: "6px", background: "var(--pri-light)", borderRadius: "8px" }}>
              <Icons.Documento />
            </span>
            <div>
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "var(--txt-heading)" }}>
                Leitor Inteligente de Passaportes &amp; BI (IA)
              </h3>
              <p style={{ margin: "2px 0 0", fontSize: "11px", color: "var(--mut)" }}>
                Carregue Passaportes ou Bilhetes de Identidade para criar/atualizar clientes e anexar documentos automaticamente.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="sec"
            onClick={tentarFecharModal}
            disabled={aGuardar}
            style={{ width: "30px", height: "30px", padding: 0 }}
          >
            ✕
          </button>
        </div>

        {/* Corpo */}
        <div style={{ flex: 1, overflowY: "auto", padding: "18px 20px", display: "flex", flexDirection: "column", gap: "14px" }}>
          {/* Vínculo Corporativo / Particular */}
          <div
            style={{
              background: "var(--input-bg)",
              border: "1px solid var(--bd)",
              borderRadius: "10px",
              padding: "12px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <div className="crm-between">
              <span style={{ fontSize: "11px", fontWeight: 800, color: "var(--txt-heading)", textTransform: "uppercase" }}>
                Vínculo &amp; Contactos Comuns (Opcional)
              </span>
              <div style={{ display: "flex", gap: "6px" }}>
                <button
                  type="button"
                  onClick={() => setTipoCliente("Particular")}
                  style={{
                    border: "none",
                    background: tipoCliente === "Particular" ? "var(--pri)" : "transparent",
                    color: tipoCliente === "Particular" ? "#ffffff" : "var(--mut)",
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "3px 10px",
                    borderRadius: "5px",
                    cursor: "pointer",
                  }}
                >
                  Particular
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTipoCliente("Empresa");
                    if (empresaNome.trim()) {
                      const { telefone, email } = obterContactosPadraoEmpresa(empresaNome);
                      if (telefone && !telefoneGrupo) setTelefoneGrupo(telefone);
                      if (email && !emailGrupo) setEmailGrupo(email);
                    }
                  }}
                  style={{
                    border: "none",
                    background: tipoCliente === "Empresa" ? "var(--pri)" : "transparent",
                    color: tipoCliente === "Empresa" ? "#ffffff" : "var(--mut)",
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "3px 10px",
                    borderRadius: "5px",
                    cursor: "pointer",
                  }}
                >
                  Empresa (Lote B2B)
                </button>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: tipoCliente === "Empresa" ? "1.2fr 1fr 1fr" : "1fr 1fr", gap: "8px" }}>
              {tipoCliente === "Empresa" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                  <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                    Empresa
                  </label>
                  <SelectCustom
                    searchable
                    allowCustom
                    value={empresaNome}
                    onChange={(val) => selecionarEmpresa(val)}
                    placeholder="Ex: Empresa Alpha"
                    options={empresasSugeridas}
                    style={{ height: "32px", fontSize: "12px", fontWeight: 700 }}
                  />
                </div>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                  Telefone / Grupo WhatsApp Padrão
                </label>
                <input
                  className="text-input"
                  value={telefoneGrupo}
                  onChange={(e) => setTelefoneGrupo(e.target.value)}
                  placeholder="+244 9..."
                  style={{ height: "32px", fontSize: "12px" }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                <label style={{ fontSize: "10px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                  E-mail Padrão
                </label>
                <input
                  type="email"
                  className="text-input"
                  value={emailGrupo}
                  onChange={(e) => setEmailGrupo(e.target.value)}
                  placeholder="demo@exemplo.ao"
                  style={{ height: "32px", fontSize: "12px" }}
                />
              </div>
            </div>
          </div>

          {/* Dropzone */}
          <div
            className="dropzone-ia"
            onDragOver={(e) => { e.preventDefault(); setArrastando(true); }}
            onDragLeave={() => setArrastando(false)}
            onDrop={(e) => {
              e.preventDefault();
              setArrastando(false);
              if (e.dataTransfer.files?.length) processarFicheiros(e.dataTransfer.files);
            }}
            onClick={() => inputRef.current?.click()}
            style={{
              border: `2px dashed ${arrastando ? "var(--pri)" : "var(--bd-focus)"}`,
              borderRadius: "12px",
              padding: "20px 18px",
              background: arrastando ? "var(--pri-light)" : "var(--bg-subtle)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              cursor: "pointer",
            }}
          >
            <span style={{ color: "var(--primary)", display: "flex" }}><Icons.Upload /></span>
            <div style={{ fontSize: "13px", fontWeight: 800, color: "var(--txt-heading)", textAlign: "center" }}>
              Clique ou arraste aqui as fotos ou PDFs (Passaportes ou Bilhetes de Identidade)
            </div>
            <div style={{ fontSize: "11px", color: "var(--mut)", textAlign: "center" }}>
              Reconhecimento automático de Passaportes (MRZ) e BI angolano · Processamento paralelo rápido.
            </div>
          </div>

          {/* Lista de Documentos Extraídos */}
          {itens.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                  <div style={{ fontSize: "12px", fontWeight: 800, color: "var(--txt-heading)" }}>
                    Documentos ({totalConcluidos}/{itens.length} lidos)
                  </div>

                  {totalComErro > 0 && totalEmProcessamento === 0 && (
                    <button
                      type="button"
                      className="sec"
                      onClick={() => {
                        const falhados = itens.filter((i) => i.status === "erro");
                        const runId = ++loteCancelIdRef.current;
                        (async () => {
                          let idx = 0;
                          const workers = Array.from({ length: Math.min(2, falhados.length) }, async () => {
                            while (idx < falhados.length && runId === loteCancelIdRef.current) {
                              await lerUmItem(falhados[idx++], runId);
                            }
                          });
                          await Promise.all(workers);
                        })();
                      }}
                      style={{ height: "24px", padding: "0 9px", fontSize: "10.5px", color: "var(--primary)", borderColor: "var(--bd-focus)" }}
                    >
                      Reprocessar falhados ({totalComErro})
                    </button>
                  )}

                  {totalEmProcessamento > 0 && (
                    <button
                      type="button"
                      className="sec"
                      onClick={pararLeituraAtual}
                      style={{ height: "24px", padding: "0 9px", fontSize: "10.5px", color: "#d97706", borderColor: "rgba(245, 158, 11, 0.45)" }}
                    >
                      Parar leitura ({totalEmProcessamento} pendente(s))
                    </button>
                  )}
                </div>

                {totalDuplicados > 0 && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      background: "var(--input-bg)",
                      border: "1px solid var(--bd)",
                      padding: "4px 8px",
                      borderRadius: "8px",
                      fontSize: "11px",
                    }}
                  >
                    <label
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        color: "var(--txt)",
                        fontWeight: 600,
                        cursor: "pointer",
                        paddingRight: "6px",
                        borderRight: "1px solid var(--bd)",
                      }}
                      title="Remove os anexos anteriores do cliente ao atualizar para evitar duplicados"
                    >
                      <input
                        type="checkbox"
                        checked={substituirAnexoExistente}
                        onChange={(e) => setSubstituirAnexoExistente(e.target.checked)}
                        style={{ accentColor: "var(--pri)", cursor: "pointer" }}
                      />
                      <span>Substituir anexo anterior</span>
                    </label>
                    <span style={{ color: "var(--mut)", fontWeight: 700 }}>
                      {totalDuplicados} já registado(s):
                    </span>
                    <button
                      type="button"
                      onClick={() => definirAcaoTodosDuplicados("atualizar")}
                      style={{
                        border: "1px solid var(--bd-focus)",
                        background: "var(--pri-light)",
                        color: "var(--primary)",
                        borderRadius: "5px",
                        padding: "2px 8px",
                        fontSize: "10.5px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Atualizar todos
                    </button>
                    <button
                      type="button"
                      onClick={() => definirAcaoTodosDuplicados("ignorar")}
                      style={{
                        border: "1px solid var(--bd)",
                        background: "var(--card)",
                        color: "var(--mut)",
                        borderRadius: "5px",
                        padding: "2px 8px",
                        fontSize: "10.5px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Ignorar todos
                    </button>
                  </div>
                )}
              </div>

              {itens.map((it) => (
                <CartaoDocumentoLido
                  key={it.uid}
                  item={it}
                  telefoneGrupo={telefoneGrupo}
                  onAtualizar={atualizarItem}
                  onRemover={removerItem}
                  onRetentar={(doc) => {
                    const runId = ++loteCancelIdRef.current;
                    lerUmItem(doc, runId);
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Rodapé */}
        <div
          style={{
            padding: "14px 20px",
            borderTop: "1px solid var(--bd)",
            background: "var(--bg-subtle)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <button
            type="button"
            className="sec"
            onClick={tentarFecharModal}
            disabled={aGuardar}
          >
            Cancelar
          </button>
          <button
            type="button"
            className={`pri${aGuardar ? " is-loading" : ""}`}
            onClick={guardarTodos}
            disabled={aGuardar || (totalProntosAGravar === 0 && totalIgnorados === 0)}
            style={{ minWidth: "235px", fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
          >
            {aGuardar ? (
              <>
                <Icons.Loader />
                <span>A gravar {progresso.atual}/{progresso.total}...</span>
              </>
            ) : totalProntosAGravar === 0 && totalIgnorados > 0 ? (
              `Concluir (${totalIgnorados} ignorado(s))`
            ) : (
              `Guardar ${totalProntosAGravar} Documento(s) no CRM`
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

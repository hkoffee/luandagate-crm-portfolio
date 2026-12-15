/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  extrairPax,
  extrairEmpresa,
  refDe,
  obterPreco,
  statusPgto,
  obterDatasViagem,
} from "@/lib/pedidosHelpers";

export type SentidoViagem = "ida" | "volta";

export interface EventoViagem {
  chave: string;
  dataISO: string;
  sentido: SentidoViagem;
  pnr: string;
  passageiro: string;
  empresa: string;
  rota: string;
  companhia: string;
  isPago: boolean;
  valor: number;
  pedidoOriginal: any;
}

export function formatarISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function extrairCodigosIATA(rota: string): string[] {
  if (!rota) return [];
  return rota
    .toUpperCase()
    .split(/[^A-Z]+/)
    .filter((cod) => cod.length === 3 && cod !== "NBJ" && cod !== "LAD");
}

export function gerarEventosCalendario(pedidos: any[]): EventoViagem[] {
  const eventos: EventoViagem[] = [];

  for (const p of pedidos) {
    const { dataIda, dataVolta } = obterDatasViagem(p);
    const pnr = refDe(p);
    const paxBruto = extrairPax(p);
    const sufixo = pnr && pnr !== "—" ? ` (${pnr})` : "";
    const passageiro =
      sufixo && paxBruto.toUpperCase().endsWith(sufixo.toUpperCase())
        ? paxBruto.slice(0, -sufixo.length).trim()
        : paxBruto;

    const base = {
      pnr,
      passageiro,
      empresa: extrairEmpresa(p) || "",
      rota: p["Rota"] || "—",
      companhia: p["Companhia Aérea"] || "",
      isPago: statusPgto(p) === "Pago",
      valor: obterPreco(p),
      pedidoOriginal: p,
    };

    if (dataIda && /^\d{4}-\d{2}-\d{2}$/.test(dataIda)) {
      eventos.push({
        ...base,
        chave: `${p.id}-ida-${dataIda}`,
        dataISO: dataIda,
        sentido: "ida",
      });
    }

    if (dataVolta && /^\d{4}-\d{2}-\d{2}$/.test(dataVolta) && dataVolta !== dataIda) {
      eventos.push({
        ...base,
        chave: `${p.id}-volta-${dataVolta}`,
        dataISO: dataVolta,
        sentido: "volta",
      });
    }
  }

  return eventos;
}

export function construirGrelhaMensal(ano: number, mesZeroBased: number) {
  const primeiroDia = new Date(ano, mesZeroBased, 1);
  const diaSemanaInicio = (primeiroDia.getDay() + 6) % 7;
  const totalDiasMes = new Date(ano, mesZeroBased + 1, 0).getDate();
  const celulas: Array<{ dataISO: string; diaNumero: number; mesAtual: boolean }> = [];

  for (let i = diaSemanaInicio - 1; i >= 0; i--) {
    const d = new Date(ano, mesZeroBased, -i);
    celulas.push({ dataISO: formatarISO(d), diaNumero: d.getDate(), mesAtual: false });
  }

  for (let dia = 1; dia <= totalDiasMes; dia++) {
    const d = new Date(ano, mesZeroBased, dia);
    celulas.push({ dataISO: formatarISO(d), diaNumero: dia, mesAtual: true });
  }

  while (celulas.length % 7 !== 0) {
    const proximoIndice = celulas.length - diaSemanaInicio - totalDiasMes + 1;
    const d = new Date(ano, mesZeroBased + 1, proximoIndice);
    celulas.push({ dataISO: formatarISO(d), diaNumero: d.getDate(), mesAtual: false });
  }

  return celulas;
}
export function construirGrelhaSemanal(dataISO: string) {
  const [ano, mes, dia] = dataISO.split("-").map(Number);
  const base = ano && mes && dia ? new Date(ano, mes - 1, dia) : new Date();
  const offsetSegunda = (base.getDay() + 6) % 7;
  const segunda = new Date(base.getFullYear(), base.getMonth(), base.getDate() - offsetSegunda);
  const celulas: Array<{ dataISO: string; diaNumero: number; mesAtual: boolean }> = [];

  for (let i = 0; i < 7; i++) {
    const d = new Date(segunda.getFullYear(), segunda.getMonth(), segunda.getDate() + i);
    celulas.push({
      dataISO: formatarISO(d),
      diaNumero: d.getDate(),
      mesAtual: true,
    });
  }

  return celulas;
}

export function resumirTrechoPilula(rota: string, sentido: SentidoViagem = "ida"): string {
  const todos = (rota || "")
    .toUpperCase()
    .split(/[^A-Z]+/)
    .filter((cod) => cod.length === 3);

  if (todos.length === 0) return rota || "Voo";
  if (todos.length === 1) return todos[0];

  const isLuanda = (c: string) => c === "NBJ" || c === "LAD";
  let origem: string;
  let destino: string;

  if (sentido === "volta") {
    origem = todos.length >= 3 ? todos[todos.length - 2] : todos[1];
    destino = todos.length >= 3 ? todos[todos.length - 1] : todos[0];
  } else {
    origem = todos[0];
    destino = todos[1];
  }

  if (isLuanda(origem) && !isLuanda(destino)) return `→${destino}`;
  if (!isLuanda(origem) && isLuanda(destino)) return `${origem}→`;
  if (origem === destino) return origem;
  return `${origem}→${destino}`;
}

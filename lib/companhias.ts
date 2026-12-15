/* eslint-disable @typescript-eslint/no-explicit-any */

export type RegraCompanhia = {
  codigo: string;
  nome: string;
  horasCheckin: number;
  urlCheckin: string;
  franquiaPadrao: string;
  instrucao: string;
};

export const COMPANHIAS_AEREAS: Record<string, RegraCompanhia> = {
  taag: {
    codigo: "DT",
    nome: "TAAG Linhas Aéreas de Angola",
    horasCheckin: 48,
    urlCheckin: "https://digital.flytaag.com/ssci/identification?lang=pt-PT",
    franquiaPadrao: "2 Volumes (23 kg cada)",
    instrucao: "O check-in online abre 48 horas antes da partida do voo no portal da TAAG.",
  },
  tap: {
    codigo: "TP",
    nome: "TAP Air Portugal",
    horasCheckin: 36,
    urlCheckin: "https://checkin.si.amadeus.net/static/PRD/TP/#/identification",
    franquiaPadrao: "2 Volumes (23 kg cada)",
    instrucao: "O check-in abre 36 horas antes da partida (24h para voos com destino aos EUA).",
  },
  ethiopian: {
    codigo: "ET",
    nome: "Ethiopian Airlines",
    horasCheckin: 48,
    urlCheckin: "https://www.ethiopianairlines.com/ao/book/check-in/web-check-in",
    franquiaPadrao: "2 Volumes (23 kg cada)",
    instrucao: "O check-in abre 48 horas antes da partida (uma das primeiras a abrir).",
  },
  emirates: {
    codigo: "EK",
    nome: "Emirates",
    horasCheckin: 48,
    urlCheckin: "https://www.emirates.com/ao/portuguese/manage-booking/online-check-in/",
    franquiaPadrao: "2 Volumes (23 kg cada)",
    instrucao: "O check-in abre 48 horas antes da partida.",
  },
  qatar: {
    codigo: "QR",
    nome: "Qatar Airways",
    horasCheckin: 48,
    urlCheckin: "https://cki.qatarairways.com/cki/dashboard?iid=ALL81255230",
    franquiaPadrao: "2 Volumes (23 kg cada)",
    instrucao: "O check-in abre 48 horas antes da partida.",
  },
  turkish: {
    codigo: "TK",
    nome: "Turkish Airlines",
    horasCheckin: 24,
    urlCheckin: "https://www.turkishairlines.com/pt-int/flights/manage-booking/",
    franquiaPadrao: "2 Volumes (23 kg cada)",
    instrucao: "O check-in abre estritamente 24 horas antes da partida.",
  },
  lufthansa: {
    codigo: "LH",
    nome: "Lufthansa",
    horasCheckin: 30,
    urlCheckin: "https://www.lufthansa.com/ao/pt/online-check-in",
    franquiaPadrao: "2 Volumes (23 kg cada)",
    instrucao: "O check-in abre 30 horas antes da partida.",
  },
  "air france": {
    codigo: "AF",
    nome: "Air France",
    horasCheckin: 30,
    urlCheckin: "https://wwws.airfrance.co.ao/pt/check-in",
    franquiaPadrao: "2 Volumes (23 kg cada)",
    instrucao: "O check-in abre 30 horas antes da partida.",
  },
  klm: {
    codigo: "KL",
    nome: "KLM Royal Dutch Airlines",
    horasCheckin: 30,
    urlCheckin: "https://www.klm.co.ao/check-in",
    franquiaPadrao: "2 Volumes (23 kg cada)",
    instrucao: "O check-in abre 30 horas antes da partida.",
  },
  maroc: {
    codigo: "AT",
    nome: "Royal Air Maroc",
    horasCheckin: 48,
    urlCheckin: "https://www.royalairmaroc.com/ao-en/booking/online-check-in",
    franquiaPadrao: "2 Volumes (23 kg cada)",
    instrucao: "O check-in abre 48 horas antes da partida.",
  },
  airlink: {
    codigo: "4Z",
    nome: "Airlink",
    horasCheckin: 24,
    urlCheckin: "https://www.flyairlink.com/en/za/check-in",
    franquiaPadrao: "1 Volume (20 kg a 23 kg)",
    instrucao: "O check-in abre 24 horas antes da partida.",
  },
  "fly angola": {
    codigo: "EQ",
    nome: "Fly Angola",
    horasCheckin: 24,
    urlCheckin: "https://flyangola.com",
    franquiaPadrao: "1 Volume (20 kg)",
    instrucao: "Voos domésticos: check-in no aeroporto ou online 24h antes.",
  },
  iberia: {
    codigo: "IB",
    nome: "Iberia",
    horasCheckin: 24,
    urlCheckin: "https://www.iberia.com/es/online-checkin/?language=pt&market=pt#!/ibcose",
    franquiaPadrao: "2 Volumes (23 kg cada)",
    instrucao: "O check-in abre 24 horas antes da partida.",
  },
  brussels: {
    codigo: "SN",
    nome: "Brussels Airlines",
    horasCheckin: 24,
    urlCheckin: "https://www.brusselsairlines.com/be/en/check-in-options-and-info/online-check-in-options",
    franquiaPadrao: "2 Volumes (23 kg cada)",
    instrucao: "O check-in abre 24 horas antes da partida.",
  },
};

export function obterRegraCompanhia(companhia?: string): RegraCompanhia {
  if (!companhia) {
    return {
      codigo: "—",
      nome: "Regra Geral de Check-in",
      horasCheckin: 24,
      urlCheckin: "",
      franquiaPadrao: "2 Volumes (23 kg cada)",
      instrucao: "O check-in abre por regra geral 24h antes da partida.",
    };
  }

  const termo = companhia.toLowerCase().trim();

  for (const [chave, regra] of Object.entries(COMPANHIAS_AEREAS)) {
    if (termo.includes(chave) || termo.includes(regra.codigo.toLowerCase())) {
      return regra;
    }
  }

  return {
    codigo: "—",
    nome: companhia,
    horasCheckin: 24,
    urlCheckin: "",
    franquiaPadrao: "2 Volumes (23 kg cada)",
    instrucao: `O check-in de ${companhia} abre por regra geral 24h antes da partida.`,
  };
}

export type StatusJanelaCheckin = {
  aberto: boolean;
  urgente: boolean;
  feito: boolean;
  horasRegra: number;
  urlCheckin: string;
  rotulo: string;
  segmento: "ida" | "volta" | null;
  horasAtePartida?: number;
};

export function verificarJanelaCheckin(
  dataIdaStr?: string,
  dataVoltaStr?: string,
  companhiaNome?: string,
  checkinFeito?: boolean
): StatusJanelaCheckin {
  const regra = obterRegraCompanhia(companhiaNome);

  if (checkinFeito) {
    return {
      aberto: false,
      urgente: false,
      feito: true,
      horasRegra: regra.horasCheckin,
      urlCheckin: regra.urlCheckin,
      rotulo: "Feito",
      segmento: null,
    };
  }

  const agora = new Date();

  // Avalia primeiro o voo de Ida; caso concluído ou inexistente, avalia a Volta
  const segmentos: { tipo: "ida" | "volta"; dataStr?: string }[] = [
    { tipo: "ida", dataStr: dataIdaStr },
    { tipo: "volta", dataStr: dataVoltaStr },
  ];

  for (const seg of segmentos) {
    if (!seg.dataStr) continue;

    const dataApenas = seg.dataStr.substring(0, 10);
    const partes = dataApenas.split("-").map(Number);
    if (partes.length < 3 || isNaN(partes[0])) continue;

    const temHora = seg.dataStr.includes("T");
    const vooInicio = temHora
      ? new Date(seg.dataStr)
      : new Date(partes[0], partes[1] - 1, partes[2], 0, 0, 0);
    const vooFim = new Date(partes[0], partes[1] - 1, partes[2], 23, 59, 59);

    // Momento exato em que o check-in online abre para esta companhia
    const abertura = new Date(vooInicio.getTime() - regra.horasCheckin * 3600 * 1000);

    // Se estivermos dentro da janela de check-in (entre abertura e o final do dia do voo)
    if (agora >= abertura && agora <= vooFim) {
      const diffHoras = (vooInicio.getTime() - agora.getTime()) / (3600 * 1000);
      const urgente = diffHoras <= 12;

      const sufixoVolta = seg.tipo === "volta" ? " • Volta" : "";
      let rotulo = `Aberto (${regra.horasCheckin}h)${sufixoVolta}`;
      if (diffHoras <= 0) {
        rotulo = `Hoje (${seg.tipo.toUpperCase()})`;
      } else if (urgente) {
        rotulo = `Urgente (${Math.ceil(diffHoras)}h)${sufixoVolta}`;
      }

      return {
        aberto: true,
        urgente,
        feito: false,
        horasRegra: regra.horasCheckin,
        urlCheckin: regra.urlCheckin,
        rotulo,
        segmento: seg.tipo,
        horasAtePartida: Math.max(0, Math.ceil(diffHoras)),
      };
    }
  }

  return {
    aberto: false,
    urgente: false,
    feito: false,
    horasRegra: regra.horasCheckin,
    urlCheckin: regra.urlCheckin,
    rotulo: `Abre ${regra.horasCheckin}h antes`,
    segmento: null,
  };
}
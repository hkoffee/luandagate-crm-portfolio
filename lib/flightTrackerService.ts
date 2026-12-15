/* eslint-disable @typescript-eslint/no-explicit-any */

export interface ResultadoEstadoVoo {
  ativo: boolean;
  provedor?: "AERODATABOX" | "AVIATIONSTACK" | "AIRLABS";
  encontrado: boolean;
  voo: string;
  data: string;
  status: "ON_TIME" | "DELAYED" | "CANCELLED" | "SCHEDULE_CHANGE" | "UNKNOWN";
  horaProgramada?: string;
  horaEstimada?: string;
  atrasoMinutos?: number;
  terminal?: string;
  porta?: string;
  resumo?: string;
}

function getRapidApiKey(): string | undefined {
  return (
    process.env.RAPIDAPI_KEY?.trim() ||
    process.env.AERODATABOX_API_KEY?.trim() ||
    undefined
  );
}

export function flightTrackerConfigurado(): boolean {
  return Boolean(
    getRapidApiKey() ||
      process.env.AVIATIONSTACK_API_KEY?.trim() ||
      process.env.AIRLABS_API_KEY?.trim()
  );
}

function normalizarNumeroVoo(vooRaw: string): { iata: string; numero: string; completo: string } | null {
  const limpo = String(vooRaw || "").trim().toUpperCase().replace(/\s+/g, "");
  const m = limpo.match(/^([A-Z0-9]{2})0?(\d{1,4})$/);
  if (!m) return null;
  return { iata: m[1], numero: m[2], completo: `${m[1]}${m[2]}` };
}

function extrairHoraHHMM(valor?: string | null): string | undefined {
  if (!valor) return undefined;
  const m = String(valor).match(/(\d{2}:\d{2})/);
  return m ? m[1] : undefined;
}

// 1. PRINCIPAL: AeroDataBox (via RapidAPI)
async function consultarAeroDataBox(params: {
  vooCompleto: string;
  dataIso: string;
  horaPrevista?: string | null;
}): Promise<{ ok: boolean; resultado?: ResultadoEstadoVoo }> {
  const apiKey = getRapidApiKey();
  if (!apiKey) return { ok: false };

  const host = process.env.AERODATABOX_HOST?.trim() || "aerodatabox.p.rapidapi.com";
  const url = `https://${host}/flights/number/${encodeURIComponent(params.vooCompleto)}/${encodeURIComponent(params.dataIso)}?withAircraftImage=false&withLocation=false&withFlightPlan=false`;

  const res = await fetch(url, {
    headers: { "X-RapidAPI-Key": apiKey, "X-RapidAPI-Host": host },
  });
  if (!res.ok) return { ok: false };

  const lista = await res.json().catch(() => null);
  const vooObj = Array.isArray(lista) ? lista[0] : null;
  if (!vooObj || !vooObj.departure) return { ok: false };

  const dep = vooObj.departure || {};
  const statusRaw = String(vooObj.status || "").toLowerCase();
  const schedLocal = dep.scheduledTime?.local || dep.scheduledTimeLocal;
  const revisedLocal =
    dep.revisedTime?.local ||
    dep.predictedTime?.local ||
    dep.runwayTime?.local ||
    dep.revisedTimeLocal;

  const horaProgramada = extrairHoraHHMM(schedLocal);
  const horaEstimada = extrairHoraHHMM(revisedLocal) || horaProgramada;

  let atrasoMinutos = 0;
  if (schedLocal && revisedLocal) {
    const diff = (new Date(revisedLocal).getTime() - new Date(schedLocal).getTime()) / 60000;
    if (!isNaN(diff) && diff > 0) atrasoMinutos = Math.round(diff);
  }

  let status: ResultadoEstadoVoo["status"] = "ON_TIME";
  if (statusRaw.includes("cancel")) status = "CANCELLED";
  else if (atrasoMinutos >= 20 || statusRaw.includes("delay")) status = "DELAYED";
  else if (params.horaPrevista && horaProgramada && params.horaPrevista !== horaProgramada) {
    status = "SCHEDULE_CHANGE";
  }

  const terminal = dep.terminal ? String(dep.terminal) : undefined;
  const porta = dep.gate ? String(dep.gate) : undefined;
  const extraGate = [terminal ? `Term. ${terminal}` : "", porta ? `Porta ${porta}` : ""]
    .filter(Boolean)
    .join(" • ");

  const resumo =
    status === "CANCELLED"
      ? `VOO CANCELADO pela companhia aérea`
      : status === "DELAYED"
      ? `Atraso estimado de ${atrasoMinutos || "?"} min (Nova partida: ${horaEstimada})${extraGate ? ` [${extraGate}]` : ""}`
      : status === "SCHEDULE_CHANGE"
      ? `Alteração de horário: ${params.horaPrevista} ➔ ${horaProgramada}${extraGate ? ` [${extraGate}]` : ""}`
      : `Confirmado às ${horaEstimada || horaProgramada || params.horaPrevista || "horário previsto"}${extraGate ? ` [${extraGate}]` : ""}`;

  return {
    ok: true,
    resultado: {
      ativo: true,
      provedor: "AERODATABOX",
      encontrado: true,
      voo: params.vooCompleto,
      data: params.dataIso,
      status,
      horaProgramada,
      horaEstimada,
      atrasoMinutos,
      terminal,
      porta,
      resumo,
    },
  };
}

// 2. FALLBACK 1: Aviationstack (RapidAPI aviationstack1 ou chave direta)
async function consultarAviationstack(params: {
  vooCompleto: string;
  dataIso: string;
  horaPrevista?: string | null;
}): Promise<{ ok: boolean; resultado?: ResultadoEstadoVoo }> {
  const rapidKey = getRapidApiKey();
  const directKey = process.env.AVIATIONSTACK_API_KEY?.trim();
  if (!rapidKey && !directKey) return { ok: false };

  let json: any = null;

  if (rapidKey) {
    const host = process.env.AVIATIONSTACK_HOST?.trim() || "aviationstack1.p.rapidapi.com";
    for (const path of ["/v1/flights", "/flights"]) {
      const url = `https://${host}${path}?flight_iata=${encodeURIComponent(params.vooCompleto)}&flight_date=${encodeURIComponent(params.dataIso)}`;
      const res = await fetch(url, {
        headers: { "X-RapidAPI-Key": rapidKey, "X-RapidAPI-Host": host },
      });
      if (res.ok) {
        json = await res.json().catch(() => null);
        if (Array.isArray(json?.data)) break;
      }
    }
  }

  if (!Array.isArray(json?.data) && directKey) {
    const url = `http://api.aviationstack.com/v1/flights?access_key=${encodeURIComponent(directKey)}&flight_iata=${encodeURIComponent(params.vooCompleto)}&flight_date=${encodeURIComponent(params.dataIso)}`;
    const res = await fetch(url);
    if (res.ok) json = await res.json().catch(() => null);
  }

  const f = Array.isArray(json?.data) ? json.data[0] : null;
  if (!f || !f.departure) return { ok: false };

  const dep = f.departure;
  const statusRaw = String(f.flight_status || "").toLowerCase();
  const atrasoMinutos = Number(dep.delay || 0);
  const horaProgramada = extrairHoraHHMM(dep.scheduled);
  const horaEstimada = extrairHoraHHMM(dep.estimated || dep.actual) || horaProgramada;

  let status: ResultadoEstadoVoo["status"] = "ON_TIME";
  if (statusRaw === "cancelled") status = "CANCELLED";
  else if (atrasoMinutos >= 20) status = "DELAYED";
  else if (params.horaPrevista && horaProgramada && params.horaPrevista !== horaProgramada) {
    status = "SCHEDULE_CHANGE";
  }

  const terminal = dep.terminal ? String(dep.terminal) : undefined;
  const porta = dep.gate ? String(dep.gate) : undefined;
  const extraGate = [terminal ? `Term. ${terminal}` : "", porta ? `Porta ${porta}` : ""]
    .filter(Boolean)
    .join(" • ");

  const resumo =
    status === "CANCELLED"
      ? `VOO CANCELADO pela companhia aérea`
      : status === "DELAYED"
      ? `Atraso estimado de ${atrasoMinutos} min (Nova partida: ${horaEstimada})${extraGate ? ` [${extraGate}]` : ""}`
      : status === "SCHEDULE_CHANGE"
      ? `Alteração de horário: ${params.horaPrevista} ➔ ${horaProgramada}${extraGate ? ` [${extraGate}]` : ""}`
      : `Confirmado às ${horaEstimada || horaProgramada || params.horaPrevista || "horário previsto"}${extraGate ? ` [${extraGate}]` : ""}`;

  return {
    ok: true,
    resultado: {
      ativo: true,
      provedor: "AVIATIONSTACK",
      encontrado: true,
      voo: params.vooCompleto,
      data: params.dataIso,
      status,
      horaProgramada,
      horaEstimada,
      atrasoMinutos,
      terminal,
      porta,
      resumo,
    },
  };
}

// 3. FALLBACK 2: AirLabs
async function consultarAirLabs(params: {
  vooCompleto: string;
  dataIso: string;
  horaPrevista?: string | null;
}): Promise<{ ok: boolean; resultado?: ResultadoEstadoVoo }> {
  const apiKey = process.env.AIRLABS_API_KEY?.trim();
  if (!apiKey) return { ok: false };

  const url = `https://airlabs.co/api/v9/flight?flight_iata=${encodeURIComponent(params.vooCompleto)}&api_key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url);
  if (!res.ok) return { ok: false };

  const json = await res.json().catch(() => null);
  const f = json?.response;
  if (!f || !f.flight_iata) return { ok: false };

  const depTime = String(f.dep_time || "");
  if (depTime && !depTime.startsWith(params.dataIso)) return { ok: false };

  const statusRaw = String(f.status || "").toLowerCase();
  const atrasoMinutos = Number(f.delayed || f.dep_delayed || 0);
  const horaProgramada = extrairHoraHHMM(f.dep_time);
  const horaEstimada = extrairHoraHHMM(f.dep_estimated || f.dep_actual) || horaProgramada;

  let status: ResultadoEstadoVoo["status"] = "ON_TIME";
  if (statusRaw === "cancelled") status = "CANCELLED";
  else if (atrasoMinutos >= 20) status = "DELAYED";
  else if (params.horaPrevista && horaProgramada && params.horaPrevista !== horaProgramada) {
    status = "SCHEDULE_CHANGE";
  }

  const terminal = f.dep_terminal ? String(f.dep_terminal) : undefined;
  const porta = f.dep_gate ? String(f.dep_gate) : undefined;
  const extraGate = [terminal ? `Term. ${terminal}` : "", porta ? `Porta ${porta}` : ""]
    .filter(Boolean)
    .join(" • ");

  const resumo =
    status === "CANCELLED"
      ? `VOO CANCELADO pela companhia aérea`
      : status === "DELAYED"
      ? `Atraso estimado de ${atrasoMinutos} min (Nova partida: ${horaEstimada})${extraGate ? ` [${extraGate}]` : ""}`
      : status === "SCHEDULE_CHANGE"
      ? `Alteração de horário: ${params.horaPrevista} ➔ ${horaProgramada}${extraGate ? ` [${extraGate}]` : ""}`
      : `Confirmado às ${horaEstimada || horaProgramada || params.horaPrevista || "horário previsto"}${extraGate ? ` [${extraGate}]` : ""}`;

  return {
    ok: true,
    resultado: {
      ativo: true,
      provedor: "AIRLABS",
      encontrado: true,
      voo: params.vooCompleto,
      data: params.dataIso,
      status,
      horaProgramada,
      horaEstimada,
      atrasoMinutos,
      terminal,
      porta,
      resumo,
    },
  };
}

// 4. ORQUESTRADOR EM CASCATA
export async function consultarEstadoVoo(params: {
  voo: string;
  dataIso: string;
  horaPrevista?: string | null;
}): Promise<ResultadoEstadoVoo> {
  const norm = normalizarNumeroVoo(params.voo);
  if (!flightTrackerConfigurado() || !norm || !params.dataIso) {
    return {
      ativo: flightTrackerConfigurado(),
      encontrado: false,
      voo: String(params.voo || "").toUpperCase(),
      data: params.dataIso,
      status: "UNKNOWN",
    };
  }

  for (const fn of [consultarAeroDataBox, consultarAviationstack, consultarAirLabs]) {
    try {
      const r = await fn({
        vooCompleto: norm.completo,
        dataIso: params.dataIso,
        horaPrevista: params.horaPrevista,
      });
      if (r.ok && r.resultado) return r.resultado;
    } catch {}
  }

  return {
    ativo: true,
    encontrado: false,
    voo: norm.completo,
    data: params.dataIso,
    status: "UNKNOWN",
  };
}

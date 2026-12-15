/* eslint-disable @typescript-eslint/no-explicit-any */

let tokenCache: { token: string; expiraEm: number } | null = null;

function getAmadeusBaseUrl(): string {
  return process.env.AMADEUS_ENV === "production"
    ? "https://api.amadeus.com"
    : "https://test.api.amadeus.com";
}

export function amadeusConfigurado(): boolean {
  return Boolean(
    process.env.AMADEUS_CLIENT_ID?.trim() &&
      process.env.AMADEUS_CLIENT_SECRET?.trim()
  );
}

async function obterTokenAmadeus(): Promise<string> {
  if (tokenCache && Date.now() < tokenCache.expiraEm - 30_000) {
    return tokenCache.token;
  }

  const clientId = process.env.AMADEUS_CLIENT_ID!.trim();
  const clientSecret = process.env.AMADEUS_CLIENT_SECRET!.trim();
  const base = getAmadeusBaseUrl();

  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
  });

  const res = await fetch(`${base}/v1/security/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || `Erro auth Amadeus (${res.status})`);
  }

  tokenCache = {
    token: data.access_token,
    expiraEm: Date.now() + Number(data.expires_in || 1799) * 1000,
  };

  return tokenCache.token;
}

export interface ResultadoEstadoVoo {
  configurado: boolean;
  encontrado: boolean;
  voo: string;
  data: string;
  status: "ON_TIME" | "DELAYED" | "CANCELLED" | "SCHEDULE_CHANGE" | "UNKNOWN";
  horaProgramada?: string;
  horaEstimada?: string;
  atrasoMinutos?: number;
  resumo?: string;
}

export async function consultarEstadoVooAmadeus(params: {
  voo: string;
  dataIso: string;
  horaPrevista?: string | null;
}): Promise<ResultadoEstadoVoo> {
  const vooLimpo = String(params.voo || "").trim().toUpperCase();
  if (!amadeusConfigurado()) {
    return {
      configurado: false,
      encontrado: false,
      voo: vooLimpo,
      data: params.dataIso,
      status: "UNKNOWN",
    };
  }

  const match = vooLimpo.match(/^([A-Z0-9]{2})\s*0?(\d{1,4})$/);
  if (!match || !params.dataIso) {
    return {
      configurado: true,
      encontrado: false,
      voo: vooLimpo,
      data: params.dataIso,
      status: "UNKNOWN",
    };
  }

  const carrierCode = match[1];
  const flightNumber = match[2];
  const token = await obterTokenAmadeus();
  const base = getAmadeusBaseUrl();

  const url = `${base}/v2/schedule/flights?carrierCode=${encodeURIComponent(carrierCode)}&flightNumber=${encodeURIComponent(flightNumber)}&scheduledDepartureDate=${encodeURIComponent(params.dataIso)}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    return {
      configurado: true,
      encontrado: false,
      voo: vooLimpo,
      data: params.dataIso,
      status: "UNKNOWN",
    };
  }

  const json = await res.json().catch(() => ({}));
  const item = Array.isArray(json.data) ? json.data[0] : null;
  if (!item || !Array.isArray(item.flightPoints) || item.flightPoints.length === 0) {
    return {
      configurado: true,
      encontrado: false,
      voo: vooLimpo,
      data: params.dataIso,
      status: "UNKNOWN",
    };
  }

  const depPoint = item.flightPoints[0];
  const timings: any[] = depPoint?.departure?.timings || [];
  const stdObj = timings.find((t) => t.qualifier === "STD") || timings[0];
  const etdObj = timings.find((t) => t.qualifier === "ETD" || t.qualifier === "ATD");

  const extrairHora = (iso?: string) => {
    if (!iso) return undefined;
    const m = String(iso).match(/T(\d{2}:\d{2})/);
    return m ? m[1] : undefined;
  };

  const horaProgramada = extrairHora(stdObj?.value);
  const horaEstimada = extrairHora(etdObj?.value) || horaProgramada;

  let atrasoMinutos = 0;
  if (stdObj?.value && etdObj?.value) {
    const diff = (new Date(etdObj.value).getTime() - new Date(stdObj.value).getTime()) / 60000;
    if (!isNaN(diff) && diff > 0) atrasoMinutos = Math.round(diff);
  }

  let status: ResultadoEstadoVoo["status"] = "ON_TIME";
  if (atrasoMinutos >= 20) {
    status = "DELAYED";
  } else if (
    params.horaPrevista &&
    horaProgramada &&
    params.horaPrevista !== horaProgramada
  ) {
    status = "SCHEDULE_CHANGE";
  }

  const resumo =
    status === "DELAYED"
      ? `Atraso estimado de ${atrasoMinutos} min (Nova partida: ${horaEstimada})`
      : status === "SCHEDULE_CHANGE"
      ? `Alteração de horário: ${params.horaPrevista} ➔ ${horaProgramada}`
      : `Confirmado às ${horaEstimada || horaProgramada || params.horaPrevista || "horário previsto"}`;

  return {
    configurado: true,
    encontrado: true,
    voo: `${carrierCode} ${flightNumber}`,
    data: params.dataIso,
    status,
    horaProgramada,
    horaEstimada,
    atrasoMinutos,
    resumo,
  };
}

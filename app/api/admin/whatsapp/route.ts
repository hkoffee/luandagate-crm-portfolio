import { NextRequest, NextResponse } from "next/server";
import { autorizar } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function sanitizarBaseUrl(raw?: string): string {
  const m = String(raw || "").match(/https?:\/\/[^\s\]\)]+/i);
  return (m ? m[0] : "").replace(/\/$/, "");
}

function extrairEstado(payload: any): { conectado: boolean; estado: string; qr?: string } {
  const conectado = Boolean(payload?.conectado ?? payload?.connected);
  const rawEstado = String(
    payload?.estado ||
      (conectado ? "conectado" : payload?.aguardandoQr ? "aguardando_qr" : "desconectado")
  );
  const qr =
    payload?.qr ||
    payload?.qrcode?.base64 ||
    payload?.base64 ||
    undefined;

  return {
    conectado,
    estado: conectado ? "conectado" : rawEstado,
    ...(typeof qr === "string" && qr ? { qr } : {}),
  };
}

async function chamarCandidatos(
  baseUrl: string,
  headers: Record<string, string>,
  candidatos: Array<{ url: string; method: "GET" | "POST" | "DELETE" }>
) {
  let ultimoErro = "Serviço WhatsApp indisponível.";
  for (const c of candidatos) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 55000);
      const res = await fetch(c.url, {
        method: c.method,
        headers,
        cache: "no-store",
        signal: controller.signal,
      }).finally(() => clearTimeout(timer));

      if (res.status === 404 || res.status === 405) continue;
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        ultimoErro = data?.erro || data?.message || `Erro ${res.status} no serviço WhatsApp.`;
        continue;
      }
      return { ok: true, data };
    } catch (e: any) {
      ultimoErro =
        e?.name === "AbortError"
          ? "O serviço no Render demorou a responder (cold start)."
          : e?.message || "Falha de ligação ao serviço WhatsApp.";
    }
  }
  return { ok: false, erro: ultimoErro };
}

export async function GET(req: NextRequest) {
  const check = await autorizar(req, {
    apenasSupervisor: true,
    mensagemErro: "Apenas supervisores podem gerir a sessão WhatsApp.",
  });
  if (!check.ok) return check.resposta;
  const s = check.auth.sessao ?? { email: "demo@exemplo.ao", nome: "API", perfil: check.auth.role };

  const baseUrl = sanitizarBaseUrl(process.env.WHATSAPP_API_URL);
  const instance = process.env.WHATSAPP_INSTANCE_NAME || "luandagate-oficial";
  const apiKey = process.env.APP_API_KEY || "";

  if (!baseUrl) {
    return NextResponse.json({
      conectado: false,
      estado: "sem_url",
      erro: "WHATSAPP_API_URL não configurada.",
    });
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
  };

  const resp = await chamarCandidatos(baseUrl, headers, [
    { url: `${baseUrl}/status`, method: "GET" },
    { url: `${baseUrl}/instance/connectionState/${instance}`, method: "GET" },
  ]);

  if (!resp.ok) {
    return NextResponse.json({ conectado: false, estado: "offline", erro: resp.erro }, { status: 200 });
  }

  const info = extrairEstado(resp.data);
  try {
    await prisma.whatsappSessao.upsert({
      where: { id: instance },
      create: { id: instance, dados: JSON.stringify({ ...info, atualizadoPor: s.email }) },
      update: { dados: JSON.stringify({ ...info, atualizadoPor: s.email }) },
    });
  } catch {}

  return NextResponse.json({ ...info, instancia: instance });
}

export async function POST(req: NextRequest) {
  const check = await autorizar(req, {
    apenasSupervisor: true,
    mensagemErro: "Apenas supervisores podem alterar a sessão WhatsApp.",
  });
  if (!check.ok) return check.resposta;
  const s = check.auth.sessao ?? { email: "demo@exemplo.ao", nome: "API", perfil: check.auth.role };
  void s;

  const body = await req.json().catch(() => ({}));
  const acao = String(body?.acao || "").toLowerCase();
  if (acao !== "conectar" && acao !== "desconectar") {
    return NextResponse.json({ erro: "Ação inválida. Use conectar ou desconectar." }, { status: 400 });
  }

  const baseUrl = sanitizarBaseUrl(process.env.WHATSAPP_API_URL);
  const instance = process.env.WHATSAPP_INSTANCE_NAME || "luandagate-oficial";
  const apiKey = process.env.APP_API_KEY || "";

  if (!baseUrl) {
    return NextResponse.json({ erro: "WHATSAPP_API_URL não configurada." }, { status: 400 });
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
  };

  const candidatos =
    acao === "conectar"
      ? [
          { url: `${baseUrl}/session/connect`, method: "POST" as const },
          { url: `${baseUrl}/instance/connect/${instance}`, method: "GET" as const },
        ]
      : [
          { url: `${baseUrl}/session/logout`, method: "POST" as const },
          { url: `${baseUrl}/instance/logout/${instance}`, method: "DELETE" as const },
        ];

  const resp = await chamarCandidatos(baseUrl, headers, candidatos);
  if (!resp.ok) {
    return NextResponse.json({ erro: resp.erro }, { status: 502 });
  }

  const info =
    acao === "desconectar"
      ? { conectado: false, estado: "desconectado" }
      : extrairEstado(resp.data);

  try {
    await prisma.whatsappSessao.upsert({
      where: { id: instance },
      create: { id: instance, dados: JSON.stringify({ ...info, atualizadoPor: s.email }) },
      update: { dados: JSON.stringify({ ...info, atualizadoPor: s.email }) },
    });
  } catch {}

  return NextResponse.json({ ok: true, ...info, instancia: instance });
}

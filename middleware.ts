import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_NOME = "crm_sessao";

function obterSecret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 20) return null;
  return new TextEncoder().encode(s);
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Bloqueio CSRF em pedidos mutáveis para /api/* vindos de browsers externos
  const metodo = req.method.toUpperCase();
  const ehMutacao = metodo === "POST" || metodo === "PUT" || metodo === "PATCH" || metodo === "DELETE";
  if (ehMutacao && pathname.startsWith("/api/") && !req.headers.get("authorization")) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("host");
    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== host) {
          return NextResponse.json({ erro: "Origem do pedido não autorizada (CSRF)." }, { status: 403 });
        }
      } catch {
        return NextResponse.json({ erro: "Cabeçalho Origin inválido." }, { status: 403 });
      }
    }
  }
  const token = req.cookies.get(COOKIE_NOME)?.value;
  const secret = obterSecret();

  const rotasPublicas = ["/login", "/api/auth/login", "/api/auth/2fa"];
  const ehPublica = rotasPublicas.some((r) => pathname.startsWith(r));

  if (!token) {
    if (!ehPublica && !pathname.startsWith("/_next") && pathname !== "/favicon.ico" && pathname !== "/logo-round.png") {
      return NextResponse.redirect(new URL("/login", req.url));
    }
    return NextResponse.next();
  }

  try {
    if (secret) {
      const { payload } = await jwtVerify(token, secret);
      const sessao = payload as { perfil?: string; trocarSenha?: boolean };
      const isContab = sessao.perfil === "contabilista" || sessao.perfil === "assistente_contabilidade";

      if (sessao.trocarSenha && pathname !== "/trocar-senha" && !pathname.startsWith("/api/auth")) {
        return NextResponse.redirect(new URL("/trocar-senha", req.url));
      }

      if (pathname.startsWith("/dashboard") && sessao.perfil !== "supervisor") {
        return NextResponse.redirect(new URL(isContab ? "/pedidos" : "/", req.url));
      }

      if (pathname.startsWith("/contabilidade") && sessao.perfil !== "supervisor" && !isContab) {
        return NextResponse.redirect(new URL("/", req.url));
      }

      if (
        isContab &&
        (pathname === "/" ||
          pathname.startsWith("/clientes") ||
          pathname.startsWith("/tarefas") ||
          pathname.startsWith("/wiki") ||
          pathname.startsWith("/definicoes"))
      ) {
        return NextResponse.redirect(new URL("/pedidos", req.url));
      }

      if (pathname === "/login") {
        return NextResponse.redirect(new URL(isContab ? "/pedidos" : "/", req.url));
      }
    }
  } catch {
    if (!ehPublica) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|logo-round.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};

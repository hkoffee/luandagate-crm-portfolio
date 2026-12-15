import { NextResponse } from "next/server";
import { lerSessao, type Sessao } from "./session";
import { prisma } from "./prisma";
import {
  normalizarPerfil,
  parsePermissoes,
  permissoesPadraoPorPerfil,
  type Perfil,
  type PermissoesAgente,
} from "./users";

export type Role = Perfil;
export type ModuloCrm = keyof PermissoesAgente["modulosVisiveis"];
export type PermissaoBooleana =
  | "verValoresFinanceiros"
  | "exportarDados"
  | "arquivarPedidos"
  | "gerirEmpresasB2B"
  | "eliminarRegistros"
  | "aprovarAlteracoesSensiveis"
  | "alterarEstadosCriticos"
  | "gerirEquipa"
  | "verAuditoria";

export type Auth = {
  role: Role;
  sessao?: Sessao;
  permissoes: PermissoesAgente;
};

type CacheEntrada = {
  expiraEm: number;
  ativo: boolean;
  tokenVersion: number;
  perfil: Role;
  trocarSenha: boolean;
  permissoes: PermissoesAgente;
};

const cacheVersaoSessao = new Map<string, CacheEntrada>();

export function invalidarCacheSessao(email?: string) {
  if (email) cacheVersaoSessao.delete(email.trim().toLowerCase());
  else cacheVersaoSessao.clear();
}

async function validarSessaoContraDb(
  s: Sessao
): Promise<{ sessao: Sessao; permissoes: PermissoesAgente } | null> {
  if (!s || s.trocarSenha) return null;
  const emailNorm = String(s.email || "").trim().toLowerCase();
  if (!emailNorm) return null;

  const agora = Date.now();
  const cached = cacheVersaoSessao.get(emailNorm);
  if (cached && agora < cached.expiraEm) {
    if (!cached.ativo || cached.trocarSenha || cached.permissoes.suspenso) return null;
    // Mantem sessao ativa enquanto utilizador estiver ativo e sem troca obrigatoria de senha
    return {
      sessao: { ...s, perfil: cached.perfil, tokenVersion: cached.tokenVersion },
      permissoes: cached.permissoes,
    };
  }

  try {
    const u = await prisma.utilizador.findUnique({
      where: { email: emailNorm },
      select: {
        ativo: true,
        tokenVersion: true,
        perfil: true,
        trocarSenha: true,
        permissoes: true,
      },
    });
    if (!u) {
      cacheVersaoSessao.set(emailNorm, {
        expiraEm: agora + 3000,
        ativo: false,
        tokenVersion: 0,
        perfil: "agente",
        trocarSenha: false,
        permissoes: permissoesPadraoPorPerfil("agente"),
      });
      return null;
    }

    const perfilAtual = normalizarPerfil(u.perfil);
    const permissoesAtuais = parsePermissoes(u.permissoes, perfilAtual);

    cacheVersaoSessao.set(emailNorm, {
      expiraEm: agora + 3000,
      ativo: u.ativo,
      tokenVersion: u.tokenVersion ?? 1,
      perfil: perfilAtual,
      trocarSenha: u.trocarSenha,
      permissoes: permissoesAtuais,
    });

    if (!u.ativo || u.trocarSenha || permissoesAtuais.suspenso) return null;
    // Mantem sessao ativa enquanto utilizador estiver ativo e sem troca obrigatoria de senha

    return {
      sessao: { ...s, perfil: perfilAtual, tokenVersion: u.tokenVersion ?? 1 },
      permissoes: permissoesAtuais,
    };
  } catch {
    const perfilFallback = normalizarPerfil(s.perfil);
    return {
      sessao: { ...s, perfil: perfilFallback },
      permissoes: permissoesPadraoPorPerfil(perfilFallback),
    };
  }
}

export async function authenticate(req: Request): Promise<Auth | null> {
  const key = process.env.APP_API_KEY;
  const header = req.headers.get("authorization") ?? "";
  if (key && header === `Bearer ${key}`) {
    return {
      role: "supervisor",
      permissoes: permissoesPadraoPorPerfil("supervisor"),
    };
  }

  const s = await lerSessao();
  if (!s) return null;
  const validada = await validarSessaoContraDb(s);
  if (!validada) return null;
  return {
    role: validada.sessao.perfil as Role,
    sessao: validada.sessao,
    permissoes: validada.permissoes,
  };
}

export async function obterSessao(req?: Request): Promise<Auth | null> {
  if (req) return authenticate(req);
  const s = await lerSessao();
  if (!s) return null;
  const validada = await validarSessaoContraDb(s);
  if (!validada) return null;
  return {
    role: validada.sessao.perfil as Role,
    sessao: validada.sessao,
    permissoes: validada.permissoes,
  };
}

export function podeAcederModulo(auth: Auth, modulo: ModuloCrm): boolean {
  if (auth.role === "supervisor") return true;
  return Boolean(auth.permissoes?.modulosVisiveis?.[modulo]);
}

export function temPermissao(auth: Auth, perm: PermissaoBooleana): boolean {
  if (auth.role === "supervisor") return true;
  return Boolean(auth.permissoes?.[perm]);
}

export async function autorizar(
  req: Request,
  opcoes?: {
    apenasSupervisor?: boolean;
    modulo?: ModuloCrm;
    permissao?: PermissaoBooleana;
    mensagemErro?: string;
  }
): Promise<{ ok: true; auth: Auth } | { ok: false; resposta: NextResponse }> {
  const auth = await authenticate(req);
  if (!auth) {
    return {
      ok: false,
      resposta: NextResponse.json({ erro: "Não autorizado" }, { status: 401 }),
    };
  }

  if (opcoes?.apenasSupervisor && auth.role !== "supervisor") {
    return {
      ok: false,
      resposta: NextResponse.json(
        { erro: opcoes.mensagemErro || "Acesso restrito a supervisores." },
        { status: 403 }
      ),
    };
  }

  if (opcoes?.modulo && !podeAcederModulo(auth, opcoes.modulo)) {
    return {
      ok: false,
      resposta: NextResponse.json(
        { erro: opcoes.mensagemErro || `Sem permissão de acesso ao módulo "${opcoes.modulo}".` },
        { status: 403 }
      ),
    };
  }

  if (opcoes?.permissao && !temPermissao(auth, opcoes.permissao)) {
    return {
      ok: false,
      resposta: NextResponse.json(
        { erro: opcoes.mensagemErro || "Sem permissão para executar esta operação." },
        { status: 403 }
      ),
    };
  }

  return { ok: true, auth };
}


const CHAVES_CUSTO_ENTRADA = new Set([
  "custoFornecedor",
  "Custo Fornecedor (AOA)",
  "Custo do Fornecedor",
  "Custo do Fornecedor (AOA)",
]);

const CHAVES_CUSTO_RESPOSTA = new Set([
  "custoFornecedor",
  "Custo Fornecedor (AOA)",
  "Custo do Fornecedor",
  "Custo do Fornecedor (AOA)",
  "Lucro",
  "lucro",
]);

function ehObjetoPlano(valor: unknown): valor is Record<string, unknown> {
  if (!valor || typeof valor !== "object") return false;
  const proto = Object.getPrototypeOf(valor);
  return proto === Object.prototype || proto === null;
}

export function removerCamposCustoEntrada<T>(auth: Auth, payload: T): T {
  if (temPermissao(auth, "verValoresFinanceiros")) return payload;
  if (Array.isArray(payload)) {
    return payload.map((item) => removerCamposCustoEntrada(auth, item)) as unknown as T;
  }
  if (!ehObjetoPlano(payload)) return payload;
  const limpo: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(payload)) {
    if (CHAVES_CUSTO_ENTRADA.has(k)) continue;
    limpo[k] = v;
  }
  return limpo as T;
}

function sanitizarValorCustos(valor: unknown): unknown {
  if (Array.isArray(valor)) {
    return valor.map(sanitizarValorCustos);
  }
  if (!ehObjetoPlano(valor)) {
    return valor;
  }
  const copia: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(valor)) {
    if (CHAVES_CUSTO_RESPOSTA.has(k)) {
      copia[k] = 0;
    } else {
      copia[k] = sanitizarValorCustos(v);
    }
  }
  return copia;
}

export function sanitizarCustosResposta<T>(auth: Auth, payload: T): T {
  if (temPermissao(auth, "verValoresFinanceiros")) return payload;
  return sanitizarValorCustos(payload) as T;
}

export type { Sessao, PermissoesAgente };

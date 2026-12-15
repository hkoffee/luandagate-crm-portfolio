import crypto from "crypto";

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function gerarSegredoBase32(bytes = 20): string {
  const buf = crypto.randomBytes(bytes);
  let bits = 0;
  let value = 0;
  let out = "";
  for (let i = 0; i < buf.length; i++) {
    value = (value << 8) | buf[i];
    bits += 8;
    while (bits >= 5) {
      out += BASE32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += BASE32[(value << (5 - bits)) & 31];
  }
  return out;
}

function base32ToBuffer(base32: string): Buffer {
  const clean = base32.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function totpPasso(secretBase32: string, counter: number): string {
  const key = base32ToBuffer(secretBase32);
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter), 0);
  const hmac = crypto.createHmac("sha1", key).update(msg).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, "0");
}

export function verificarTotp(secretBase32: string, token: string): boolean {
  const limpo = String(token || "").replace(/\D/g, "");
  if (limpo.length !== 6 || !secretBase32) return false;
  const passoAtual = Math.floor(Date.now() / 1000 / 30);
  for (let d = -1; d <= 1; d++) {
    const esperado = totpPasso(secretBase32, passoAtual + d);
    if (crypto.timingSafeEqual(Buffer.from(esperado), Buffer.from(limpo))) {
      return true;
    }
  }
  return false;
}

export function montarOtpAuthUri(email: string, secretBase32: string, issuer = "Luandagate CRM"): string {
  const label = encodeURIComponent(`${issuer}:${email}`);
  const iss = encodeURIComponent(issuer);
  return `otpauth://totp/${label}?secret=${secretBase32}&issuer=${iss}&algorithm=SHA1&digits=6&period=30`;
}

export function hashOtp(codigo: string): string {
  const secret = process.env.SESSION_SECRET || "crm-2fa";
  return crypto.createHmac("sha256", secret).update(codigo.trim()).digest("hex");
}

export function gerarOtpEmail(): { codigo: string; hash: string; expiraEm: Date } {
  const codigo = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  return {
    codigo,
    hash: hashOtp(codigo),
    expiraEm: new Date(Date.now() + 10 * 60 * 1000),
  };
}

export function verificarOtpEmail(
  codigo: string,
  hashGuardado?: string | null,
  expiraEm?: Date | string | null
): boolean {
  if (!hashGuardado || !expiraEm) return false;
  if (new Date(expiraEm).getTime() < Date.now()) return false;
  const limpo = String(codigo || "").replace(/\D/g, "");
  if (limpo.length !== 6) return false;
  const candidato = hashOtp(limpo);
  if (candidato.length !== hashGuardado.length) return false;
  return crypto.timingSafeEqual(Buffer.from(candidato), Buffer.from(hashGuardado));
}

export function avaliarJanela2FA(params: {
  twoFactorEnabled?: boolean;
  twoFactorInicioEm?: Date | string | null;
  twoFactorAdiadoDia?: string | null;
}) {
  if (params.twoFactorEnabled) {
    return { exigido: false, obrigatorio: false, diasRestantes: 0 };
  }
  const quatroDiasMs = 4 * 24 * 60 * 60 * 1000;
  const inicioMs = params.twoFactorInicioEm ? new Date(params.twoFactorInicioEm).getTime() : Date.now();
  const decorridoMs = Math.max(0, Date.now() - inicioMs);
  const obrigatorio = decorridoMs >= quatroDiasMs;
  const diasRestantes = Math.max(0, Math.ceil((quatroDiasMs - decorridoMs) / (24 * 60 * 60 * 1000)));
  const hojeIso = new Date().toISOString().slice(0, 10);
  const adiadoHoje = !obrigatorio && params.twoFactorAdiadoDia === hojeIso;
  return { exigido: !adiadoHoje, obrigatorio, diasRestantes };
}

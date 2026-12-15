export function validarNome(valor: string, rotulo = "o nome"): string | undefined {
  const limpo = valor.trim();
  if (!limpo) return `Indique ${rotulo}.`;
  if (limpo.length < 2) return `${rotulo.charAt(0).toUpperCase() + rotulo.slice(1)} deve ter pelo menos 2 caracteres.`;
  return undefined;
}

export function validarEmail(valor: string, obrigatorio = true): string | undefined {
  const limpo = valor.trim();
  if (!limpo) {
    return obrigatorio ? "Indique o endereço de email." : undefined;
  }
  if (!limpo.includes("@")) {
    return "Falta o símbolo @ e o domínio (ex.: demo@exemplo.ao).";
  }
  const [user, dominio = ""] = limpo.split("@");
  if (!user) {
    return "Falta a parte antes do @ (ex.: demo@exemplo.ao).";
  }
  if (!dominio.includes(".") || dominio.startsWith(".") || dominio.endsWith(".")) {
    return "Domínio de email incompleto (ex.: demo@exemplo.ao).";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(limpo)) {
    return "Introduza um email válido (ex.: demo@exemplo.ao).";
  }
  return undefined;
}

export function validarTelefone(valor: string, obrigatorio = false): string | undefined {
  const limpo = valor.trim();
  if (!limpo) {
    return obrigatorio ? "Indique o número de telefone / WhatsApp." : undefined;
  }
  if (!/^[+\d\s().-]+$/.test(limpo)) {
    return "Use apenas números, espaços, '+' ou traços (ex.: +244 900 000 000).";
  }
  const digitos = limpo.replace(/\D/g, "");
  if (digitos.length < 9 || digitos.length > 15) {
    return `Número inválido (${digitos.length} dígitos). Ex.: +244 900 000 000 ou +244 900 000 000.`;
  }
  return undefined;
}

export function validarSenha(valor: string, minChars = 10): string | undefined {
  const limpo = valor.trim();
  if (!limpo) {
    return `Indique uma senha (mínimo de ${minChars} caracteres).`;
  }
  if (limpo.length < minChars) {
    return `A senha deve ter pelo menos ${minChars} caracteres (atuais: ${limpo.length}).`;
  }
  return undefined;
}

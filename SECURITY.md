# Política de Segurança

## Âmbito e Dados de Demonstração
Este repositório corresponde a uma versão de portfólio sanitizada. Não contém credenciais de produção, tokens reais, dados pessoais de clientes, coordenadas bancárias reais nem identificadores internos da operação real.

## Autenticação e Controlo de Acessos (RBAC)
* Palavras-passe protegidas com *hash* **bcrypt** e autenticação em dois fatores (**2FA**).
* Sessões baseadas em cookies `httpOnly`, com `SameSite` e `Secure`, além de política de troca de palavra-passe.
* Verificação de permissões por perfil (**RBAC**) no *middleware* e nas rotas da API, incluindo filtragem de campos sensíveis/financeiros e registo de auditoria.

## Segredos, Rate Limiting e Cabeçalhos
* Todas as chaves e identificadores externos devem ser injetados via variáveis de ambiente (nunca *hardcoded* nem enviados em *query strings* de *webhooks* ou *cron jobs*).
* O *rate limiting* em `lib/ratelimit.ts` suporta **Upstash Redis REST** (`UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN`) para estados partilhados entre instâncias *serverless*, com *fallback* em memória para desenvolvimento local.
* Os cabeçalhos HTTP incluem `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` e `Permissions-Policy`. As diretivas `'unsafe-inline'`, `'unsafe-eval'` e `blob:` em `next.config.ts` atendem a estilos dinâmicos e *workers*/documentos no cliente e devem ser revistas ao endurecer políticas com *nonces*.

## Reporte de Vulnerabilidades
Se identificar uma falha de segurança neste repositório de portfólio, abra um *issue* privado ou contacte o mantenedor diretamente através do perfil do GitHub, evitando divulgar detalhes sensíveis antes de uma correção.

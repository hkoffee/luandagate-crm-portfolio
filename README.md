# LuandaGate CRM — Gestão Operacional, Check-in, Wiki e Contabilidade B2B

Aplicação web full-stack desenvolvida em **Next.js** (App Router), **TypeScript** e **Prisma** para gestão operacional de agência de viagens, consulta rápida de comandos GDS, controlo de acessos (RBAC), apoio por IA e contabilidade corporativa (B2B).

> **Nota de Portfólio:** Esta versão pública utiliza dados institucionais, contactos, coordenadas bancárias e contas de demonstração fictícias. Dados pessoais, clientes, faturas e operações reais permanecem exclusivamente no ambiente privado de produção.

---

## Principais Funcionalidades

* **Gestão de Pedidos, Clientes e Empresas B2B**
  * Organização de reservas, emissões, passageiros, empresas corporativas, vistos, hotéis, seguros e tarefas.
  * Cópia rápida de **PNR / Referência**, extração de apelido/sobrenome e fluxos de apoio para emissão e conformidade.
* **Radar de Embarques e Check-in**
  * Regras configuráveis por companhia aérea em `lib/companhias.ts` (antecedência da janela em horas e portais de check-in).
  * Cálculo automático de janela aberta, urgência e identificação de segmento (**Ida** vs. **Regresso**), com mensagens operacionais prontas a copiar/enviar.
* **Wiki Operacional & Comandos GDS**
  * Consulta estruturada de *playbooks* operacionais e comandos GDS (**Galileo** / **Sabre**) em ambiente de demonstração (`app/wiki`, `components/wiki`, `lib/wiki-gds.ts`, `lib/wiki-playbooks.ts`).
* **Contabilidade e Extrato Consolidado B2B**
  * Consolidação de faturação, valores liquidados e saldos em aberto por entidade corporativa (`lib/contabilidade-helpers.ts`, `components/QuadroContabilidade.tsx`).
  * Geração de **Extrato em PDF (A4)** (`lib/extrato-pdf.ts`) com resumo por antiguidade (*aging*), discriminação de saldos em aberto e coordenadas bancárias de demonstração.
  * Mensagens consolidadas de cobrança B2B filtrando registos sem valor monetário (`0,00 AOA`).
* **Segurança, RBAC e Testes Automatizados**
  * Autenticação de sessão, 2FA e controlo de permissões por perfil em rotas da API e regras de negócio.
  * Suíte de testes unitários e de integração com **Vitest** (`tests/`).

---

## Arquitetura do Projeto

* `app/` — Rotas, páginas e *endpoints* da aplicação (Next.js App Router).
* `components/` — Componentes de interface, modais operacionais, clientes, wiki e contabilidade.
* `lib/` — Regras de domínio, *parsers* GDS/documentos, autenticação/RBAC, *helpers* financeiros e geração de extratos.
* `prisma/` — Esquema da base de dados (`prisma/schema.prisma`).
* `tests/` — Suíte de testes automatizados com **Vitest**.

---

## Como Executar Localmente

```bash
# 1. Instalar dependências
npm install

# 2. Criar ficheiro de ambiente de exemplo
cp .env.example .env.local

# 3. Verificar tipagem TypeScript (usa o binário local do projeto)
./node_modules/.bin/tsc --noEmit

# 4. Correr testes automatizados
./node_modules/.bin/vitest run

# 5. Iniciar servidor de desenvolvimento
npm run dev
```

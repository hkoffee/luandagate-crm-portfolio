"use client";
import { DADOS_EMPRESA, CONTAS_BANCARIAS_REAIS, TEXTOS_PADRAO_WIKI } from "@/lib/templatesOperacionais";
import SelectCustom from "@/components/SelectCustom";
import BarraSuperior from "@/components/BarraSuperior";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import TerminalGdsWiki, { OmniboxWikiGlobal } from "@/components/wiki/TerminalGdsWiki";
import { PLAYBOOKS_OFICIAIS, combinarPlaybooksHibridos, type PlaybookOperacional } from "@/lib/wiki-playbooks";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useToast } from "@/components/ToastProvider";
import MenuUtilizador from "@/components/MenuUtilizador";
import Notificacoes from "@/components/Notificacoes";

const Icons = {
  Hub: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
  Dashboard: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="7" height="9" x="3" y="3" rx="1" />
      <rect width="7" height="5" x="14" y="3" rx="1" />
      <rect width="7" height="9" x="14" y="12" rx="1" />
      <rect width="7" height="5" x="3" y="16" rx="1" />
    </svg>
  ),
  Pedidos: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M9 3v18" />
      <path d="M15 3v18" />
    </svg>
  ),
  Clientes: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  Tarefas: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 11 3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  ),
  Wiki: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z" />
      <path d="M6 6h10" />
      <path d="M6 10h10" />
    </svg>
  ),
  Bank: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m2 7 10-5 10 5" />
      <path d="M6 10v9" />
      <path d="M10 10v9" />
      <path d="M14 10v9" />
      <path d="M18 10v9" />
      <path d="M2 20h20" />
    </svg>
  ),
  Building: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="16" height="20" x="4" y="2" rx="2" ry="2" />
      <path d="M9 22v-4h6v4" />
      <path d="M8 6h.01" />
      <path d="M16 6h.01" />
      <path d="M12 6h.01" />
      <path d="M12 10h.01" />
      <path d="M12 14h.01" />
      <path d="M16 10h.01" />
      <path d="M16 14h.01" />
      <path d="M8 10h.01" />
      <path d="M8 14h.01" />
    </svg>
  ),
  Message: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  ),
  Globe: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
      <path d="M2 12h20" />
    </svg>
  ),
  Phone: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  ),
  Question: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </svg>
  ),
  Shield: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
    </svg>
  ),
  Wallet: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
      <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
      <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
    </svg>
  ),
  AlertTriangle: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  CheckCircle: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  ),
  ClipboardList: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="M12 11h4" />
      <path d="M12 16h4" />
      <path d="M8 11h.01" />
      <path d="M8 16h.01" />
    </svg>
  ),
  Copy: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  ),
  Search: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  ),
  Plane: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l6 5.5-3.5 3.5-3.5-1L1 17l4 4 1-1 1-3.5 3.5-3.5 5.5 6l1.2-.7c.4-.2.7-.6.6-1.1Z" />
    </svg>
  ),
  Terminal: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="4 17 10 11 4 5" />
      <line x1="12" x2="20" y1="19" y2="19" />
    </svg>
  ),
  WhatsApp: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.41a8.17 8.17 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24m4.52 11.66c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.13-1.06-.39-2.02-1.25-.75-.67-1.26-1.5-1.41-1.75-.15-.25-.02-.39.11-.51.11-.11.25-.29.37-.44.13-.14.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.56-1.34-.76-1.84-.2-.49-.4-.42-.56-.43h-.47c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1 0 1.24.9 2.44 1.03 2.61.13.17 1.78 2.71 4.3 3.8.6.26 1.07.41 1.44.53.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.11-.23-.17-.48-.3Z" />
    </svg>
  ),
};

// Dados institucionais e contas bancárias partilhados em lib/templatesOperacionais.ts

type ContatoDireto = {
  nome: string;
  email?: string;
  tel?: string;
};

type GrupoOperadora = {
  companhia: string;
  tipo: string;
  alerta?: string;
  telefones?: string[];
  contactos: ContatoDireto[];
};

const GRUPOS_CONTACTOS: GrupoOperadora[] = [
  {
    companhia: "TURKISH AIRLINES",
    tipo: "aerea",
    telefones: ["+244 900 000 000"],
    contactos: [
      { nome: "Alberto dos Santos", email: "demo@exemplo.ao" },
      { nome: "Operações Luanda", email: "demo@exemplo.ao" },
      { nome: "Marketing", email: "demo@exemplo.ao" },
      { nome: "Massungui Lasa", email: "demo@exemplo.ao" },
      { nome: "Operações Havana", email: "demo@exemplo.ao" },
      { nome: "Cabir Karanfil", email: "demo@exemplo.ao" },
    ],
  },
  {
    companhia: "TAAG LINHAS AÉREAS",
    tipo: "aerea",
    telefones: ["+244 900 000 000"],
    contactos: [
      { nome: "Help Desk Agências", email: "demo@exemplo.ao" },
      { nome: "Gestor de Contas", email: "demo@exemplo.ao" },
      { nome: "Cláudia Jacinto", email: "demo@exemplo.ao" },
      { nome: "Leopoldina Ribeiro", email: "demo@exemplo.ao" },
    ],
  },
  {
    companhia: "EMIRATES",
    tipo: "aerea",
    telefones: ["+244 225 800 020"],
    contactos: [
      { nome: "Suporte Agências Angola", email: "demo@exemplo.ao" },
      { nome: "Paulina Amoés (Emirates CTO)", email: "demo@exemplo.ao" },
      { nome: "Paulo Alexandre Correia (Sales Manager)", email: "demo@exemplo.ao" },
    ],
  },
  {
    companhia: "AIR FRANCE",
    tipo: "aerea",
    telefones: ["+244 900 000 000"],
    contactos: [
      { nome: "Help Desk Agências", email: "demo@exemplo.ao" },
      { nome: "Leandro Pinto", email: "demo@exemplo.ao" },
      { nome: "Vendas Online & Suporte", email: "demo@exemplo.ao" },
    ],
  },
  {
    companhia: "TAP AIR PORTUGAL",
    tipo: "aerea",
    telefones: ["+351 211 234 400", "+244 222 058 902"],
    contactos: [
      { nome: "Help Desk Agências", email: "demo@exemplo.ao" },
      { nome: "Balcão Luanda / Ticketing", email: "demo@exemplo.ao" },
    ],
  },
  {
    companhia: "SOUTH AFRICAN AIRWAYS (SAA)",
    tipo: "aerea",
    telefones: ["+244 900 000 000", "+244 900 000 000"],
    contactos: [
      { nome: "Reservas", email: "demo@exemplo.ao" },
      { nome: "Manuel Bumba", email: "demo@exemplo.ao" },
      { nome: "Apoio ao Cliente", email: "demo@exemplo.ao" },
    ],
  },
  {
    companhia: "AIRLINK",
    tipo: "aerea",
    telefones: ["+244 900 000 000"],
    contactos: [
      { nome: "M. Maurício (GSA Airlink)", email: "demo@exemplo.ao" },
    ],
  },
  {
    companhia: "LUFTHANSA GROUP & BRUSSELS AIRLINES",
    tipo: "aerea",
    alerta: "Escritório físico em Angola encerrado a 1 de Outubro de 2026. Atendimento exclusivo via canais de agência.",
    telefones: ["+244 226 42 55 02", "+49 221 29 19 10 61", "+244 226 42 55 64"],
    contactos: [
      { nome: "Apoio Agências de Viagem", email: "demo@exemplo.ao" },
      { nome: "Help Desk Luanda", email: "demo@exemplo.ao" },
    ],
  },
  {
    companhia: "ETHIOPIAN AIRLINES",
    tipo: "aerea",
    telefones: ["+244 222 310 328", "+244 900 000 000"],
    contactos: [
      { nome: "Vendas / Comercial", email: "demo@exemplo.ao" },
      { nome: "Administração Luanda", email: "demo@exemplo.ao" },
    ],
  },
  {
    companhia: "QATAR AIRWAYS",
    tipo: "aerea",
    telefones: ["+974 4023 0000"],
    contactos: [
      { nome: "Help Desk Regional", email: "demo@exemplo.ao" },
    ],
  },
  {
    companhia: "SABRE GDS",
    tipo: "gds",
    contactos: [
      { nome: "Gestor Demo (Assistant Manager)", email: "demo@exemplo.ao", tel: "+244 900 000 000" },
      { nome: "Técnico Demo (Tech Support)", email: "demo@exemplo.ao", tel: "+244 900 000 000" },
      { nome: "Suporte GDS (Demo)", tel: "+244 900 000 000" },
    ],
  },
  {
    companhia: "TRAVELPORT GDS",
    tipo: "gds",
    telefones: ["+244 222 390 100"],
    contactos: [
      { nome: "Contacto Comercial Demo", email: "demo@exemplo.ao", tel: "+244 900 000 000" },
      { nome: "Helpdesk Geral Angola", email: "demo@exemplo.ao" },
    ],
  },
  {
    companhia: "VFS GLOBAL (VISTOS)",
    tipo: "consular",
    telefones: ["+244 225 300 200"],
    contactos: [
      { nome: "Centro de Apoio Luanda", email: "demo@exemplo.ao" },
    ],
  },
];

const TABELA_SEGUROS = [
  { dias: 7, periodo: "7 DIAS", africaEuropa: 7000, africaEuropaTxt: "7.000,00", restoMundo: 10000, restoMundoTxt: "10.000,00" },
  { dias: 10, periodo: "10 DIAS", africaEuropa: 8000, africaEuropaTxt: "8.000,00", restoMundo: 12000, restoMundoTxt: "12.000,00" },
  { dias: 15, periodo: "15 DIAS", africaEuropa: 10000, africaEuropaTxt: "10.000,00", restoMundo: 15000, restoMundoTxt: "15.000,00" },
  { dias: 21, periodo: "21 DIAS", africaEuropa: 13000, africaEuropaTxt: "13.000,00", restoMundo: 18000, restoMundoTxt: "18.000,00" },
  { dias: 30, periodo: "30 DIAS", africaEuropa: 15000, africaEuropaTxt: "15.000,00", restoMundo: 20000, restoMundoTxt: "20.000,00" },
  { dias: 45, periodo: "45 DIAS", africaEuropa: 23000, africaEuropaTxt: "23.000,00", restoMundo: 23000, restoMundoTxt: "23.000,00" },
  { dias: 60, periodo: "60 DIAS", africaEuropa: 25000, africaEuropaTxt: "25.000,00", restoMundo: 25000, restoMundoTxt: "25.000,00" },
  { dias: 91, periodo: "91 DIAS", africaEuropa: 30000, africaEuropaTxt: "30.000,00", restoMundo: 30000, restoMundoTxt: "30.000,00" },
  { dias: 180, periodo: "180 DIAS", africaEuropa: 40000, africaEuropaTxt: "40.000,00", restoMundo: 40000, restoMundoTxt: "40.000,00" },
  { dias: 365, periodo: "365 DIAS", africaEuropa: 60000, africaEuropaTxt: "60.000,00", restoMundo: 60000, restoMundoTxt: "60.000,00" },
];

const REQUISITOS_VISTOS = [
  {
    pais: "Portugal / Espaço Schengen",
    codigoISO: "PT",
    canalBadge: "VFS Global",
    precoCurto: "50.000 Kz",
    precoDetalheCurto: "+ 250k agend. + 93.600 Kz análise + seg.",
    exigeSeguro: true,
    links: [
      { label: "VFS Global Portugal (Angola)", url: "https://visa.vfsglobal.com/ago/pt/prt" },
      { label: "Portal Oficial E-Visa Portugal", url: "https://pedidodevistos.mne.gov.pt/" },
      { label: "Consulado Geral de Portugal em Luanda", url: "https://luanda.consuladoportugal.mne.gov.pt/" },
    ],
    regiao: "schengen",
    tipo: "Visto de Turismo (Schengen — Consulado Geral de Portugal)",
    resumoPreco: "Serviço: 50.000 Kz · Agendamento: 250.000 Kz · Análise: 93.600 Kz + Seguro",
    validadePassaporte: "Válido > 3 meses após a data de saída prevista de Schengen + 2 páginas em branco",
    custos: [
      "Taxa de Serviço da Agência: 50.000 Kz por pessoa (preparação da documentação e suporte ao processo)",
      "Taxa de Agendamento: 250.000 Kz",
      "Taxa de Análise (Embaixada/Consulado) — Adultos: 93.600 Kz · Crianças 6 a 12 anos: 46.800 Kz · Menores de 6 anos e familiares UE/EEE/Suíça: Isentos",
      "Seguro Médico de Viagem Schengen 30.000€ (cobrado separadamente): 7.000 Kz (7d) a 25.000 Kz (60d)",
    ],
    requisitosCliente: [
      "Uma fotografia recente tamanho 3x4, sem óculos e com fundo branco.",
      "Passaporte com pelo menos 2 páginas em branco, válido por mais de 3 meses após a data de saída prevista do espaço Schengen.",
      "Angolanos: Bilhete de Identidade válido > 3 meses após a saída prevista. Estrangeiros: Visto de trabalho/residência válido > 3 meses após a saída (dupla nacionalidade Schengen + Angola não pode pedir visto).",
      "Cartão original de vacina internacional (febre amarela) + cópia de visto Schengen anterior (se tiver).",
      "Comprovativo de meios de subsistência: Declaração de serviço original com função e salário (< 6 meses; se conta própria, declaração assinada pelo próprio) + recibos dos últimos 3 meses OU extrato bancário original e carimbado dos últimos 3 meses.",
      "Se não dispuser de meios/alojamento próprios: Termo de responsabilidade (minuta aprovada) com assinatura reconhecida (Notário/Consulado/Advogado), ID/título de residência, comprovativo de alojamento e prova financeira.",
      "Saída de Menores: Termo assinado por ambos os pais (se viajar com terceiros) ou autorização do outro progenitor (se viajar com um dos pais) + Declaração de frequência escolar do ano letivo corrente + Original do assento de nascimento — TODOS LEGALIZADOS NO MIREX DE ANGOLA (e embaixada de origem se menor estrangeiro).",
    ],
    requisitosAgencia: [
      "Formulário Schengen preenchido.",
      "Cópia das folhas principais do passaporte, fotocópia do B.I. e cópia da vacina internacional (febre amarela).",
      "Reserva da passagem aérea com destino a Portugal e reserva de hotel confirmada.",
      "Apólice de seguro médico de viagem válido dentro da área Schengen com cobertura de 30.000€ (cobrada separadamente).",
    ],
    blindagem: [
      "1. Dupla Nacionalidade Proibida: Cidadãos que possuam simultaneamente passaporte de Estado Schengen e passaporte angolano não podem solicitar visto Schengen.",
      "2. Legalização Obrigatória de Menores: Todos os documentos de menores (autorização parental, declaração escolar e assento de nascimento) têm de estar legalizados no MIREX de Angola.",
      "3. Termo de Responsabilidade: Se o anfitrião residir em Angola, reconhecimento em Notário ou Consulado + declaração/recibos/extratos 3 meses + alojamento em Portugal; se residir em Schengen, reconhecimento em Notário, Advogado ou Consulado + ID/título de residência + comprovativo de alojamento.",
      "4. Presencialidade e Não Reembolso: O pedido é presencial, a recusa não dá direito a reembolso dos emolumentos e falsas declarações implicam recusa/anulação e ação judicial.",
    ],
    alerta: "Taxa Serviço: 50.000 Kz · Agendamento: 250.000 Kz · Análise: 93.600 Kz (adulto) / 46.800 Kz (6–12 anos). Documentos de menores exigem legalização no MIREX.",
  },
  {
    pais: "Espanha",
    precoCurto: "50.000 Kz",
    precoDetalheCurto: "+ 90 € consular + seguro",
    codigoISO: "ES",
    canalBadge: "Consulado",
    exigeSeguro: true,
    links: [{"label":"Embaixada de Espanha em Luanda","url":"https://www.exteriores.gob.es/Embajadas/luanda"},{"label":"BLS / Agendamento Espanha","url":"https://www.exteriores.gob.es/Embajadas/luanda/es/ServiciosConsulares/Paginas/Consular/Visados-Schengen.aspx"}],
    regiao: "schengen",
    tipo: "Visto de Turismo (Schengen)",
    resumoPreco: "Serviço: 50.000 Kz · Consular: 90 € (45 € crianças) + Seguro",
    validadePassaporte: "Mínimo 3 meses após regresso + 2 páginas livres",
    custos: [
      "Taxa Serviço Agência: 50.000 Kz",
      "Taxa Consular: 90 € (adultos) / 45 € (crianças 6–12) · Isento < 6 anos",
      "Seguro Viagem Schengen (Emitido pela Luandagate): 7.000 Kz (7d) a 25.000 Kz (60d) — ver tabela de seguros",
    ],
    requisitosCliente: [
      "Passaporte original (emitido há < 10 anos) + BI angolano ou residência legal.",
      "1 foto tipo passe recente (fundo branco).",
      "Extratos bancários carimbados dos últimos 3 meses + 3 recibos de salário + Declaração de serviço.",
      "OBRIGATÓRIO: Comprovativo de pagamento de hotel 100% PAGO (fatura/recibo ou extrato de débito).",
      "Cartão original de vacina da Febre Amarela.",
      "Menores: Assento de nascimento + termo de autorização notariado + MIREX.",
    ],
    requisitosAgencia: [
      "Preenchimento do formulário nacional/Schengen de Espanha e conferência documental completa.",
      "Elaboração do roteiro turístico dia a dia detalhado (cidades, datas, transportes e atrações) em PDF.",
      "Emissão da reserva de voos ida/regresso e da Apólice de Seguro Schengen (30.000€) pela tabela da agência.",
      "Digitalização e tiragem de todas as cópias de passaporte, BI, vacina e comprovativos de pagamento.",
    ],
    blindagem: [
      "1. Cópias e Prints Obrigatórios: Cópia de TODAS as páginas utilizadas do passaporte (não apenas a biográfica) + cópia frente/verso do BI + cópia da vacina Febre Amarela + print da reserva aérea GDS + fatura/recibo de hotel pago + print do roteiro dia a dia + apólice de seguro.",
      "2. Regra de Ouro do Hotel: Espanha recusa reservas 'pagar no local'. Garantir que o voucher tem o nome do requerente, datas exatas dos voos e carimbo/recibo de liquidação.",
      "3. Coerência do Roteiro: Cada noite indicada no roteiro em PDF deve corresponder exatamente à cidade do voucher do hotel pago.",
      "4. Ordem da Pasta: Formulário assinado → Passaporte + cópias integrais → Seguro Schengen → Reserva de Voo → Voucher Hotel Pago + Roteiro → Meios Financeiros (Declaração + Recibos + Extratos) → Cópias BI/Vacina.",
    ],
    alerta: "Reserva de hotel sem pagamento confirmado fragiliza o processo e leva a recusas.",
  },
  {
    pais: "França",
    precoCurto: "50.000 Kz",
    precoDetalheCurto: "+ 90 € consular + seguro",
    codigoISO: "FR",
    canalBadge: "France-Visas",
    exigeSeguro: true,
    links: [{"label":"Portal Oficial France-Visas","url":"https://france-visas.gouv.fr/"},{"label":"Embaixada de França em Angola","url":"https://ao.ambafrance.org/"}],
    regiao: "schengen",
    tipo: "Visto de Turismo (Schengen)",
    resumoPreco: "Serviço: 50.000 Kz · Consular: 90 € (45 € crianças) + Seguro",
    validadePassaporte: "Mínimo 3 meses após regresso + 2 páginas livres",
    custos: [
      "Taxa Serviço Agência: 50.000 Kz",
      "Taxa Consular: 90 € (adultos) / 45 € (crianças 6–12) · Isento < 6 anos",
      "Seguro Viagem Schengen (Emitido pela Luandagate): 7.000 Kz (7d) a 25.000 Kz (60d) — ver tabela de seguros",
    ],
    requisitosCliente: [
      "Passaporte original (emitido há < 10 anos) + BI ou título de residência legal.",
      "1 foto 3,5x4,5 cm recente (fundo claro, sem óculos).",
      "Meios financeiros: Declaração de serviço + 3 últimos recibos de vencimento + extratos bancários carimbados (3 meses).",
      "Alojamento: Reserva de hotel confirmada OU original da 'Attestation d'Accueil' (se ficar em casa de anfitrião).",
      "Cartão de vacina da Febre Amarela + Menores: Autorização notariada + MIREX + Assento.",
    ],
    requisitosAgencia: [
      "Criação de conta e preenchimento integral na plataforma oficial France-Visas + impressão do formulário e recibo.",
      "Emissão das reservas de voo ida/regresso e da Apólice de Seguro Schengen (30.000€) pela tabela da agência.",
      "Tiragem de cópias do passaporte (biográfica + vistos anteriores), BI, vacina e organização da pasta.",
    ],
    blindagem: [
      "1. Prints Obrigatórios France-Visas: Imprimir o Formulário France-Visas completo + a folha 'Récépissé de demande de visa' (recibo com código de barras) e assinar nos 2 campos finais.",
      "2. Cópias Obrigatórias: Página biográfica do passaporte + todas as páginas com vistos/carimbos + cópia do BI + cópia da vacina + reserva aérea + hotel/Attestation d'Accueil + apólice de seguro.",
      "3. Cálculo de Meios Financeiros: Conferir se o saldo bancário cobre no mínimo 65€/dia (com hotel pago) ou 120€/dia (sem hotel pré-pago) multiplicado pelo total de dias da viagem.",
      "4. Anfitrião em França: Se usar 'Attestation d'Accueil', exigir o documento ORIGINAL em papel emitido pela Mairie francesa (cópia simples não é aceite no balcão).",
    ],
  },
  {
    pais: "Alemanha",
    precoCurto: "50.000 Kz",
    precoDetalheCurto: "+ 90 € consular + seguro",
    codigoISO: "DE",
    canalBadge: "VIDEX",
    exigeSeguro: true,
    links: [{"label":"Formulário Online VIDEX","url":"https://videx.diplo.de/"},{"label":"Embaixada da Alemanha em Luanda","url":"https://luanda.diplo.de/ao-pt"}],
    regiao: "schengen",
    tipo: "Curta Duração - Turismo / Visita Privada",
    resumoPreco: "Serviço: 50.000 Kz · Consular: 90 € (45 € crianças) + Seguro",
    validadePassaporte: "Mínimo 3 meses após regresso + 2 páginas livres",
    custos: [
      "Taxa Serviço Agência: 50.000 Kz",
      "Taxa Consular: 90 € (adultos) / 45 € (crianças 6–12) · Isento < 6 anos",
      "Seguro Viagem Schengen (Emitido pela Luandagate): 7.000 Kz (7d) a 25.000 Kz (60d) — ver tabela de seguros",
    ],
    requisitosCliente: [
      "Passaporte original + BI angolano ou título de residência.",
      "1 foto biométrica recente (35x45 mm, fundo branco).",
      "Extratos bancários carimbados dos últimos 3 meses + 3 recibos + Declaração de serviço OU original do 'Verpflichtungserklärung' (patrocínio na Alemanha).",
      "Carta convite assinada do anfitrião (com cópia do passaporte/ID alemão) ou reserva de hotel.",
      "Cartão de vacina Febre Amarela + Menores: Autorização de ambos os pais com Notário + MIREX.",
    ],
    requisitosAgencia: [
      "Preenchimento online do formulário oficial VIDEX, validação do QR Code e impressão.",
      "Emissão das reservas de voo ida/regresso e da Apólice de Seguro Schengen (30.000€) pela tabela da agência.",
      "Tiragem de cópias do passaporte, BI, vacina e montagem completa do processo.",
    ],
    blindagem: [
      "1. Prints e Cópias Obrigatórios: Formulário VIDEX impresso com QR Code legível na última página + 2 cópias da página biográfica do passaporte + cópia de vistos Schengen anteriores + cópia do BI + print da reserva aérea + voucher hotel/carta convite + apólice de seguro.",
      "2. Regra do QR Code VIDEX: Nunca rasurar ou alterar à mão o formulário impresso; se houver qualquer erro de nome ou data, gerar novo PDF no VIDEX e reimprimir.",
      "3. Patrocínio Formal: Na visita privada com 'Verpflichtungserklärung', incluir o documento ORIGINAL emitido pelo Ausländerbehörde alemão + 1 cópia para o arquivo.",
      "4. Antecedência: Agendar e submeter com mínimo de 45 dias antes do embarque (prazo de análise consular de 15 a 60 dias).",
    ],
    alerta: "Prazo médio entre 15 e 60 dias. O patrocinador na Alemanha trata o termo junto às autoridades locais.",
  },
  {
    pais: "Brasil",
    codigoISO: "BR",
    canalBadge: "VFS + Embaixada",
    precoCurto: "50.000 Kz",
    precoDetalheCurto: "+ 450k agend. + 216k Kz análise + seg.",
    exigeSeguro: true,
    links: [
      { label: "Formulário Oficial SCEDV Brasil", url: "https://formulario-mre.serpro.gov.br/" },
      { label: "VFS Global Brasil (Angola)", url: "https://visa.vfsglobal.com/ago/pt/bra" },
      { label: "Embaixada do Brasil em Luanda", url: "https://www.gov.br/mre/pt-br/embaixada-luanda" },
    ],
    regiao: "americas_asia",
    tipo: "Visto de Visita (VIVIS — Turismo até 90 dias)",
    resumoPreco: "Serviço: 50.000 Kz · Agendamento: 450.000 Kz · Análise: 216.000 Kz (Angolanos) + Seguro",
    validadePassaporte: "Validade que ultrapasse em 6 meses a data de finalização da viagem + 2 páginas em branco",
    custos: [
      "Taxa de Serviço da Agência: 50.000 Kz por pessoa (preparação de documentos e acompanhamento do processo)",
      "Taxa de Agendamento: 450.000 Kz",
      "Taxa de Análise (Embaixada) — Angolanos (visto 2 anos): 216.000 Kz · Outras nacionalidades (exceto EUA/Austrália): 96.000 Kz (pago na VFS exclusivamente via TPA Multicaixa)",
      "Apólice de Seguro Médico de Viagem (cobrado separadamente): 10.000 Kz (7d) a 25.000 Kz (60d)",
    ],
    requisitosCliente: [
      "Passaporte com nome atualizado, pelo menos 2 páginas em branco e validade superior a 6 meses após a data de finalização da viagem.",
      "Angolanos: Bilhete de Identidade com vigência > 6 meses (ou documento com filiação/certidão). Estrangeiros: Visto de trabalho/residência com vigência > 6 meses.",
      "Fotografia recente tamanho 3x4 cm, fundo branco/claro, de frente e sem óculos + Cartão original de vacina internacional (febre amarela).",
      "Declaração de Serviço assinada pelo empregador, endereçada à Embaixada (nome, função e salário mensal), COM FIRMA RECONHECIDA EM NOTÁRIO ANGOLANO E AUTENTICADA PELO MIREX.",
      "Extrato bancário dos últimos 3 meses carimbado pelo banco comprovando a renda declarada (se houver divergência, juntar carta explicativa da origem dos fundos reconhecida em notário e autenticada pelo MIREX).",
      "Empresário ou trabalhador do setor privado: Cópia do Alvará de Funcionamento e do Diário da República da empresa.",
      "Se viagem paga por terceiros: Termo de responsabilidade financeira reconhecido em notário e autenticado pelo MIREX (ou carta-convite brasileira com assinatura Gov.br / firma reconhecida em cartório no Brasil enviada em original).",
      "Saída de Menores: Termo assinado por ambos os pais (se viajar sem os pais) ou autorização do progenitor que não viaja com itinerário e cópia do documento/visto do acompanhante + Original do assento de nascimento — LEGALIZADOS NO MIREX DE ANGOLA (ou assinatura Gov.br se um dos pais estiver no Brasil).",
    ],
    requisitosAgencia: [
      "Formulário SCEDV preenchido e carta de exposição de motivos.",
      "Cópia das folhas principais do passaporte, fotocópia do B.I. e cópia da vacina internacional (febre amarela).",
      "Reserva de passagem aérea com destino ao Brasil e reserva de hotel.",
      "Apólice de seguro médico de viagem válido (cobrado separadamente).",
    ],
    blindagem: [
      "1. Regra de Ouro Notário + MIREX: A Declaração de Serviço, eventuais cartas explicativas de extrato bancário, termos de responsabilidade financeira e autorizações de menores TÊM de ter firma reconhecida em Notário angolano E autenticação do MIREX.",
      "2. Setor Privado e Empresários: Exigir sempre cópia do Alvará de Funcionamento e do Diário da República da empresa privada, mesmo para trabalhadores por conta de outrem.",
      "3. Pagamento Exclusivo via Multicaixa (TPA) na VFS: A taxa de análise (216.000 Kz angolanos / 96.000 Kz outras nacionalidades) paga-se exclusivamente com cartão Multicaixa (TPA) na VFS — não aceitam dinheiro, transferência nem depósito.",
      "4. Processos Familiares: Submeter processos de familiares em conjunto para tramitação simultânea.",
    ],
    alerta: "Taxa Serviço: 50.000 Kz · Agendamento: 450.000 Kz · Análise: 216.000 Kz (angolanos). Declaração de serviço e termos exigem Notário + MIREX.",
  },
  {
    pais: "Emirados Árabes Unidos (Dubai)",
    codigoISO: "AE",
    canalBadge: "100% Digital",
    precoCurto: "180.000 AOA",
    precoDetalheCurto: "30d Única · 60d: 250k · Múltiplas: 330k/380k",
    exigeSeguro: false,
    links: [
      { label: "Portal ICP Smart Services (EAU)", url: "https://smartservices.icp.gov.ae/" },
      { label: "Portal GDRFA Dubai", url: "https://www.gdrfad.gov.ae/en" },
    ],
    regiao: "africa_oriente",
    tipo: "Visto de Turismo (e-Visa — Entrada Única ou Múltiplas)",
    resumoPreco: "Tudo Incluído: 180.000 AOA (30d) · 250.000 AOA (60d) · Múltiplas: 330k/380k",
    validadePassaporte: "Mínimo 6 meses à data da viagem + BI/Visto com vigência > 6 meses",
    custos: [
      "Entrada Única — 30 dias: 180.000 AOA (Tudo incluído)",
      "Entrada Única — 60 dias: 250.000 AOA (Tudo incluído)",
      "Entradas Múltiplas — 30 dias: 330.000 AOA (Tudo incluído)",
      "Entradas Múltiplas — 60 dias: 380.000 AOA (Tudo incluído)",
    ],
    requisitosCliente: [
      "Uma fotografia digital recente com fundo branco (alta resolução, rosto frontal sem óculos).",
      "Passaporte (cópia digitalizada nítida a cores da Capa e da página de Dados Biográficos).",
      "Para passageiros angolanos: Bilhete de Identidade com vigência superior a 6 meses.",
      "Para estrangeiros residentes em Angola: Visto de trabalho ou residência com vigência superior a 6 meses.",
      "Bilhete de passagem (caso já tenha) ou indicação exata das datas previstas de viagem.",
      "Viagem com Menores: Se não viajar com os progenitores, termo assinado por ambos os pais autorizando a saída e mencionando o acompanhante; se acompanhado por apenas um progenitor, declaração de autorização do outro progenitor + Original do Assento de Nascimento.",
    ],
    requisitosAgencia: [
      "Submissão 100% eletrónica no sistema oficial de imigração dos EAU (ICP / GDRFA) sem deslocação presencial.",
      "Validação do enquadramento biométrico da fotografia e resolução do scan do passaporte e BI.",
      "Emissão e envio do e-Visa em PDF ao passageiro no prazo de 3 a 5 dias úteis.",
    ],
    blindagem: [
      "1. Regra dos 45 Dias entre Viagens: Não é possível solicitar novo visto dos EAU até decorrerem 45 dias após a última saída dos Emirados Árabes Unidos.",
      "2. Prazo e Não Reembolso: O tempo de processamento oficial é de 3 a 5 dias úteis e os valores não são reembolsáveis em caso de rejeição.",
      "3. Permanência Além do Prazo (Overstay): Permanecer além do tempo autorizado implica multas diárias elevadas, custos de extensão e sanções legais locais.",
      "4. Cópia da Capa do Passaporte: Incluir sempre o scan da capa exterior do passaporte além da página biográfica e do BI com mais de 6 meses de validade.",
    ],
    alerta: "Processamento de 3 a 5 dias úteis. Valores não reembolsáveis. Não se pode solicitar novo visto até 45 dias após a última saída dos EAU.",
  },
  {
    pais: "China",
    precoCurto: "50.000 Kz",
    precoDetalheCurto: "+ 94.000 Kz CVASC + seg.",
    codigoISO: "CN",
    canalBadge: "CVASC",
    exigeSeguro: true,
    links: [{"label":"Centro de Vistos CVASC Luanda","url":"https://www.visaforchina.cn/LAD3_PT/"},{"label":"Embaixada da China em Angola","url":"http://ao.china-embassy.gov.cn/por/"}],
    regiao: "americas_asia",
    tipo: "Turismo - Categoria L (Curta Duração)",
    resumoPreco: "Taxa CVASC: 94.000 Kz (+ consular) + Serviço Agência + Seguro",
    validadePassaporte: "Mínimo 6 meses + 2 páginas ADJACENTES em branco",
    custos: [
      "Taxa de Serviço Regular CVASC Luanda: 94.000 Kz (+ taxa consular conforme entradas)",
      "Taxa Serviço Agência: Conforme complexidade",
      "Seguro Viagem Internacional (Emitido pela Luandagate): 10.000 Kz (7d) a 25.000 Kz (60d)",
      "Prazo Médio: ~1 Semana",
    ],
    requisitosCliente: [
      "Passaporte original com validade ≥ 6 meses e 2 páginas ADJACENTES em branco.",
      "1 foto colorida recente (48x33 mm, fundo branco, orelhas visíveis, sem óculos nem roupa branca).",
      "BI angolano ou Título de residência legal em Angola.",
      "Histórico de vistos chineses anteriores (passaporte antigo, se aplicável).",
      "Convite oficial na China OU comprovativo de alojamento para todo o período.",
    ],
    requisitosAgencia: [
      "Preenchimento do formulário online no portal CVASC Luanda e impressão do formulário + folha de confirmação.",
      "Emissão da reserva de voo ida/volta, reservas de hotel + itinerário e Apólice de Seguro Internacional.",
      "Tiragem de cópias do passaporte (biográfica + vistos chineses anteriores), BI e montagem da pasta.",
    ],
    blindagem: [
      "1. Conferência Física das Páginas: Abrir o passaporte e confirmar que existem 2 páginas inteiras em branco LADO A LADO (frente e verso não conta como adjacente).",
      "2. Prints e Cópias Obrigatórios: Formulário CVASC completo impresso + página de confirmação assinada + cópia da página biográfica do passaporte + cópia de vistos chineses anteriores + cópia do BI + print da reserva aérea + vouchers de hotel + apólice de seguro.",
      "3. Rigor na Fotografia (48x33 mm): O sistema CVASC rejeita fotos com sombra, brincos, óculos ou camisola branca — validar antes do cliente ir ao centro.",
      "4. Coerência de Datas: As noites de hotel têm de cobrir desde o dia de chegada à China até ao dia de partida sem lacunas.",
    ],
  },
  {
    pais: "África do Sul",
    precoCurto: "200.000 Kz",
    precoDetalheCurto: "Pacote tudo incluído",
    codigoISO: "ZA",
    canalBadge: "VFS Global",
    exigeSeguro: true,
    links: [{"label":"VFS Global África do Sul (Luanda)","url":"https://visa.vfsglobal.com/ago/pt/zaf"},{"label":"Department of Home Affairs (DHA)","url":"http://www.dha.gov.za/"}],
    regiao: "africa_oriente",
    tipo: "Short Term Visa (Turismo / Visita)",
    resumoPreco: "Pacote Tudo Incluído: 200.000 Kz (Sem custos extras)",
    validadePassaporte: "Mínimo 30 dias após a saída + 2 páginas livres",
    custos: [
      "Pacote Completo Agência (Tudo Incluído): 200.000 Kz",
      "Sem custos adicionais para o cliente (inclui taxas VFS/consulares, seguro e assessoria)",
      "Prazo Médio: ~1 Semana",
    ],
    requisitosCliente: [
      "Passaporte original válido (≥ 30 dias pós saída + 2 páginas livres) + 1 foto 45x35 mm.",
      "Cartão original de vacina da Febre Amarela + BI.",
      "Extrato bancário dos últimos 3 meses com saldo mínimo de 100.000 Kz (carimbado e assinado pelo banco).",
      "3 últimos recibos de salário + Declaração de serviço.",
      "Se visita familiar/amigos: Carta de chamada autenticada do anfitrião (se não ficar em hotel).",
      "Menores: Termos em inglês autenticados em Notário + MIREX + Assento de nascimento.",
    ],
    requisitosAgencia: [
      "Preenchimento do formulário oficial DHA-84 em inglês e agendamento no centro VFS Global (Edifício Vernon, Av. de Portugal).",
      "Redação em inglês da Declaração de Viagem ('Cover Letter / Travel Declaration') e dos termos de responsabilidade.",
      "Emissão da reserva aérea ida/volta, reserva de hotel confirmada e Apólice de Seguro de Viagem (tabela África/Europa).",
      "Liquidação integral das taxas VFS/consulares incluídas no pacote de 200.000 Kz e tiragem de todas as cópias.",
    ],
    blindagem: [
      "1. Cópias e Prints Obrigatórios: Formulário DHA-84 preenchido em inglês + 2 cópias da página biográfica do passaporte + cópia do BI + cópia do Cartão de Febre Amarela + print da reserva aérea + reserva de hotel + apólice de seguro + Cover Letter em inglês assinada pelo cliente.",
      "2. Regra Bancária Inegociável: Conferir página por página do extrato bancário — TODAS as folhas têm de ter carimbo e assinatura do banco e o saldo final tem de ser ≥ 100.000 Kz.",
      "3. Idioma do Processo: Nenhum documento de apoio da agência pode ir em português; garantir que carta de viagem, itinerário e termos estão 100% em inglês.",
      "4. Liquidação Interna: Receber os 200.000 Kz do cliente e efetuar o pagamento das taxas VFS/Consulares via Multicaixa no balcão do Edifício Vernon (sem cobrar mais nada ao cliente).",
    ],
    alerta: "Valor fechado de 200.000 Kz pago pelo cliente à agência — não necessita pagar mais nenhuma taxa no centro de vistos.",
  },
  {
    pais: "Angola",
    precoCurto: "150.000 Kz",
    precoDetalheCurto: "Pacote tudo incluído",
    codigoISO: "AO",
    canalBadge: "evisa.ao",
    exigeSeguro: false,
    links: [{"label":"Portal Oficial SME Angola (e-Visa)","url":"https://evisa.ao/"},{"label":"Serviço de Migração e Estrangeiros (SME)","url":"https://www.sme.gov.ao/"}],
    regiao: "africa_oriente",
    tipo: "Entrada de Estrangeiros (e-Visa / Visto de Turismo)",
    resumoPreco: "Pacote Tudo Incluído: 150.000 Kz (99 países isentos)",
    validadePassaporte: "Mínimo 6 meses de validade à entrada",
    custos: [
      "Pacote Completo Agência (Tudo Incluído): 150.000 Kz",
      "Sem custos adicionais para o cliente na fronteira ou portal SME",
      "Isenção Oficial (DP 189/23): 99 países isentos até 30 dias/entrada",
      "Prazo Médio e-Visa SME: Até 3 dias úteis (72h)",
    ],
    requisitosCliente: [
      "Cópia digitalizada nítida da página biográfica do passaporte (validade ≥ 6 meses).",
      "1 foto digital tipo passe com fundo branco.",
      "Certificado Internacional de Vacinação (Febre Amarela).",
      "Se alojado em casa particular: Carta de chamada assinada com morada completa e cópia do BI/Cartão de Residência do anfitrião.",
      "Extrato bancário recente demonstrando meios de subsistência.",
    ],
    requisitosAgencia: [
      "Triagem imediata de nacionalidade (verificar se o passaporte está na lista dos 99 países isentos pelo DP 189/23).",
      "Para países sujeitos a visto: submissão integral no portal oficial https://evisa.ao/, emissão de reserva aérea ida/volta e reserva de hotel.",
      "Liquidação completa incluída no pacote de 150.000 Kz (sem qualquer taxa adicional para o cliente).",
      "Download e envio da Pré-Autorização de Entrada (e-Visa) + instruções de embarque ao passageiro.",
    ],
    blindagem: [
      "1. Passo Zero — Triagem DP 189/23: Antes de abrir processo pago, conferir a nacionalidade. Cidadãos de 99 países (Portugal, Brasil, UE, EUA, China, Reino Unido, África do Sul, Moçambique, Cabo Verde, etc.) entram SEM VISTO e SEM CUSTO até 30 dias por entrada.",
      "2. Upload Digital no Portal SME (Nacionalidades Sujeitas): Digitalizar em alta qualidade (PDF/JPG leve < 2MB) o passaporte, foto fundo branco, certificado Febre Amarela, bilhete ida/volta, reserva de hotel (ou carta de chamada com morada detalhada) e extrato bancário.",
      "3. Conferência da Morada em Angola: O SME recusa pedidos com morada vaga ('Luanda'); garantir município, bairro, rua e telefone angolano ativo no formulário.",
      "4. Pacote Fechado 150.000 Kz: Cobrar 150.000 Kz à agência e entregar o e-Visa aprovado ao cliente sem custos extras.",
    ],
    alerta: "Para nacionalidades sujeitas a visto, o cliente paga apenas 150.000 Kz à agência (tudo incluído, sem taxas extras). Cidadãos de 99 países (Portugal, Brasil, UE, EUA, China, etc.) têm isenção gratuita até 30 dias por entrada.",
  },
  {
    pais: "Estados Unidos (EUA)",
    precoCurto: "250.000 Kz",
    precoDetalheCurto: "Pacote tudo incluído",
    codigoISO: "US",
    canalBadge: "Entrevista",
    exigeSeguro: true,
    links: [
      { label: "Formulário Oficial DS-160", url: "https://ceac.state.gov/genniv/" },
      { label: "Agendamento Vistos EUA (Angola)", url: "https://ais.usvisa-info.com/pt-ao/niv" },
      { label: "Embaixada dos EUA em Luanda", url: "https://ao.usembassy.gov/pt/" },
    ],
    regiao: "americas_asia",
    tipo: "Turismo / Negócios (B1/B2)",
    resumoPreco: "Pacote Completo Agência: 250.000 Kz (Tudo Incluído)",
    validadePassaporte: "Mínimo 6 meses após a estadia prevista",
    custos: [
      "Pacote Completo Agência (Tudo Incluído): 250.000 Kz",
      "Inclui taxa consular MRV ($185 USD), preenchimento DS-160, criação de perfil e agendamento da entrevista",
      "Seguro Viagem Internacional (Opcional/Recomendado Luandagate): 10.000 Kz (7d) a 25.000 Kz (60d)",
    ],
    requisitosCliente: [
      "Passaporte válido (≥ 6 meses) + passaportes antigos com vistos EUA anteriores.",
      "1 fotografia digital e física 5x5 cm (600x600 px, fundo branco, tirada há < 6 meses, sem óculos).",
      "Comprovativos financeiros e vínculos em Angola: Declaração de serviço, 3 últimos recibos, extratos bancários (3–6 meses), registo comercial (se sócio) ou declaração escolar.",
      "Dados completos de contacto, histórico profissional/académico dos últimos 5 anos e morada de estadia nos EUA.",
    ],
    requisitosAgencia: [
      "Preenchimento detalhado do formulário DS-160 em inglês e emissão da folha de confirmação com código de barras.",
      "Criação da conta no portal oficial de agendamento, liquidação da taxa MRV ($185 USD) incluída nos 250.000 Kz e marcação da entrevista na Embaixada (Rua Houari Boumedienne, Miramar).",
      "Preparação do dossiê de suporte e briefing pré-entrevista com o passageiro.",
    ],
    blindagem: [
      "1. Regra de Ouro do DS-160: Guardar o 'Application ID' (AA00...) logo no início e gravar a cada página. Todos os dados (datas de emprego, viagens nos últimos 5 anos, redes sociais e contactos) têm de coincidir 100% com o que o cliente vai responder verbalmente ao cônsul.",
      "2. Fotografia 5x5 cm (600x600 px): Validar no testador oficial do DS-160 antes de submeter; fotos recortadas ou com sombras na parede são recusadas na portaria da Embaixada.",
      "3. Prints Obrigatórios para a Entrevista: Folha de confirmação do DS-160 (com código de barras nítido) + Folha de confirmação do agendamento + Recibo de pagamento MRV + Passaportes atual e anteriores.",
      "4. Dica de Redução de Custos e Recusas: Para visto B1/B2 dos EUA NÃO comprar bilhete de avião nem pagar hotel antes da aprovação — apresentar apenas plano de viagem coerente e focar na prova de vínculos fortes em Angola.",
    ],
    alerta: "Valor fechado de 250.000 Kz cobrado pela agência (tudo incluído). Não comprar bilhete emitido antes da entrevista consular.",
  },
  {
    pais: "Reino Unido (UK)",
    precoCurto: "420.000 Kz",
    precoDetalheCurto: "Pacote tudo incluído",
    codigoISO: "GB",
    canalBadge: "GOV.UK + VFS",
    exigeSeguro: true,
    links: [
      { label: "Aplicação Online Oficial GOV.UK", url: "https://www.gov.uk/standard-visitor/apply-standard-visitor-visa" },
      { label: "Centro de Biometria Luanda (VFS)", url: "https://visa.vfsglobal.com/ago/en/gbr" },
    ],
    regiao: "schengen",
    tipo: "Standard Visitor Visa (Turismo / Visita até 6 meses)",
    resumoPreco: "Pacote Completo Agência: 420.000 Kz (Tudo Incluído)",
    validadePassaporte: "Válido durante toda a estadia + 1 página livre",
    custos: [
      "Pacote Completo Agência (Tudo Incluído): 420.000 Kz",
      "Inclui taxa oficial GOV.UK (£127), agendamento biométrico em Luanda, traduções de apoio e assessoria completa",
      "Seguro Viagem Europa/UK (Emitido pela Luandagate): 7.000 Kz (7d) a 25.000 Kz (60d)",
    ],
    requisitosCliente: [
      "Passaporte original válido (e passaportes anteriores para histórico de viagens).",
      "Extratos bancários dos últimos 6 meses com origem clara e regular dos rendimentos.",
      "Declaração de serviço original com salário + 3 últimos recibos de vencimento (ou documento da empresa se sócio).",
      "Prova de vínculos em Angola (agregado familiar, imóveis, matrícula escolar/universitária) + convite/alojamento no UK.",
    ],
    requisitosAgencia: [
      "Preenchimento integral do formulário online no GOV.UK e pagamento da taxa consular (£127) incluída no pacote de 420.000 Kz.",
      "Tradução certificada para INGLÊS de todos os documentos em português (declaração de serviço, recibos, certidões).",
      "Agendamento da recolha biométrica no centro VFS Global Luanda e upload digital gratuito de todos os PDFs antes da data marcada (evitando taxas extras de scan no centro).",
    ],
    blindagem: [
      "1. Economia de Custos (Self-Upload Online): Fazer o upload de todos os documentos digitalizados (PDF < 5MB) no portal antes da biometria — se deixar para digitalizar no centro em Luanda, cobram taxa extra de 'Assisted Scanning'.",
      "2. Tradução Obrigatória para Inglês: O UKVI recusa documentos apenas em português. Cada documento traduzido deve conter a declaração do tradutor, data, assinatura e contacto.",
      "3. Blindagem Financeira (6 Meses): O saldo bancário tem de justificar o custo total estimado da viagem declarado no formulário GOV.UK; depósitos avulsos de última hora sem origem comprovada geram recusa automática.",
      "4. eVisa UKVI Digital: O passaporte é devolvido no próprio dia da biometria; quando aprovado, descarregar o eVisa e gerar o 'Share Code' para o embarque.",
    ],
    alerta: "Valor fechado de 420.000 Kz (tudo incluído). Todos os documentos em português exigem tradução para inglês.",
  },
  {
    pais: "Itália",
    precoCurto: "50.000 Kz",
    precoDetalheCurto: "+ 90 € consular + seguro",
    codigoISO: "IT",
    canalBadge: "Prenot@Mi",
    exigeSeguro: true,
    links: [
      { label: "Formulário Online E-@pplication Itália", url: "https://e-applicationvisa.esteri.it/" },
      { label: "Agendamento Oficial Prenot@Mi", url: "https://prenotami.esteri.it/" },
      { label: "Embaixada de Itália em Luanda", url: "https://ambluanda.esteri.it/pt/" },
    ],
    regiao: "schengen",
    tipo: "Visto de Turismo (Schengen)",
    resumoPreco: "Serviço: 50.000 Kz · Agendamento Grátis · Consular: 90 € + Seguro",
    validadePassaporte: "Mínimo 6 meses recomendados (mín. legal 3 meses pós regresso) + 2 páginas livres",
    custos: [
      "Taxa Serviço Agência: 50.000 Kz",
      "Taxa Agendamento (Prenot@Mi): Grátis (0 Kz)",
      "Taxa Consular Schengen: 90 € (adultos) / 45 € (crianças 6–12) · Isento < 6 anos (paga em Kz via TPA/cash na Embaixada)",
      "Seguro Viagem Schengen (Emitido pela Luandagate): 7.000 Kz (7d) a 25.000 Kz (60d)",
    ],
    requisitosCliente: [
      "Passaporte válido + cópia a cores da página biográfica e de todos os vistos/carimbos + cópia a cores do BI.",
      "1 foto 3,5x4,5 cm recente (fundo branco, padrão ICAO).",
      "Declaração de serviço original (< 30 dias) + CÓPIA DO BI/PASSAPORTE DE QUEM ASSINA A DECLARAÇÃO + 3 últimos recibos de salário.",
      "Extratos bancários originais carimbados dos últimos 3 meses.",
      "Cartão de vacina da Febre Amarela + Menores: Autorização notariada + MIREX + Assento de nascimento.",
    ],
    requisitosAgencia: [
      "Preenchimento do formulário no portal oficial E-@pplication (em letra de imprensa), impressão e agendamento gratuito no Prenot@Mi.",
      "Emissão da reserva aérea ida/volta, reserva de hotel confirmada e Apólice de Seguro Schengen (30.000€).",
      "Tiragem de cópias a cores do passaporte, BI e montagem completa da pasta para entrega na Embaixada (Rua Houari Boumedienne).",
    ],
    blindagem: [
      "1. Exigência Específica da Embaixada de Itália em Luanda: Juntar OBRIGATORIAMENTE uma cópia do documento de identidade (BI ou Passaporte) do diretor/responsável de RH que assinou a declaração de serviço — sem essa cópia o dossiê fica incompleto.",
      "2. Se Empresário/Sócio: Juntar Diário da República da constituição da empresa + extratos bancários dos últimos 3 meses tanto da empresa como da conta pessoal.",
      "3. Cópias a Cores: A Embaixada de Itália exige cópia a CORES da página de dados do passaporte e do BI angolano.",
      "4. Agendamento Prenot@Mi (Custo Zero): Criar conta individual no Prenot@Mi para cada requerente e imprimir o comprovativo de agendamento para entrar na Embaixada.",
    ],
    alerta: "Agendamento gratuito via Prenot@Mi. Obrigatório anexar cópia do documento de identificação de quem assina a declaração de serviço.",
  },
  {
    pais: "Bélgica",
    precoCurto: "50.000 Kz",
    precoDetalheCurto: "+ 90 € consular + seguro",
    codigoISO: "BE",
    canalBadge: "Walk-in VFS",
    exigeSeguro: true,
    links: [
      { label: "Formulário Online Visa-On-Web", url: "https://visaonweb.diplomatie.be/" },
      { label: "VFS Global Bélgica (Angola)", url: "https://visa.vfsglobal.com/ago/pt/bel" },
    ],
    regiao: "schengen",
    tipo: "Visto de Curta Duração (Schengen C)",
    resumoPreco: "Serviço: 50.000 Kz · Sem Agendamento (Walk-in VFS) · Consular: 90 € + Seguro",
    validadePassaporte: "Mínimo 3 meses após regresso + 2 páginas livres",
    custos: [
      "Taxa Serviço Agência: 50.000 Kz",
      "Agendamento Online: Não necessário (entrega direta Walk-in na VFS Global, 2ª a 6ª das 08h00 às 15h00)",
      "Taxa Consular Schengen: 90 € (adultos) / 45 € (crianças 6–12) · Isento < 6 anos (+ taxa de serviço VFS)",
      "Seguro Viagem Schengen (Emitido pela Luandagate): 7.000 Kz (7d) a 25.000 Kz (60d)",
    ],
    requisitosCliente: [
      "Passaporte original (emitido há < 10 anos) + BI angolano ou título de residência.",
      "2 fotos 3,5x4,5 cm recentes (fundo branco, padrão biométrico).",
      "Declaração de serviço original + 3 últimos recibos de salário + extratos bancários carimbados dos últimos 3 meses.",
      "Se visita familiar/amigos: Termo de tomada a cargo oficial ('Engagement de prise en charge - Anexo 3bis') legalizado pela comuna belga + cópia do ID/residência do anfitrião.",
      "Cartão de vacina Febre Amarela + Menores: Autorização notariada + MIREX + Assento.",
    ],
    requisitosAgencia: [
      "Preenchimento online do formulário oficial Visa-On-Web, submissão eletrónica e impressão do formulário com código de barras.",
      "Emissão das reservas de voo ida/regresso, reserva de alojamento e Apólice de Seguro Schengen (30.000€).",
      "Tiragem de cópias (passaporte, vistos anteriores, BI, vacina) e organização da pasta para entrega direta na VFS.",
    ],
    blindagem: [
      "1. Regra Oficial VFS (Em vigor desde 16/11/2026): Já NÃO é preciso agendar online para a Bélgica. O cliente pode dirigir-se diretamente à VFS Global Luanda de segunda a sexta-feira, entre as 08h00 e as 15h00 (chegar cedo para evitar filas).",
      "2. Formulário Visa-On-Web: Preencher online e clicar em 'Submeter' antes de imprimir, garantindo que o número de referência e o código de barras aparecem no topo.",
      "3. Patrocínio na Bélgica (Anexo 3bis): Se o anfitrião suportar as despesas, exigir o original do 'Engagement de prise en charge' carimbado pela administração comunal belga há menos de 6 meses.",
    ],
    alerta: "Desde 16/11/2026 não precisa de agendamento online: entrega presencial direta na VFS Global Luanda de 2ª a 6ª feira, das 08h00 às 15h00.",
  },
  {
    pais: "Países Baixos (Holanda)",
    precoCurto: "100.000 Kz",
    precoDetalheCurto: "50k serv. + 50k agend. + 90 €",
    codigoISO: "NL",
    canalBadge: "VFS + MCX",
    exigeSeguro: true,
    links: [
      { label: "Formulário Online Países Baixos", url: "https://consular.mfaservices.nl/" },
      { label: "VFS Global Países Baixos (Angola)", url: "https://visa.vfsglobal.com/ago/pt/nld" },
      { label: "Tabela Oficial Taxas (NederlandWereldwijd)", url: "https://www.nederlandwereldwijd.nl/consulaire-tarieven/angola" },
    ],
    regiao: "schengen",
    tipo: "Visto Schengen Curta Duração (< 90 dias)",
    resumoPreco: "Serviço: 50.000 Kz · Agendamento (VFS incl.): 50.000 Kz · Consular: 90 €",
    validadePassaporte: "Mínimo 3 meses após regresso + 2 páginas livres em ambos os lados",
    custos: [
      "Taxa Serviço Agência: 50.000 Kz",
      "Taxa de Agendamento (Taxa VFS de 20 € já incluída): 50.000 Kz",
      "Taxa Consular Schengen: 90 € (adultos) / 45 € (crianças 6–11) · Grátis < 6 anos (paga em Kz via Multicaixa no centro VFS)",
      "Seguro Viagem Schengen (Emitido pela Luandagate): 7.000 Kz (7d) a 25.000 Kz (60d)",
    ],
    requisitosCliente: [
      "Passaporte original (com pelo menos 2 páginas totalmente em branco frente e verso) + BI angolano.",
      "Declaração de serviço original + 3 últimos recibos de salário + extratos bancários carimbados (3 meses).",
      "Comprovativo de alojamento (reserva de hotel ou formulário oficial 'Bewijs van garantstelling' legalizado na Holanda).",
      "Cartão de vacina Febre Amarela + Menores: Autorização notariada + MIREX + Assento.",
      "Nota: Não é obrigatório levar foto física — a foto digital é tirada gratuitamente no próprio centro VFS durante a biometria.",
    ],
    requisitosAgencia: [
      "Preenchimento online do formulário oficial (gerando o código único obrigatório) e impressão.",
      "Agendamento online no portal VFS Global com pagamento via Multicaixa Express (MCX Express).",
      "Emissão das reservas de voo ida/regresso, hotel e Apólice de Seguro Schengen (30.000€).",
      "Tiragem de 1 cópia de cada documento de suporte (passaporte, BI, vacina, extratos) para acompanhar os originais.",
    ],
    blindagem: [
      "1. Regra de Agendamento (MCX Express): O portal VFS exige um telemóvel com conta Multicaixa Express ativa para confirmar a notificação de pagamento da taxa de serviço VFS (20 €). Se perder a hora marcada, o sistema bloqueia nova marcação por 24 horas — chegar 15 minutos antes.",
      "2. Dispensa de Deslocação (Regra dos 59 Meses): Se o cliente tem ≥ 12 anos e já recolheu impressões digitais num visto Schengen nos últimos 59 meses, um representante pode entregar o processo por ele com a 'Letter of Authorisation' oficial assinada por ambos + cópia do passaporte do representante.",
      "3. Fotografia no Centro: Avisar o cliente para não usar óculos escuros/graduados com reflexo nem cabelo sobre os olhos, pois a foto biométrica é capturada ao vivo na VFS.",
      "4. Cópia Integral da Pasta: Levar sempre o conjunto completo de ORIGINAIS + 1 CÓPIA de cada folha; o formulário só é aceite se tiver o código único gerado pelo preenchimento online.",
    ],
    alerta: "Chegar 15 min antes à VFS (atraso bloqueia reagendamento por 24h). Taxa consular paga exclusivamente por cartão Multicaixa em Kwanza no centro.",
  },
  {
    pais: "Hungria",
    precoCurto: "50.000 Kz",
    precoDetalheCurto: "+ 90 € consular + seguro",
    codigoISO: "HU",
    canalBadge: "Embaixada",
    exigeSeguro: true,
    links: [
      { label: "Embaixada da Hungria em Luanda", url: "https://luanda.mfa.gov.hu/" },
      { label: "Informação Consular MNE Hungria", url: "https://konzinfo.mfa.gov.hu/en" },
    ],
    regiao: "schengen",
    tipo: "Visto Schengen Curta Duração (< 90 dias)",
    resumoPreco: "Serviço: 50.000 Kz · Submissão Direta Embaixada · Consular: 90 € + Seguro",
    validadePassaporte: "Mínimo 3 meses após regresso + 2 páginas livres",
    custos: [
      "Taxa Serviço Agência: 50.000 Kz",
      "Taxa Intermédia VFS: 0 Kz (submissão direta na Secção Consular da Embaixada da Hungria em Luanda)",
      "Taxa Consular Schengen: 90 € (adultos) / 45 € (crianças 6–12) · Isento < 6 anos",
      "Seguro Viagem Schengen (Emitido pela Luandagate): 7.000 Kz (7d) a 25.000 Kz (60d)",
    ],
    requisitosCliente: [
      "Passaporte original (emitido há < 10 anos) + cópia do BI angolano.",
      "1 foto 3,5x4,5 cm recente (fundo branco).",
      "Declaração de serviço original + 3 últimos recibos de salário + extratos bancários carimbados dos últimos 3 meses.",
      "Carta-convite oficial emitida pela Direção Nacional de Polícia de Estrangeiros da Hungria (OIF) OU reserva de hotel confirmada.",
      "Cartão de vacina Febre Amarela + Menores: Autorização notariada + MIREX + Assento.",
    ],
    requisitosAgencia: [
      "Preenchimento do formulário Schengen da Hungria, marcação consular direta por e-mail/portal da Embaixada em Luanda.",
      "Emissão da reserva aérea ida/regresso, reserva de alojamento e Apólice de Seguro Schengen (30.000€).",
      "Tiragem de cópias do passaporte, BI, vacina e organização completa da pasta.",
    ],
    blindagem: [
      "1. Submissão Direta (Economia de Taxas): A Hungria recebe pedidos diretamente na sua Secção Consular em Luanda sem taxa de centro terceirizado — confirmar o horário consular por e-mail antes de enviar o passageiro.",
      "2. Convite Oficial OIF: Em visitas privadas/negócios patrocinadas na Hungria, o anfitrião deve solicitar o convite formal junto da autoridade migratória húngara (OIF) e enviar o número/documento.",
      "3. Conferência de Cópias: Juntar cópia da página biográfica do passaporte, cópia de todos os vistos anteriores, cópia do BI e cópia da vacina Febre Amarela.",
    ],
  },
  {
    pais: "Polónia",
    precoCurto: "50.000 Kz",
    precoDetalheCurto: "+ 90 € consular + seguro",
    codigoISO: "PL",
    canalBadge: "e-Konsulat",
    exigeSeguro: true,
    links: [
      { label: "Portal Oficial e-Konsulat Polónia", url: "https://secure.e-konsulat.gov.pl/" },
      { label: "Embaixada da Polónia em Luanda", url: "https://www.gov.pl/web/angola" },
    ],
    regiao: "schengen",
    tipo: "Visto Schengen Curta Duração (Tipo C)",
    resumoPreco: "Serviço: 50.000 Kz · Agendamento Grátis (e-Konsulat) · Consular: 90 € + Seguro",
    validadePassaporte: "Mínimo 3 meses após regresso + 2 páginas livres",
    custos: [
      "Taxa Serviço Agência: 50.000 Kz",
      "Taxa Agendamento (e-Konsulat): Grátis (0 Kz)",
      "Taxa Consular Schengen: 90 € (adultos) / 45 € (crianças 6–12) · Isento < 6 anos",
      "Seguro Viagem Schengen (Emitido pela Luandagate): 7.000 Kz (7d) a 25.000 Kz (60d)",
    ],
    requisitosCliente: [
      "Passaporte original (emitido há < 10 anos) + cópia do BI angolano.",
      "1 foto 3,5x4,5 cm recente (fundo branco, rosto frontal).",
      "Declaração de serviço original + 3 últimos recibos de salário + extratos bancários carimbados dos últimos 3 meses.",
      "Reserva de hotel confirmada OU convite oficial registado na Voivodia (Urząd Wojewódzki) na Polónia.",
      "Cartão de vacina Febre Amarela + Menores: Autorização notariada + MIREX + Assento.",
    ],
    requisitosAgencia: [
      "Registo, agendamento gratuito e preenchimento do formulário oficial no portal e-Konsulat (com impressão do PDF com código de barras).",
      "Emissão das reservas de voo ida/regresso, hotel e Apólice de Seguro Schengen (30.000€).",
      "Tiragem de cópias do passaporte, vistos anteriores, BI, vacina e montagem do dossiê.",
    ],
    blindagem: [
      "1. Regra Estrita do e-Konsulat: O formulário tem de ser preenchido e agendado exclusivamente através do sistema e-Konsulat; imprimir todas as páginas geradas com código de barras e assinar nos dois campos finais.",
      "2. Meios Financeiros Mínimos: Garantir saldo bancário equivalente a pelo menos 75 PLN (~18 €) por dia de estadia + valor do alojamento e bilhete de regresso.",
      "3. Cópias Obrigatórias: 1 cópia da página de dados do passaporte + cópias de todos os vistos Schengen/EUA/UK dos últimos 3 anos + cópia do BI + cópia da vacina.",
    ],
    alerta: "Agendamento gratuito no e-Konsulat. O formulário só é aceite se gerado com código de barras pelo sistema.",
  },
  {
    pais: "Índia",
    precoCurto: "150.000 Kz",
    precoDetalheCurto: "Pacote tudo incluído",
    codigoISO: "IN",
    canalBadge: "100% Online",
    exigeSeguro: true,
    links: [
      { label: "Portal Oficial Indian e-Visa", url: "https://indianvisaonline.gov.in/evisa/tvoa.html" },
      { label: "Embaixada da Índia em Luanda", url: "https://www.indembassy.gov.in/" },
    ],
    regiao: "americas_asia",
    tipo: "e-Tourist Visa (30 dias / 1 Ano — 100% Digital)",
    resumoPreco: "Pacote Completo Agência: 150.000 Kz (Tudo Incluído — 100% Online)",
    validadePassaporte: "Mínimo 6 meses à data de chegada na Índia + 2 páginas livres",
    custos: [
      "Pacote Completo Agência (Tudo Incluído): 150.000 Kz",
      "Inclui taxa oficial do Governo Indiano ($10 a $40 USD), preenchimento técnico, tratamento de imagem/PDF e emissão do ETA",
      "Seguro Viagem Internacional (Opcional/Recomendado Luandagate): 10.000 Kz (7d) a 25.000 Kz (60d)",
    ],
    requisitosCliente: [
      "Passaporte original (para digitalização da página biográfica em PDF) com validade ≥ 6 meses.",
      "1 fotografia digital recente com fundo 100% branco (formato quadrado, rosto frontal).",
      "Dados pessoais completos (filiação, morada, profissão, cidades a visitar na Índia e países visitados nos últimos 10 anos).",
      "Certificado Internacional de Vacinação contra a Febre Amarela (obrigatório apresentar no embarque e na imigração indiana para quem sai de Angola).",
    ],
    requisitosAgencia: [
      "Preenchimento integral do formulário no portal oficial indianvisaonline.gov.in e otimização da foto (JPEG) e passaporte (PDF < 300KB).",
      "Liquidação online da taxa oficial incluída no pacote fechado de 150.000 Kz.",
      "Monitorização do estado até à aprovação (ETA — Electronic Travel Authorization, média 72h) e impressão/envio do PDF ao cliente.",
    ],
    blindagem: [
      "1. Regra Crítica da Febre Amarela: Angola é zona endémica — o passageiro TEM de viajar com o Cartão Amarelo original (vacinado há pelo menos 10 dias antes do voo), caso contrário é deportado na chegada à Índia mesmo com e-Visa aprovado.",
      "2. Especificações Técnicas do Portal Indiano: A foto deve ser quadrada (mín. 350x350 px, fundo branco puro, sem bordas) e o PDF da página biográfica do passaporte tem de pesar entre 10 KB e 300 KB e estar perfeitamente legível.",
      "3. Idioma e Documentos de Apoio (Negócios/Médico): Se o cliente pedir e-Business ou e-Medical, todos os documentos anexados (cartão de visita, carta convite ou carta hospitalar) têm de estar em INGLÊS.",
      "4. Antecedência Ideal: Submeter entre 7 e 20 dias antes do voo (para e-Visa de 30 dias, a janela de entrada começa a contar da data de emissão do ETA).",
    ],
    alerta: "Valor fechado de 150.000 Kz (tudo incluído, 100% digital). Obrigatório levar o Certificado de Febre Amarela original na viagem.",
  },
  {
    pais: "Cuba",
    precoCurto: "50.000 Kz",
    precoDetalheCurto: "Tudo incl. + seguro obrig.",
    codigoISO: "CU",
    canalBadge: "eVisaCuba",
    exigeSeguro: true,
    links: [
      { label: "Portal Oficial eVisaCuba", url: "https://evisacuba.cu/" },
      { label: "Formulário Obrigatório D'Viajeros", url: "https://dviajeros.mitrans.gob.cu/" },
      { label: "Consulado de Cuba em Luanda", url: "https://misiones.cubaminrex.cu/pt/angola/servicos-consulares" },
    ],
    regiao: "americas_asia",
    tipo: "eVisaCuba / Visto de Turismo (90 dias)",
    resumoPreco: "Pacote Completo Agência: 50.000 Kz (Tudo Incluído) + Seguro Obrigatório",
    validadePassaporte: "Mínimo 6 meses à data de entrada em Cuba",
    custos: [
      "Pacote Completo Agência (Tudo Incluído — taxa consular eVisaCuba já incluída): 50.000 Kz",
      "Seguro Médico de Viagem Obrigatório (Emitido pela Luandagate): 10.000 Kz (7d) a 25.000 Kz (60d)",
    ],
    requisitosCliente: [
      "Passaporte original válido (≥ 6 meses) + cópia nítida da página biográfica.",
      "1 fotografia a cores tipo passe com fundo branco, rosto descoberto e sem óculos escuros.",
      "Cópia do BI angolano ou título de residência.",
      "Dados de morada/hotel em Cuba e contacto de e-mail para receção do código eVisa.",
    ],
    requisitosAgencia: [
      "Submissão do pedido de eVisaCuba / dossiê consular junto da Secção Consular da Embaixada de Cuba em Luanda.",
      "Emissão da reserva aérea ida/regresso e da Apólice de Seguro Médico de Viagem (obrigatório por lei para entrar em Cuba).",
      "Preenchimento obrigatório do formulário digital D'Viajeros (dentro das 72h antes do voo) associando o código da eVisa e gerando o QR Code de embarque.",
    ],
    blindagem: [
      "1. Dupla Etapa Obrigatória (eVisaCuba + D'Viajeros): Desde a entrada em vigor do visto eletrónico cubano, não basta emitir a eVisa — o agente TEM de preencher o formulário 'D'Viajeros' (dviajeros.mitrans.gob.cu) até 72h antes do voo, associando o código da eVisa para gerar o QR Code exigido no check-in.",
      "2. Seguro Médico Obrigatório na Fronteira: Cuba exige apólice de seguro de viagem com cobertura médica válida para todo o período da estadia — emitir pela tabela Resto do Mundo da Luandagate e entregar impressa ao cliente.",
      "3. Aviso Importante sobre Futuras Viagens aos EUA: Informar o cliente que visitar Cuba torna o viajante inelegível para o programa ESTA dos EUA (passará a precisar de visto B1/B2 se viajar para os Estados Unidos no futuro).",
    ],
    alerta: "Obrigatório preencher o D'Viajeros (QR Code) até 72h antes do voo com o código da eVisa + levar apólice de seguro médico impressa.",
  },
];

const CHECKLIST_SCHENGEN = [
  { etapa: "1. Dados Pessoais", itens: ["Nome completo como no passaporte", "Outras nacionalidades", "Data nascimento e estado civil", "Passaporte: número, emissão e validade", "Morada completa, telemóvel e e-mail"] },
  { etapa: "2. Dados Profissionais", itens: ["Profissão atual e nome da empresa", "Morada e telefone da entidade patronal", "Tempo de antiguidade na empresa", "Se trabalhador por conta própria: dados fiscais e alvará"] },
  { etapa: "3. Dados da Viagem", itens: ["Motivo da viagem (turismo, negócios, familiar)", "País de destino principal e país de 1ª entrada", "Datas de entrada e saída (total de dias)", "Local de alojamento e contactos do hotel/anfitrião"] },
  { etapa: "4. Histórico de Vistos", itens: ["Vistos Schengen emitidos anteriormente", "Vistos para outros países (EUA, UK, Canadá)", "Recusas anteriores (país, data e motivo)"] },
  { etapa: "5. Meios Financeiros", itens: ["Quem suporta a viagem (próprio, empresa ou terceiro)", "Declaração de serviço com salário especificado", "Extrato bancário carimbado dos últimos 3 meses", "Se patrocinado: capacidade financeira do patrocinador"] },
  { etapa: "6. Menores de Idade", itens: ["Identificação e contactos dos responsáveis legais", "Assento de nascimento original", "Autorização de saída notariada e legalizada no MIREX", "Declaração de frequência escolar do ano corrente"] },
];

export default function WikiPage() {
  const router = useRouter();
  const { mostrarToast } = useToast();

  const [usuario, setUsuario] = useState<{ nome: string; perfil: "supervisor" | "agente" } | null>(null);

  useLayoutEffect(() => {
    try {
      const salvo = sessionStorage.getItem("lg_perfil_cache_v1");
      if (salvo) {
        const parsed = JSON.parse(salvo);
        if (parsed?.nome) setUsuario((prev) => prev ?? parsed);
      }
    } catch {}
  }, []);
  const [temaEscuro, setTemaEscuro] = useState(true);
  const [abaAtiva, setAbaAtiva] = useState<"vistos" | "gds" | "contactos" | "bancos" | "seguros" | "textos">("vistos");
  const [buscaGlobalWiki, setBuscaGlobalWiki] = useState("");
  const [subVistaGds, setSubVistaGds] = useState<"playbooks" | "cheatsheet">("playbooks");
  const [playbookFocadoId, setPlaybookFocadoId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: playbooksDb = [] } = useQuery<PlaybookOperacional[]>({
    queryKey: ["wiki", "playbooks"],
    queryFn: async () => {
      const r = await fetch("/api/wiki/playbooks", { credentials: "same-origin" });
      if (!r.ok) return [];
      const d = await r.json();
      return Array.isArray(d?.items) ? d.items : [];
    },
    staleTime: 120_000,
  });

  const todosPlaybooks = useMemo(
    () => combinarPlaybooksHibridos(PLAYBOOKS_OFICIAIS, playbooksDb),
    [playbooksDb]
  );

  async function salvarPlaybookSupervisor(pb: PlaybookOperacional): Promise<boolean> {
    try {
      const r = await fetch("/api/wiki/playbooks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ acao: "salvar", playbook: pb }),
      });
      const d = await r.json();
      if (!r.ok) {
        mostrarToast(d?.erro || "Não foi possível guardar o Playbook.", "erro");
        return false;
      }
      queryClient.setQueryData(["wiki", "playbooks"], d.items || []);
      mostrarToast("Playbook guardado na Knowledge Base!", "sucesso");
      return true;
    } catch {
      mostrarToast("Erro de ligação ao guardar Playbook.", "erro");
      return false;
    }
  }

  async function removerPlaybookSupervisor(id: string, isOficial?: boolean): Promise<void> {
    try {
      const r = await fetch("/api/wiki/playbooks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ acao: "remover", id }),
      });
      const d = await r.json();
      if (r.ok) {
        queryClient.setQueryData(["wiki", "playbooks"], d.items || []);
        mostrarToast(isOficial ? "Playbook restaurado para a versão padrão." : "Playbook removido.", "sucesso");
      }
    } catch {
      mostrarToast("Erro ao atualizar Playbook.", "erro");
    }
  }
  const [filtroRegiaoVistos, setFiltroRegiaoVistos] = useState<string>("todos");
  const [buscaVisto, setBuscaVisto] = useState("");
  const [ordemVistos, setOrdemVistos] = useState<"prioridade" | "az">("prioridade");
  const [vistoSelecionado, setVistoSelecionado] = useState<any | null>(null);
  const [docsConferidos, setDocsConferidos] = useState<Record<string, boolean>>({});
  const [buscaBanco, setBuscaBanco] = useState("");
  const [buscaContacto, setBuscaContacto] = useState("");

  // Simulador de Seguro Dinâmico
  const [simuladorDias, setSimuladorDias] = useState<number>(15);
  const [simuladorZona, setSimuladorZona] = useState<"africaEuropa" | "restoMundo">("africaEuropa");

  useEffect(() => {
    const salvo = localStorage.getItem("luandagate-theme");
    if (salvo === "light") {
      setTemaEscuro(false);
      document.body.classList.add("light");
    } else {
      setTemaEscuro(true);
      document.body.classList.remove("light");
    }

    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (!d?.nome) router.push("/login");
        else setUsuario(d);
      })
      .catch(() => router.push("/login"));
  }, [router]);

  function alternarTema() {
    setTemaEscuro((prev) => {
      const novo = !prev;
      if (novo) {
        document.body.classList.remove("light");
        localStorage.setItem("luandagate-theme", "dark");
      } else {
        document.body.classList.add("light");
        localStorage.setItem("luandagate-theme", "light");
      }
      return novo;
    });
  }

  function imprimirFichaVistoPDF(visto: (typeof REQUISITOS_VISTOS)[number]) {
    const janela = window.open("", "_blank", "width=900,height=1050");
    if (!janela) {
      mostrarToast("Permita pop-ups no navegador para abrir e imprimir a ficha PDF de requisitos.", "info");
      return;
    }

    const esc = (str: string) =>
      String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const html = `<!DOCTYPE html>
<html lang="pt">
<head>
  <meta charset="UTF-8" />
  <title>Requisitos de Visto - ${esc(visto.pais)} | Luandagate</title>
  <style>
    @page { size: A4; margin: 14mm 15mm; }
    * { box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
      color: #1A202C;
      margin: 0;
      padding: 0;
      font-size: 11pt;
      line-height: 1.45;
      background: #fff;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2.5px solid #0f2942;
      padding-bottom: 10px;
      margin-bottom: 16px;
    }
    .brand-name {
      font-size: 20pt;
      font-weight: 800;
      color: #0f2942;
      letter-spacing: -0.5px;
      margin: 0;
    }
    .brand-sub {
      font-size: 8.5pt;
      font-weight: 700;
      color: #475569;
      letter-spacing: 0.8px;
      margin-top: 2px;
    }
    .badge-doc {
      text-align: right;
      font-size: 8.5pt;
      color: #8D90A0;
    }
    .title-box {
      background: #DDE2F4;
      border-left: 4px solid #2563EB;
      padding: 10px 14px;
      margin-bottom: 14px;
    }
    .title-box h1 {
      margin: 0;
      font-size: 13.5pt;
      color: #0D131F;
      text-transform: uppercase;
    }
    .title-box .sub {
      margin-top: 3px;
      font-size: 10pt;
      font-weight: 700;
      color: #2563EB;
    }
    .passport-note {
      background: #fffbeb;
      border: 1px solid #fcd34d;
      color: #92400e;
      padding: 7px 12px;
      border-radius: 6px;
      font-size: 9.5pt;
      font-weight: 700;
      margin-bottom: 14px;
    }
    h2 {
      font-size: 10.5pt;
      text-transform: uppercase;
      color: #0f2942;
      border-bottom: 1px solid #C3C6D7;
      padding-bottom: 4px;
      margin: 14px 0 8px 0;
      letter-spacing: 0.4px;
    }
    ol, ul {
      margin: 0;
      padding-left: 20px;
    }
    li {
      margin-bottom: 5px;
      font-size: 10pt;
    }
    .cost-box {
      background: #DDE2F4;
      border: 1px solid #C3C6D7;
      border-radius: 6px;
      padding: 10px 14px;
      margin-top: 6px;
    }
    .cost-box li {
      font-weight: 600;
      color: #0D131F;
    }
    .info-box {
      background: #DDE2F4;
      border-left: 3px solid #8D90A0;
      padding: 8px 12px;
      font-size: 9.5pt;
      color: #434655;
    }
    .footer {
      margin-top: 22px;
      padding-top: 10px;
      border-top: 2px solid #0f2942;
      display: flex;
      justify-content: space-between;
      gap: 14px;
      font-size: 8.5pt;
      color: #434655;
    }
    .footer-slogan {
      font-weight: 800;
      color: #0f2942;
      font-size: 9.5pt;
      margin-bottom: 3px;
    }
    .no-print {
      background: #0f2942;
      color: #fff;
      padding: 10px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 10pt;
      margin-bottom: 14px;
    }
    .no-print button {
      background: #2563EB;
      color: #fff;
      border: none;
      padding: 7px 14px;
      border-radius: 6px;
      font-weight: 700;
      cursor: pointer;
    }
    @media print {
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="no-print">
    <span>Pré-visualização Oficial para Cliente — <strong>${esc(visto.pais)}</strong></span>
    <button type="button" onclick="window.print()">Imprimir / Guardar PDF</button>
  </div>

  <div class="header">
    <div>
      <div class="brand-name">Luandagate</div>
      <div class="brand-sub">AGÊNCIA DE VIAGENS E TURISMO LDA</div>
    </div>
    <div class="badge-doc">
      <div><strong>REQUISITOS OFICIAIS DE VISTO</strong></div>
      <div>Emitido em: ${new Date().toLocaleDateString("pt-AO")}</div>
    </div>
  </div>

  <div class="title-box">
    <h1>REQUISITOS PARA PEDIDO DE VISTO — ${esc(visto.pais)}</h1>
    <div class="sub">${esc(visto.tipo)}</div>
  </div>

  <div class="passport-note">
    Validade de Passaporte Exigida: ${esc(visto.validadePassaporte)}
  </div>

  <h2>Documentos Necessários (Cliente)</h2>
  <ol>
    ${visto.requisitosCliente.map((item: string) => `<li>${esc(item)}</li>`).join("")}
  </ol>

  <h2>Documentos que a Agência Processará para o Cliente</h2>
  <ul>
    ${visto.requisitosAgencia.map((item: string) => `<li>${esc(item)}</li>`).join("")}
  </ul>

  <h2>Resumo de Custos & Taxas</h2>
  <div class="cost-box">
    <ul>
      ${visto.custos.map((c: string) => `<li>${esc(c)}</li>`).join("")}
    </ul>
  </div>

  ${visto.alerta ? `
  <h2>Informações Adicionais Importantes</h2>
  <div class="info-box">${esc(visto.alerta)}</div>
  ` : ""}

  <div class="footer">
    <div>
      <div class="footer-slogan">Obrigado pela preferência. LUANDAGATE — A sua viagem à distância de um clique!</div>
      <div>✉ demo@exemplo.ao</div>
      <div>📍 Av. Comandante Gika, Edf. Solar de Alvalade, Andar SL, Loja 16. Bairro Alvalade, Distrito Urbano da Maianga, Luanda</div>
    </div>
    <div style="text-align: right; white-space: nowrap;">
      <div><strong>Direção Executiva A</strong> - Directora Executiva: +244 900 000 000</div>
      <div><strong>Direção Executiva B</strong> - Director Executivo: +244 900 000 000</div>
    </div>
  </div>

  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 250);
    };
  </script>
</body>
</html>`;

    janela.document.open();
    janela.document.write(html);
    janela.document.close();
  }

  function copiarParaTransferencia(texto: string, rotulo: string) {
    navigator.clipboard.writeText(texto);
    mostrarToast(`${rotulo} copiado com sucesso!`, "sucesso");
  }

  // Cálculo da Apólice no Simulador
  const cotacaoCalculada = useMemo(() => {
    const d = Math.max(1, Number(simuladorDias) || 1);
    const escalao = TABELA_SEGUROS.find((t) => d <= t.dias) || TABELA_SEGUROS[TABELA_SEGUROS.length - 1];
    const preco = simuladorZona === "africaEuropa" ? escalao.africaEuropa : escalao.restoMundo;
    return {
      diasEscalao: escalao.dias,
      preco,
      formatado: `${preco.toLocaleString("pt-PT")} AOA`,
    };
  }, [simuladorDias, simuladorZona]);

  function copiarCotacaoSeguroWhatsApp() {
    const texto =
      `*LUANDAGATE - COTAÇÃO DE SEGURO DE VIAGEM*\n\n` +
      `• Período de Viagem: Até ${cotacaoCalculada.diasEscalao} dias\n` +
      `• Destino / Região: ${simuladorZona === "africaEuropa" ? "África & Europa (Espaço Schengen)" : "Resto do Mundo (Américas, Ásia, Médio Oriente)"}\n` +
      `• Prémio do Seguro: *${cotacaoCalculada.formatado}*\n` +
      `• Cobertura Médica Internacional e Repatriamento de Emergência\n` +
      `• Válido para emissão e exigência consular de visto.\n\n` +
      `Luandagate Agência de Viagens e Turismo\n` +
      `Av. Comandante Gika, Edifício Solar de Alvalade, Loja 16, Luanda`;
    copiarParaTransferencia(texto, "Cotação do Seguro");
  }

  useEffect(() => {
    if (!vistoSelecionado) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setVistoSelecionado(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [vistoSelecionado]);

  const TOP_LUANDA_DESTINOS = [
    "Portugal / Espaço Schengen",
    "Brasil",
    "Emirados Árabes Unidos (Dubai)",
    "África do Sul",
    "Angola",
    "Estados Unidos (EUA)",
  ];

  const vistosFiltrados = useMemo(() => {
    const TOP_LUANDA = TOP_LUANDA_DESTINOS;

    const filtrados = REQUISITOS_VISTOS.filter((v) => {
      const isPacote = v.resumoPreco.includes("Tudo Incluído");
      const matchRegiao =
        filtroRegiaoVistos === "todos" ||
        (filtroRegiaoVistos === "pacote_fechado" ? isPacote : v.regiao === filtroRegiaoVistos);
      const termo = buscaVisto.trim().toLowerCase();
      const matchBusca =
        !termo ||
        v.pais.toLowerCase().includes(termo) ||
        v.tipo.toLowerCase().includes(termo) ||
        v.requisitosCliente.some((r) => r.toLowerCase().includes(termo));
      return matchRegiao && matchBusca;
    });

    return [...filtrados].sort((a, b) => {
      if (ordemVistos === "az") {
        return a.pais.localeCompare(b.pais, "pt");
      }
      const idxA = TOP_LUANDA.indexOf(a.pais);
      const idxB = TOP_LUANDA.indexOf(b.pais);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.pais.localeCompare(b.pais, "pt");
    });
  }, [filtroRegiaoVistos, buscaVisto, ordemVistos]);

  const bancosFiltrados = useMemo(() => {
    const termo = buscaBanco.trim().toLowerCase();
    if (!termo) return CONTAS_BANCARIAS_REAIS;
    return CONTAS_BANCARIAS_REAIS.filter(
      (b) => b.banco.toLowerCase().includes(termo) || b.iban.replace(/\s+/g, "").includes(termo.replace(/\s+/g, ""))
    );
  }, [buscaBanco]);

  const contactosFiltrados = useMemo(() => {
    const termo = buscaContacto.trim().toLowerCase();
    if (!termo) return GRUPOS_CONTACTOS;
    return GRUPOS_CONTACTOS.filter((g) => {
      const matchComp = g.companhia.toLowerCase().includes(termo);
      const matchTels = g.telefones?.some((t) => t.toLowerCase().includes(termo));
      const matchCont = g.contactos.some(
        (c) =>
          c.nome.toLowerCase().includes(termo) ||
          (c.email && c.email.toLowerCase().includes(termo)) ||
          (c.tel && c.tel.toLowerCase().includes(termo))
      );
      return matchComp || matchTels || matchCont;
    });
  }, [buscaContacto]);

  const textosPadrao = TEXTOS_PADRAO_WIKI;

  const faqOperacional = [
    {
      pergunta: "Edmilson, o passageiro perdeu o voo (No-Show). O que fazer?",
      resposta:
        "1. Não reemitir de imediato no GDS sem verificar as regras tarifárias da companhia. 2. Aceder ao histórico da reserva no Travelport/Sabre e verificar a taxa de penalização por No-Show. 3. Abrir o registo do pedido no CRM, registar a ocorrência e contactar a supervisão caso a taxa exceda o valor de crédito retido.",
    },
    {
      pergunta: "Qual o procedimento para emissão de bilhetes com pagamento parcelado?",
      resposta:
        "Bilhetes só são emitidos com autorização expressa da supervisão para clientes corporativos aprovados em conta corrente. Para particulares, a emissão só acontece com liquidação de 100% do montante antes do término do prazo (Time-Limit) do PNR.",
    },
    {
      pergunta: "Como proceder com alteração de data requerida pelo cliente?",
      resposta:
        "1. Consultar a classe tarifária original. 2. Verificar se existe diferença de tarifa (ADC) para a nova data e somar a taxa administrativa de reemissão. 3. Gerar a cotação da alteração com o modelo de texto padrão e só reemitir após envio do comprovativo bancário.",
    },
  ];

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "var(--bg)", display: "flex", flexDirection: "column" }}>
      {/* 1. HEADER GLOBAL LIMPO COM SPOTLIGHT CTRL K */}
      <BarraSuperior nome={usuario?.nome || "Utilizador"} perfil={usuario?.perfil || "agente"} temaEscuro={temaEscuro} onAlternarTema={alternarTema} placeholderBusca="Pesquisar PNR, vistos..." />

      <main className="view-container" style={{ flex: 1, maxWidth: "1140px", margin: "0 auto", width: "100%", paddingBottom: "60px" }}>
        
        {/* Cabeçalho Compacto + Omnibox Global */}
        <div style={{ margin: "12px 0 10px 0", display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "12px", flexWrap: "wrap" }}>
          <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 800, color: "var(--txt-heading)", letterSpacing: "-0.5px" }}>
            Wiki & Procedimentos
          </h1>
          <span style={{ fontSize: "12px", color: "var(--mut)" }}>
            Base operacional rápida · Galileo (1G), Sabre (1S), Vistos, Bancos & Scripts
          </span>
        </div>

        <OmniboxWikiGlobal
          termo={buscaGlobalWiki}
          onMudarTermo={setBuscaGlobalWiki}
          playbooks={todosPlaybooks}
          vistos={REQUISITOS_VISTOS}
          contas={CONTAS_BANCARIAS_REAIS}
          contactos={GRUPOS_CONTACTOS}
          textos={textosPadrao}
          onAbrirPlaybook={(id) => {
            setAbaAtiva("gds");
            setSubVistaGds("playbooks");
            setPlaybookFocadoId(id);
          }}
          onIrParaCheatSheet={() => {
            setAbaAtiva("gds");
            setSubVistaGds("cheatsheet");
          }}
          onIrParaAba={setAbaAtiva}
          onAbrirVisto={setVistoSelecionado}
          onCopiar={copiarParaTransferencia}
        />

        {/* Separadores de Navegação */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            flexWrap: "wrap",
            paddingBottom: "12px",
            marginBottom: "20px",
            borderBottom: "1px solid var(--bd)",
          }}
        >
          {[
            { id: "vistos", label: "Requisitos de Vistos", icon: <Icons.Globe /> },
            { id: "gds", label: "Bilhética & GDS", icon: <Icons.Terminal /> },
            { id: "seguros", label: "Seguros de Viagem", icon: <Icons.Shield /> },
            { id: "bancos", label: `Dados Bancários (${CONTAS_BANCARIAS_REAIS.length})`, icon: <Icons.Bank /> },
            { id: "contactos", label: `Contactos Úteis (${GRUPOS_CONTACTOS.length})`, icon: <Icons.Phone /> },
            { id: "textos", label: "Textos & Scripts", icon: <Icons.Message /> },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setAbaAtiva(tab.id as any)}
             className={`filter-pill-btn${abaAtiva === tab.id ? " active" : ""}`}>
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* 0. SECÇÃO TERMINAL GDS (GALILEO & SABRE) */}
        {abaAtiva === "gds" && (
          <TerminalGdsWiki
            playbooks={todosPlaybooks}
            isSupervisor={usuario?.perfil === "supervisor"}
            subVistaExterna={subVistaGds}
            onMudarSubVistaExterna={setSubVistaGds}
            playbookFocadoId={playbookFocadoId}
            buscaExterna={buscaGlobalWiki}
            onSalvarPlaybook={salvarPlaybookSupervisor}
            onRemoverPlaybook={removerPlaybookSupervisor}
            onCopiar={copiarParaTransferencia}
          />
        )}

        {/* 1. SECÇÃO REQUISITOS DE VISTOS & CHECKLIST */}
        {abaAtiva === "vistos" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            
            {/* Guias Rápidos Retráteis (Regras de Ouro + Checklist Schengen) */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "10px", alignItems: "start" }}>
              <details
                style={{
                  padding: "11px 14px",
                  background: "rgba(245, 158, 11, 0.08)",
                  border: "1px solid rgba(245, 158, 11, 0.3)",
                  borderRadius: "10px",
                  color: "var(--txt)",
                  fontSize: "12px",
                  lineHeight: 1.5,
                }}
              >
                <summary
                  style={{
                    cursor: "pointer",
                    fontWeight: 800,
                    color: "var(--status-parcial-txt)",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    listStyle: "none",
                  }}
                >
                  <Icons.AlertTriangle />
                  <span>Regras de Ouro do Balcão (clique para ver)</span>
                </summary>
                <ul style={{ margin: "10px 0 2px", paddingLeft: "18px", display: "flex", flexDirection: "column", gap: "4px" }}>
                  <li>Nunca prometer concessão de visto ao cliente — a decisão soberana pertence sempre aos consulados e serviços de migração.</li>
                  <li>Dupla nacionalidade (Passaporte Europeu + Angolano) <strong>não pode</strong> solicitar visto Schengen.</li>
                  <li>Todos os documentos emitidos em Angola para menores ou termos de patrocínio exigem assinatura reconhecida em Cartório + autenticação no <strong>MIREX</strong>.</li>
                  <li>Em épocas altas (Verão Europeu, Natal e Páscoa), os prazos consulares podem duplicar.</li>
                </ul>
              </details>

              <details
                style={{
                  padding: "11px 14px",
                  background: "var(--card)",
                  border: "1px solid var(--bd)",
                  borderRadius: "10px",
                  color: "var(--txt)",
                  fontSize: "12px",
                }}
              >
                <summary
                  style={{
                    cursor: "pointer",
                    fontWeight: 800,
                    color: "var(--txt-heading)",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    listStyle: "none",
                  }}
                >
                  <span style={{ color: "var(--primary)", display: "flex" }}><Icons.ClipboardList /></span>
                  <span>Checklist Rápida de Atendimento Schengen (clique para ver)</span>
                </summary>
                <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "8px", marginTop: "10px" }}>
                  {CHECKLIST_SCHENGEN.map((c, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: "8px 10px",
                        background: "var(--input-bg)",
                        border: "1px solid var(--bd)",
                        borderRadius: "8px",
                        fontSize: "11px",
                      }}
                    >
                      <strong style={{ color: "var(--primary)", display: "block", marginBottom: "3px" }}>
                        {c.etapa}
                      </strong>
                      <ul style={{ margin: 0, paddingLeft: "14px", color: "var(--txt)", lineHeight: 1.4 }}>
                        {c.itens.map((item, iIdx) => (
                          <li key={iIdx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </details>
            </div>

            {/* Barra de Filtro de Região e Busca */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
              <div style={{ display: "flex", background: "var(--input-bg)", padding: "2px", borderRadius: "8px", border: "1px solid var(--bd)" }}>
                {[
                  { id: "todos", label: `Todos (${REQUISITOS_VISTOS.length})` },
                  { id: "schengen", label: `Europa & Schengen (${REQUISITOS_VISTOS.filter((v) => v.regiao === "schengen").length})` },
                  { id: "africa_oriente", label: `África & Médio Oriente (${REQUISITOS_VISTOS.filter((v) => v.regiao === "africa_oriente").length})` },
                  { id: "americas_asia", label: `Américas & Ásia (${REQUISITOS_VISTOS.filter((v) => v.regiao === "americas_asia").length})` },
                  { id: "pacote_fechado", label: `Pacote Fechado (${REQUISITOS_VISTOS.filter((v) => v.resumoPreco.includes("Tudo Incluído")).length})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFiltroRegiaoVistos(f.id)}
                    style={{
                      border: "none",
                      background: filtroRegiaoVistos === f.id ? "var(--card)" : "transparent",
                      color: filtroRegiaoVistos === f.id ? "var(--primary)" : "var(--mut)",
                      fontWeight: filtroRegiaoVistos === f.id ? 700 : 500,
                      borderRadius: "6px",
                      padding: "5px 10px",
                      fontSize: "11px",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                <div
                  style={{
                    display: "inline-flex",
                    background: "var(--input-bg)",
                    border: "1px solid var(--bd)",
                    borderRadius: "8px",
                    padding: "2px",
                    flexShrink: 0,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setOrdemVistos("prioridade")}
                    style={{
                      height: "26px",
                      padding: "0 8px",
                      borderRadius: "6px",
                      border: "none",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                      background: ordemVistos === "prioridade" ? "var(--card)" : "transparent",
                      color: ordemVistos === "prioridade" ? "var(--primary)" : "var(--mut)",
                    }}
                  >
                    Top Luanda
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrdemVistos("az")}
                    style={{
                      height: "26px",
                      padding: "0 8px",
                      borderRadius: "6px",
                      border: "none",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                      background: ordemVistos === "az" ? "var(--card)" : "transparent",
                      color: ordemVistos === "az" ? "var(--primary)" : "var(--mut)",
                    }}
                  >
                    A–Z
                  </button>
                </div>

                <div className="search-wrapper" style={{ width: "215px", margin: 0 }}>
                  <span className="search-icon"><Icons.Search /></span>
                  <input
                    className="search-input"
                    placeholder="Pesquisar país ou requisito..."
                    value={buscaVisto}
                    onChange={(e) => setBuscaVisto(e.target.value)}
                    style={{ borderRadius: "9px", height: "34px", fontSize: "12px" }}
                  />
                </div>
              </div>
            </div>

            {/* Layout Híbrido (Opção A): Destinos Principais em Destaque + Diretório Editorial */}
            {(() => {
              const usarModoHibrido =
                filtroRegiaoVistos === "todos" &&
                !buscaVisto.trim() &&
                ordemVistos === "prioridade";

              const destaques = usarModoHibrido
                ? vistosFiltrados.filter((v) => TOP_LUANDA_DESTINOS.includes(v.pais))
                : [];

              const listaTabela = usarModoHibrido
                ? vistosFiltrados.filter((v) => !TOP_LUANDA_DESTINOS.includes(v.pais))
                : vistosFiltrados;

              const enviarWhatsAppRapido = (e: React.MouseEvent, visto: (typeof REQUISITOS_VISTOS)[number]) => {
                e.stopPropagation();
                const msgWhatsApp = [
                  `*LUANDAGATE — REQUISITOS DE VISTO (${visto.pais.toUpperCase()})*`,
                  `Modalidade: ${visto.tipo}`,
                  `Passaporte: ${visto.validadePassaporte}`,
                  "",
                  "*VALORES & TAXAS:*",
                  ...visto.custos.map((c: string) => `• ${c}`),
                  "",
                  "*DOCUMENTAÇÃO OBRIGATÓRIA DO PASSAGEIRO:*",
                  ...visto.requisitosCliente.map((r: string) => `• ${r}`),
                  "",
                  "_Envie os documentos digitalizados ou traga os originais à nossa loja no Edifício Solar de Alvalade (Av. Comandante Gika) para conferência._",
                ].join("\n");
                copiarParaTransferencia(msgWhatsApp, `Requisitos de ${visto.pais} para WhatsApp`);
              };

              if (vistosFiltrados.length === 0) {
                return (
                  <div
                    style={{
                      background: "var(--card)",
                      border: "1px dashed var(--bd)",
                      borderRadius: "14px",
                      padding: "28px 20px",
                      textAlign: "center",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "10px",
                    }}
                  >
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--txt-heading)" }}>
                      Nenhum destino encontrado para &ldquo;{buscaVisto}&rdquo;
                    </div>
                    <div style={{ fontSize: "12px", color: "var(--mut)" }}>
                      Tente pesquisar por outro país, tipo de visto ou limpe os filtros ativos.
                    </div>
                    <button
                      type="button"
                      className="sec"
                      onClick={() => {
                        setBuscaVisto("");
                        setFiltroRegiaoVistos("todos");
                      }}
                      style={{ height: "30px", padding: "0 12px", fontSize: "12px" }}
                    >
                      Limpar filtros
                    </button>
                  </div>
                );
              }

              return (
                <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                  {/* Bloco 1: Top 6 Mais Procurados em Luanda (Cartões Limpos e Respiráveis) */}
                  {destaques.length > 0 && (
                    <div>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
                        <span style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.7px", color: "var(--mut)" }}>
                          Mais Procurados em Luanda
                        </span>
                        <span className="crm-meta">
                          Acesso imediato ao balcão
                        </span>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))", gap: "12px" }}>
                        {destaques.map((visto) => {
                          const isPacoteFechado = visto.resumoPreco.includes("Tudo Incluído");
                          return (
                            <button
                              key={visto.pais}
                              type="button"
                              onClick={() => setVistoSelecionado(visto)}
                              style={{
                                textAlign: "left",
                                background: "var(--card)",
                                border: "1px solid var(--bd)",
                                borderRadius: "14px",
                                padding: "15px 16px",
                                cursor: "pointer",
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "space-between",
                                gap: "12px",
                                transition: "border-color 0.15s ease, transform 0.15s ease",
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.borderColor = "var(--pri)";
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.borderColor = "var(--bd)";
                              }}
                            >
                              {/* Topo: ISO + Nome + Tag de Canal */}
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px", width: "100%" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                                  <div
                                    style={{
                                      fontFamily: '"Source Code Pro", monospace', width: "34px",
                                      height: "34px",
                                      background: isPacoteFechado ? "rgba(34, 197, 94, 0.14)" : "rgba(59, 130, 246, 0.14)",
                                      color: isPacoteFechado ? "var(--status-pago-txt)" : "var(--pri)",
                                      border: `1px solid ${isPacoteFechado ? "rgba(34, 197, 94, 0.3)" : "rgba(59, 130, 246, 0.25)"}`,
                                      borderRadius: "8px",
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      fontSize: "12px",
                                      fontWeight: 800,
                                      letterSpacing: "0.5px",
                                      fontVariantNumeric: "tabular-nums",
                                      flexShrink: 0,
                                    }}
                                  >
                                    {visto.codigoISO}
                                  </div>
                                  <div style={{ minWidth: 0 }}>
                                    <div style={{ fontSize: "14.5px", fontWeight: 800, color: "var(--txt-heading)", lineHeight: 1.25 }}>
                                      {visto.pais}
                                    </div>
                                    <div style={{ fontSize: "11px", color: "var(--mut)", marginTop: "2px", lineHeight: 1.3 }}>
                                      {visto.tipo}
                                    </div>
                                  </div>
                                </div>
                                <span
                                  style={{
                                    fontSize: "10px",
                                    fontWeight: 700,
                                    padding: "3px 7px",
                                    borderRadius: "6px",
                                    background: "var(--input-bg)",
                                    border: "1px solid var(--bd)",
                                    color: "var(--mut)",
                                    whiteSpace: "nowrap",
                                    flexShrink: 0,
                                  }}
                                >
                                  {visto.canalBadge}
                                </span>
                              </div>

                              {/* Meio: Valor Principal em Tipografia Limpa */}
                              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "8px", width: "100%", paddingTop: "2px" }}>
                                <span
                                  style={{
                                    fontFamily: '"Source Code Pro", monospace', fontSize: "16px",
                                    fontWeight: 800,
                                    fontVariantNumeric: "tabular-nums",
                                    color: isPacoteFechado ? "var(--status-pago-txt)" : "var(--txt-heading)",
                                  }}
                                >
                                  {visto.precoCurto}
                                </span>
                                <span style={{ fontSize: "11px", color: "var(--mut)", textAlign: "right" }}>
                                  {visto.precoDetalheCurto}
                                </span>
                              </div>

                              {/* Rodapé: Docs + WhatsApp Rápido + Abrir */}
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", fontSize: "11px", color: "var(--mut)", borderTop: "1px solid var(--bd)", paddingTop: "9px", gap: "8px" }}>
                                <span>{visto.requisitosCliente.length} docs exigidos</span>
                                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                  <span
                                    role="button"
                                    tabIndex={0}
                                    title="Copiar requisitos prontos para enviar ao cliente no WhatsApp"
                                    onClick={(e) => enviarWhatsAppRapido(e, visto)}
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "4px",
                                      padding: "2px 7px",
                                      borderRadius: "5px",
                                      background: "rgba(34, 197, 94, 0.12)",
                                      border: "1px solid rgba(34, 197, 94, 0.28)",
                                      color: "var(--status-pago-txt)",
                                      fontWeight: 700,
                                      fontSize: "10.5px",
                                      cursor: "pointer",
                                    }}
                                  >
                                    <Icons.WhatsApp />
                                    <span>WhatsApp</span>
                                  </span>
                                  <span
                                    role="button"
                                    tabIndex={0}
                                    title="Imprimir ou guardar PDF oficial Luandagate para entregar ao cliente"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      imprimirFichaVistoPDF(visto);
                                    }}
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "4px",
                                      padding: "2px 7px",
                                      borderRadius: "5px",
                                      background: "rgba(59, 130, 246, 0.12)",
                                      border: "1px solid rgba(59, 130, 246, 0.28)",
                                      color: "var(--primary)",
                                      fontWeight: 700,
                                      fontSize: "10.5px",
                                      cursor: "pointer",
                                    }}
                                  >
                                    <span>PDF</span>
                                  </span>
                                  <span style={{ color: "var(--primary)", fontWeight: 700 }}>Abrir →</span>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Bloco 2: Diretório Editorial Limpo (Restantes Destinos ou Resultados Filtrados) */}
                  {listaTabela.length > 0 && (
                    <div>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
                        <span style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.7px", color: "var(--mut)" }}>
                          {destaques.length > 0
                            ? `Outros Destinos & Consular (${listaTabela.length})`
                            : `Destinos Encontrados (${listaTabela.length})`}
                        </span>
                        <span className="crm-meta">
                          Clique na linha para abrir checklist e blindagem
                        </span>
                      </div>

                      <div
                        style={{
                          background: "var(--card)",
                          border: "1px solid var(--bd)",
                          borderRadius: "14px",
                          overflow: "hidden",
                        }}
                      >
                        {listaTabela.map((visto, idx) => {
                          const isPacoteFechado = visto.resumoPreco.includes("Tudo Incluído");
                          return (
                            <div
                              key={visto.pais}
                              role="button"
                              tabIndex={0}
                              onClick={() => setVistoSelecionado(visto)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") setVistoSelecionado(visto);
                              }}
                              style={{
                                display: "grid",
                                gridTemplateColumns: "minmax(220px, 2fr) minmax(110px, 1fr) minmax(190px, 1.5fr) auto",
                                alignItems: "center",
                                gap: "12px",
                                padding: "11px 16px",
                                borderBottom: idx < listaTabela.length - 1 ? "1px solid var(--bd)" : "none",
                                cursor: "pointer",
                                transition: "background 0.12s ease",
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.background = "var(--input-bg)";
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.background = "transparent";
                              }}
                            >
                              {/* Coluna 1: Monograma ISO + País + Modalidade */}
                              <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                                <div
                                  style={{
                                    width: "28px",
                                    height: "28px",
                                    borderRadius: "7px",
                                    background: isPacoteFechado ? "rgba(34, 197, 94, 0.14)" : "rgba(59, 130, 246, 0.14)",
                                    color: isPacoteFechado ? "var(--status-pago-txt)" : "var(--pri)",
                                    border: `1px solid ${isPacoteFechado ? "rgba(34, 197, 94, 0.3)" : "rgba(59, 130, 246, 0.25)"}`,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontSize: "10.5px",
                                    fontWeight: 800,
                                    letterSpacing: "0.4px",
                                    flexShrink: 0,
                                  }}
                                >
                                  {visto.codigoISO}
                                </div>
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--txt-heading)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                    {visto.pais}
                                  </div>
                                  <div style={{ fontSize: "11px", color: "var(--mut)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                    {visto.tipo}
                                  </div>
                                </div>
                              </div>

                              {/* Coluna 2: Canal */}
                              <div>
                                <span
                                  style={{
                                    fontSize: "10px",
                                    fontWeight: 700,
                                    padding: "3px 8px",
                                    borderRadius: "6px",
                                    background: "var(--input-bg)",
                                    border: "1px solid var(--bd)",
                                    color: "var(--mut)",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {visto.canalBadge}
                                </span>
                              </div>

                              {/* Coluna 3: Preço-Chave + Detalhe */}
                              <div style={{ textAlign: "right" }}>
                                <div
                                  style={{
                                    fontFamily: '"Source Code Pro", monospace', fontSize: "13px",
                                    fontWeight: 800,
                                    fontVariantNumeric: "tabular-nums",
                                    color: isPacoteFechado ? "var(--status-pago-txt)" : "var(--txt-heading)",
                                  }}
                                >
                                  {visto.precoCurto}
                                </div>
                                <div style={{ fontSize: "10.5px", color: "var(--mut)" }}>
                                  {visto.precoDetalheCurto}
                                </div>
                              </div>

                              {/* Coluna 4: Ações Rápidas */}
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "8px" }}>
                                <button
                                  type="button"
                                  title="Copiar requisitos para WhatsApp"
                                  onClick={(e) => enviarWhatsAppRapido(e, visto)}
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    height: "26px",
                                    padding: "0 8px",
                                    borderRadius: "6px",
                                    background: "rgba(34, 197, 94, 0.12)",
                                    border: "1px solid rgba(34, 197, 94, 0.28)",
                                    color: "var(--status-pago-txt)",
                                    fontWeight: 700,
                                    fontSize: "10.5px",
                                    cursor: "pointer",
                                  }}
                                >
                                  <Icons.WhatsApp />
                                  <span>WhatsApp</span>
                                </button>
                                <button
                                  type="button"
                                  title="Imprimir ou guardar PDF oficial Luandagate para o cliente"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    imprimirFichaVistoPDF(visto);
                                  }}
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    height: "26px",
                                    padding: "0 8px",
                                    borderRadius: "6px",
                                    background: "rgba(59, 130, 246, 0.12)",
                                    border: "1px solid rgba(59, 130, 246, 0.28)",
                                    color: "var(--primary)",
                                    fontWeight: 700,
                                    fontSize: "10.5px",
                                    cursor: "pointer",
                                  }}
                                >
                                  <span>PDF</span>
                                </button>
                                <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--primary)", whiteSpace: "nowrap" }}>
                                  Abrir →
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Modal Detalhado do País (Checklist Interativo, Custos, Links Oficiais e Blindagem) */}
            {vistoSelecionado && (
              <div
                onClick={() => setVistoSelecionado(null)}
                style={{
                  position: "fixed",
                  inset: 0,
                  background: "rgba(2, 6, 23, 0.78)",
                  backdropFilter: "blur(4px)",
                  zIndex: 1000,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "16px",
                }}
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    width: "100%",
                    maxWidth: "820px",
                    maxHeight: "90vh",
                    overflowY: "auto",
                    background: "var(--card)",
                    border: "1px solid var(--bd)",
                    borderRadius: "14px",
                    padding: "20px 22px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                    boxShadow: "0 24px 48px rgba(0, 0, 0, 0.45)",
                  }}
                >
                  {/* Cabeçalho do Modal */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", borderBottom: "1px solid var(--bd)", paddingBottom: "14px" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                        <h2 style={{ margin: 0, fontSize: "19px", fontWeight: 800, color: "var(--txt-heading)" }}>
                          {vistoSelecionado.pais}
                        </h2>
                        <span style={{ fontSize: "11px", fontWeight: 700, padding: "2px 8px", borderRadius: "999px", background: "var(--pri-light)", color: "var(--primary)" }}>
                          {vistoSelecionado.tipo}
                        </span>
                      </div>
                      <div style={{ fontSize: "12px", color: "var(--status-parcial-txt)", fontWeight: 700, marginTop: "4px" }}>
                        Passaporte Exigido: {vistoSelecionado.validadePassaporte}
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginTop: "10px" }}>
                        <button
                          type="button"
                          className="pri"
                          onClick={() => {
                            const msgWhatsApp = [
                              `*LUANDAGATE — REQUISITOS DE VISTO (${vistoSelecionado.pais.toUpperCase()})*`,
                              `Modalidade: ${vistoSelecionado.tipo}`,
                              `Passaporte: ${vistoSelecionado.validadePassaporte}`,
                              "",
                              "*VALORES & TAXAS:*",
                              ...vistoSelecionado.custos.map((c: string) => `• ${c}`),
                              "",
                              "*DOCUMENTAÇÃO OBRIGATÓRIA DO PASSAGEIRO:*",
                              ...vistoSelecionado.requisitosCliente.map((r: string) => `• ${r}`),
                              "",
                              "_Envie os documentos digitalizados ou traga os originais à nossa loja no Edifício Solar de Alvalade (Av. Comandante Gika) para conferência._",
                            ].join("\n");
                            copiarParaTransferencia(msgWhatsApp, `Requisitos de ${vistoSelecionado.pais} para WhatsApp`);
                          }}
                          style={{ height: "30px", padding: "0 12px", fontSize: "12px", gap: "6px" }}
                        >
                          <Icons.WhatsApp />
                          <span>Copiar p/ Cliente (WhatsApp)</span>
                        </button>

                        <button
                          type="button"
                          className="sec"
                          onClick={() => imprimirFichaVistoPDF(vistoSelecionado)}
                          style={{ height: "30px", padding: "0 12px", fontSize: "12px", gap: "6px" }}
                          title="Gerar ficha oficial timbrada da Luandagate pronta para imprimir ou guardar em PDF"
                        >
                          <span>Imprimir PDF Cliente</span>
                        </button>

                        {vistoSelecionado.exigeSeguro !== false && (
                          <button
                            type="button"
                            className="sec"
                            onClick={() => {
                              setVistoSelecionado(null);
                              setAbaAtiva("seguros");
                            }}
                            style={{ height: "30px", padding: "0 10px", fontSize: "12px", gap: "5px" }}
                            title="Abrir simulador e tabela oficial de seguros de viagem"
                          >
                            <Icons.Shield />
                            <span>Tabela Seguros</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setVistoSelecionado(null)}
                      aria-label="Fechar"
                      title="Fechar"
                      style={{
                        width: "32px",
                        height: "32px",
                        borderRadius: "8px",
                        border: "1px solid var(--bd)",
                        background: "var(--input-bg)",
                        color: "var(--mut)",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </button>
                  </div>

                  {/* Alerta Operacional (quando existir) */}
                  {vistoSelecionado.alerta && (
                    <div
                      style={{
                        background: "rgba(245, 158, 11, 0.12)",
                        border: "1px solid rgba(245, 158, 11, 0.35)",
                        borderRadius: "10px",
                        padding: "10px 14px",
                        fontSize: "12px",
                        color: "var(--status-parcial-txt)",
                        fontWeight: 600,
                        lineHeight: 1.45,
                      }}
                    >
                      ⚠️ {vistoSelecionado.alerta}
                    </div>
                  )}

                  {/* Grelha 2 Colunas: Custos & Taxas | O que a Luandagate Executa */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: "12px" }}>
                    <div style={{ background: "var(--input-bg)", border: "1px solid var(--bd)", borderRadius: "10px", padding: "12px 14px" }}>
                      <div style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--primary)", marginBottom: "8px" }}>
                        Custos & Taxas
                      </div>
                      <ul style={{ margin: 0, paddingLeft: "16px", display: "flex", flexDirection: "column", gap: "6px", fontSize: "12px", color: "var(--txt)", lineHeight: 1.45 }}>
                        {vistoSelecionado.custos.map((c: string, i: number) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>

                    <div style={{ background: "var(--input-bg)", border: "1px solid var(--bd)", borderRadius: "10px", padding: "12px 14px" }}>
                      <div style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--status-pago-txt)", marginBottom: "8px" }}>
                        O que a Luandagate Executa
                      </div>
                      <ul style={{ margin: 0, paddingLeft: "16px", display: "flex", flexDirection: "column", gap: "6px", fontSize: "12px", color: "var(--txt)", lineHeight: 1.45 }}>
                        {vistoSelecionado.requisitosAgencia.map((a: string, i: number) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Checklist Interativo de Documentos do Passageiro */}
                  <div style={{ background: "var(--input-bg)", border: "1px solid var(--bd)", borderRadius: "10px", padding: "12px 14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", gap: "8px" }}>
                      <span style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--txt-heading)" }}>
                        Conferência de Documentos do Passageiro (Clique para ticar no balcão)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setDocsConferidos((prev) => {
                            const copia = { ...prev };
                            vistoSelecionado.requisitosCliente.forEach((_: string, idx: number) => {
                              delete copia[`${vistoSelecionado.pais}-${idx}`];
                            });
                            return copia;
                          });
                        }}
                        style={{ background: "none", border: "none", color: "var(--primary)", fontSize: "11px", fontWeight: 700, cursor: "pointer", padding: 0 }}
                      >
                        Limpar marcas
                      </button>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      {vistoSelecionado.requisitosCliente.map((req: string, idx: number) => {
                        const chave = `${vistoSelecionado.pais}-${idx}`;
                        const marcado = !!docsConferidos[chave];
                        return (
                          <label
                            key={idx}
                            style={{
                              display: "flex",
                              alignItems: "flex-start",
                              gap: "10px",
                              cursor: "pointer",
                              fontSize: "12.5px",
                              color: marcado ? "var(--mut)" : "var(--txt)",
                              textDecoration: marcado ? "line-through" : "none",
                              lineHeight: 1.45,
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={marcado}
                              onChange={() =>
                                setDocsConferidos((prev) => ({
                                  ...prev,
                                  [chave]: !prev[chave],
                                }))
                              }
                              style={{ marginTop: "3px", accentColor: "var(--pri)", cursor: "pointer" }}
                            />
                            <span>{req}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Links Oficiais & Portais de Submissão */}
                  {vistoSelecionado.links && vistoSelecionado.links.length > 0 && (
                    <div
                      style={{
                        background: "var(--input-bg)",
                        border: "1px solid var(--bd)",
                        borderRadius: "10px",
                        padding: "10px 14px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: "8px",
                      }}
                    >
                      <span style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--mut)" }}>
                        Portais & Links Oficiais:
                      </span>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                        {vistoSelecionado.links.map((lk: { label: string; url: string }, lIdx: number) => (
                          <a
                            key={lIdx}
                            href={lk.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "5px",
                              padding: "4px 10px",
                              borderRadius: "6px",
                              background: "var(--card)",
                              border: "1px solid var(--bd)",
                              color: "var(--primary)",
                              fontSize: "11px",
                              fontWeight: 700,
                              textDecoration: "none",
                            }}
                          >
                            <span>{lk.label}</span>
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                              <polyline points="15 3 21 3 21 9" />
                              <line x1="10" y1="14" x2="21" y2="3" />
                            </svg>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Guia de Blindagem do Processo (Dicas Práticas para o Agente) */}
                  {vistoSelecionado.blindagem && vistoSelecionado.blindagem.length > 0 && (
                    <div
                      style={{
                        background: "rgba(59, 130, 246, 0.08)",
                        border: "1px solid rgba(59, 130, 246, 0.25)",
                        borderRadius: "10px",
                        padding: "12px 14px",
                      }}
                    >
                      <div style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--primary)", marginBottom: "8px" }}>
                        🛡️ Guia de Blindagem & Regras Práticas do Balcão
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "12px", color: "var(--txt)", lineHeight: 1.5 }}>
                        {vistoSelecionado.blindagem.map((dica: string, bIdx: number) => (
                          <div key={bIdx}>{dica}</div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. SECÇÃO SEGUROS DE VIAGEM COM SIMULADOR INTEGRADO */}
        {abaAtiva === "seguros" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div
              style={{
                background: "var(--card)",
                border: "1.5px solid var(--bd-focus)",
                borderRadius: "14px",
                padding: "24px",
                boxShadow: "var(--shadow-sm)",
                display: "flex",
                flexDirection: "column",
                gap: "18px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <span style={{ color: "var(--primary)", display: "flex", padding: "8px", background: "var(--pri-light)", borderRadius: "8px" }}>
                    <Icons.Shield />
                  </span>
                  <div>
                    <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "var(--txt-heading)" }}>
                      Tabela Oficial de Seguros de Viagem Luandagate
                    </h3>
                    <p style={{ margin: "2px 0 0", fontSize: "12px", color: "var(--mut)" }}>
                      Preços em Kwanzas (AOA) com cobertura internacional e assistência médica consular.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  className="pri"
                  onClick={copiarCotacaoSeguroWhatsApp}
                  style={{ borderRadius: "9px", height: "34px", fontSize: "11px", gap: "6px" }}
                >
                  <Icons.WhatsApp />
                  <span>Copiar Cotação WhatsApp</span>
                </button>
              </div>

              {/* Simulador Rápido de Balcão */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: "14px",
                  background: "var(--input-bg)",
                  border: "1px solid var(--bd)",
                  borderRadius: "10px",
                  padding: "16px",
                  alignItems: "center",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  <label style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                    Duração da Viagem (Dias)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={simuladorDias}
                    onChange={(e) => setSimuladorDias(Number(e.target.value))}
                    style={{
                      height: "34px",
                      background: "var(--card)",
                      border: "1px solid var(--bd)",
                      borderRadius: "6px",
                      padding: "0 10px",
                      fontSize: "14px",
                      fontWeight: 800,
                      color: "var(--txt-heading)",
                      outline: "none",
                    }}
                  />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  <label style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                    Região de Destino
                  </label>
                  <SelectCustom
                    className=""
                    value={simuladorZona}
                    onChange={(val) => setSimuladorZona(val as any)}
                    options={[{"value":"africaEuropa","label":"África & Europa (Schengen)"},{"value":"restoMundo","label":"Resto do Mundo (Américas, Ásia, Dubai)"}]}
                    style={{
                      height: "34px",
                      background: "var(--bg)",
                      color: "var(--txt-heading)",
                      border: "1px solid var(--bd)",
                      borderRadius: "9px",
                      padding: "0 10px",
                      fontSize: "12px",
                      fontWeight: 600,
                    }}
                  />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--mut)", textTransform: "uppercase" }}>
                    Prémio da Apólice ({cotacaoCalculada.diasEscalao} dias)
                  </span>
                  <span style={{ fontVariantNumeric: "tabular-nums", fontFamily: '"Source Code Pro", monospace', fontSize: "22px", fontWeight: 900, color: "var(--status-pago-txt)", letterSpacing: "-0.5px" }}>
                    {cotacaoCalculada.formatado}
                  </span>
                </div>
              </div>

              {/* Tabela de Escalões Oficiais */}
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: "left", padding: "12px", borderBottom: "2px solid var(--bd)", color: "var(--mut)", textTransform: "uppercase", fontSize: "11px", fontWeight: 800 }}>
                        Período da Viagem
                      </th>
                      <th style={{ textAlign: "right", padding: "12px", borderBottom: "2px solid var(--bd)", color: "var(--mut)", textTransform: "uppercase", fontSize: "11px", fontWeight: 800 }}>
                        África e Europa (AOA)
                      </th>
                      <th style={{ textAlign: "right", padding: "12px", borderBottom: "2px solid var(--bd)", color: "var(--mut)", textTransform: "uppercase", fontSize: "11px", fontWeight: 800 }}>
                        Resto do Mundo (AOA)
                      </th>
                      <th style={{ textAlign: "right", padding: "12px", borderBottom: "2px solid var(--bd)", color: "var(--mut)", textTransform: "uppercase", fontSize: "11px", fontWeight: 800 }}>
                        Ação
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {TABELA_SEGUROS.map((seg, idx) => (
                      <tr key={idx} style={{ borderBottom: "1px solid var(--bd)", background: idx % 2 === 0 ? "var(--bg-subtle)" : "transparent" }}>
                        <td style={{ padding: "12px", fontWeight: 700, color: "var(--txt-heading)" }}>
                          {seg.periodo}
                        </td>
                        <td style={{ fontVariantNumeric: "tabular-nums", padding: "12px", textAlign: "right", color: "var(--txt)", fontFamily: '"Source Code Pro", monospace', fontSize: "14px" }}>
                          {seg.africaEuropaTxt}
                        </td>
                        <td style={{ fontVariantNumeric: "tabular-nums", padding: "12px", textAlign: "right", color: "var(--status-pago-txt)", fontWeight: 700, fontFamily: '"Source Code Pro", monospace', fontSize: "14px" }}>
                          {seg.restoMundoTxt}
                        </td>
                        <td style={{ padding: "12px", textAlign: "right" }}>
                          <button
                            type="button"
                            className="sec"
                            onClick={() => {
                              setSimuladorDias(seg.dias);
                              mostrarToast(`Escalão de ${seg.periodo} selecionado no simulador.`, "info");
                            }}
                            style={{ height: "24px", padding: "0 8px", fontSize: "11px" }}
                          >
                            Simular
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 3. SECÇÃO DADOS BANCÁRIOS & EMPRESA */}
        {abaAtiva === "bancos" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div
              style={{
                background: "var(--card)",
                border: "1px solid var(--bd)",
                borderRadius: "14px",
                padding: "20px",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <span style={{ color: "var(--primary)", display: "flex" }}><Icons.Building /></span>
                  <span style={{ fontSize: "16px", fontWeight: 800, color: "var(--txt-heading)" }}>
                    {DADOS_EMPRESA.razaoSocial}
                  </span>
                </div>
                <button
                  type="button"
                  className="sec"
                  onClick={() =>
                    copiarParaTransferencia(
                      `${DADOS_EMPRESA.razaoSocial}\nNIF: ${DADOS_EMPRESA.nif}\nIATA: ${DADOS_EMPRESA.iata}\nEndereço: ${DADOS_EMPRESA.endereco}`,
                      "Dados da Empresa"
                    )
                  }
                  style={{ height: "28px", padding: "0 8px", fontSize: "11px", gap: "4px" }}
                >
                  <Icons.Copy /> <span>Copiar Dados Institucionais</span>
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px", paddingTop: "6px" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                  <span style={{ fontSize: "11px", color: "var(--mut)", fontWeight: 700, textTransform: "uppercase" }}>NIF</span>
                  <span style={{ fontVariantNumeric: "tabular-nums", fontSize: "14px", fontWeight: 700, color: "var(--txt-heading)", fontFamily: '"Source Code Pro", monospace' }}>
                    {DADOS_EMPRESA.nif}
                  </span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                  <span style={{ fontSize: "11px", color: "var(--mut)", fontWeight: 700, textTransform: "uppercase" }}>Código IATA</span>
                  <span style={{ fontVariantNumeric: "tabular-nums", fontSize: "14px", fontWeight: 700, color: "var(--txt-heading)", fontFamily: '"Source Code Pro", monospace' }}>
                    {DADOS_EMPRESA.iata}
                  </span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "2px", gridColumn: "span 2" }}>
                  <span style={{ fontSize: "11px", color: "var(--mut)", fontWeight: 700, textTransform: "uppercase" }}>Endereço Oficial</span>
                  <span style={{ fontSize: "13px", color: "var(--txt)" }}>
                    {DADOS_EMPRESA.endereco}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
              <h2 style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: "var(--txt-heading)" }}>
                Contas Bancárias Oficiais ({CONTAS_BANCARIAS_REAIS.length} Bancos)
              </h2>
              <div className="search-wrapper" style={{ maxWidth: "240px", margin: 0 }}>
                <span className="search-icon"><Icons.Search /></span>
                <input
                  className="search-input"
                  placeholder="Filtrar por banco ou IBAN..."
                  value={buscaBanco}
                  onChange={(e) => setBuscaBanco(e.target.value)}
                  style={{ borderRadius: "9px", height: "34px", fontSize: "12px" }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "14px" }}>
              {bancosFiltrados.map((c) => (
                <div
                  key={c.banco}
                  style={{
                    background: "var(--card)",
                    border: "1px solid var(--bd)",
                    borderRadius: "14px",
                    padding: "18px 20px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "12px",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  <div className="crm-between">
                    <div className="crm-row">
                      <span style={{ color: "var(--primary)", display: "flex" }}><Icons.Bank /></span>
                      <strong style={{ fontSize: "15px", color: "var(--txt-heading)" }}>{c.banco}</strong>
                    </div>
                    <span style={{ fontSize: "10px", fontWeight: 800, padding: "2px 7px", borderRadius: "5px", background: "var(--pri-light)", color: "var(--primary)" }}>
                      {c.moeda}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                    <span className="crm-meta">Número de Conta</span>
                    <span style={{ fontVariantNumeric: "tabular-nums", fontSize: "13px", fontWeight: 700, color: "var(--txt-heading)", fontFamily: '"Source Code Pro", monospace' }}>
                      {c.conta}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "4px", background: "var(--input-bg)", padding: "10px 12px", borderRadius: "8px", border: "1px solid var(--bd)" }}>
                    <div className="crm-between">
                      <span style={{ fontSize: "10px", fontWeight: 800, textTransform: "uppercase", color: "var(--mut)" }}>IBAN</span>
                      <button
                        type="button"
                        className="sec"
                        onClick={() => copiarParaTransferencia(c.iban, `IBAN ${c.banco}`)}
                        style={{ height: "22px", padding: "0 6px", fontSize: "10px", gap: "4px" }}
                      >
                        <Icons.Copy /> <span>Copiar</span>
                      </button>
                    </div>
                    <span style={{ fontVariantNumeric: "tabular-nums", fontFamily: '"Source Code Pro", monospace', fontSize: "12px", fontWeight: 700, color: "var(--primary)", letterSpacing: "0.4px" }}>
                      {c.iban}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. SECÇÃO CONTACTOS DAS COMPANHIAS & GDS */}
        {abaAtiva === "contactos" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
              <span style={{ fontSize: "13px", color: "var(--mut)" }}>
                {contactosFiltrados.length} operadoras e sistemas registados
              </span>

              <div className="search-wrapper" style={{ maxWidth: "280px", margin: 0 }}>
                <span className="search-icon"><Icons.Search /></span>
                <input
                  className="search-input"
                  placeholder="Pesquisar operadora, pessoa, email..."
                  value={buscaContacto}
                  onChange={(e) => setBuscaContacto(e.target.value)}
                  style={{ borderRadius: "9px", height: "34px", fontSize: "12px" }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: "16px" }}>
              {contactosFiltrados.map((item) => (
                <div
                  key={item.companhia}
                  style={{
                    background: "var(--card)",
                    border: "1px solid var(--bd)",
                    borderRadius: "14px",
                    padding: "18px 20px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "flex-start",
                    gap: "14px",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    <div className="crm-between">
                      <div className="crm-row">
                        <span style={{ color: "var(--primary)", display: "flex" }}>
                          {item.tipo === "gds" ? <Icons.Terminal /> : item.tipo === "consular" ? <Icons.Globe /> : <Icons.Plane />}
                        </span>
                        <strong style={{ fontSize: "14px", color: "var(--txt-heading)" }}>{item.companhia}</strong>
                      </div>
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 800,
                          padding: "2px 6px",
                          borderRadius: "4px",
                          background: item.tipo === "gds" ? "rgba(168, 85, 247, 0.15)" : "var(--pri-light)",
                          color: item.tipo === "gds" ? "#a855f7" : "var(--pri)",
                          textTransform: "uppercase",
                        }}
                      >
                        {item.tipo === "gds" ? "GDS" : item.tipo === "consular" ? "Vistos" : "Aérea"}
                      </span>
                    </div>

                    {item.alerta && (
                      <div
                        style={{
                          padding: "8px 10px",
                          borderRadius: "6px",
                          background: "var(--status-parcial-bg)",
                          border: "1px solid rgba(245, 158, 11, 0.3)",
                          color: "var(--status-parcial-txt)",
                          fontSize: "11px",
                          lineHeight: 1.4,
                          display: "flex",
                          alignItems: "flex-start",
                          gap: "6px",
                        }}
                      >
                        <Icons.AlertTriangle />
                        <span>{item.alerta}</span>
                      </div>
                    )}

                    {item.telefones && item.telefones.length > 0 && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "4px", padding: "8px 10px", background: "var(--input-bg)", borderRadius: "8px", border: "1px solid var(--bd)" }}>
                        {item.telefones.map((tel, tIdx) => (
                          <div key={tIdx} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                            <div className="crm-row-sm">
                              <span style={{ color: "var(--mut)", display: "flex" }}><Icons.Phone /></span>
                              <span style={{ fontVariantNumeric: "tabular-nums", fontSize: "11px", fontWeight: 700, color: "var(--txt-heading)", fontFamily: '"Source Code Pro", monospace' }}>{tel}</span>
                            </div>
                            <button
                              type="button"
                              className="sec"
                              onClick={() => copiarParaTransferencia(tel.replace(/\s+/g, ""), `Telefone ${item.companhia}`)}
                              style={{ height: "20px", padding: "0 6px", fontSize: "10px" }}
                            >
                              <Icons.Copy />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <span style={{ fontSize: "10px", fontWeight: 800, textTransform: "uppercase", color: "var(--mut)" }}>
                      Contactos Diretos
                    </span>
                    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      {item.contactos.map((end, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "6px 8px",
                            borderRadius: "6px",
                            background: "var(--bg-subtle)",
                            fontSize: "11px",
                          }}
                        >
                          <div style={{ display: "flex", flexDirection: "column", gap: "1px", minWidth: 0, overflow: "hidden" }}>
                            <span style={{ fontWeight: 700, color: "var(--txt-heading)" }}>{end.nome}</span>
                            {end.email && <span style={{ fontVariantNumeric: "tabular-nums", color: "var(--primary)", fontFamily: '"Source Code Pro", monospace', overflow: "hidden", textOverflow: "ellipsis" }}>{end.email}</span>}
                            {end.tel && <span style={{ fontVariantNumeric: "tabular-nums", color: "var(--mut)", fontFamily: '"Source Code Pro", monospace' }}>Tel: {end.tel}</span>}
                          </div>
                          
                          <div style={{ display: "flex", gap: "4px", flexShrink: 0, marginLeft: "8px" }}>
                            {end.email && (
                              <button
                                type="button"
                                className="sec"
                                onClick={() => copiarParaTransferencia(end.email!, end.nome)}
                                style={{ height: "22px", padding: "0 6px" }}
                              >
                                <Icons.Copy />
                              </button>
                            )}
                            {end.tel && (
                              <button
                                type="button"
                                className="sec"
                                onClick={() => copiarParaTransferencia(end.tel!.replace(/\s+/g, ""), end.nome)}
                                style={{ height: "22px", padding: "0 6px" }}
                              >
                                <Icons.Phone />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. SECÇÃO TEXTOS PADRÃO & SCRIPTS */}
        {abaAtiva === "textos" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {textosPadrao.map((t, idx) => (
              <div
                key={idx}
                style={{
                  background: "var(--card)",
                  border: "1px solid var(--bd)",
                  borderRadius: "14px",
                  padding: "18px 20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                  boxShadow: "var(--shadow-sm)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: "14px", fontWeight: 800, color: "var(--txt-heading)" }}>
                      {t.titulo}
                    </h3>
                    <p style={{ margin: "2px 0 0", fontSize: "12px", color: "var(--mut)" }}>
                      {t.descricao}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="sec"
                    onClick={() => copiarParaTransferencia(t.conteudo, t.titulo)}
                    style={{ height: "30px", fontSize: "11px", gap: "6px" }}
                  >
                    <Icons.Copy /> <span>Copiar Texto</span>
                  </button>
                </div>

                <pre
                  style={{
                    background: "var(--input-bg)",
                    border: "1px solid var(--bd)",
                    borderRadius: "8px",
                    padding: "12px 14px",
                    fontSize: "12px",
                    color: "var(--txt)",
                    whiteSpace: "pre-wrap",
                    fontFamily: "inherit",
                    lineHeight: 1.5,
                    margin: 0,
                  }}
                >
                  {t.conteudo}
                </pre>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
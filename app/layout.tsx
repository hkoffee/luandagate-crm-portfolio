import "./globals.css";
import type { ReactNode } from "react";
import { Instrument_Sans } from "next/font/google";
import QueryProvider from "@/components/QueryProvider";
import { ToastProvider } from "@/components/ToastProvider";
import ComandoK from "@/components/ComandoK";
import NavegacaoMobile from "@/components/NavegacaoMobile";
import AvisoCookies from "@/components/AvisoCookies";
import MonitorAlertasOperacionais from "@/components/MonitorAlertasOperacionais";
import BarraProgressoRota from "@/components/BarraProgressoRota";
import AssistenteIaFlutuante from "@/components/AssistenteIaFlutuante";

const wixDisplay = {
  variable: "--font-wix-display",
  className: "",
};

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const sourceCodePro = {
  variable: "--font-source-code-pro",
  className: "",
};

export const metadata = {
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "Luandagate", statusBarStyle: "black-translucent" },
  title: "CRM Luandagate | Gestão de Viagens e Clientes",
  description: "Sistema interno de gestão de pedidos, bilhética e clientes Luandagate",
  icons: {
    icon: "/logo-round.png",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt" className={`${instrumentSans.variable} ${wixDisplay.variable} ${sourceCodePro.variable}`}>
      <head>
        <link rel="preload" as="image" href="/logo-round.png" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Source+Code+Pro:wght@400;500;600&family=Wix+Madefor+Display:wght@600;700&display=swap" />
        <style>{`:root {
          --font-display: "Wix Madefor Display", var(--font-sans, sans-serif);
          --font-sans: "Instrument Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          --font-mono: "Source Code Pro", ui-monospace, SFMono-Regular, Menlo, monospace;
        }
        body {
          font-family: var(--font-sans);
        }`}</style>
      </head>
      <body>
        <QueryProvider>
          <ToastProvider>
            <BarraProgressoRota />
            {children}
            <ComandoK />
            <NavegacaoMobile />
            <AssistenteIaFlutuante />
            <AvisoCookies />
            <MonitorAlertasOperacionais />
          </ToastProvider>
        </QueryProvider>
      </body>
    </html>
  );
}

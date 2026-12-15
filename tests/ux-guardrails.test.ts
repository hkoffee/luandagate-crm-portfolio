import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

function listarTsx(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (fs.statSync(full).isDirectory()) {
      listarTsx(full, out);
    } else if (full.endsWith(".tsx")) {
      out.push(full);
    }
  }
  return out;
}

const ficheirosUi = [...listarTsx("app"), ...listarTsx("components")].filter(
  (f) => !f.includes(`app${path.sep}api`)
);

describe("UX & Design System Guardrails", () => {
  it("não utiliza diálogos nativos bloqueantes (alert, confirm, prompt)", () => {
    const violacoes: string[] = [];
    for (const file of ficheirosUi) {
      const content = fs.readFileSync(file, "utf8");
      if (/\b(window\.)?(alert|confirm|prompt)\(/.test(content)) {
        violacoes.push(file);
      }
    }
    expect(violacoes).toEqual([]);
  });

  it("define atributo type explícito em todos os elementos <button>", () => {
    const violacoes: string[] = [];
    for (const file of ficheirosUi) {
      const content = fs.readFileSync(file, "utf8");
      const semType = content.match(/<button(?![^>]*\btype=)[^>]*>/g);
      if (semType && semType.length > 0) {
        violacoes.push(`${file} (${semType.length}x)`);
      }
    }
    expect(violacoes).toEqual([]);
  });

  it("mantém Dirty State Guard e suporte a Escape em FichaPedido e FichaCliente", () => {
    for (const modalFile of ["components/FichaPedido.tsx", "components/FichaCliente.tsx"]) {
      const content = fs.readFileSync(modalFile, "utf8");
      expect(content).toContain("useEscapeModal");
      expect(content).toContain("tentarFechar");
      expect(content).toContain("Descartar alterações?");
    }
  });

  it("mantém todas as rotas principais registadas no ComandoK", () => {
    const ck = fs.readFileSync("components/ComandoK.tsx", "utf8");
    const rotasObrigatorias = [
      "/pedidos",
      "/clientes",
      "/tarefas",
      "/contabilidade",
      "/dashboard",
      "/vistos",
      "/hoteis",
      "/seguros",
      "/wiki",
      "/definicoes",
    ];
    for (const rota of rotasObrigatorias) {
      expect(ck).toContain(`"${rota}"`);
    }
  });

  it("mantém as classes utilitárias semânticas do Design System no globals.css", () => {
    const css = fs.readFileSync("app/globals.css", "utf8");
    for (const classe of [
      ".data-table",
      ".skeleton",
      ".crm-meta",
      ".crm-meta-bold",
      ".crm-card-title",
      ".crm-row",
      ".crm-between",
    ]) {
      expect(css).toContain(classe);
    }
  });

  it("utiliza BarraSuperior unificada em todos os 10 módulos principais", () => {
    const modulos = [
      "components/HubCentral.tsx",
      "components/Quadro.tsx",
      "app/clientes/page.tsx",
      "components/Tarefas.tsx",
      "components/Dashboard.tsx",
      "components/Definicoes.tsx",
      "app/wiki/page.tsx",
      "app/vistos/page.tsx",
      "app/hoteis/page.tsx",
      "app/seguros/page.tsx",
    ];
    for (const m of modulos) {
      expect(fs.readFileSync(m, "utf8")).toContain("<BarraSuperior");
    }
  });
});

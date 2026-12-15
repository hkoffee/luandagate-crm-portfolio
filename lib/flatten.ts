/* eslint-disable @typescript-eslint/no-explicit-any */
// Converte as propriedades do Notion em JSON simples para o front-end.

function read(p: any): any {
  switch (p.type) {
    case "title":
    case "rich_text":
      return p[p.type].map((t: any) => t.plain_text).join("");
    case "select":
    case "status":
      return p[p.type]?.name ?? null;
    case "multi_select":
      return p.multi_select.map((o: any) => o.name);
    case "date":
      return p.date ? { inicio: p.date.start, fim: p.date.end } : null;
    case "people":
      return p.people.map((u: any) => ({ id: u.id, nome: u.name ?? null }));
    case "relation":
      return p.relation.map((r: any) => r.id);
    case "files":
      return p.files.map((f: any) => ({
        nome: f.name,
        url: f.file?.url ?? f.external?.url ?? null,
        externo: !!f.external,
      }));
    case "unique_id":
      return p.unique_id.prefix ? `${p.unique_id.prefix}-${p.unique_id.number}` : p.unique_id.number;
    case "formula":
      return p.formula[p.formula.type] ?? null;
    case "rollup": {
      const r = p.rollup;
      if (r.type === "array") return r.array.map(read);
      if (r.type === "date") return r.date ? { inicio: r.date.start, fim: r.date.end } : null;
      return r[r.type] ?? null;
    }
    default:
      return p[p.type] ?? null;
  }
}

export function flatten(page: any) {
  const out: Record<string, any> = {
    id: page.id,
    url: page.url,
    criadoEm: page.created_time,
    editadoEm: page.last_edited_time,
  };
  for (const [nome, prop] of Object.entries<any>(page.properties)) out[nome] = read(prop);
  return out;
}

"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import DatePickerCustom from "@/components/DatePickerCustom";
import SelectCustom from "@/components/SelectCustom";
import { useEffect, useState } from "react";

type Cliente = { id: string; nome: string; empresa: string };

const hoje = () => new Date().toLocaleDateString("sv-SE");

export default function NovoPedido({
  onFechar,
  onCriado,
}: {
  onFechar: () => void;
  onCriado: (p: any) => void;
}) {
  const [opc, setOpc] = useState<Record<string, string[]>>({});
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [q, setQ] = useState("");
  const [resultados, setResultados] = useState<Cliente[]>([]);
  const [aPesquisar, setAPesquisar] = useState(false);
  const [criarCliente, setCriarCliente] = useState(false);
  const [ncNome, setNcNome] = useState("");
  const [ncTel, setNcTel] = useState("");
  const [aCriarCliente, setACriarCliente] = useState(false);
  const [form, setForm] = useState({
    titulo: "", servico: [] as string[], companhia: "", rota: "",
    ida: "", regresso: "", preco: "", pago: "",
    pagamento: "Não Pago", status: "Novo",
  });
  const [erro, setErro] = useState("");
  const [aGuardar, setAGuardar] = useState(false);

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    fetch("/api/pedidos/schema")
      .then((r) => r.json())
      .then((d) => {
        const o: Record<string, string[]> = {};
        for (const c of d.campos ?? []) if (c.opcoes) o[c.nome] = c.opcoes;
        setOpc(o);
      })
      .catch(() => setErro("Não foi possível carregar as opções."));
  }, []);

  useEffect(() => {
    if (cliente || q.trim().length < 2) {
      setResultados([]);
      return;
    }
    setAPesquisar(true);
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/clientes?limit=8&q=${encodeURIComponent(q.trim())}`);
        const d = await r.json();
        setResultados(
          (d.items ?? []).map((c: any) => ({
            id: c.id,
            nome: c["Nome do Cliente"],
            empresa: c["Empresa"] ?? "",
          }))
        );
      } catch {
        setResultados([]);
      } finally {
        setAPesquisar(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [q, cliente]);

  async function criarClienteRapido() {
    setErro("");
    if (!ncNome.trim()) return setErro("Escreve o nome do cliente.");
    setACriarCliente(true);
    try {
      const corpo: Record<string, any> = { "Nome do Cliente": ncNome.trim(), "Tipo de Cliente": "Particular" };
      if (ncTel.trim()) corpo["Telefone"] = ncTel.trim();
      const r = await fetch("/api/clientes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corpo),
      });
      const d = await r.json();
      if (!r.ok) return setErro([d.erro, ...(d.detalhes ?? [])].filter(Boolean).join(" — "));
      setCliente({ id: d.id, nome: d["Nome do Cliente"], empresa: d["Empresa"] ?? "" });
      setCriarCliente(false);
      setNcNome("");
      setNcTel("");
    } catch {
      setErro("Sem ligação ao servidor");
    } finally {
      setACriarCliente(false);
    }
  }

  async function guardar() {
    setErro("");
    if (!cliente) return setErro("Escolhe o cliente do pedido.");
    const preco = form.preco === "" ? null : Number(form.preco);
    const pago = form.pago === "" ? null : Number(form.pago);
    if ((preco !== null && isNaN(preco)) || (pago !== null && isNaN(pago)))
      return setErro("Preço e valor pago devem ser números.");
    if (preco !== null && pago !== null && pago > preco)
      return setErro("O valor pago não pode ser superior ao preço de venda.");
    if (form.ida && form.regresso && form.regresso < form.ida)
      return setErro("A data de regresso não pode ser anterior à data de ida.");

    const titulo =
      form.titulo.trim() ||
      `${form.servico.join(" + ") || "Pedido"} ${form.rota}`.trim() + ` – ${cliente.nome}`;

    const corpo: Record<string, any> = {
      "Titulo do Pedido": titulo,
      Cliente: [cliente.id],
      "Status do Pedido": form.status,
      "Status de Pagamento": form.pagamento,
      "Data de Solicitação": hoje(),
    };
    if (form.servico.length) corpo["Serviço"] = form.servico;
    if (form.companhia) corpo["Companhia Aérea"] = form.companhia;
    if (form.rota.trim()) corpo["Rota"] = form.rota.trim();
    if (form.ida) corpo["Data de Ida"] = form.ida;
    if (form.regresso) corpo["Data de Regresso"] = form.regresso;
    if (preco !== null) corpo["Preço de Venda (AOA)"] = preco;
    if (pago !== null) corpo["Valor Pago (AOA)"] = pago;

    setAGuardar(true);
    try {
      const r = await fetch("/api/pedidos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corpo),
      });
      if (r.status === 401) return setErro("A sessão expirou. Recarrega a página e entra de novo.");
      const d = await r.json();
      if (!r.ok) return setErro([d.erro, ...(d.detalhes ?? [])].filter(Boolean).join(" — "));
      onCriado(d);
      onFechar();
    } catch {
      setErro("Sem ligação ao servidor");
    } finally {
      setAGuardar(false);
    }
  }

  const selecao = (nome: string, valor: string, quando: (v: string) => void, excluir: string[] = []) => (
    <SelectCustom
      value={valor}
      onChange={quando}
      options={(opc[nome] ?? [valor]).filter((o) => !excluir.includes(o))}
    />
  );

  return (
    <div className="fundo" onClick={onFechar}>
      <div className="ficha" onClick={(e) => e.stopPropagation()}>
        <strong>Novo pedido</strong>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: 13, color: "var(--mut)" }}>Cliente *</span>
          {cliente ? (
            <div style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
              <span>
                <strong>{cliente.nome}</strong>
                {cliente.empresa ? ` · ${cliente.empresa}` : ""}
              </span>
              <button type="button" className="sec" onClick={() => { setCliente(null); setQ(""); }}>Trocar</button>
            </div>
          ) : criarCliente ? (
            <>
              <input placeholder="Nome do cliente" value={ncNome} onChange={(e) => setNcNome(e.target.value)} />
              <input placeholder="Telefone (opcional)" value={ncTel} onChange={(e) => setNcTel(e.target.value)} />
              <div className="acoes" style={{ position: "static", padding: 0 }}>
                <button type="button" className="sec" onClick={() => setCriarCliente(false)}>Voltar à pesquisa</button>
                <button type="button" onClick={criarClienteRapido} disabled={aCriarCliente}>
                  {aCriarCliente ? "A criar..." : "Criar cliente"}
                </button>
              </div>
            </>
          ) : (
            <>
              <input placeholder="Pesquisar cliente por nome..." value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
              {aPesquisar && <span style={{ fontSize: 13, color: "var(--mut)" }}>A pesquisar...</span>}
              {resultados.map((c) => (
                <button type="button"
                  key={c.id}
                  className="sec"
                  style={{ textAlign: "left" }}
                  onClick={() => setCliente(c)}
                >
                  {c.nome}{c.empresa ? ` · ${c.empresa}` : ""}
                </button>
              ))}
              {!aPesquisar && q.trim().length >= 2 && resultados.length === 0 && (
                <span style={{ fontSize: 13, color: "var(--mut)" }}>Nenhum cliente encontrado.</span>
              )}
              <button type="button" className="sec" onClick={() => { setCriarCliente(true); setNcNome(q.trim()); }}>
                + Criar cliente novo
              </button>
            </>
          )}
        </div>

        <label>
          Título (se ficar vazio, é gerado automaticamente)
          <input value={form.titulo} onChange={(e) => set("titulo", e.target.value)} />
        </label>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: 13, color: "var(--mut)" }}>Serviço</span>
          <div className="multi">
            {(opc["Serviço"] ?? []).map((o) => (
              <label key={o}>
                <input
                  type="checkbox"
                  checked={form.servico.includes(o)}
                  onChange={(e) =>
                    set("servico", e.target.checked ? [...form.servico, o] : form.servico.filter((x) => x !== o))
                  }
                />
                {o}
              </label>
            ))}
          </div>
        </div>

        <label>
          Companhia aérea
          <SelectCustom
            searchable
            value={form.companhia}
            onChange={(val) => set("companhia", val)}
            placeholder="—"
            options={[{ value: "", label: "—" }, ...(opc["Companhia Aérea"] ?? []).map((o) => ({ value: o, label: o }))]}
          />
        </label>
        <label>
          Rota
          <input placeholder="Ex.: LAD-LIS" value={form.rota} onChange={(e) => set("rota", e.target.value)} />
        </label>
        <label>
          Data de ida
          <DatePickerCustom value={form.ida} onChange={(val) => set("ida", val)} />
        </label>
        <label>
          Data de regresso
          <DatePickerCustom value={form.regresso} onChange={(val) => set("regresso", val)} />
        </label>
        <label>
          Preço de venda (Kz)
          <input type="number" min="0" value={form.preco} onChange={(e) => set("preco", e.target.value)} />
        </label>
        <label>
          Valor pago (Kz)
          <input type="number" min="0" value={form.pago} onChange={(e) => set("pago", e.target.value)} />
        </label>
        <label>
          Status de pagamento
          {selecao("Status de Pagamento", form.pagamento, (v) => set("pagamento", v))}
        </label>
        <label>
          Status do pedido
          {selecao("Status do Pedido", form.status, (v) => set("status", v), ["Arquivado"])}
        </label>

        {erro && <div className="erro">{erro}</div>}
        <div className="acoes">
          <button type="button" className="sec" onClick={onFechar}>Cancelar</button>
          <button type="button" onClick={guardar} disabled={aGuardar}>{aGuardar ? "A criar..." : "Criar pedido"}</button>
        </div>
      </div>
    </div>
  );
}

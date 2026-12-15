/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import SelectCustom from "@/components/SelectCustom";
import DatePickerCustom from "@/components/DatePickerCustom";
import { useEscapeModal } from "@/lib/useEscapeModal";

import Ficheiros from "@/components/Ficheiros";
import BlocoSabrePassageiro from "@/components/clientes/BlocoSabrePassageiro";
import {
  type ClienteCRM,
  type ContaEmpresaResumo,
  extrairTexto,
  isEmpresaValida,
} from "@/lib/clientes-helpers";

export default function ModalFormularioCliente({
  aberto,
  modoCriar,
  clienteAtivo,
  isSupervisor,
  empresasAgrupadas,
  formNome,
  setFormNome,
  formEmpresa,
  setFormEmpresa,
  formTelefone,
  setFormTelefone,
  formEmail,
  setFormEmail,
  formTipo,
  setFormTipo,
  formFavorito,
  setFormFavorito,
  formPassaporte,
  setFormPassaporte,
  formValidadePassaporte,
  setFormValidadePassaporte,
  formApelido = "",
  setFormApelido,
  formNomesProprios = "",
  setFormNomesProprios,
  formNacionalidade = "",
  setFormNacionalidade,
  formDataNascimento = "",
  setFormDataNascimento,
  formGenero = "",
  setFormGenero,
  formBi = "",
  setFormBi,
  formValidadeBi = "",
  setFormValidadeBi,
  modalErro,
  modalSucessoLote,
  aSubmeter,
  aEliminarClientes,
  estadoPassIaModal,
  ficheiroPassaporteModal,
  refreshDocsModalKey,
  onFechar,
  onSubmeter,
  onGuardarEAdicionarOutro,
  onAbrirVisao360,
  onSolicitarExclusao,
  onSincronizarIa,
}: {
  aberto: boolean;
  modoCriar: boolean;
  clienteAtivo: ClienteCRM | null;
  isSupervisor: boolean;
  empresasAgrupadas: ContaEmpresaResumo[];
  formNome: string;
  setFormNome: (v: string) => void;
  formEmpresa: string;
  setFormEmpresa: (v: string) => void;
  formTelefone: string;
  setFormTelefone: (v: string) => void;
  formEmail: string;
  setFormEmail: (v: string) => void;
  formTipo: string;
  setFormTipo: (v: string) => void;
  formFavorito: boolean;
  setFormFavorito: (v: boolean) => void;
  formPassaporte: string;
  setFormPassaporte: (v: string) => void;
  formValidadePassaporte: string;
  setFormValidadePassaporte: (v: string) => void;
  formApelido?: string;
  setFormApelido?: (v: string) => void;
  formNomesProprios?: string;
  setFormNomesProprios?: (v: string) => void;
  formNacionalidade?: string;
  setFormNacionalidade?: (v: string) => void;
  formDataNascimento?: string;
  setFormDataNascimento?: (v: string) => void;
  formGenero?: string;
  setFormGenero?: (v: string) => void;
  formBi?: string;
  setFormBi?: (v: string) => void;
  formValidadeBi?: string;
  setFormValidadeBi?: (v: string) => void;
  modalErro: string;
  modalSucessoLote: string;
  aSubmeter: boolean;
  aEliminarClientes: boolean;
  estadoPassIaModal: string;
  ficheiroPassaporteModal: File | null;
  refreshDocsModalKey: number;
  onFechar: () => void;
  onSubmeter: (e: React.FormEvent) => void;
  onGuardarEAdicionarOutro: () => void;
  onSincronizarIa?: (dados: any, nomeFicheiro: string) => void;
  onAbrirVisao360?: () => void;
  onSolicitarExclusao: (alvo: { ids: string[]; label: string }) => void;
}) {
  useEscapeModal(onFechar, !aberto);
  if (!aberto) return null;

  return (
    <div
      className="modal-overlay"
      onClick={() => {
        if (aSubmeter || estadoPassIaModal === "a_ler") return;
        if (modoCriar && (formNome.trim() || ficheiroPassaporteModal)) return;
        onFechar();
      }}
    >
      <div className="modal-content" style={{ maxWidth: "680px" }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: "var(--txt-heading)" }}>
            {modoCriar
              ? isEmpresaValida(formEmpresa)
                ? `Novo Passageiro · ${formEmpresa.trim()}`
                : "Novo Cliente"
              : `Editar: ${formNome || "Cliente"}`}
          </h3>
          <button
            type="button"
            onClick={onFechar}
            className="sec"
            style={{ padding: "4px 8px", border: "none", background: "transparent" }}
           aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg></button>
        </div>

        <form onSubmit={onSubmeter} noValidate style={{ display: "contents" }}>
          <div className="modal-body" style={{ maxHeight: "80vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: "16px" }}>
            {modalErro && (
              <div className="alert-banner" style={{ margin: 0 }}>
                {modalErro}
              </div>
            )}

            {modalSucessoLote && (
              <div
                style={{
                  padding: "10px 14px",
                  borderRadius: "8px",
                  background: "rgba(16, 185, 129, 0.12)",
                  border: "1px solid rgba(16, 185, 129, 0.35)",
                  color: "var(--status-pago-txt)",
                  fontSize: "12px",
                  fontWeight: 700,
                }}
              >
                {modalSucessoLote}
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div className="input-field-group" style={{ gridColumn: "span 2" }}>
                <label className="input-field-label">Nome Completo do Passageiro / Cliente *</label>
                <input
                  className="text-input"
                  value={formNome}
                  onChange={(e) => setFormNome(e.target.value)}
                  placeholder="Ex: Maria Exemplo Silva ou Mateus António"
                />
              </div>

              <div className="input-field-group">
                <label className="input-field-label">Nomes Próprios (Given Names)</label>
                <input
                  className="text-input"
                  value={formNomesProprios}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (setFormNomesProprios) setFormNomesProprios(val);
                    const junto = [val.trim(), formApelido.trim()].filter(Boolean).join(" ");
                    if (junto) setFormNome(junto);
                  }}
                  placeholder="Ex: Mateus ou Maria"
                />
              </div>

              <div className="input-field-group">
                <label className="input-field-label">Apelido(s) (Surname)</label>
                <input
                  className="text-input"
                  value={formApelido}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (setFormApelido) setFormApelido(val);
                    const junto = [formNomesProprios.trim(), val.trim()].filter(Boolean).join(" ");
                    if (junto) setFormNome(junto);
                  }}
                  placeholder="Ex: António ou Exemplo Silva"
                />
              </div>

              <div className="input-field-group" style={{ gridColumn: "span 2" }}>
                <label className="input-field-label">Empresa / Conta Corporativa</label>
                <SelectCustom
                  searchable
                  allowCustom
                  value={formEmpresa}
                  onChange={(val) => {
                    setFormEmpresa(val);
                    if (isEmpresaValida(val) && formTipo === "Particular") {
                      setFormTipo("Corporativo");
                    }
                  }}
                  placeholder="Selecione ou escreva a empresa..."
                  options={empresasAgrupadas.map((emp) => emp.nome)}
                />
              </div>

              <div className="input-field-group">
                <label className="input-field-label">Telefone / WhatsApp</label>
                <input
                  className="text-input"
                  value={formTelefone}
                  onChange={(e) => setFormTelefone(e.target.value)}
                  placeholder="Ex: +244 900 000 000"
                />
              </div>

              <div className="input-field-group">
                <label className="input-field-label">Email</label>
                <input
                  className="text-input"
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="demo@exemplo.ao"
                />
              </div>

              <div className="input-field-group">
                <label className="input-field-label">Tipo de Cliente</label>
                <SelectCustom
                  value={formTipo}
                  onChange={setFormTipo}
                  options={formTipo === "Empresa" ? ["Particular", "Corporativo", "Empresa"] : ["Particular", "Corporativo"]}
                />
              </div>

              <div className="input-field-group">
                <label className="input-field-label">Nº do Passaporte</label>
                <input
                  className="text-input"
                  value={formPassaporte}
                  onChange={(e) => setFormPassaporte(e.target.value.toUpperCase())}
                  placeholder="Ex: N1234567"
                />
              </div>

              <div className="input-field-group">
                <label className="input-field-label">Validade do Passaporte</label>
                <DatePickerCustom value={formValidadePassaporte} onChange={setFormValidadePassaporte} />
              </div>

              <div className="input-field-group">
                <label className="input-field-label">Nº do BI (Bilhete de Identidade)</label>
                <input
                  className="text-input"
                  value={formBi}
                  onChange={(e) => setFormBi && setFormBi(e.target.value.toUpperCase())}
                  placeholder="Ex: 000000000LA000"
                />
              </div>

              <div className="input-field-group">
                <label className="input-field-label">Validade do BI</label>
                <DatePickerCustom
                  value={formValidadeBi}
                  onChange={(v) => setFormValidadeBi && setFormValidadeBi(v)}
                />
              </div>

              <div className="input-field-group">
                <label className="input-field-label">Nacionalidade (ISO-3)</label>
                <input
                  className="text-input"
                  maxLength={3}
                  value={formNacionalidade}
                  onChange={(e) => setFormNacionalidade && setFormNacionalidade(e.target.value.toUpperCase())}
                  placeholder="Ex: AGO, CUB, PRT, ZAF"
                />
              </div>

              <div className="input-field-group">
                <label className="input-field-label">Género (Sabre)</label>
                <SelectCustom
                  value={formGenero}
                  onChange={(v) => setFormGenero && setFormGenero(v)}
                  placeholder="Selecionar..."
                  options={[
                    { value: "", label: "Automático" },
                    { value: "M", label: "Masculino (M)" },
                    { value: "F", label: "Feminino (F)" },
                  ]}
                />
              </div>

              <div className="input-field-group" style={{ gridColumn: "span 2" }}>
                <label className="input-field-label">Data de Nascimento</label>
                <DatePickerCustom
                  value={formDataNascimento}
                  onChange={(v) => setFormDataNascimento && setFormDataNascimento(v)}
                />
              </div>

              {formNome.trim() && (
                <div style={{ gridColumn: "span 2" }}>
                  <BlocoSabrePassageiro
                    numeroBi={formBi}
                    validadeBi={formValidadeBi}
                    dados={{
                      nomeCompleto: formNome,
                      apelido: formApelido,
                      nomesProprios: formNomesProprios,
                      nacionalidade: formNacionalidade,
                      numeroDocumento: formPassaporte,
                      tipoDocumento: formPassaporte?.toUpperCase().startsWith("BI") ? "BI" : "Passaporte",
                      validadeDocumento: formValidadePassaporte,
                      dataNascimento: formDataNascimento,
                      genero: formGenero,
                      telefone: formTelefone,
                      email: formEmail,
                    }}
                    onAlterarDivisao={({ apelido, nomesProprios }) => {
                      if (setFormApelido) setFormApelido(apelido);
                      if (setFormNomesProprios) setFormNomesProprios(nomesProprios);
                    }}
                  />
                </div>
              )}

              <div className="input-field-group" style={{ gridColumn: "span 2" }}>
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "var(--txt-heading)",
                    cursor: "pointer",
                    padding: "8px 12px",
                    background: "var(--input-bg)",
                    borderRadius: "8px",
                    border: "1px solid var(--bd)",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={formFavorito}
                    onChange={(e) => setFormFavorito(e.target.checked)}
                    style={{ width: "16px", height: "16px", accentColor: "var(--pri)" }}
                  />
                  <span className="crm-row-sm">
                    Marcar como Cliente Favorito / VIP{" "}
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="#eab308" stroke="#eab308" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                  </span>
                </label>
              </div>
            </div>

            {clienteAtivo?.id && (
              <div style={{ marginTop: "4px" }}>
                <Ficheiros
                  key={`docs-${clienteAtivo.id}-${refreshDocsModalKey}`}
                  recurso="clientes"
                  id={clienteAtivo.id}
                  prop="Documentos"
                  titulo="Documentos & Cópias do Passaporte"
                  onSincronizarIa={onSincronizarIa}
                />
              </div>
            )}
          </div>

          <div className="modal-footer" style={{ flexWrap: "wrap", gap: "8px", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              {!modoCriar && clienteAtivo?.id && onAbrirVisao360 && (
                <button
                  type="button"
                  className="sec"
                  onClick={onAbrirVisao360}
                  style={{ color: "var(--primary)", borderColor: "var(--primary-tint-bd)" }}
                >
                  🌐 Visão 360º
                </button>
              )}
              {isSupervisor && !modoCriar && clienteAtivo?.id && (
                <button
                  type="button"
                  className="sec"
                  onClick={() =>
                    onSolicitarExclusao({
                      ids: [clienteAtivo.id],
                      label: formNome || extrairTexto(clienteAtivo["Nome do Cliente"]) || "este cliente",
                    })
                  }
                  disabled={aSubmeter || aEliminarClientes}
                  style={{
                    color: "var(--status-pendente-txt)",
                    borderColor: "rgba(244, 63, 94, 0.3)",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 6h18" />
                    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                  </svg>
                  <span>Apagar Cliente</span>
                </button>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <button type="button" className="sec" onClick={onFechar}>
                Cancelar
              </button>
              {modoCriar && isEmpresaValida(formEmpresa) && (
                <button
                  type="button"
                  className={`sec${aSubmeter ? " is-loading" : ""}`}
                  onClick={onGuardarEAdicionarOutro}
                  disabled={aSubmeter}
                  style={{ color: "var(--primary)", borderColor: "var(--bd-focus)" }}
                >
                  {aSubmeter ? (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                      A guardar...
                    </span>
                  ) : (
                    "+ Guardar e Adicionar Outro"
                  )}
                </button>
              )}
              <button type="submit" className={`pri${aSubmeter ? " is-loading" : ""}`} disabled={aSubmeter}>
                {aSubmeter ? (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                    A guardar...
                  </span>
                ) : modoCriar ? (
                  "Criar Cliente"
                ) : (
                  "Guardar Alterações"
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

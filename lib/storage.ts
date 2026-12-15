import { createClient } from "@supabase/supabase-js";

const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "crm-anexos";

function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("Variáveis SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em falta.");
  }

  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

export function extrairCaminhoStorage(urlOuCaminho: string): string | null {
  if (!urlOuCaminho || urlOuCaminho.startsWith("data:")) return null;
  if (urlOuCaminho.startsWith("storage://")) {
    return urlOuCaminho.slice("storage://".length).replace(/^\/+/, "");
  }
  for (const tipo of ["public", "sign", "authenticated"]) {
    const marcador = `/object/${tipo}/${BUCKET}/`;
    const idx = urlOuCaminho.indexOf(marcador);
    if (idx !== -1) {
      const semQuery = urlOuCaminho.slice(idx + marcador.length).split("?")[0];
      return decodeURIComponent(semQuery);
    }
  }
  return null;
}

export async function uploadFicheiroStorage(
  file: File | Blob,
  nomeOriginal: string,
  pasta: string,
  contentType: string
) {
  const supabase = getSupabaseAdmin();
  const nomeAscii = nomeOriginal
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .slice(-80);
  const caminho = `${pasta}/${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${nomeAscii}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  let { error } = await supabase.storage.from(BUCKET).upload(caminho, buffer, {
    contentType,
    upsert: true,
  });

  if (error && /bucket|not found/i.test(error.message)) {
    await supabase.storage.createBucket(BUCKET, { public: false });
    const retry = await supabase.storage.from(BUCKET).upload(caminho, buffer, {
      contentType,
      upsert: true,
    });
    error = retry.error;
  }

  if (error) {
    throw new Error(`Erro no Supabase Storage: ${error.message}`);
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(caminho);
  return {
    caminho,
    caminhoPrivado: `storage://${caminho}`,
    urlPublica: data.publicUrl,
  };
}

export async function gerarUrlAssinadaStorage(
  urlOuCaminho: string,
  expiresInSeconds = 120
): Promise<string> {
  const caminho = extrairCaminhoStorage(urlOuCaminho);
  if (!caminho) return urlOuCaminho;

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(caminho, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new Error(`Falha ao gerar URL temporária: ${error?.message || "desconhecido"}`);
  }
  return data.signedUrl;
}

export async function removerFicheiroStorage(urlOuCaminho: string) {
  const caminho = extrairCaminhoStorage(urlOuCaminho);
  if (!caminho) return;

  const supabase = getSupabaseAdmin();
  await supabase.storage.from(BUCKET).remove([caminho]);
}

/**
 * Quem pode IMPORTAR listas e APAGAR vários negócios de uma vez.
 *
 * De fábrica: só gerente e administrador. A empresa pode liberar o atendente em
 * Configurações › Segurança. Mora em
 * `organizations.settings.permissions.agent_bulk_import_delete`, e ESTE arquivo
 * é o único que conhece o caminho dentro do jsonb.
 *
 * ⚠️ AUSENTE É FECHADO, e falha de leitura também: na dúvida, só gerente.
 * Só o booleano `true` libera.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

function objeto(valor: unknown): Record<string, unknown> {
  return valor && typeof valor === "object" && !Array.isArray(valor)
    ? (valor as Record<string, unknown>)
    : {};
}

export function atendentePodeImportarEApagar(settings: unknown): boolean {
  return objeto(objeto(settings).permissions).agent_bulk_import_delete === true;
}

/** `settings` com a chave gravada, preservando tudo que não é nosso. */
export function comImportarEApagar(settings: unknown, liberar: boolean): Record<string, unknown> {
  const base = objeto(settings);
  return {
    ...base,
    permissions: { ...objeto(base.permissions), agent_bulk_import_delete: liberar },
  };
}

export async function lerImportarEApagar(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from("organizations")
      .select("settings")
      .eq("id", organizationId)
      .maybeSingle();
    if (error) return false;
    return atendentePodeImportarEApagar((data as { settings?: unknown } | null)?.settings);
  } catch {
    return false;
  }
}

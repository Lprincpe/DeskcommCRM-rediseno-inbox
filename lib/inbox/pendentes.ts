/**
 * Conversas sem resposta da equipe, para a lista e para os totais (servidor).
 * Comparar duas colunas o PostgREST não faz: os ids saem de uma leitura à parte,
 * sempre filtrada pela organização.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

import { pendenteAteResponderLigado, semRespostaDaEquipe } from "@/lib/inbox/manter-nao-lida";

/** Teto que cabe na URL do PostgREST; ficam as de mensagem mais recente. */
const TETO = 200;

export async function idsSemResposta(supabase: SupabaseClient, organizationId: string): Promise<string[]> {
  const ids: string[] = [];
  for (let de = 0; ids.length < TETO; de += 1000) {
    const { data, error } = await supabase
      .from("conversations")
      .select("id, last_inbound_at, last_outbound_at, metadata")
      .eq("organization_id", organizationId)
      .eq("is_group", false)
      .not("status", "in", "(resolved,closed,archived)")
      .not("last_inbound_at", "is", null)
      .order("last_message_at", { ascending: false })
      .range(de, de + 999);
    if (error) throw new Error(error.message);
    for (const c of data ?? []) if (semRespostaDaEquipe(c)) ids.push(c.id);
    if ((data ?? []).length < 1000) break;
  }
  return ids.slice(0, TETO);
}

/**
 * Os ids que os filtros "Não lidos" e "Sem responder" precisam somar, ou `null`
 * quando nenhum dos dois pede essa leitura.
 */
export async function pendentesDoFiltro(
  supabase: SupabaseClient,
  organizationId: string,
  filtro: { naoLidos?: boolean; semResposta?: boolean },
): Promise<string[] | null> {
  if (!filtro.semResposta) {
    if (!filtro.naoLidos) return null;
    const { data } = await supabase.from("organizations").select("settings").eq("id", organizationId).maybeSingle();
    if (!pendenteAteResponderLigado((data as { settings?: unknown } | null)?.settings)) return null;
  }
  return idsSemResposta(supabase, organizationId);
}

/** O `or=` que soma as duas listas: contador de não lidas OU sem resposta. */
export function orDeNaoLidas(ids: readonly string[]): string {
  return ids.length > 0 ? `unread_count_for_assignee.gt.0,id.in.(${ids.join(",")})` : "unread_count_for_assignee.gt.0";
}

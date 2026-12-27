/**
 * DE QUEM É A TAREFA: o nome do contato que a lista mostra no cartão.
 *
 * O contato é o da própria tarefa; sem ele, o do negócio. A consulta leva a
 * organização explícita e usa o cliente da sessão, então a RLS de `contacts`
 * continua decidindo o que aparece. Falha aqui não derruba a lista: a tarefa só
 * sai sem o nome.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

import { nomeDoContato, type ContatoNomeavel } from "@/lib/contacts/rotulo-do-contato";
import type { Tarefa } from "@/lib/tarefas/tipos";

/** Os ids viajam na URL do PostgREST: lotes folgados abaixo do teto do proxy. */
const TAMANHO_DO_LOTE = 100;

const idDoContato = (t: Tarefa) => t.contact_id ?? t.lead?.contact_id ?? null;

export async function anexarContatoDaTarefa(
  db: SupabaseClient,
  organizationId: string,
  tarefas: Tarefa[],
): Promise<Tarefa[]> {
  const ids = [...new Set(tarefas.map(idDoContato).filter((id): id is string => Boolean(id)))];
  if (!ids.length) return tarefas;
  const nomes = new Map<string, string>();
  try {
    for (let i = 0; i < ids.length; i += TAMANHO_DO_LOTE) {
      const { data, error } = await db
        .from("contacts")
        .select("id, name, display_name, phone_number")
        .eq("organization_id", organizationId)
        .in("id", ids.slice(i, i + TAMANHO_DO_LOTE));
      if (error) return tarefas;
      for (const c of (data ?? []) as Array<ContatoNomeavel & { id: string }>) {
        const nome = nomeDoContato(c) ?? c.phone_number;
        if (nome) nomes.set(c.id, nome);
      }
    }
  } catch {
    return tarefas;
  }
  return tarefas.map((t) => {
    const id = idDoContato(t);
    const nome = id ? nomes.get(id) : undefined;
    return id && nome ? { ...t, contato: { id, nome } } : t;
  });
}

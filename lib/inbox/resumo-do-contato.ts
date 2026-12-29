import type { QueryClient } from "@tanstack/react-query";

import { apiClient } from "@/lib/api/client";

/**
 * O resumo do contato (`crm-summary`) guardado, para a ficha aparecer no clique
 * em vez de esperar a rede. Quem abre a ficha sempre relê por cima.
 */
export const chaveDoResumo = (contactId: string) => ["resumo-do-contato", contactId] as const;

const VALE_POR_MS = 60_000;
// Enquanto a aba estiver aberta: quem abre a ficha relê de qualquer jeito.
const GUARDA_POR_MS = Infinity;

/** Lê de dois em dois os resumos que ainda não estão guardados. Devolve o cancelamento. */
export function adiantarResumos(qc: QueryClient, contactIds: string[]): () => void {
  const fila = contactIds.filter((id) => !qc.getQueryData(chaveDoResumo(id)));
  let parado = false;
  async function puxar() {
    for (let id = fila.shift(); id && !parado; id = fila.shift()) {
      const contactId = id;
      await qc.prefetchQuery({
        queryKey: chaveDoResumo(contactId),
        queryFn: async () =>
          (await apiClient.get<{ data: unknown }>(`/api/v1/contacts/${contactId}/crm-summary`)).data,
        staleTime: VALE_POR_MS,
        gcTime: GUARDA_POR_MS,
        retry: false,
      });
    }
  }
  // Depois da primeira pintura: a lista e a conversa aberta vêm antes.
  const inicio = setTimeout(() => {
    void puxar();
    void puxar();
  }, 500);
  return () => {
    parado = true;
    clearTimeout(inicio);
  };
}

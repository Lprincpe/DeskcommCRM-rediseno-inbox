import type { QueryClient } from "@tanstack/react-query";

import { lerPaginaDeMensagens } from "@/hooks/inbox/useMessagesRealtime";

/**
 * O fio da conversa pedido antes do clique, com as últimas fotos, para o chat
 * abrir pronto. Quem abre relê por cima (`refetchOnMount: "always"`).
 */
const FOTOS_POR_CONVERSA = 3;

export async function adiantarFio(qc: QueryClient, conversationId: string): Promise<void> {
  await qc.prefetchInfiniteQuery({
    queryKey: ["messages", conversationId],
    initialPageParam: undefined as string | undefined,
    getNextPageParam: () => undefined,
    queryFn: ({ signal }) => lerPaginaDeMensagens(conversationId, undefined, signal),
    // Sem isto o fio adiantado sumia sozinho depois de 5 minutos.
    gcTime: Infinity,
  });
}

function adiantarFotos(qc: QueryClient, conversationId: string): void {
  const fio = qc.getQueryData<{ pages: { data: { id: string; type: string }[] }[] }>([
    "messages",
    conversationId,
  ]);
  const fotos = (fio?.pages[0]?.data ?? []).filter((m) => m.type === "image").slice(-FOTOS_POR_CONVERSA);
  // O mesmo endereço da bolha, para o navegador reaproveitar o que já baixou.
  for (const m of fotos) new window.Image().src = `/api/v1/messages/${m.id}/media?mini=1`;
}

/** De duas em duas, depois da primeira pintura. Devolve o cancelamento. */
export function adiantarFios(qc: QueryClient, conversationIds: string[]): () => void {
  const fila = conversationIds.filter((id) => !qc.getQueryData(["messages", id]));
  let parado = false;
  async function puxar() {
    for (let id = fila.shift(); id && !parado; id = fila.shift()) {
      await adiantarFio(qc, id);
      if (!parado) adiantarFotos(qc, id);
    }
  }
  const inicio = setTimeout(() => {
    void puxar();
    void puxar();
  }, 800);
  return () => {
    parado = true;
    clearTimeout(inicio);
  };
}

/**
 * A foto aparece no chat no clique de enviar, antes de subir: entra uma
 * mensagem provisória e a imagem é a do próprio aparelho. Quando a mensagem
 * verdadeira chega (mesmo caminho no Storage), ela continua mostrando a cópia
 * local, sem piscar.
 */
import type { InfiniteData, QueryClient } from "@tanstack/react-query";

import type { Message } from "@/lib/types/messaging";

type Paginas = InfiniteData<{ data: Message[] }>;

/** Caminho (provisório ou do Storage) → URL local da foto ou do áudio. Some ao recarregar. */
export const previasDeFoto = new Map<string, string>();

function mexer(qc: QueryClient, conversa: string, fn: (mensagens: Message[], ultima: boolean) => Message[]) {
  qc.setQueryData<Paginas>(["messages", conversa], (antes) =>
    antes ? { ...antes, pages: antes.pages.map((p, i) => ({ ...p, data: fn(p.data, i === 0) })) } : antes,
  );
}

export function mostrarPrevia(qc: QueryClient | undefined, conversa: string, arquivo: File, legenda: string | null) {
  const tipo = arquivo.type.startsWith("image/") ? "image" : arquivo.type.startsWith("audio/") ? "audio" : null;
  if (!qc || !tipo || typeof URL.createObjectURL !== "function") return null;
  const id = `temp-previa-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  previasDeFoto.set(id, URL.createObjectURL(arquivo));
  const agora = new Date().toISOString();
  const mensagem = {
    id, organization_id: "", conversation_id: conversa, channel_session_id: "", contact_id: "",
    external_id: null, type: tipo, direction: "outbound", status: "queued", ack: null,
    error_code: null, error_message: null, body: legenda, media_url: null, media_mime: arquivo.type,
    media_size_bytes: null, media_storage_path: id, reply_to_message_id: null, sent_via: "user",
    sent_by_user_id: null, sent_at: agora, delivered_at: null, read_at: null,
    metadata: { _optimistic: true }, edited_at: null, revoked_at: null, created_at: agora, updated_at: agora,
  } as unknown as Message;
  mexer(qc, conversa, (lista, ultima) => (ultima ? [...lista, mensagem] : lista));
  return id;
}

/** O arquivo subiu: a provisória passa a ter o caminho que a verdadeira terá. */
export function previaSubiu(qc: QueryClient | undefined, conversa: string, id: string | null, caminho: string) {
  const url = id ? previasDeFoto.get(id) : undefined;
  if (!qc || !id || !url) return;
  previasDeFoto.set(caminho, url);
  mexer(qc, conversa, (lista) => lista.map((m) => (m.id === id ? { ...m, media_storage_path: caminho } : m)));
}

export function tirarPrevia(qc: QueryClient | undefined, conversa: string, id: string | null) {
  if (qc && id) mexer(qc, conversa, (lista) => lista.filter((m) => m.id !== id));
}

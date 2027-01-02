/**
 * "Pendente até responder": enquanto o cliente falou por último, a conversa
 * conta como não lida — mesmo aberta, assumida ou transferida (o banco zera o
 * contador em cada atribuição, então o contador sozinho não serve).
 * "Marcar como lida" grava `metadata.lida_em` e a solta. Ligado por padrão;
 * `organizations.settings.inbox.pendente_ate_responder = false` desliga.
 */
const ENCERRADOS = new Set(["resolved", "closed", "archived"]);

interface Conversa {
  is_group?: boolean | null;
  status?: string | null;
  last_inbound_at?: string | null;
  last_outbound_at?: string | null;
  metadata?: unknown;
}

function objeto(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

export function semRespostaDaEquipe(c: Conversa | null | undefined): boolean {
  if (!c?.last_inbound_at || c.is_group || ENCERRADOS.has(c.status ?? "")) return false;
  const ultima = Date.parse(c.last_inbound_at);
  const solta = [c.last_outbound_at, objeto(c.metadata).lida_em];
  return !solta.some((d) => typeof d === "string" && Date.parse(d) >= ultima);
}

export function pendenteAteResponderLigado(settings: unknown): boolean {
  return objeto(objeto(settings).inbox).pendente_ate_responder !== false;
}

export function comPendenteAteResponder(settings: unknown, ligado: boolean): Record<string, unknown> {
  const base = objeto(settings);
  return { ...base, inbox: { ...objeto(base.inbox), pendente_ate_responder: ligado } };
}

// A escolha da empresa, entregue à tela pelo layout do app.
let ligadoNaTela = true;
const ouvintes = new Set<() => void>();

export const lerManterNaoLida = (): boolean => ligadoNaTela;

export function definirManterNaoLida(ligado: boolean): void {
  ligadoNaTela = ligado;
  for (const o of ouvintes) o();
}

export function assinarManterNaoLida(ouvinte: () => void): () => void {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

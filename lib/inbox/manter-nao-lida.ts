/**
 * Abrir a conversa não a tira das não lidas enquanto o cliente estiver sem
 * resposta. Ligado por padrão; cada aparelho pode desligar. "Marcar como lida"
 * no menu continua valendo.
 */
const CHAVE = "inbox.manter_nao_lida.v1";

const ENCERRADOS = new Set(["resolved", "closed", "archived"]);

interface Conversa {
  is_group?: boolean | null;
  status?: string | null;
  last_inbound_at?: string | null;
  last_outbound_at?: string | null;
}

export function semRespostaDaEquipe(c: Conversa | null | undefined): boolean {
  if (!c?.last_inbound_at || c.is_group || ENCERRADOS.has(c.status ?? "")) return false;
  return !c.last_outbound_at || Date.parse(c.last_inbound_at) > Date.parse(c.last_outbound_at);
}

export function lerManterNaoLida(): boolean {
  try {
    return window.localStorage.getItem(CHAVE) !== "0";
  } catch {
    return true;
  }
}

const ouvintes = new Set<() => void>();

export function assinarManterNaoLida(ouvinte: () => void): () => void {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

export function gravarManterNaoLida(ligado: boolean): void {
  try {
    window.localStorage.setItem(CHAVE, ligado ? "1" : "0");
  } catch {
    // sem armazenamento, fica o padrão
  }
  for (const o of ouvintes) o();
}

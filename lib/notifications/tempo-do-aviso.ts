/** Quanto tempo o aviso de mensagem fica na tela. Escolha de cada aparelho. */
const CHAVE = "notify.tempo.v1";

export const TEMPOS_DO_AVISO = [
  { valor: "2", rotulo: "2 segundos", ms: 2000 },
  { valor: "4", rotulo: "4 segundos", ms: 4000 },
  { valor: "8", rotulo: "8 segundos", ms: 8000 },
  { valor: "fechar", rotulo: "Até fechar", ms: Infinity },
] as const;

export type TempoDoAviso = (typeof TEMPOS_DO_AVISO)[number]["valor"];

export function lerEscolhaDoTempo(): TempoDoAviso {
  try {
    const v = window.localStorage.getItem(CHAVE);
    return TEMPOS_DO_AVISO.find((t) => t.valor === v)?.valor ?? "2";
  } catch {
    return "2";
  }
}

export function lerTempoDoAviso(): number {
  const escolha = lerEscolhaDoTempo();
  return TEMPOS_DO_AVISO.find((t) => t.valor === escolha)!.ms;
}

const ouvintes = new Set<() => void>();

export function assinarTempoDoAviso(ouvinte: () => void): () => void {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

export function gravarTempoDoAviso(valor: TempoDoAviso): void {
  try {
    window.localStorage.setItem(CHAVE, valor);
  } catch {
    // sem armazenamento, fica o padrão
  }
  for (const o of ouvintes) o();
}

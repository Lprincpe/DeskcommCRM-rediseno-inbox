/** Largura reservada para o botão «Mais» ao lado das abas. */
export const RESERVA_DO_MENU = 52;
export const VAO_DAS_ABAS = 12;

/**
 * As abas que NÃO cabem numa linha só — vão para o menu «Mais» em vez de
 * empilhar. A aba aberta sempre fica à vista. Sem medida (servidor, jsdom,
 * largura ainda desconhecida) nada sai.
 */
export function abasSemEspaco<T extends string>(
  abas: readonly T[],
  larguras: Partial<Record<T, number>>,
  disponivel: number,
  ativa: T,
): T[] {
  if (disponivel <= 0 || abas.some((a) => !larguras[a])) return [];
  let usado = abas.includes(ativa) ? larguras[ativa]! : -VAO_DAS_ABAS;
  const fora: T[] = [];
  for (const aba of abas) {
    if (aba === ativa) continue;
    const proximo = usado + VAO_DAS_ABAS + larguras[aba]!;
    // Depois da primeira que não cabe, as seguintes saem também: a ordem fica.
    if (fora.length === 0 && proximo <= disponivel) usado = proximo;
    else fora.push(aba);
  }
  return fora;
}

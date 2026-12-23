/**
 * A porta da tradução. Os TEXTOS moram em `./dicionario-dados`.
 *
 * No navegador `#dicionario` vira `dicionario-dados.navegador.ts` (entrada de
 * `imports` no `package.json`): o dicionário inteiro fica fora do pacote e
 * cada pessoa baixa só a coluna do próprio idioma, por `./catalogos`.
 */
import { DICIONARIO } from "#dicionario";

import { entradaDoCatalogo } from "./catalogos";
import type { Idioma } from "./idiomas";

export { DICIONARIO };

/**
 * Traduz, ou devolve o próprio texto.
 *
 * Nunca lança e nunca devolve vazio: um texto sem tradução aparece em
 * português, que é exatamente o comportamento de antes desta feature. Uma
 * tradução parcial não pode deixar a tela PIOR do que estava.
 */
export function traduzir(texto: string, idioma: Idioma): string {
  if (idioma === "pt-BR") return texto;
  return DICIONARIO[texto]?.[idioma] ?? entradaDoCatalogo(idioma, texto) ?? texto;
}

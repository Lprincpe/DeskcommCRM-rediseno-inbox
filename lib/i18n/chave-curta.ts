import type { Idioma } from "./idiomas";

/**
 * A chave da coluna baixada pelo navegador. A frase em português pesava mais que
 * a tradução: trocada por 11 caracteres, a coluna cai quase à metade.
 * Colisão reprova o gerador (`scripts/i18n/gerar-colunas.ts`).
 */
export function chaveCurta(texto: string): string {
  let a = 0x811c9dc5;
  let b = 0;
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b ^ c, 0x5bd1e995) >>> 0;
  }
  return a.toString(36) + (b % 1296).toString(36);
}

/** Como o navegador busca cada coluna. Mora aqui para não fechar um ciclo com `./catalogos`. */
export type CarregadoresDeColuna = Partial<
  Record<Idioma, () => Promise<{ default: Readonly<Record<string, string>> }>>
>;
